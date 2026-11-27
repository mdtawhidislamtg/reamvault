# Deploy checklist: ReamVault

Date: `2026-11-27`  Commit: `54c9983`  Go from user: `not yet` (awaiting user confirmation & account credentials/domain)

---

## 1. Preflight Results (`54c9983`)

| Check | Status | Result Observed |
| --- | --- | --- |
| E2E Playwright + Axe Suite (`deno run -A e2e/run.ts`) | **PASS** | **`23 passed \| 0 failed`** (`2m41s`), zero console errors, zero 5xx responses, zero horizontal overflow or Axe violations across all `35` routes (`390x844` & `1440x900`) |
| Backend E2E & Security (`python3 apps/web/tests/backend_e2e.py`) | **PASS** | **`ALL 11 BACKEND E2E & SECURITY INTEGRATION SUITES PASSED`** (tenant isolation, RBAC, Ghostscript AES PDF encryption, `.pptx`/`.docx` workers, `410`/`429` share links, `/api/sync/push` conflict, `DELETE /api/me` cascade) |
| Worker Unit Tests (`python3 services/worker/test_doc_processor.py -v`) | **PASS** | **`4 / 4 passed`** (`perspective_crop`, 9 scan filters, ID sheet/long image/book split, PDF merge/slice/compress/encrypt, `.docx`/`.xlsx`/`.pptx`, multi-lang OCR `eng+spa`, CV enhance, ink erase, receipt JSON, ELA tamper check) |
| Feature Parity (`parity.py replica/features.csv`) | **PASS** | **`94.7 / 100`** (`124` counted: **`56 of 56` must-haves done**, `102 yes`, `22 partial`, `0 no`; `4` out-of-scope `skip`; `7` differentiation items tracked as `original=no`) |
| Open QA Bugs ([bugs.md](file:///root/doc-scanner-replica/replica/bugs.md)) | **PASS** | **`0` open** (`14` reproduced S1–S3 bugs fixed in `38ecabe` and `4d6decc`) |
| Store Listing Lint (`listing.py replica/launch/listing.json`) | **PASS** | **`0 errors, 0 warnings`** (App Store & Google Play limits/claims/keywords clean) |
| WCAG Design Contrast (`contrast.py replica/design/tokens.json`) | **PASS** | **`32 pairs, 0 failing AA`** (`#5b21b6` Royal Violet palette) |
| Production Build (`tsc --noEmit` & `next build`) | **PASS** | **`0` TypeScript/lint errors**, `54 / 54` static & dynamic route targets compiled cleanly |
| Privacy & Terms Pages | **PASS** | Both [/privacy](file:///root/doc-scanner-replica/apps/web/src/app/privacy/page.tsx) (all sub-processors + essential cookie notice) and [/terms](file:///root/doc-scanner-replica/apps/web/src/app/terms/page.tsx) live in app & linked from footer |
| Cookie Consent Posture | **PASS** | Sets only one strictly essential HttpOnly session cookie (`reamvault_session`) on sign-in; **zero non-essential analytics/ad cookies** (no EU/UK tracking banner needed unless third-party analytics is added later) |
| Account Deletion | **PASS** | `DELETE /api/me` verified end-to-end (`backend_e2e.py`): deletes user rows, active sessions, and local uploaded blobs immediately |
| Brand Assets (Favicon, Titles, OG, Mobile) | **PASS** | Original stacked-vault SVG [icon.svg](file:///root/doc-scanner-replica/apps/web/src/app/icon.svg), [opengraph-image.tsx](file:///root/doc-scanner-replica/apps/web/src/app/opengraph-image.tsx) (`1200x630`), [layout.tsx](file:///root/doc-scanner-replica/apps/web/src/app/layout.tsx), [email.ts](file:///root/doc-scanner-replica/apps/web/src/server/email.ts), [app.json](file:///root/doc-scanner-replica/apps/mobile/app.json) (`ReamVault`) |
| Rebrand Sweep (`sweep.py --config replica/brand.json`) | **HOLD ON ROOT `.`** | `apps/`, `packages/`, `services/`, `e2e/`: **`exit 0` (`Clean`)**. **Root `.` exited `1` (`5 hits`)** strictly from retained local APK inputs (`CamScanner.apk`, `apks/CamScanner.apk`) and their ignore rules in `.gitignore:1`, `.vercelignore:1`, `.dockerignore:4`. |

### Preflight Gate Notice
- [x] e2e suite green: `23 passed / 23` + `11 / 11` backend suites + `4 / 4` worker unit tests
- [x] no open S1 or S2 bugs (`0` open; `14` fixed)
- [x] parity: all must-haves done (`56/56`), feature score `94.7`
- [ ] rebrand sweep on root `.` (`apps/`, `packages/`, `services/`, `e2e/` clean `exit 0`; remove local `CamScanner.apk` & `apks/` on a clean deploy branch/clone and verify `sweep.py .` returns `exit 0` before cutover; `.dockerignore` and `.vercelignore` already exclude them from builds)
- [x] store listing passes (`listing.py` `exit 0`, `0 errors, 0 warnings`)
- [x] production build passes (`54/54` targets)
- [x] privacy policy and terms live, every processor listed (`/privacy`, `/terms`)
- [x] account deletion works (`DELETE /api/me`)
- [x] favicon, titles, OG image, emails, app icon are ReamVault's

> **Blocking Actions Before Going Live:** (1) User **"Go"** approval, (2) register domain (`reamvault.com` / `reamvault.app`) and provision production secrets/DB/object storage/Resend account, (3) run deploy from a clean clone/branch without local `CamScanner.apk` / `apks/` reference files so `sweep.py .` exits `0`.

---

## 2. Production Services Setup (User Executes Account Steps)

> **Runtime Hosting Architecture Note:** [jobs.ts](file:///root/doc-scanner-replica/apps/web/src/server/jobs.ts) and [ocr/route.ts](file:///root/doc-scanner-replica/apps/web/src/app/api/ocr/route.ts) spawn `python3 services/worker/doc_processor.py` plus local `tesseract` (43 `.traineddata` packs) and `ghostscript`. Standard serverless functions (e.g. default Vercel Node lambdas) do **not** include `tesseract` or `gs` binaries. **Deploy via Docker container on Fly.io / Render / Railway** (recommended single host) containing Node/Deno + Python 3 (`Pillow`, `pytesseract`, `pyzbar`) + `tesseract-ocr` + `ghostscript`, **or** host only `apps/web` on Vercel after splitting `services/worker` into an HTTP worker service.

- [ ] **Separate Production Database:** Provision a dedicated production PostgreSQL / Supabase instance (never reuse dev SQLite or dev DB), enable automated daily backups / PITR, and run schema migrations in CI/deploy:
  ```bash
  export DATABASE_URL="postgres://..."
  ./scripts/migrate-postgres.sh
  ```
- [ ] **Object Storage:** Provision dedicated Cloudflare R2 or AWS S3 bucket (`STORAGE_BUCKET`) on a separate bucket/origin from app domain with bucket versioning enabled.
- [ ] **Environment Variables (exact names from [.env.example](file:///root/doc-scanner-replica/.env.example)):**
  - Generate fresh 32+ byte random production secrets (`openssl rand -hex 32`):
    `APP_URL=https://reamvault.com`, `SESSION_SECRET`, `TOKEN_ENCRYPTION_KEY`, `WORKER_WEBHOOK_SECRET`, `CRON_SECRET`
  - Storage & DB: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
  - Email: `RESEND_API_KEY`, `EMAIL_FROM=ReamVault <no-reply@reamvault.com>`
  - Optional BYOK AI: `OPENAI_API_KEY`, `GEMINI_API_KEY`, `DEEPL_API_KEY`
- **Stripe Billing:** `N/A — excluded by design` (all features run free without Stripe/subscriptions/trials; Privacy & Terms explicitly state `Payments: None`).
- [ ] **OAuth Provider Redirect URIs & Origins (only if enabling optional external OAuth):**
  *(Note: Auth & Drive starter routes return `501`/unconfigured until client IDs are set; callback token exchange endpoints require finishing before turning on in prod.)*
  - Google Auth (`GOOGLE_AUTH_CLIENT_ID` / `_SECRET`): `https://reamvault.com/api/auth/oauth/google/callback` (`openid email profile`)
  - Apple Sign In (`APPLE_AUTH_CLIENT_ID` / `_SECRET`): `https://reamvault.com/api/auth/oauth/apple/callback` (`name email`)
  - Google Drive (`GOOGLE_DRIVE_*`, scope `https://www.googleapis.com/auth/drive.file`): `https://reamvault.com/api/connectors/google_drive/callback` *(allow 2–4 weeks for Google OAuth verification)*
  - Dropbox (`DROPBOX_*`): `https://reamvault.com/api/connectors/dropbox/callback`
  - OneDrive (`ONEDRIVE_*`): `https://reamvault.com/api/connectors/onedrive/callback`
  - Box (`BOX_*`): `https://reamvault.com/api/connectors/box/callback`
  - Evernote (`EVERNOTE_*`): `https://reamvault.com/api/connectors/evernote/callback`
- [ ] **Scheduled Maintenance Cron:** Trigger `POST https://reamvault.com/api/internal/cron` hourly with header `Authorization: Bearer $CRON_SECRET` to revoke expired share links and purge expired tokens, sessions, and 24h ephemeral uploads.

---

## 3. Host & Domain DNS Configuration

Pick one canonical host (`https://reamvault.com`) and redirect `www.reamvault.com` -> `reamvault.com` (301/308), with automatic TLS certificates enabled.

### Web Hosting DNS Records (`Fly.io` / `Render` / `Vercel`)
| Record | Name / Host | Value | Notes |
| --- | --- | --- | --- |
| `A` | `@` | `<HOST_APEX_IPv4>` | Provided by host dashboard (e.g. `flyctl ips list` or Vercel Apex IP) |
| `AAAA` | `@` | `<HOST_APEX_IPv6>` | Optional IPv6 from Fly.io / Render dashboard |
| `CNAME` | `www` | `<HOST_TARGET>` | Host canonical CNAME (e.g. `reamvault.fly.dev` or `cname.vercel-dns.com`) -> redirect to apex |
| `TXT` | `@` or `_acme-challenge` | `<HOST_VERIFICATION_TOKEN>` | Host domain verification & TLS validation value if prompted |

### Transactional Email DNS Records (`Resend` — Prevents Spam Folder Delivery)
Verify `reamvault.com` in Resend Dashboard and copy exact generated keys:
| Record | Name / Host | Value | Purpose |
| --- | --- | --- | --- |
| `TXT` | `send` (or `@` per Resend) | `v=spf1 include:amazonses.com ~all` | Resend exact SPF record shown in domain verification |
| `TXT` / `CNAME` | `resend._domainkey` | `<RESEND_DKIM_PUBLIC_KEY>` | Cryptographic DKIM email signing |
| `MX` | `send` | `<RESEND_BOUNCE_MX>` | Return-path / bounce handling |
| `TXT` | `_dmarc` | `v=DMARC1; p=none; rua=mailto:postmaster@reamvault.com` | Start at `p=none`; tighten to `p=quarantine` after 7 days of clean DMARC reports |

- [ ] Canonical redirect (`www` -> apex) active and HTTPS lock verified cleanly

---

## 4. Monitoring, Analytics & Post-Deploy Smoke Checks

- [ ] **Error Tracking:** Connect Sentry (`@sentry/nextjs`) or host container structured log alerts on uncaught exceptions and `dead_letter_jobs` failures.
- [ ] **Uptime Checks & Alerts:** Configure external 1–5 min uptime probe on `GET https://reamvault.com/api/health` (verifying HTTP `200`, DB connectivity, and disk/storage write health) plus `GET https://reamvault.com/` -> alert directly to owner email/SMS on failure.
- [ ] **Privacy-Friendly Analytics (Zero Consent Banner):** Enable cookieless server metrics or Plausible/Umami (`cookieless mode`) so zero tracking cookies are added.
- [ ] **Live Core Flow Smoke Check (Web + Physical Phone):**
  - Desktop (`https://reamvault.com`): load `/`, run `/tools/protect-pdf` with password -> download `/Encrypt` PDF, sign up/log in, upload file, run OCR (`eng+spa`), delete test account via `/app/me`.
  - Phone (`iOS` / `Android` browser + mobile wrapper): open `/app/capture` -> grant hardware camera -> crop -> save PDF -> test `Email to Myself` arrival and inbox rendering.

---

## 5. Mobile App Release (`apps/mobile`, Expo React Native)

`apps/mobile` is configured under `ReamVault` (`slug: "reamvault"`, `package: "app.reamvault.suite"` in [app.json](file:///root/doc-scanner-replica/apps/mobile/app.json)) and contains clean-room UI routes backed by `@reamvault/shared`.
- **Before Store Submission:** Add `1024x1024` opaque iOS icon + Android adaptive icon PNGs into `apps/mobile/assets/`, verify native Camera2 / VisionCamera module builds if upgrading beyond WebView/expo camera, and configure `eas.json` with production API URL.
- **User Account Setup:** User signs in to paid Apple Developer Program (`$99/yr`) & Google Play Console (`$25` one-time).
- **Build & Internal Beta Commands (Expo EAS CLI):**
  ```bash
  cd apps/mobile
  eas login
  eas build --platform all --profile production
  eas submit --platform ios --latest        # -> TestFlight internal testing first
  eas submit --platform android --latest    # -> Play Internal Testing track first
  ```
- **Store Submission Metadata:** Paste verified metadata from [listing.json](file:///root/doc-scanner-replica/replica/launch/listing.json) (`0` lint errors/warnings) and demo reviewer credentials (`workspace@reamvault.local` / `demo-password-123`) from [launch-plan.md](file:///root/doc-scanner-replica/replica/launch/launch-plan.md).

---

## 6. First-Week Operations Watchlist
- Monitor `/api/health`, SQLite/Postgres connection pool, disk/S3 usage growth, and `dead_letter_jobs` queue depth daily.
- Watch Resend DMARC aggregate reports (`postmaster@reamvault.com`) before upgrading DMARC policy from `p=none` to `p=quarantine`.
- Audit auth/share-link rate limit logs (`429`) and confirm `POST /api/internal/cron` purges ephemeral 24h uploads cleanly.
- Review feedback from the first 10 manual outreach users in [launch-plan.md](file:///root/doc-scanner-replica/replica/launch/launch-plan.md).
