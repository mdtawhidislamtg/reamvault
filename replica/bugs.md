# Bug Report Log: DocScanner Suite

Target clone: local `DocScanner Suite` (`http://127.0.0.1:3106`, initial build `fa0eaa4`).
All bugs below were directly reproduced in headless Chromium 145 (`@playwright/test@1.65.1`) + `@axe-core/playwright@4.14.1` and/or backend E2E integration checks.

---

### BUG-001: Direct deep-link to password-protected document sub-screens bypasses password gate

- Severity: S1
- Flow / case: F13 / F13-E1 (also affects F05, F06, F07, F09)
- Screen: S17, S18, S19, S20, S22, S24, S29 (`/app/docs/[id]/pdf`, `/ocr`, `/sign`, `/markup`, `/pages/[pageId]`, `/app/share/[id]`, `/dashboard/docs/[id]`)
- Build: fa0eaa4  Browser / device: Chromium (1280x840)

Steps
1. Navigate directly to `/app/docs/doc-id-03/pdf` (where `doc-id-03` has `is_password_protected: true`).
2. Observe whether an access password prompt is shown.

Expected: The sub-route should gate access with a password prompt (matching `/app/docs/[id]`) before rendering document pages or permitting PDF export/OCR/sharing.
Actual: `ProtectedHeading= false ExposedDownloadBtn= true` — the PDF preview page, embedded page image, and `Download PDF` button render immediately without prompting for `demo-password`.
Evidence: `replica/bugs/BUG-008-protected-bypass.png`, `repro_sec` test output; failing test `F13-H1 & F13-E1 App Lock PIN, Private Folder PIN, and password-protected doc direct deep link guard`.
Suspected cause: Only `apps/web/src/app/app/docs/[id]/page.tsx` implements the `is_password_protected` unlock check; sibling sub-routes and `/app/share/[id]` & `/dashboard/docs/[id]` do not guard protected documents.
Status: fixed in 38ecabe

---

### BUG-002: Share Links created in UI fail across separate browser sessions ("Share link unavailable")

- Severity: S1
- Flow / case: F09 / F09-E2
- Screen: S24 (`/app/share/[id]`) & `/s/[token]`
- Build: fa0eaa4  Browser / device: Chromium (two separate `BrowserContext`s)

Steps
1. In Context A, open `/app/share/doc-contract-01`, enter `sharepass2026`, and click `Generate Share Link`.
2. Copy the generated `/s/<token>` URL and open it in Context B (fresh incognito context with empty `localStorage`).

Expected: Context B resolves the share link from the backend (`/api/s/[token]/verify`), prompts for the password, and displays the shared document when unlocked.
Actual: Context B renders `Share link unavailable` (`This document link has expired or was revoked by its owner`).
Evidence: `replica/bugs/BUG-009-share-incognito.png`; failing test `F09-H1, F09-E1, F09-E2, F09-N1 encrypted PDF, mismatched password, share link cross-browser & wrong password`.
Suspected cause: `apps/web/src/app/app/share/[id]/page.tsx` only calls `store.createShareLink(...)` in client `localStorage` without calling `POST /api/documents/[id]/share-links` (after seeding or creating server records), and `apps/web/src/app/s/[token]/page.tsx` only reads `snapshot.shareLinks` from `localStorage` instead of falling back to `POST /api/s/[token]/verify`.
Status: fixed in 38ecabe

---

### BUG-003: Simulated offline state resets on navigation across routes

- Severity: S2
- Flow / case: F05 / F05-E1 and F11 / F11-H1
- Screen: S03 (`/app`), S10 (`/app/capture`), S18 (`/app/docs/[id]/ocr`)
- Build: fa0eaa4  Browser / device: Chromium (1280x840)

Steps
1. Open `/app` and click `Simulate Offline`.
2. Navigate to `/app/docs/doc-contract-01/ocr` or `/app/capture` -> crop -> enhance -> `/app/docs/[id]`.
3. Inspect `Cloud Precise` button state or sidebar `Go Online` / `Offline` badge.

Expected: Offline state persists across route navigations in `localStorage` (alongside real `navigator.onLine`), keeping `Cloud Precise` disabled on `/ocr` and showing `Go Online` + `Offline` consistently.
Actual: `StoreProvider` initializes `useState(false)` on mount and loses the `offline` flag whenever a route transition remounts or reloads, causing `Cloud Precise` to be enabled (`Expected: disabled, Received: enabled`) and `Go Online` button to disappear (`Timeout waiting for Go Online`).
Evidence: Failing tests `F05-E1 offline mode disables Cloud Precise OCR...` and `F11-H1 & F11-E1 offline scan queues sync...`.
Suspected cause: `apps/web/src/components/app/store-provider.tsx` persists `snapshot` in `localStorage` under `docscanner_workspace_v1`, but keeps `offline` only in volatile React component state without persisting `docscanner_offline_v1`.
Status: fixed in 38ecabe

---

### BUG-004: Anonymous page loads emit HTTP 401 console error from eager `/api/me` hydration

- Severity: S2
- Flow / case: F01–F16 (all local-first unauthenticated routes)
- Screen: All screens wrapped in `StoreProvider`
- Build: fa0eaa4  Browser / device: Chromium

Steps
1. Open an unauthenticated browser context and navigate to any page (`/app/capture/id`, `/app/capture/book`, `/app/docs/doc-contract-01/ocr`, `/app/docs/doc-contract-01/sign`).
2. Attach a `page.on('console')` error listener.

Expected: Local-first anonymous usage produces zero console errors.
Actual: Browser logs `console.error: Failed to load resource: the server responded with a status of 401 (Unauthorized)` because `StoreProvider` unconditionally fetches `GET /api/me` on mount even when no session cookie exists.
Evidence: Failures in `F03-H1`, `F04-H1`, `F05-H1`, `F06-H1`, `F07-H1`.
Suspected cause: `apps/web/src/components/app/store-provider.tsx:47` calls `/api/me` which intentionally returns `401` for unauthenticated API callers instead of querying a silent session-check endpoint (e.g. `GET /api/auth/session` returning `200 { authenticated: false, user: null }`).
Status: fixed in 38ecabe

---

### BUG-005: `Dropzone` triggers critical missing-label and serious nested-interactive Axe violations

- Severity: S2
- Flow / case: F01-E1, F14-H1
- Screen: S13 (`/app/import`), S28 (`/dashboard`), S30 (`/tools/[slug]`), `/design`
- Build: fa0eaa4  Browser / device: Chromium

Steps
1. Visit `/tools/protect-pdf`, `/app/import`, or `/dashboard`.
2. Run `@axe-core/playwright` (`AxeBuilder.analyze()`).

Expected: Zero Axe violations.
Actual: Axe reports `critical` (`label` — `.sr-only` `<input type="file">` lacks accessible label) and `serious` (`nested-interactive` — outer `<div role="button">` wraps `<Button>` triggers `Browse Device` and `Import from Cloud`).
Evidence: Failing tests `F14-H1 & F14-E1 Web online PDF tool workspace...` and `task-619` audit JSON.
Suspected cause: `apps/web/src/components/ui/dropzone.tsx` lines 44 and 77–113.
Status: fixed in 38ecabe

---

### BUG-006: `DocumentCard` password-protected icon span uses prohibited ARIA attribute

- Severity: S2
- Flow / case: F01-H1, F10-H1
- Screen: S03 (`/app`), S04 (`/app/files`), `/design`
- Build: fa0eaa4  Browser / device: Chromium (390x844 & 1280x840)

Steps
1. Open `/app` or `/app/files` showing `doc-id-03` (locked icon badge).
2. Run `@axe-core/playwright` (`AxeBuilder.analyze()`).

Expected: Zero `aria-prohibited-attr` violations.
Actual: Axe reports `serious` `aria-prohibited-attr` on `.bottom-1`: `<span aria-label="Password protected">` is a generic element with no ARIA role supporting `aria-label`.
Evidence: Failing tests `F01-H1 & F01-E4...` and `F10-H1...`, `task-619` audit JSON.
Suspected cause: `apps/web/src/components/ui/document-card.tsx:84`.
Status: fixed in 38ecabe

---

### BUG-007: Mobile 390px horizontal overflow on `/dashboard` and `/design` (plus missing `<h1>` on `/dashboard`)

- Severity: S2
- Flow / case: Cross-viewport responsive audit & F11
- Screen: S28 (`/dashboard`) and `/design`
- Build: fa0eaa4  Browser / device: Chromium (`390x844`)

Steps
1. Set viewport to `390x844`.
2. Open `/dashboard` and measure `document.documentElement.scrollWidth` vs `clientWidth`, and run Axe.
3. Open `/design` and measure `scrollWidth` vs `clientWidth`.

Expected: Content wraps cleanly within `390px` (`scrollWidth <= 390`) and `/dashboard` exposes an accessible `<h1>`.
Actual: `/dashboard @390px` overflows at `scrollWidth=651 > clientWidth=390` (non-wrapping header row pushes `Online PDF Tools` & `Mobile App View` buttons and cards horizontally past the viewport) and Axe flags `page-has-heading-one`. `/design @390px` overflows at `scrollWidth=538 > clientWidth=390`.
Evidence: `replica/bugs/BUG-007-dashboard-mobile.png`, `task-619` output, failing `Cross-viewport layout responsiveness audit`.
Suspected cause: `apps/web/src/app/dashboard/page.tsx:128` (`h-header` single-row flex without wrap/responsive stacking and no `<h1>`) and non-shrinking horizontal containers in `apps/web/src/app/design/page.tsx`.
Status: fixed in 38ecabe

---

### BUG-008: Landmark, scrollable-region keyboard access, and heading-order violations on viewer & camera screens

- Severity: S3
- Flow / case: F01, F02, F09, F12
- Screen: S10 (`/app/capture`), S22 (`/app/docs/[id]/pdf`), S29 (`/dashboard/docs/[id]`), `EmptyState` across `/app/import` & `/app/docs/[id]`
- Build: fa0eaa4  Browser / device: Chromium

Steps
1. Open `/app/capture`, `/app/docs/doc-contract-01/pdf`, `/dashboard/docs/doc-contract-01`, and `/app/docs/nonexistent-id-999`.
2. Run `@axe-core/playwright`.

Expected: Zero Axe violations.
Actual:
- `/app/capture`: `landmark-one-main` and `region` (`<main>` missing around viewfinder).
- `/app/docs/doc-contract-01/pdf`: `scrollable-region-focusable` (`overflow-y-auto` preview container lacks `tabIndex={0}` / `role="region"` / `aria-label`).
- `/dashboard/docs/doc-contract-01`: `landmark-one-main`, `landmark-unique` (two `<aside>` landmarks without unique `aria-label`), `region` (`<section>` outside `<main>`).
- `EmptyState` (`feedback.tsx:127`): `heading-order` (`<h3>` rendered directly after `<h1>`).
Evidence: Failing tests `F01-E1`, `F02-N1`, `F09-H1`, and `task-619` audit JSON.
Suspected cause: Missing semantic `<main>` wrappers, unlabelled `<aside>` elements, non-focusable scroll container, and `<h3>` instead of `<h2>` in `EmptyState`.
Status: fixed in 38ecabe

---

### BUG-009: Setting a PDF access password on `/app/docs/[id]/pdf` immediately locks the owner out before download

- Severity: S2
- Flow / case: F09 / F09-H1
- Screen: S22 (`/app/docs/[id]/pdf`)
- Build: fa0eaa4 (+ gate WIP)  Browser / device: Chromium (1280x840)

Steps
1. Open `/app/docs/doc-contract-01/pdf`, click `PDF Password`, enter matching password `topsecret99`, and click `OK`.
2. Click `Download PDF`.

Expected: Owner remains unlocked for the active tab and downloads the encrypted PDF immediately.
Actual: Updating `is_password_protected` to `true` caused `ProtectedDocumentGate` to lock the screen before completing the encrypted PDF download (`page.waitForEvent("download")` timed out).
Evidence: Failing test `F09-H1, F09-E1, F09-E2, F09-N1 encrypted PDF...` in `steps/715/output.txt`.
Suspected cause: `PdfPreviewPage.handleSetPassword` updated `is_password_protected: true` without marking the document unlocked in current tab `sessionStorage`.
Status: fixed in 38ecabe

---

### BUG-010: `?state=no-permission` preview state sticks across client navigations to `/app/import`

- Severity: S2
- Flow / case: F01 / F01-E1 & F01-N1
- Screen: S10 (`/app/capture`) -> S13 (`/app/import`)
- Build: fa0eaa4  Browser / device: Chromium (1280x840)

Steps
1. Open `/app/capture?state=no-permission`.
2. Click `Import from Gallery`.
3. Observe `/app/import`.

Expected: `/app/import` renders `<Dropzone>` (`input[type="file"]`) cleanly.
Actual: `AppShell` on `/app/import` remained stuck in `previewState === 'no-permission'` and rendered `Permission required` instead of the file import UI (`locator('input[type="file"]')` timed out).
Evidence: Failing test `F01-E1 & F01-N1 camera denied fallback and unsupported import error` in `steps/715/output.txt`.
Suspected cause: `StoreProvider` sat above Next.js page transitions in `RootLayout` and never reset `previewState` when `pathname` changed without a `?state=` query parameter.
Status: fixed in 38ecabe

---

### BUG-011: Long folder names overflow 390px mobile viewport on `/app/files`

- Severity: S3
- Flow / case: F10 / F10-E1
- Screen: S04 (`/app/files`)
- Build: fa0eaa4  Browser / device: Chromium (390x844)

Steps
1. Open `/app/files` at `390x844`.
2. Create folder `Café Archive 2026 📁 — Extra Long Folder Label`.

Expected: Folder title truncates cleanly inside its grid card (`scrollWidth <= 390`).
Actual: `scrollWidth=406 > clientWidth=390`.
Evidence: Failing test `F10-H1, F10-E1, F10-E2 folders (emoji/long name)...` (`steps/715/output.txt`).
Suspected cause: Folder grid cards and `FolderTreeNode` lacked `min-w-0` inside the CSS grid container.
Status: fixed in 38ecabe

---

### BUG-012: Smart Search OCR snippet preview truncates to first 140 chars and hides deep keyword matches

- Severity: S3
- Flow / case: F10 / F10-H1
- Screen: S05 (`/app/search`)
- Build: fa0eaa4  Browser / device: Chromium (390x844)

Steps
1. Open `/app/search` and search `Net 30` (present at character ~270 of `doc-contract-01` OCR text).
2. Inspect the `OCR match:` highlight line below the matched card.

Expected: Snippet centers around the matching term so `Net 30` is visible in the preview.
Actual: Snippet rendered `raw_text.slice(0, 140)` from the document header, omitting the matching line (`getByText(/OCR match:.*Net 30/i)` failed).
Evidence: Failing test `F10-H1, F10-E1, F10-E2 folders (emoji/long name), OCR search...` in `steps/754/output.txt`.
Suspected cause: `apps/web/src/app/app/search/page.tsx:109` sliced from index `0` instead of around the matched query offset.
Status: fixed in 38ecabe

---

### BUG-013: Web Online PDF Tool (`/tools/[slug]`) ignores opening password and output format when downloading results

- Severity: S2
- Flow / case: F14 / F14-H1
- Screen: S30 (`/tools/[slug]`, e.g. `/tools/protect-pdf`, `/tools/pdf-to-ppt`)
- Build: e9e9b24  Browser / device: Chromium (`1280x840`)

Steps
1. Open `/tools/protect-pdf`, click `Import from Cloud`, enter `vault-2026` in `Opening Password`, submit, and click `Download Result`.
2. Inspect the downloaded `.pdf` bytes for `/Encrypt`, or open `/tools/pdf-to-ppt`, import, submit, click `Download Result`, and inspect for `PK` OpenXML header.

Expected: `/tools/protect-pdf` downloads a Ghostscript-encrypted `%PDF-` containing `/Encrypt`; `/tools/pdf-to-ppt` downloads a valid OpenXML `.pptx` ZIP (`PK`).
Actual: `WebOnlinePdfToolPage.handleDownloadResult` called client `buildCleanPdfBytes(...)` unconditionally, returning unencrypted `%PDF-` bytes for both `protect-pdf-output.pdf` and `pdf-to-ppt-output.pptx` (`expect(encText.includes('/Encrypt')).toBe(true)` -> `false` in `task-1056`).
Evidence: Failing assertion `e2e/f14-f16-web-ai-output.spec.ts:25` in `task-1056`.
Suspected cause: `apps/web/src/app/tools/[slug]/page.tsx:57-70` never posted to `/api/export-pdf` and `/api/export-pdf` only supported PDF output rather than delegating `docx`/`xlsx`/`pptx`/`zip`/`png`/`txt`/`md` to `runPythonWorker`.
Status: fixed in 4d6decc

---

### BUG-014: `/app/pdf-tools` tags `pdf_watermark_remove` output as `.pdf` instead of `.png`

- Severity: S3
- Flow / case: F08 / F08-H1
- Screen: S23 (`/app/pdf-tools`)
- Build: e9e9b24  Browser / device: Chromium (`1280x840`)

Steps
1. Open `/app/pdf-tools`, choose `Remove Watermark from PDF (<=100p)`, and click `Run PDF Operation`.
2. Inspect the completion toast and Conversion Results filename.

Expected: Output filename extension matches backend `/api/jobs/convert` watermark-removal PNG worker (`DocScanner_pdf_watermark_remove_*.png`).
Actual: Client catalog emitted `DocScanner_pdf_watermark_remove_2026-11-26.pdf`.
Evidence: Failing assertion `e2e/f08-f10-pdf-library-trash.spec.ts:25` in `task-1056`.
Suspected cause: `apps/web/src/app/app/pdf-tools/page.tsx:18` had `outExt: 'pdf'` in `PDF_JOB_CATALOG`.
Status: fixed in 4d6decc

---

## To Check (Manual / Requires External Environment & Hardware)

- Real webcam/Android Camera2 optical edge-detection polygon & low-light flash behavior (headless browser has no camera stream).
- External OAuth callback flows for Google, Dropbox, Microsoft OneDrive, Box, and Evernote with live developer app credentials.
- Real Resend transactional email rendering in external inbox clients (SPF/DKIM/DMARC & PDF attachment viewer).
- Physical LAN IPP / Android PrintManager printer sheet output formatting across `A4` / `Letter`.
