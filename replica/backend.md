# Backend Implementation & Security Checklist: DocScanner Suite

Implemented from [architecture.md](file:///root/doc-scanner-replica/replica/architecture.md) and [schema.sql](file:///root/doc-scanner-replica/replica/schema.sql), with all secrets kept strictly in environment variables (see [.env.example](file:///root/doc-scanner-replica/.env.example)).

## Auth

- **Email sign-up with verification:** `POST /api/auth/signup` + `POST /api/auth/verify` (scrypt salted password hashing + SHA-256 hashed 30-min verification tokens).
- **Password reset & Magic Link:** `POST /api/auth/reset-password` (revokes all prior sessions on completion) and `POST /api/auth/magic-link`.
- **OAuth starters (User's own developer apps):** `GET /api/auth/oauth/[provider]` supports Google (`openid email profile`) and Apple (`name email`) configured via `GOOGLE_AUTH_CLIENT_ID` / `APPLE_AUTH_CLIENT_ID` in `.env.local`.
- **HttpOnly sessions & Sign out everywhere:** HMAC-SHA256 signed `docscanner_session` HttpOnly `SameSite=Lax` cookies (`Secure` on HTTPS origins) backed by `user_sessions`; `POST /api/auth/logout` revokes the current session and `POST /api/auth/logout-all` revokes all sessions for the user.
- **Roles & canonical authorization:** `authorizeDocument(db, userId, docId, requiredRole)` and `authorizeFolder(db, userId, folderId, requiredRole)` in [auth.ts](file:///root/doc-scanner-replica/apps/web/src/server/auth.ts) enforce `owner`, `editor`, `commenter`, and `viewer` permissions across every read/write route.
- **Account deletion:** `DELETE /api/me` cascades database deletion across owned records and deletes stored files via `deleteUserUploadedFiles`.

## Database

- **Migrations:** PostgreSQL production schema in [schema.sql](file:///root/doc-scanner-replica/replica/schema.sql) applied via [migrate-postgres.sh](file:///root/doc-scanner-replica/scripts/migrate-postgres.sh); self-hosted/local runtime SQLite schema + auto-migration in [db.ts](file:///root/doc-scanner-replica/apps/web/src/server/db.ts).
- **Access rules & second-user isolation:** Postgres RLS enabled on all 16 tables in `schema.sql`, paired with `authorizeDocument` / `authorizeFolder` in API handlers. Verified in [backend_e2e.py](file:///root/doc-scanner-replica/apps/web/tests/backend_e2e.py): User B receives `403`/`404` and zero search/document rows for User A's private resources.
- **Seed data:** Fake demo seed (`workspace@docscanner.local` / `demo-password-123`) in `seedDatabaseIfEmpty` (no real individuals).
- **Backups:** Configure host automated daily point-in-time backups on Supabase/Postgres and Cloudflare R2 bucket versioning before production cutover.

## Payments

- **Explicitly Excluded:** Per user requirement, the clone includes **zero** paywalls, subscriptions, Stripe checkout/billing, usage quotas, or ads.

## Email & Jobs

- **Transactional Email (`email.ts`):** Sends via Resend REST API (`POST https://api.resend.com/emails`) using `RESEND_API_KEY` + `EMAIL_FROM` with clean-room templates (`verify_email`, `magic_link`, `password_reset`, `collaborator_invite`, `email_self`), falling back to `email_outbox` in dev when `RESEND_API_KEY` is unset.
- **Background Worker & Retries (`jobs.ts` + `services/worker/doc_processor.py`):** Runs real `docx`, `xlsx`, `compress_pdf`, `encrypt_pdf` (128-bit Ghostscript), `merge_pdf`, `slice_pdf`, and Tesseract OCR (`api/ocr`), with up to 3 retry attempts and `dead_letter_jobs` persistence on terminal failure.
- **Scheduled Maintenance (`POST /api/internal/cron`):** Protected by `Authorization: Bearer $CRON_SECRET`; expires elapsed `share_links`, clears expired `auth_tokens`/`user_sessions`, and purges anonymous ephemeral uploads >24h old. All timestamps stored in UTC ISO-8601 / `timestamptz`.

## Third-Party Integrations (Official APIs & Review Notes)

| Integration | Official API | Minimal OAuth Scope | Review Process & Rate Limits |
| --- | --- | --- | --- |
| Google Drive | Google Drive REST v3 | `https://www.googleapis.com/auth/drive.file` | Requires Google OAuth brand/scope verification before public launch (plan 2–4 weeks; `drive.file` avoids restricted full-drive security audit). 12,000 req/min/project default. |
| Dropbox | Dropbox API v2 | `files.content.write files.content.read` | App Console production review required beyond 500 linked users; standard per-user upload limits apply. |
| OneDrive | Microsoft Graph v1.0 | `Files.ReadWrite.AppFolder offline_access` | Microsoft Entra ID app registration + publisher verification; `AppFolder` confines access to app folder only. |
| Box | Box Content API v2 | `root_readwrite` | Box Developer Console OAuth2 app approval; 1,000 API calls/min/user. |
| Evernote | Evernote Cloud API | `basic` (note creation) | Requires developer consumer key activation by Evernote support for production keys. |
| Resend | Resend REST v1 | API key (`RESEND_API_KEY`) | Verify sending domain SPF/DKIM/DMARC records; default free/pro sending rate limits apply. |
| Optional BYOK AI | OpenAI / Gemini / DeepL | User-owned API keys | User configures own keys in `.env.local` for Ask AI, Solver AI, and layout translation. |

## Security Checklist

- [x] Secrets only in env vars; `.env*` (`!.env.example`) and `apps/web/data/` in `.gitignore`; zero `NEXT_PUBLIC_*` or server secret leaks in client code (verified by static scan).
- [x] Server-side Zod validation (`schemas.ts`) on auth, documents, folders, tags, share links, collaborators, comments, jobs, and sync endpoints.
- [x] Authorization checked on every read and write via `authorizeDocument` / `authorizeFolder`, verified with a two-user integration suite (`backend_e2e.py`).
- [x] Sliding-window rate limits on `signup`, `login`, `magic-link`, `reset-password`, `collaborators` invites, `email-self`, and `share-links` password verification.
- [x] Webhook HMAC-SHA256 signature verification (`x-worker-signature`) and `webhook_events` idempotency on `/api/internal/workers/complete`.
- [x] Upload size/MIME validation (`40 MB` Office / `100 MB` PDF/image cap), stored in isolated `LOCAL_UPLOAD_DIR` outside `public/` (S3/R2 separate bucket in prod), served with `X-Content-Type-Options: nosniff`.
- [x] No user passwords, tokens, or secrets logged or placed in API URLs.
- [ ] Dependency audit: run `npm audit` (or `deno audit` on host CI) in deployment environment (`npm` CLI is not installed in this container; dependencies installed cleanly via `deno install` with `zod@4.6.7`, `next@15.5.29`, `react@19.3.1`).
- [x] Privacy policy page created at [apps/web/src/app/privacy/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/privacy/page.tsx) listing every storage host, email, OAuth, and optional BYOK AI processor.
