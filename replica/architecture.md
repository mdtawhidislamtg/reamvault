# Architecture: DocScanner Suite (a clean-room rebuild of CamScanner's full scanner & PDF productivity features)

Built from [recon.md](file:///root/doc-scanner-replica/replica/recon.md) and [features.csv](file:///root/doc-scanner-replica/replica/features.csv) (`124` counted features, `30` screens `S01`–`S30`, `16` flows `F01`–`F16`). All features run **100% free, ad-free, watermark-free, and unlimited** on the user's own backend and storage, using official APIs and permissive/business-friendly open-source libraries.

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | Next.js (App Router) + TypeScript | Unified full-stack web dashboard (`S26`–`S30`) and shared REST/Server Action API for mobile and web |
| styling | Tailwind CSS (tokens from `/replica-design`) | Rapid utility styling driven directly by `replica-design` tokens |
| mobile | Expo (React Native Dev Client) + TypeScript + `expo-sqlite` | Android-first offline-capable app sharing TypeScript contracts/Drizzle models with web while allowing native CameraX, OpenCV, Skia, Biometrics, and PrintManager modules |
| computer vision & local OCR | OpenCV (Apache-2.0) + React Native Skia (MIT) + Google ML Kit / Tesseract (Apache-2.0) | Real-time on-device edge detection, perspective warp, filters, curve flatten, and fast offline OCR with zero license friction |
| database | PostgreSQL 16 (Supabase or self-hosted Postgres) | Single relational DB with ACID transactions, `tsvector`/`pg_trgm` full-text OCR search, JSONB layout blocks, and RLS |
| ORM | Drizzle ORM | Type-safe migrations and queries across both Postgres (backend) and SQLite (Android offline store) |
| auth | Supabase Auth (Email/Password + OAuth2) + optional Local-Only Mode | Managed JWT auth for cloud sync without locking offline local scanning behind mandatory login |
| payments | None (Excluded) | User requirement: zero subscriptions, paywalls, ads, or quotas |
| email | Resend (swap: self-hosted SMTP / Postmark) | Verified domain delivery for "Email to Myself", share-link notifications, and collaborator invites |
| jobs & document worker | Trigger.dev + containerized Python/Node Worker on Fly.io (or Docker) | Long-running PDF/Office conversions (`LibreOffice` MPL-2.0, `qpdf` Apache-2.0, `pypdf` BSD, `pdf-lib` MIT, `PDFium` Apache/BSD), `PaddleOCR` (Apache-2.0), and optional BYOK AI endpoints without serverless timeouts |
| files | Cloudflare R2 or Supabase Storage (S3-compatible) | Direct presigned PUT/GET object storage for multi-MB scans, PDFs, signatures, and conversion outputs |
| cloud connectors | Official OAuth2 REST APIs (Google Drive, Dropbox, OneDrive, Box, Evernote) | User-owned OAuth app credentials for manual export and auto-upload sync |
| hosting | Vercel (Next.js Web/API) + Fly.io (Document Worker) | Low zero-user cost, managed TLS, clean horizontal scaling |

> **Permissive Library Policy:** Every core imaging/PDF dependency avoids AGPL/closed SDKs (`OpenCV` Apache-2.0, `qpdf` Apache-2.0, `pdf-lib` MIT, `pypdf` BSD-3, `pdf2image`/`PDFium` Apache/BSD, `PaddleOCR`/`Tesseract` Apache-2.0, `LibreOffice` MPL-2.0). AI enhancements beyond classical CV (handwriting erasure, tamper risk, Ask/Solver AI, layout translation) run via self-hosted Apache-2.0 models or the user's own official API keys (`OPENAI_API_KEY` / `GEMINI_API_KEY` / `DEEPL_API_KEY`).

## Schema

Tables: `16` (see [schema.sql](file:///root/doc-scanner-replica/replica/schema.sql)). Access rules: **Postgres Row Level Security (RLS)** on every table **plus** one explicit authorization check per query in the server data layer (handles nested shared folders, `share_links` tokens, and `editor`/`commenter`/`viewer` role enforcement).

Key database-level hard constraints in [schema.sql](file:///root/doc-scanner-replica/replica/schema.sql):
- **Atomic page reorder without slot collisions:** `pages` enforces `unique (document_id, page_index) deferrable initially deferred`, allowing drag-and-drop reordering in one SQL transaction without transient unique key failures.
- **Idempotent offline replay:** `sync_operations` enforces `unique (user_id, device_id, client_op_id)` and `conversion_jobs` enforces partial `unique (user_id, idempotency_key)` so mobile/worker retries never duplicate edits or jobs.
- **Polymorphic collaboration integrity:** `shared_members` uses `chk_shared_members_target` so every row targets exactly one `document_id` or `folder_id` (plus unique partial indexes preventing duplicate active invites per email).
- **Case-insensitive folder/tag uniqueness:** `uq_folders_active_sibling_name` and `uq_tags_user_name_lower` prevent duplicate sibling folder names or case-variant tags (`Tax` vs `tax`).
- **Non-destructive signature snapshots:** `page_signatures` stores both `signature_template_id on delete set null` and `snapshot_image_key` so deleting a saved signature template never breaks previously signed documents.

## API

One route group per recon flow (`F01`–`F16`) plus foundational auth/storage/sync/MCP endpoints. All authenticated routes validate bearer JWT (`Supabase Auth`) and resolve `user_id` via server data-layer checks.

### Foundation: Auth, Presigned Storage & Profile (`S01`, `S02`, `S08`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `POST /api/auth/session` | Exchange or validate auth session and upsert user profile row | authenticated user | `{ email, display_name }` | `{ user, preferences }` | F01, F11 |
| `GET /api/me` | Fetch user profile, storage usage, and preferences | authenticated user | — | `{ user, storage_used_bytes, preferences }` | S08 |
| `PATCH /api/me/preferences` | Update scan/filter/PDF/sync defaults, `default_email_self`, App Lock flag | authenticated user | `{ preferences?, default_email_self?, app_lock_enabled?, app_lock_pin_hash? }` | `{ user }` | F13 |
| `POST /api/storage/presign-upload` | Issue S3/R2 presigned PUT URL for raw/cropped/enhanced images, signatures, or PDFs | authenticated or anon web tool | `{ kind, filename, content_type, size_bytes, sha256 }` | `{ object_key, upload_url, expires_in }` | F01–F14 |
| `POST /api/storage/presign-download` | Issue time-limited signed GET URL after verifying owner/shared/link access | authorized viewer | `{ object_key, document_id?, share_token? }` | `{ download_url, expires_in }` | F01–F14 |

### F01 & F02 — Single & Batch Scan, Crop, Enhance & PDF Export (`S03`, `S10`, `S13`–`S17`, `S22`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `POST /api/documents` | Create a document shell (scan, imported PDF, ID composite, collage) | authenticated user | `{ title, folder_id?, doc_type, source_format, source_file_key?, pdf_settings? }` | `{ document }` | F01, F02 |
| `GET /api/documents` | List active documents (paginated, filter by `folder_id`, `doc_type`, `sort`) | authenticated user | query `{ folder_id?, limit, cursor, sort }` | `{ items[], next_cursor }` | F01, F10 |
| `GET /api/documents/:id` | Fetch document metadata, ordered `pages`, `tags`, `ocr_results` summary | owner or shared member | path `id` | `{ document, pages[], tags[] }` | F01, F02 |
| `PATCH /api/documents/:id` | Rename, move folder, update `pdf_settings`, optimistic lock `version` check | owner or editor | `{ title?, folder_id?, pdf_settings?, expected_version }` | `{ document }` or `409 Conflict` | F01, F02 |
| `POST /api/documents/:id/pages` | Append one or a batch of scanned/imported pages | owner or editor | `{ pages: [{ raw_image_key, cropped_image_key?, enhanced_image_key?, crop_quad, rotation_deg, filter_mode, filter_params, width_px, height_px, size_bytes }] }` | `{ pages[], document }` | F01, F02 |
| `PATCH /api/pages/:pageId` | Update crop quad, rotation, filter preset/sliders, AI flags, or retake replacement | owner or editor | `{ crop_quad?, rotation_deg?, filter_mode?, filter_params?, ai_enhancements?, retake_parent_page_id?, enhanced_image_key? }` | `{ page }` | F01, F02 |
| `POST /api/documents/:id/pages/reorder` | Atomically reorder pages (deferred unique index transaction) | owner or editor | `{ ordered_page_ids: uuid[], expected_version }` | `{ pages[], version }` | F02 |
| `POST /api/documents/:id/pages/batch-edit` | Bulk rotate or apply filter across selected pages | owner or editor | `{ page_ids[], rotation_deg?, filter_mode?, filter_params? }` | `{ pages[] }` | F02 |
| `DELETE /api/pages/:pageId` | Delete a page and compact subsequent `page_index` values | owner or editor | path `pageId` | `{ document }` | F02 |
| `POST /api/documents/:id/export-pdf` | Generate watermark-free HD PDF (applying `pdf_settings`, page numbers, overlays, compression, optional password) | owner, editor, or download-allowed viewer | `{ page_ids?, compress_preset?, password?, include_annotations? }` | `{ job_id, download_url? }` | F01, F02, F09 |

### F03 & F04 — ID Card/Passport A4, Book Split & Collage/Long Image (`S11`, `S12`, `S21`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `POST /api/compose/id-sheet` | Compose front/back ID/Passport/Bank Card crops onto A4 sheet with optional anti-theft watermark | authenticated user | `{ template_id, front_image_key, back_image_key?, folder_id?, watermark? }` | `{ document, pages[] }` | F03 |
| `POST /api/compose/collage` | Stitch 2+ document pages onto A4 template or continuous vertical Long Image | authenticated user | `{ page_ids[], layout_mode, spacing_px, page_size }` | `{ object_key, document? }` | F03 |
| `POST /api/pages/:pageId/book-split` | Split landscape A/B spread into 2 pages with spine dewarp (server fallback if not done on-device) | owner or editor | `{ split_line_x_norm, dewarp: true }` | `{ pages[2] }` | F04 |

### F05 & F15 — OCR, Translation, Structured Extraction & AI Tools (`S18`, `S25`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `PUT /api/pages/:pageId/ocr` | Save client-computed local OCR result or enqueue cloud/PaddleOCR extraction | owner or editor | `{ engine, languages[], raw_text?, layout_blocks?, roi_norm? }` | `{ ocr_result }` | F05 |
| `POST /api/pages/:pageId/ocr/translate` | Translate OCR blocks (preserving layout coordinates when image output requested) | owner or editor | `{ target_lang, source_lang?, preserve_layout }` | `{ translated_text, output_image_key? }` | F05 |
| `POST /api/ai/jobs` | Enqueue `test_erase`, `photo_restore`, `formula_extract`, `receipt_extract`, `tamper_check`, `ai_detect`, `pdf_watermark_remove` | authenticated user | `{ job_type, input_refs, options, idempotency_key? }` | `{ job }` | F15 |
| `POST /api/ai/ask` | Grounded Q&A or step-by-step solver on selected document OCR text / page images via BYOK LLM | authenticated user | `{ document_id?, page_ids[], prompt, mode: 'ask'|'solver' }` | `{ answer_markdown, citations[] }` | F15 |

### F06 & F07 — Signatures, Stamps, Markup & Watermarks (`S19`, `S20`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `GET /api/signatures` | List user's unlimited saved signature & stamp templates | authenticated user | query `kind?` | `{ templates[] }` | F06 |
| `POST /api/signatures` | Save drawn, camera-scanned, or imported PNG signature/stamp template | authenticated user | `{ name, kind, image_key, source_type, default_color, stroke_width }` | `{ template }` | F06 |
| `DELETE /api/signatures/:id` | Delete saved template (existing placed `page_signatures` retain snapshot) | owner | path `id` | `{ deleted: true }` | F06 |
| `POST /api/pages/:pageId/signatures` | Place signature/stamp on one page or bulk `Apply to All Pages` | owner or editor | `{ signature_template_id, x_norm, y_norm, width_norm, height_norm, rotation_deg, apply_to_all_pages }` | `{ placed[] }` | F06 |
| `PUT /api/pages/:pageId/annotations` | Upsert non-destructive annotation layer (brush, highlight, redact, text_box, note, watermark, anti_theft) | owner or editor | `{ layers: [{ id?, layer_type, payload, z_index }] }` | `{ layers[] }` | F07 |
| `DELETE /api/annotations/:layerId` | Remove an annotation or regular watermark layer | owner or editor | path `layerId` | `{ deleted: true }` | F07 |

### F08 & F14 — PDF Tools, Office Conversions & Web Online Tools (`S07`, `S23`, `S26`, `S30`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `POST /api/jobs/convert` | Enqueue Merge, Split, Extract, Compress, Rotate/Delete PDF pages, or PDF <-> Word/Excel/PPT/JPG/TXT/MD, or Office upgrade | authenticated user (or anon web tool for stateless PDF ops) | `{ job_type, input_refs, options, document_id?, idempotency_key? }` | `{ job }` | F08, F14 |
| `GET /api/jobs/:jobId` | Poll job status, progress, structured result, and signed output download URL | job owner or matching anon session | path `jobId` | `{ job, download_url? }` | F08, F14, F15 |
| `GET /api/jobs` | List `Document Conversion Results` history | authenticated user | query `{ limit, cursor, job_type? }` | `{ items[], next_cursor }` | F08 |

### F09, F12 & F16 — Share Links, Collaboration, Comments, Cloud Connectors & Email Output (`S06`, `S24`, `S29`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `POST /api/documents/:id/share-links` | Create public/password-protected/expiring share link | owner | `{ access_role, password?, expires_at?, download_allowed }` | `{ share_link, share_url }` | F09 |
| `DELETE /api/share-links/:id` | Revoke share link immediately | owner | path `id` | `{ revoked: true }` | F09 |
| `POST /api/s/:token/verify` | Verify share link password (rate-limited) and return read-only/comment session | public recipient | `{ password? }` | `{ document, pages[], role, signed_urls }` | F09 |
| `POST /api/collaborators` | Invite collaborator by email as `viewer`, `commenter`, or `editor` on doc/folder | owner | `{ resource_type, resource_id, invited_email, role }` | `{ member }` | F12 |
| `PATCH /api/collaborators/:id` | Accept invite, change role, or revoke access | owner or invitee | `{ role?, status? }` | `{ member }` | F12 |
| `GET /api/shared-with-me` | List accepted shared folders and documents | authenticated user | — | `{ folders[], documents[] }` | F12 |
| `POST /api/documents/:id/comments` | Add document or page-anchored comment | owner, editor, or commenter | `{ page_id?, body, anchor_xy? }` | `{ comment }` | F12 |
| `POST /api/documents/:id/email-self` | Email PDF/JPG attachment (or secure link if >15 MB) to user's bound email via Resend | owner | `{ format: 'pdf'|'jpg', to_email? }` | `{ sent: true, mode }` | F16 |
| `GET /api/connectors/:provider/auth-url` | Start official OAuth2 flow for Google Drive / Dropbox / OneDrive / Box / Evernote | authenticated user | path `provider` | `{ auth_url }` | F11 |
| `POST /api/connectors/:provider/upload` | Manually push document to linked cloud drive or update auto-upload folder/tag rules | authenticated user | `{ document_id?, auto_upload_enabled?, target_folder_path?, filter_tag_ids? }` | `{ connector, status }` | F11 |

### F10 & F11 — Folders, Tags, Search, Recycle Bin, Sync & Agent CLI/MCP (`S04`, `S05`, `S09`, `S28`)

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `GET /api/folders` & `POST /api/folders` | List folder tree or create folder/sub-folder | authenticated user | `{ name, parent_id?, is_locked? }` | `{ folders[] }` / `{ folder }` | F10 |
| `PATCH /api/folders/:id` & `DELETE /api/folders/:id` | Rename, move, lock, or soft-delete folder tree to Recycle Bin | owner | `{ name?, parent_id?, is_locked?, lock_pin_hash? }` | `{ folder }` | F10 |
| `GET /api/tags`, `POST /api/tags`, `PUT /api/documents/:id/tags` | CRUD tags and attach/detach tags on documents | authenticated user | `{ name, color_hex }` / `{ tag_ids[] }` | `{ tags[] }` | F10 |
| `GET /api/search` | Combined search across `documents.title`, `tags`, `doc_type`, date range, and `ocr_results.search_vector` | authenticated user | query `{ q?, tag_ids?, doc_type?, from?, to?, include_ocr? }` | `{ items[], snippets }` | F10 |
| `GET /api/trash`, `POST /api/trash/restore`, `DELETE /api/trash` | List Trash, restore folders/docs to original paths, or permanently purge (with S3 cleanup) | authenticated user | `{ folder_ids[], document_ids[] }` | `{ restored/purged }` | F10 |
| `POST /api/sync/push` & `GET /api/sync/pull` | Idempotent offline batch delta replay (`client_op_id`, `base_version`) and incremental pull since cursor | authenticated user | `{ device_id, operations[] }` / `{ since_ts }` | `{ applied[], conflicts[], changes[] }` | F11 |
| `POST /api/mcp` & `/api/v1/*` | Optional clean-room OAuth MCP/REST surface mirroring capability automation on own backend | authorized user token | JSON-RPC MCP tool call | `{ result }` | F11 |

### Webhooks & Background Jobs

- **Webhooks in:**
  - `GET /api/connectors/:provider/callback` — OAuth2 redirect handler for Google Drive, Dropbox, OneDrive, Box, and Evernote (verifies `state` CSRF token, encrypts refresh tokens into `cloud_connectors`).
  - `POST /api/internal/workers/complete` — HMAC-SHA256 signed callback from Fly/Trigger.dev worker updating `conversion_jobs` / `ocr_results` and firing Realtime notifications.
- **Webhooks out:**
  - User-configurable outbound webhook (optional internal automation setting) emitting signed JSON events (`document.synced`, `ocr.completed`, `conversion.completed`) with retry backoff.
- **Jobs:**
  - `ocr-index-worker` (event-driven on page create/filter change; extracts text/layout JSON and updates `ocr_results.search_vector`).
  - `document-conversion-worker` (event-driven via Trigger.dev/Fly; runs `LibreOffice`, `qpdf`, `pypdf`, `pdf-lib`, `PaddleOCR`, `OpenCV`, or user BYOK AI calls).
  - `cloud-connector-auto-upload` (event-driven on `document.synced` + hourly retry; pushes matching docs to connected third-party drives).
  - `ephemeral-cleanup-cron` (every 30m; deletes anonymous `S30` web tool temp files older than 24h and flags expired `share_links`).
  - `storage-reconciliation-cron` (daily 03:00 UTC; reconciles `users.storage_used_bytes` and removes orphaned S3/R2 blobs).

## The parts that bite

- **time zones & daylight saving:** All Postgres timestamps are `timestamptz` stored in UTC; share link `expires_at` comparisons run strictly in UTC on the server, while naming templates (`Scan_{YYYY-MM-DD}`) and Timestamp Camera watermarks format using the client's current IANA timezone.
- **idempotency:** Mobile offline sync retries are deduplicated by `unique (user_id, device_id, client_op_id)` on `sync_operations`; long conversion/AI jobs accept `Idempotency-Key` (`uq_conversion_jobs_idempotency`); S3 uploads use deterministic content-addressed keys for raw scans.
- **races:** Simultaneous drag-and-drop page reordering uses a single transaction with `uq_pages_doc_index deferrable initially deferred`. Concurrent Android + Web edits on the same document check `expected_version` (`409 Conflict`) and store a `sync_operations.state = 'conflict'` record so users can keep both or pick a winner without silent data loss.
- **rate limits:** Public `POST /api/s/:token/verify` password checks and anonymous `S30` web PDF tools are rate-limited per IP/token (e.g., 10 password attempts / 15 min) to prevent brute-force and abuse, while authenticated workspace users face zero feature/page quotas.
- **file size limits:** Mobile/web clients upload raw images and large PDFs directly to S3/R2 via presigned URLs (never hitting Next.js serverless payload limits). Office conversions enforce a 40 MB input guard; PDFs >100 MB stream page thumbnails lazily and warn on full-doc `.docx` conversion; Android camera batches spool JPEG/WebP intermediates to disk cache instead of keeping uncompressed bitmaps in RAM.
- **search:** Server combines `ocr_results.search_vector` GIN full-text search with `documents.title` `pg_trgm` fuzzy matching and `document_tags` filters; Android mirrors metadata and `ocr_results.raw_text` inside local SQLite `FTS5` so full-text search stays instant offline.
- **realtime:** Signed-in Web Dashboard (`S28`/`S29`) subscribes to Supabase Realtime / SSE channels scoped by `user_id` and `document_id` so scans taken on Android appear on desktop within seconds and conversion job progress updates live.
- **offline:** Android is strictly **offline-first** (`expo-sqlite` + encrypted local files + `sync_operations` outbox). Camera scanning, edge detection, perspective crop, filters, local ML Kit/Tesseract OCR, PDF generation, markup, signatures, and App Lock work with zero connectivity and sync automatically later (respecting `wifi_only_sync`).
- **email deliverability:** Transactional emails (`Resend` with SPF/DKIM/DMARC) verify sender domain; "Email to Myself" attaches files up to 15 MB and automatically falls back to sending an expiring encrypted `share_links` URL for larger PDFs.
- **multi-tenancy / collaboration:** Access checks evaluate ownership (`user_id`), direct `shared_members` rows (`document_id` or `folder_id`), and inherited parent folder shares in the server data layer + RLS policies, strictly gating `viewer`, `commenter`, and `editor` capabilities.
- **GDPR / deletion & privacy:** Hard-deleting a document or account cascades DB records (`on delete cascade`), enqueues asynchronous S3/R2 object deletion across all raw/cropped/enhanced/output keys, revokes third-party OAuth tokens in `cloud_connectors`, and auto-purges anonymous `S30` web uploads after 24 hours.

## Build order

Maps the 4 `replica-architect` phases across 6 shippable milestones (`M1`–`M6`) covering every screen (`S01`–`S30`), table, and route:

1. **Vertical slice (M1 — Core Android Scanner + Watermark-Free PDF):**
   - **Screens:** `S02`, `S03`, `S10`, `S13`, `S14`, `S15`, `S16`, `S17`, `S22`, `S24`
   - **Tables:** `users`, `documents`, `pages`
   - **Routes:** `POST /api/auth/session`, `POST /api/storage/presign-upload`, `POST /api/storage/presign-download`, `POST /api/documents`, `GET /api/documents/:id`, `POST /api/documents/:id/pages`, `PATCH /api/pages/:pageId`, `POST /api/documents/:id/export-pdf`
   - **Outcome:** Single & batch scan -> OpenCV auto-edge & 4-corner perspective warp -> core filters (`Original`, `Lighten`, `Magic Color`, `Grayscale`, `B&W`, `Remove Shadow`) -> watermark-free full-HD PDF export & OS share.

2. **Must-haves (M2 Library/OCR/Security + Core M4 Web/Sync + Core M5 PDF Tools):**
   - **M2 (Organization, Offline OCR, Search, App Lock, PDF Password):**
     - **Screens:** `S01`, `S04`, `S05`, `S08`, `S09`, `S18`
     - **Tables:** `folders`, `tags`, `document_tags`, `ocr_results`
     - **Routes:** `/api/folders*`, `/api/tags*`, `/api/documents/:id/tags`, `/api/search`, `/api/trash*`, `PUT /api/pages/:pageId/ocr`, `/api/me*`
   - **M4-Core (Offline Sync Queue, Share Links, Web Dashboard):**
     - **Screens:** `S26`, `S27`, `S28`, `S30`
     - **Tables:** `sync_operations`, `share_links`
     - **Routes:** `POST /api/sync/push`, `GET /api/sync/pull`, `/api/documents/:id/share-links`, `POST /api/s/:token/verify`
   - **M5-Core (Essential PDF Tools & Conversions):**
     - **Screens:** `S07`, `S23`
     - **Tables:** `conversion_jobs`
     - **Routes:** `POST /api/jobs/convert` (`merge_pdf`, `split_pdf`, `extract_pdf`, `compress_pdf`, `pdf_protect`, `pdf_to_jpg`, `pdf_to_word`, `img_to_word`, `office_to_pdf`), `GET /api/jobs*`

3. **Should-haves & Could-haves (M3 Signatures/Special Capture + M4 Collaboration + M5/M6 Full Suite):**
   - **M3 (E-Sign, Annotations, ID/Book/Collage):**
     - **Screens:** `S11`, `S12`, `S19`, `S20`, `S21`
     - **Tables:** `signature_templates`, `page_signatures`, `annotation_layers`
     - **Routes:** `/api/signatures*`, `/api/pages/:pageId/signatures`, `/api/pages/:pageId/annotations`, `/api/compose/id-sheet`, `/api/compose/collage`, `/api/pages/:pageId/book-split`
   - **M4-Full (Team Collaboration, Comments, Web Editor, Cloud Drive Connectors):**
     - **Screens:** `S06`, `S29`
     - **Tables:** `shared_members`, `page_comments`, `cloud_connectors`
     - **Routes:** `/api/collaborators*`, `/api/shared-with-me`, `/api/documents/:id/comments`, `/api/connectors/*`, `/api/documents/:id/email-self`
   - **M5-Full & M6 (Remaining Office Conversions, AI Tools, Specialized Camera Modes, MCP/CLI):**
     - **Screens:** `S25` + remaining `S10` modes (`PPT`, `Question`, `Timestamp`, `QR`, `Mega Scan`, `Scrollshot`, `Measure`, `CountCam`, `Greeting Card`)
     - **Routes:** `/api/pages/:pageId/ocr/translate`, `/api/ai/jobs`, `/api/ai/ask`, `/api/mcp`, remaining `conversion_jobs` (`pdf_to_excel`, `pdf_to_ppt`, `img_to_excel`, `img_to_ppt`, `office_upgrade`, `pdf_watermark_*`, `test_erase`, `photo_restore`, `formula_extract`, `receipt_extract`, `tamper_check`, `ai_detect`)

4. **Fixes from `/replica-entrepreneur`:**
   - Reserved iteration after `/replica-entrepreneur` runs to inspect real user complaints against CamScanner and deliver targeted UX upgrades (e.g., faster export, cleaner conflict resolution, streamlined PDF tools).
