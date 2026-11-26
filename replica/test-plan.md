# Test plan: DocScanner Suite

Build: 4d6decc  Date: 2026-11-26  Env: local, seed data (SQLite + LocalStorage seeded demo + fresh isolated E2E users)

> **Rule Compliance:** All tests target ONLY our clean-room local clone (`DocScanner Suite`), never any CamScanner / INTSIG servers.
> **Scope Note (Payments):** No Stripe or billing flows exist by design (100% free, zero paywalls/subscriptions/quotas); negative card-decline (`4000 0000 0000 0002`) is marked `N/A (excluded)` rather than skipped silently.

## Automated & Manual Execution Suites

- `e2e/f01-f04-capture.spec.ts`: Flows `F01`–`F04` (`6` specs: `chromium` + `@axe-core/playwright` + console/5xx guards)
- `e2e/f05-f07-ocr-sign-markup.spec.ts`: Flows `F05`–`F07` (`4` specs)
- `e2e/f08-f10-pdf-library-trash.spec.ts`: Flows `F08`–`F10` (`4` specs)
- `e2e/f11-f13-sync-collab-lock.spec.ts`: Flows `F11`–`F13` + second-user isolation (`4` specs)
- `e2e/f14-f16-web-ai-output.spec.ts`: Flows `F14`–`F16` + 34-route 390px/1440px viewport & axe sweep (`5` specs)
- `apps/web/tests/backend_e2e.py`: Backend API + RBAC + Ghostscript encryption + worker job + rate-limit + sync E2E (`11` suites)
- `services/worker/test_doc_processor.py`: Python document processing unit tests (`4` tests)

---

## Detailed Case Matrix (F01–F16)

| case | flow | type | steps | expected | auto | result |
| --- | --- | --- | --- | --- | --- | --- |
| F01-H1 | F01 Single Scan to HD PDF | happy | Open `/app` -> click `Scan` -> capture single frame on `/app/capture` -> confirm crop on `/app/crop` -> save `Magic Color` on `/app/enhance` -> click `PDF Preview` on `/app/docs/[id]` -> click `Download PDF` on `/app/docs/[id]/pdf` | Clean watermark-free A4 `%PDF-` downloads cleanly; zero console errors/5xx; axe clean on every screen | e2e | pass |
| F01-E1 | F01 Single Scan to HD PDF | edge: camera permission denied | Open `/app/capture?state=no-permission` and navigate to `/app/import` | Shows `Camera permission denied` empty state with `Import from Gallery` fallback CTA; `/app/import` clears `previewState` | e2e | pass |
| F01-E2 | F01 Single Scan to HD PDF | edge: keyboard-only corner nudge | Open `/app/crop`, focus `Top-left corner` handle, press `Shift+ArrowRight`, click `Rotate Right` | Accessible `aria-label` updates corner % (`4% -> 9%`), image rotates 90 deg | e2e | pass |
| F01-E3 | F01 Single Scan to HD PDF | edge: back button & refresh mid-flow | Navigate `/app/capture` -> shutter -> `/app/crop`, reload page, then click Back | Document stays saved in workspace store on reload; Back returns cleanly without losing doc | e2e | pass |
| F01-E4 | F01 Single Scan to HD PDF | edge: mobile 390px layout + axe | Render `/app`, `/app/capture`, `/app/crop`, `/app/enhance`, `/app/docs/[id]/pdf` and all 34 routes at `390x844` | Bottom nav stays pinned, zero horizontal overflow, zero axe violations | e2e | pass |
| F01-N1 | F01 Single Scan to HD PDF | negative: corrupt/unsupported file on fallback import | Go `/app/import`, attach `malware.exe` | Clear error alert `Unsupported file type: malware.exe`, queue remains empty | e2e | pass |
| F02-H1 | F02 Batch Multi-Page Scan | happy | Open `/app/capture` -> switch mode `Batch` -> press `Capture photo` 3 times -> click `Done (3)` -> verify P1/P2 carousel on `/app/crop` -> `Apply Crop & Enhance Filters` -> check `Apply filter to all 3 pages` -> `Save to Document` | Document has 3 pages; reorder up/down works on `/app/docs/[id]` | e2e | pass |
| F02-E1 | F02 Batch Multi-Page Scan | edge: batch rotate & page reorder | Select pages 1 & 2 on `/app/docs/[id]`, click `Batch Rotate 90°`, then `Move page 1 later` | Both pages update rotation; Page 01 & Page 02 swap positions deterministically | e2e | pass |
| F02-N1 | F02 Batch Multi-Page Scan | negative: missing document ID | Visit `/app/docs/nonexistent-id-999` | Shows `Document not found` empty state with `Back to Home` CTA + clean axe | e2e | pass |
| F03-H1 | F03 ID Card / Passport A4 | happy | Open `/app/capture/id`, pick `Passport Booklet (A4)`, click `Capture Front`, `Capture Back`, keep Anti-Theft checked, click `Make A4 Composite Now` | Navigates to created `ID_Copy_passport_...` doc with `anti_theft` annotation applied | e2e | pass |
| F03-E1 | F03 ID Card / Passport A4 | edge: incomplete capture guard | Open `/app/capture/id` before and after capturing only Front | `Make A4 Composite Now` remains disabled until Back is captured | e2e | pass |
| F03-E2 | F03 ID Card / Passport A4 | edge: emoji and accents in watermark | Enter `CONFIDENTIAL · ÉDITION 2026 🔒` into Watermark Text, build composite | UTF-8 accents/emoji render safely without encoding errors | e2e | pass |
| F04-H1 | F04 Book Dual-Page Capture | happy | Open `/app/capture/book`, click `Capture Spread` twice, click `Compile Split Pages` | Creates 4-page (`2 spreads * 2`) document in library | e2e | pass |
| F04-E1 | F04 Book Dual-Page Capture | edge: compile with zero spreads clicked | Click `Compile Split Pages` immediately without prior capture | Gracefully produces minimum 2 split pages (`(2p)`) without crashing | e2e | pass |
| F05-H1 | F05 OCR Extract, Translate & Word | happy | Open `/app/docs/doc-contract-01/ocr`, select `Spanish`, click `Run OCR Recognition`, click `Translate`, click `Export as Word` | Real `/api/ocr` returns `200` with `spa` language code resolved from 41-lang catalog, `.docx` downloads cleanly | e2e + api-e2e | pass |
| F05-E1 | F05 OCR Extract, Translate & Word | edge: offline forces Local Fast OCR | Click `Simulate Offline` on `/app`, visit `/app/docs/doc-contract-01/ocr` | `Cloud Precise` button disabled while `Local Fast (Offline)` remains active across navigation | e2e | pass |
| F05-E2 | F05 OCR Extract, Translate & Word | edge: screen reader labels, keyboard toggle & axe | Switch `Word` & `Image` tabs via keyboard ArrowRight on `/app/docs/doc-contract-01/ocr` and run `AxeBuilder` | Textarea has accessible label, segmented toggle uses `role="tablist"`/`aria-selected`, zero axe violations | e2e | pass |
| F05-N1 | F05 OCR Extract, Translate & Word | negative: empty & malformed OCR payloads | Send `POST /api/ocr` with `{}` and malformed `image_base64` | Returns `< 500` clean fallback response without throwing | api-e2e | pass |
| F06-H1 | F06 E-Signature & Multi-Page Sign | happy | Open `/app/docs/doc-contract-01/sign`, fill `Template Name`, draw stroke on canvas, click `Save Drawn Signature`, click `Apply to All Pages` | Saved template appears in library; toast confirms signature applied; visible on `/app/docs/[id]/pages/pg-01` | e2e | pass |
| F06-E1 | F06 E-Signature & Multi-Page Sign | edge: keyboard resize of placement box | Focus `InteractiveTransformBox` (`tabIndex=0`), press `=` | `aria-label` scale % updates to `110%` | e2e | pass |
| F07-H1 | F07 Markup, Redact & Watermark | happy | Open `/app/docs/doc-contract-01/markup`, switch to `Anti-Theft Tiled`, enter text, click `Add anti theft Layer`, draw `Blackout Redact` stroke | Both layers appear in `Active Layers` list non-destructively | e2e | pass |
| F07-E1 | F07 Markup, Redact & Watermark | edge: non-destructive layer undo/remove | Remove newly added redact layer via `Delete layer` | Underlying scan image remains intact while removed layer disappears | e2e | pass |
| F07-N1 | F07 Markup, Redact & Watermark | negative: empty overlay text ignored | Clear text box in `Layer Controls`, click `Add anti theft Layer` | Does not create empty layer | e2e | pass |
| F08-H1 | F08 PDF Merge, Split & Convert | happy | Open `/app/pdf-tools`, run `split_pdf` (`1-2`) and `pdf_watermark_remove`, verify `.png` output & `/app/tools`; test `.pptx` / `.docx` / `.png` in `backend_e2e.py` | Toast confirms completion (`split_pdf` & `.png` watermark removal), backend produces valid `PK` `.pptx`/`.docx` | e2e + api-e2e | pass |
| F08-E1 | F08 PDF Merge, Split & Convert | edge: double-click submit & empty selection guard | Uncheck all source docs -> `Run PDF Operation` disabled; re-check & trigger `/api/jobs/convert` with `idempotency_key` twice | Empty guard disables run button; API idempotency returns replay without duplicate DB job | e2e + api-e2e | pass |
| F08-N1 | F08 PDF Merge, Split & Convert | negative: oversized >40 MB Office limit & bad MIME | Submit `.exe` (`415`), 0-byte PDF (`413`), and 41 MB `.docx` (`413`) to `POST /api/storage/upload` | Returns `415`/`413` validation rejections, zero 5xx | api-e2e | pass |
| F09-H1 | F09 Encrypted PDF & Share Link | happy | Open `/app/docs/doc-contract-01/pdf`, set matching password `topsecret99`, click `Download PDF`; sign in, open `/app/share/doc-contract-01`, generate password link & open `/s/[token]` | Server returns valid 128-bit `/Encrypt` `%PDF-`; recipient unlocks `/s/[token]` | e2e | pass |
| F09-E1 | F09 Encrypted PDF & Share Link | edge: password mismatch & expired timestamp | Enter mismatched passwords in `Set PDF Access Password` modal; query expired share link in API (`expires_at: 2020-01-01`) | Modal displays `Passwords do not match.`; `GET` & `POST /api/s/[token]` return `410` | e2e + api-e2e | pass |
| F09-E2 | F09 Encrypted PDF & Share Link | edge: second browser/fresh tab opens generated share link | Signed-in User A generates link -> fresh incognito context opens `/s/[token]` and `/s/northwind-msa-2026` | Recipient views/unlocks share link via backend `/api/s/[token]` with empty `localStorage` | e2e | pass |
| F09-E3 | F09 Encrypted PDF & Share Link | edge: expired share link UI renders 410 state cleanly | Create expired share link (`expires_at: 2020-01-01`) and navigate to `/s/[token]` | Renders `Share link expired` state with zero 5xx and zero axe violations | e2e | pass |
| F09-N1 | F09 Encrypted PDF & Share Link | negative: wrong share-link password & brute-force rate limit | Submit wrong password on `/s/[token]` UI & send 11 bad attempts to `POST /api/s/[token]/verify` | UI shows `Incorrect link password.`; 11th attempt returns `429` | e2e + api-e2e | pass |
| F10-H1 | F10 Library, Search & Recycle Bin | happy | Create folder in `/app/files`; create tag & search OCR `Net 30` in `/app/search`; restore `doc-trashed-04` in `/app/trash` -> re-delete -> purge permanently | Folder/tag created, centered OCR snippet highlights `Net 30`, restore/purge work | e2e | pass |
| F10-E1 | F10 Library, Search & Recycle Bin | edge: long title & emoji/accents on 390px viewport | Create `Café Archive 2026 📁 — Extra Long Folder Label` at `390x844` | Truncates cleanly with `scrollWidth <= 390` | e2e | pass |
| F10-E2 | F10 Library, Search & Recycle Bin | edge: empty search result reset | Search `zzznomatch999`, verify empty state, click `Reset Search` | Empty state displays and resets search cleanly | e2e | pass |
| F11-H1 | F11 Offline-First Sync & Web Handoff | happy | Toggle `Simulate Offline`, capture doc -> verify `Offline` persists -> `Go Online` -> `Sync now` -> open `/dashboard` | Offline badge persists across routes, sync queue drains to `Synced`, doc appears in `/dashboard` | e2e | pass |
| F11-E1 | F11 Offline-First Sync & Web Handoff | edge: loading/error states UI & `/api/sync/push` conflict | Visit `/app?state=loading` & `/app?state=error`; push `base_version=1` & conflicting `base_version=0` + replay to `/api/sync/push` | Skeleton & error alert render cleanly; sync endpoint applies, deduplicates replays, and flags conflicts | e2e + api-e2e | pass |
| F12-H1 | F12 Shared Hub & Page Comments | happy | Open `/app/shared`, invite `reviewer@team.local` as `commenter`, open `/dashboard/docs/doc-contract-01`, post comment | Invited member renders with `commenter` badge; new comment renders in thread | e2e | pass |
| F12-E1 | F12 Shared Hub & Page Comments | edge: second user's private docs/searches must be invisible | Sign up User A and User B via backend API; User B accesses User A's doc ID, folder ID, search, and uploaded storage key | User B receives `403`/`404` and zero search rows; `commenter` cannot PATCH document | e2e + api-e2e | pass |
| F13-H1 | F13 App Lock & Private Folder | happy | On `/app/files`, click `Private Identity Vault`, enter wrong PIN `0000` then `2468`; open `/app/lock`, test wrong PIN `9999` then `2468` | Wrong PIN shows error alert and blocks access; `2468` unlocks folder & workspace | e2e | pass |
| F13-E1 | F13 App Lock & Private Folder | edge: direct deep-link into password-protected doc subpages | Visit `/app/docs/doc-id-03/pdf` directly while locked | `ProtectedDocumentGate` blocks view and prompts `Protected Document` password dialog | e2e | pass |
| F13-E2 | F13 App Lock & Private Folder | edge: revoked session & sign out everywhere | Sign in -> call `POST /api/auth/logout-all` -> check `GET /api/me` | Session cookie invalidated immediately (`401`) | api-e2e | pass |
| F14-H1 | F14 Web Online PDF Tool Workspace | happy | Open `/tools/protect-pdf`, import from cloud, fill `vault-2026`, submit, click `Download Result`; repeat on `/tools/pdf-to-ppt` | Downloaded PDF includes `/Encrypt`; downloaded `.pptx` starts with `PK` OpenXML signature; zero axe violations | e2e | pass |
| F14-E1 | F14 Web Online PDF Tool Workspace | edge: double click Submit & browser back | Rapid double click on `Run Protect PDF with Password` and navigate/back between `/tools/pdf-to-ppt` & `/tools/protect-pdf` | Zero console errors/5xx; history back returns cleanly | e2e | pass |
| F15-H1 | F15 Specialized AI Utilities Hub | happy | Open `/app/ai-tools`, select `doc-receipt-02`, run `Invoice & Receipt Structured JSON`, `Math Formula Extractor`, and `Test Paper Handwriting Eraser` | Real `/api/ai` returns `INV-2026-1189` JSON, LaTeX equation, and processed PNG preview image | e2e + api-e2e | pass |
| F15-E1 | F15 Specialized AI Utilities Hub | edge: offline warning banner on AI Tools | Click `Simulate Offline` on `/app/ai-tools` | Warning toast informs user Cloud/BYOK AI requires internet connection | e2e | pass |
| F16-H1 | F16 Email-to-Myself, Web Auth & Privacy | happy | Sign in on `/login` -> open `/app/share/doc-contract-01` -> click `Send PDF to My Inbox` -> inspect `/privacy` + `/app/me` (`Current Device`) + `/app/auth` + `/design` | Real `/api/auth/login` sets HttpOnly session cookie; Email-to-Myself queues; `/app/me` shows `Current Device` session; axe clean in `America/New_York` TZ | e2e | pass |
| F16-E1 | F16 Email-to-Myself, Web Auth & Privacy | edge: active session list & per-device revocation | Sign in from two isolated BrowserContexts, open `/app/me` in Context 1, click `Revoke` on Context 2 session | Revoked session row removed; Context 2 `GET /api/me` returns `401` immediately | e2e + api-e2e | pass |
| F16-N1 | F16 Email-to-Myself, Web Auth & Privacy | negative: wrong login password & real hardware/external manual checks | Submit wrong password on `/login`; manually test physical camera, external OAuth, live Resend inbox, physical LAN print | `/login` shows `Invalid email or password`; external hardware/OAuth items tracked below | e2e + manual | pass (wrong password e2e); manual items pending external env |

---

## Manual Verification Checklist (Cannot Be Automated Headlessly)

1. **Physical Hardware Camera & Optical Edge Lock (Android / Webcam):** Grant real OS camera permission on `/app/capture` -> verify `getUserMedia` live video feed, low-light torch toggle, and moving paper edge alignment.
2. **External OAuth Provider Consent Flows:** With `GOOGLE_AUTH_*`, `GOOGLE_DRIVE_*`, `DROPBOX_*`, `ONEDRIVE_*`, `BOX_*`, `EVERNOTE_*` configured in `.env.local`, click connect -> complete external provider consent -> verify callback encryption.
3. **Real Transactional Email Delivery (`RESEND_API_KEY`):** Trigger signup verification, magic link, password reset, and Email-to-Myself PDF delivery with a real inbox and inspect DKIM/SPF alignment and attachment rendering.
4. **Physical LAN Printer Output (`Print` / `Wireless Print`):** Trigger `window.print()` on `/app/docs/[id]/pdf` and `/app/share/[id]` -> inspect print preview scaling across `A4` and `Letter`.
