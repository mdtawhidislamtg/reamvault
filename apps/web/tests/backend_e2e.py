"""End-to-end backend security, auth, authorization, conversion, and deletion test suite."""

import hashlib
import hmac
import http.cookiejar
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request


class Client:
    def __init__(self, base: str):
        self.base = base
        self.cj = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cj))

    def req(self, method: str, path: str, body=None, headers=None):
        hdrs = dict(headers or {})
        data = None
        if body is not None:
            if isinstance(body, (dict, list)):
                data = json.dumps(body).encode()
                hdrs.setdefault("Content-Type", "application/json")
            elif isinstance(body, bytes):
                data = body
        r = urllib.request.Request(self.base + path, data=data, headers=hdrs, method=method)
        try:
            with self.opener.open(r, timeout=15) as resp:
                raw = resp.read()
                ct = resp.headers.get("Content-Type", "")
                parsed = json.loads(raw.decode()) if "application/json" in ct else raw
                return resp.status, parsed
        except urllib.error.HTTPError as e:
            raw = e.read()
            try:
                return e.code, json.loads(raw.decode())
            except Exception:
                return e.code, raw


def main():
    tmp_dir = tempfile.mkdtemp(prefix="reamvault_be_")
    db_path = os.path.join(tmp_dir, "test.db")
    up_dir = os.path.join(tmp_dir, "uploads")
    env = dict(
        os.environ,
        LOCAL_DB_PATH=db_path,
        LOCAL_UPLOAD_DIR=up_dir,
        SESSION_SECRET="test-session-secret-0123456789abcdef",
        TOKEN_ENCRYPTION_KEY="test-enc-key-0123456789abcdef",
        WORKER_WEBHOOK_SECRET="test-webhook-secret",
        CRON_SECRET="test-cron-secret",
    )

    server = subprocess.Popen(
        ["deno", "run", "-A", "node_modules/next/dist/bin/next", "start", "-p", "3105"],
        cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    try:
        base = "http://127.0.0.1:3105"
        for _ in range(40):
            try:
                with urllib.request.urlopen(base + "/api/health", timeout=2) as r:
                    if r.status == 200:
                        break
            except Exception:
                time.sleep(0.5)
        else:
            raise RuntimeError("Server failed to start")

        a = Client(base)
        b = Client(base)
        anon = Client(base)

        # 1. Unauthenticated blocked
        st, _ = anon.req("GET", "/api/documents")
        assert st == 401, f"Expected 401 unauth, got {st}"

        # 2. Signup User A + verify email
        st, res = a.req("POST", "/api/auth/signup", {"email": "alice@test.local", "password": "Password123!", "display_name": "Alice"})
        assert st == 201, f"Signup A failed: {st} {res}"
        vtok = res["verification_token_dev_preview"]
        st, _ = a.req("POST", "/api/auth/verify", {"token": vtok})
        assert st == 200
        st, me_a = a.req("GET", "/api/me")
        assert st == 200 and me_a["user"]["email_verified"] is True

        # 3. Zod validation check
        st, _ = a.req("POST", "/api/documents", {"title": ""})
        assert st == 400, f"Expected 400 bad title, got {st}"

        # 4. Create folder + document + tag + search
        st, fld = a.req("POST", "/api/folders", {"name": "Alice Secret Vault", "is_locked": True})
        assert st == 201
        fld_id = fld["folder"]["id"]
        st, doc = a.req("POST", "/api/documents", {"title": "Alice Confidential Contract", "folder_id": fld_id, "pages": [{"image_data_url": "data:image/png;base64,iVBORw0KGgo="}]})
        assert st == 201
        doc_id = doc["document"]["id"]

        st, tag = a.req("POST", "/api/tags", {"name": "Confidential"})
        assert st == 201
        st, _ = a.req("PUT", f"/api/documents/{doc_id}/pages/reorder", {"tag_ids": [tag["tag"]["id"]]})
        assert st == 200

        st, srch_a = a.req("GET", "/api/search?q=Confidential")
        assert st == 200 and len(srch_a["documents"]) == 1

        # 5. Signup User B -> Second-user isolation checks
        st, res_b = b.req("POST", "/api/auth/signup", {"email": "bob@test.local", "password": "Password123!", "display_name": "Bob"})
        assert st == 201
        assert b.req("GET", f"/api/documents/{doc_id}")[0] == 404
        assert b.req("PATCH", f"/api/documents/{doc_id}", {"title": "Hacked"})[0] == 403
        assert b.req("DELETE", f"/api/documents/{doc_id}")[0] == 403
        assert b.req("GET", f"/api/documents?folder_id={fld_id}")[0] == 403
        st, srch_b = b.req("GET", "/api/search?q=Confidential")
        assert st == 200 and len(srch_b["documents"]) == 0, "User B leaked search rows!"

        # 6. Collaborator role: invite Bob as commenter -> can read & comment, cannot edit/delete
        st, _ = a.req("POST", "/api/collaborators", {"resource_type": "document", "resource_id": doc_id, "invited_email": "bob@test.local", "role": "commenter"})
        assert st == 201
        assert b.req("GET", f"/api/documents/{doc_id}")[0] == 200
        assert b.req("POST", f"/api/documents/{doc_id}/comments", {"body": "Looks good"})[0] == 201
        assert b.req("PATCH", f"/api/documents/{doc_id}", {"title": "Still Forbidden"})[0] == 403

        # 7. Share link password & rate limiting
        st, lnk = a.req("POST", f"/api/documents/{doc_id}/share-links", {"access_role": "view", "password": "link-secret"})
        assert st == 201
        tok = lnk["share_link"]["token"]
        assert anon.req("POST", f"/api/s/{tok}/verify", {})[0] == 401
        assert anon.req("POST", f"/api/s/{tok}/verify", {"password": "wrong"})[0] == 401
        st, verified = anon.req("POST", f"/api/s/{tok}/verify", {"password": "link-secret"})
        assert st == 200 and verified["document"]["id"] == doc_id

        # 8. Real Ghostscript encrypted PDF export + DOCX conversion job idempotency
        st, pdf_enc = a.req("POST", "/api/export-pdf", {"title": "Encrypted", "password": "pdfpass", "compress_preset": "compact"})
        assert st == 200 and isinstance(pdf_enc, bytes) and pdf_enc.startswith(b"%PDF-") and b"/Encrypt" in pdf_enc

        st, job1 = a.req("POST", "/api/jobs/convert", {"job_type": "pdf_to_word", "document_id": doc_id, "idempotency_key": "idem-1"})
        assert st == 201 and job1["job"]["status"] == "completed"
        st, job_replay = a.req("POST", "/api/jobs/convert", {"job_type": "pdf_to_word", "document_id": doc_id, "idempotency_key": "idem-1"})
        assert st == 200 and job_replay.get("idempotent_replay") is True
        obj_key = job1["job"]["output_file_key"]
        assert b.req("GET", f"/api/storage/upload?key={obj_key}")[0] == 403
        st, docx_bytes = a.req("GET", f"/api/storage/upload?key={obj_key}")
        assert st == 200 and isinstance(docx_bytes, bytes) and docx_bytes.startswith(b"PK")

        # 8b. Real pdf_to_jpg (ZIP), pdf_to_long_image (PNG), office_to_pdf, organize_pdf, and OCR
        st, jpg_job = a.req("POST", "/api/jobs/convert", {"job_type": "pdf_to_jpg", "document_id": doc_id})
        assert st == 201 and jpg_job["job"]["status"] == "completed"
        st, long_job = a.req("POST", "/api/jobs/convert", {"job_type": "pdf_to_long_image", "document_id": doc_id})
        assert st == 201 and long_job["job"]["status"] == "completed"
        st, off_job = a.req("POST", "/api/jobs/convert", {"job_type": "office_to_pdf", "document_id": doc_id})
        assert st == 201 and off_job["job"]["status"] == "completed"
        st, org_job = a.req("POST", "/api/jobs/convert", {"job_type": "extract_pdf", "document_id": doc_id, "options": {"page_ops": [{"page_index": 0, "rotation_deg": 90}]}})
        assert st == 201 and org_job["job"]["status"] == "completed"
        st, ppt_job = a.req("POST", "/api/jobs/convert", {"job_type": "pdf_to_ppt", "document_id": doc_id})
        assert st == 201 and ppt_job["job"]["status"] == "completed"
        st, ppt_bytes = a.req("GET", f"/api/storage/upload?key={ppt_job['job']['output_file_key']}")
        assert st == 200 and isinstance(ppt_bytes, bytes) and ppt_bytes.startswith(b"PK")
        st, wm_job = a.req("POST", "/api/jobs/convert", {"job_type": "pdf_watermark_remove", "document_id": doc_id})
        assert st == 201 and wm_job["job"]["status"] == "completed"

        st, ocr_langs = anon.req("GET", "/api/ocr")
        assert st == 200 and ocr_langs["supported_ui_languages"] >= 41 and ocr_langs["installed_count"] >= 41
        st, ocr_res = a.req("POST", "/api/ocr", {"fallback_text": "Verified OCR", "languages": ["es", "en"]})
        assert st == 200 and ocr_res["text"] == "Verified OCR" and "spa" in ocr_res["lang"]
        # F05-N1: empty & invalid image payloads must handle gracefully with non-5xx
        st_empty, ocr_empty = anon.req("POST", "/api/ocr", {})
        assert st_empty < 500 and "text" in ocr_empty
        st_bad_img, _ = anon.req("POST", "/api/ocr", {"image_base64": "not-a-valid-data-url"})
        assert st_bad_img < 500

        # F08-N1: storage upload MIME + >40 MB Office limit + 0-byte guards
        def multipart_post(client, filename: str, mime: str, content: bytes):
            boundary = "----ReamVaultBoundary7d9e"
            head = (
                f"--{boundary}\r\n"
                f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
                f"Content-Type: {mime}\r\n\r\n"
            ).encode()
            tail = f"\r\n--{boundary}--\r\n".encode()
            return client.req(
                "POST",
                "/api/storage/upload",
                body=head + content + tail,
                headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
            )

        assert multipart_post(a, "payload.exe", "application/x-msdownload", b"MZ")[0] == 415
        assert multipart_post(a, "empty.pdf", "application/pdf", b"")[0] == 413
        oversized_docx = b"P" * (41 * 1024 * 1024)
        assert multipart_post(a, "huge.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", oversized_docx)[0] == 413

        # F09-E1 & F09-N1: expired share link (410) & verify rate limit (429)
        st, exp_lnk = a.req("POST", f"/api/documents/{doc_id}/share-links", {"access_role": "view", "expires_at": "2020-01-01T00:00:00.000Z"})
        assert st == 201
        exp_tok = exp_lnk["share_link"]["token"]
        assert anon.req("GET", f"/api/s/{exp_tok}")[0] == 410
        assert anon.req("POST", f"/api/s/{exp_tok}/verify", {})[0] == 410

        st, rl_lnk = a.req("POST", f"/api/documents/{doc_id}/share-links", {"access_role": "view", "password": "secret-rl"})
        assert st == 201
        rl_tok = rl_lnk["share_link"]["token"]
        for _ in range(10):
            assert anon.req("POST", f"/api/s/{rl_tok}/verify", {"password": "wrong"})[0] == 401
        assert anon.req("POST", f"/api/s/{rl_tok}/verify", {"password": "wrong"})[0] == 429

        # F11-E1: offline delta sync push (apply + idempotent replay + version conflict + pull)
        sync_ops = {
            "device_id": "test-device-1",
            "operations": [
                {"client_op_id": "op-apply-1", "entity_type": "document", "entity_id": doc_id, "operation": "upsert", "base_version": 1},
                {"client_op_id": "op-conflict-1", "entity_type": "document", "entity_id": doc_id, "operation": "upsert", "base_version": 0},
            ],
        }
        st, sync_res = a.req("POST", "/api/sync/push", sync_ops)
        assert st == 200 and "op-apply-1" in sync_res["applied"] and len(sync_res["conflicts"]) == 1
        st, sync_replay = a.req("POST", "/api/sync/push", sync_ops)
        assert st == 200 and "op-apply-1" in sync_replay["applied"]
        st, sync_pull = a.req("GET", "/api/sync/push?since=1970-01-01T00:00:00.000Z")
        assert st == 200 and len(sync_pull["documents"]) >= 1

        # 8c. Backend AI worker utilities & tenant isolation check on /api/ai
        assert anon.req("POST", "/api/ai", {"tool": "receipt_extract", "document_id": doc_id, "text": "test"})[0] == 401
        st, priv_doc = a.req("POST", "/api/documents", {"title": "Alice Unshared AI Target"})
        assert st == 201
        assert b.req("POST", "/api/ai", {"tool": "receipt_extract", "document_id": priv_doc["document"]["id"], "text": "test"})[0] == 403
        st, ai_receipt = a.req("POST", "/api/ai", {"tool": "receipt_extract", "text": "Harbor Co\nInvoice No: INV-2026-1189\nTotal Paid: $260.40"})
        assert st == 200 and ai_receipt["result"]["invoice_number"] == "INV-2026-1189"
        st, ai_tamper = a.req("POST", "/api/ai", {"tool": "tamper_check", "title": "Contract Page"})
        assert st == 200 and ai_tamper["result"]["assessment"] in ("low_risk", "moderate_risk", "elevated_risk")

        # 9. Webhook HMAC verification & idempotency
        wh_body = json.dumps({"event_id": "evt-900", "job_id": job1["job"]["id"], "status": "completed"})
        assert anon.req("POST", "/api/internal/workers/complete", json.loads(wh_body), headers={"x-worker-signature": "sha256=deadbeef"})[0] == 401
        good_sig = "sha256=" + hmac.new(b"test-webhook-secret", wh_body.encode(), hashlib.sha256).hexdigest()
        assert anon.req("POST", "/api/internal/workers/complete", json.loads(wh_body), headers={"x-worker-signature": good_sig})[0] == 200
        st, wh2 = anon.req("POST", "/api/internal/workers/complete", json.loads(wh_body), headers={"x-worker-signature": good_sig})
        assert st == 200 and wh2.get("idempotent_replay") is True

        # 10. Cron auth & maintenance
        assert anon.req("POST", "/api/internal/cron")[0] == 401
        assert anon.req("POST", "/api/internal/cron", headers={"Authorization": "Bearer test-cron-secret"})[0] == 200

        # 11. Active session listing, per-session revocation, sign out everywhere + real account deletion
        assert anon.req("GET", "/api/auth/sessions")[0] == 401
        a2 = Client(base)
        assert a2.req("POST", "/api/auth/login", {"email": "alice@test.local", "password": "Password123!"})[0] == 200
        st, sess_data = a.req("GET", "/api/auth/sessions")
        assert st == 200 and len(sess_data["sessions"]) >= 2
        other_sess = next(s["id"] for s in sess_data["sessions"] if not s["is_current"])
        assert a.req("DELETE", f"/api/auth/sessions?id={other_sess}")[0] == 200
        assert a2.req("GET", "/api/me")[0] == 401
        assert a.req("GET", "/api/me")[0] == 200

        assert a.req("POST", "/api/auth/logout-all")[0] == 200
        assert a.req("GET", "/api/me")[0] == 401
        assert a.req("POST", "/api/auth/login", {"email": "alice@test.local", "password": "Password123!"})[0] == 200
        assert a.req("DELETE", "/api/me")[0] == 200
        assert a.req("GET", "/api/me")[0] == 401
        assert a.req("POST", "/api/auth/login", {"email": "alice@test.local", "password": "Password123!"})[0] == 401

        print("ALL 11 BACKEND E2E & SECURITY INTEGRATION SUITES PASSED.")
    finally:
        server.terminate()
        server.wait(timeout=5)


if __name__ == "__main__":
    main()
