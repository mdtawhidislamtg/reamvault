# Parity Report: DocScanner Suite

Build: `ceda48d` (code/tests verified at `4d6decc`, pass 2 build at `e9e9b24`)  Date: 2026-11-27  Matrix: [features.csv](file:///root/doc-scanner-replica/replica/features.csv)

## Summary & Verdict

- **Overall Parity Score:** **`80.7 / 100`** (`80%` features + `20%` visual layout via `parity.py --visual`)
- **Feature Parity:** **`94.7 / 100`** (`124` counted features: `102 yes`, `22 partial`, `0 no`; `4` out-of-scope excluded as `skip`)
- **Must-Haves:** **`56 of 56` done** (`0` missing / `100%` of MUST scope complete)
- **Should / Could:** `39 yes` + `8 partial` `should` features; `7 yes` + `14 partial` `could` features
- **Layout Diff Average:** **`24.6 / 100`** across `7` matched `gp-*.png` store banner comparisons (see framing caveat below)
- **Open QA Bugs:** **`0` open** (`14` of `14` reproduced S1–S3 bugs fixed across `38ecabe` and `4d6decc`; `0` open S1/S2; [bugs.md](file:///root/doc-scanner-replica/replica/bugs.md))
- **Verdict:** **`shippable`** — All **`56 of 56`** must-have requirements are implemented and verified, feature parity is **`94.7 / 100`** (`>= 80`), **`0` open S1/S2 bugs** remain, and all verification suites pass (`4/4` worker unit tests, `11/11` backend E2E/security suites, `23/23` Playwright + Axe specs across all 34 routes at `390x844` and `1440x900`). Ready for `/replica-entrepreneur` differentiation pass to advance from `shippable` to `better than the original`.

---

## Layout Diff (`imgdiff.py` — 7 Screens Compared)

> **Important Reference Caveat:** Public references in [replica/screens/](file:///root/doc-scanner-replica/replica/screens) (`gp-01.png`–`gp-08.png`, `333x592`) are Google Play store marketing banners containing promotional typography and a phone bezel around the app preview (`gp-02.png` is stock hero imagery without app UI, so it was not paired). Clone captures in [replica/clone-screens/](file:///root/doc-scanner-replica/replica/clone-screens) are unframed `390px`-wide full-bleed viewports (`390x844` or `390x1286` full-page with expanded 41-language selector on `S18.png`), creating expected frame/aspect deltas (`+21.8%` to `+85.5%`) even where functional structure aligns.

| Original Reference | Clone Screen | Score | Verdict | Clone Size / Height Delta | Diff Artifact |
| --- | --- | --- | --- | --- | --- |
| `gp-03.png` (Page Detail) | [S17.png](file:///root/doc-scanner-replica/replica/clone-screens/S17.png) | `13.6` | `DIFFERENT` | `390x844` (`+21.8%`) | [gp03-S17.png](file:///root/doc-scanner-replica/replica/diffs/gp03-S17.png) |
| `gp-08.png` (Protect PDF modal) | [S22.png](file:///root/doc-scanner-replica/replica/clone-screens/S22.png) | `14.7` | `DIFFERENT` | `390x844` (`+21.8%`) | [gp08-S22.png](file:///root/doc-scanner-replica/replica/diffs/gp08-S22.png) |
| `gp-06.png` (Sign doc) | [S20.png](file:///root/doc-scanner-replica/replica/clone-screens/S20.png) | `21.8` | `DIFFERENT` | `390x844` (`+21.8%`) | [gp06-S20.png](file:///root/doc-scanner-replica/replica/diffs/gp06-S20.png) |
| `gp-04.png` (ID Card 2-sided) | [S11.png](file:///root/doc-scanner-replica/replica/clone-screens/S11.png) | `25.8` | `DIFFERENT` | `390x844` (`+21.8%`) | [gp04-S11.png](file:///root/doc-scanner-replica/replica/diffs/gp04-S11.png) |
| `gp-01.png` (Scan / Crop preview) | [S14.png](file:///root/doc-scanner-replica/replica/clone-screens/S14.png) | `27.8` | `DIFFERENT` | `390x844` (`+21.8%`) | [gp01-S14.png](file:///root/doc-scanner-replica/replica/diffs/gp01-S14.png) |
| `gp-05.png` (PDF to Word OCR) | [S18.png](file:///root/doc-scanner-replica/replica/clone-screens/S18.png) | `30.5` | `DIFFERENT` | `390x1286` (`+85.5%`) | [gp05-S18.png](file:///root/doc-scanner-replica/replica/diffs/gp05-S18.png) |
| `gp-07.png` (Extract OCR text) | [S18.png](file:///root/doc-scanner-replica/replica/clone-screens/S18.png) | `37.8` | `DIFFERENT` | `390x1286` (`+85.5%`) | [gp07-S18.png](file:///root/doc-scanner-replica/replica/diffs/gp07-S18.png) |

---

## Feature Score by Area (`parity.py` Output)

- `image enhancement & filters`: **`87.5`** (`18` features)
- `ocr & ai tools`: **`90.7`** (`14` features)
- `cloud sync, collaboration & web`: **`91.9`** (`13` features)
- `capture & scan modes`: **`93.6`** (`28` features)
- `document editing & annotation`: **`98.6`** (`15` features)
- `pdf tools & conversion`: **`98.7`** (`15` features)
- `auth & security`: **`100.0`** (`8` features)
- `library & organization`: **`100.0`** (`8` features)
- `settings & system`: **`100.0`** (`5` features)

---

## Missing / Partial Features (In Build Order)

### Must-Have (`0` remaining)
- Nothing missing (`56 of 56` complete).

### Should-Have (`8` partial)
- `[should] cloud sync, collaboration & web`: **Third-party cloud export & auto-upload (Google Drive, Dropbox, OneDrive, Box, Evernote)** (`partial`) — OAuth starter endpoints & `cloud_connectors` DB schema built; live callback token exchange & provider upload await user developer keys.
- `[should] cloud sync, collaboration & web`: **Wireless printing via Android Print Framework / IPP** (`partial`) — Web `window.print()` wired; native Android `PrintManager` / IPP module not yet built in `apps/mobile`.
- `[should] image enhancement & filters`: **Automatic curve correction for non-flat paper** (`partial`) — UI/book-split flow & Pillow strip dewarp helper (`apply_cv_enhancements` `curve_correct` via `POST /api/ai`) implemented; interactive `/app/enhance` client editor does not yet invoke server dewarp.
- `[should] image enhancement & filters`: **Remove creases and stains enhancement** (`partial`) — UI toggle & `_flatten_background` helper via `/api/ai` `cv_enhance` tested; interactive `/app/enhance` client editor uses CSS/RGBA preview only.
- `[should] image enhancement & filters`: **Remove finger occlusion and restore covered corners** (`partial`) — UI toggle & border cleanup helper via `/api/ai` `cv_enhance` tested; interactive `/app/enhance` client editor uses preview only.
- `[should] image enhancement & filters`: **Remove paper bleed-through / show-through** (`partial`) — UI toggle & highlight-clamp helper via `/api/ai` `cv_enhance` tested; interactive `/app/enhance` client editor uses preview only.
- `[should] image enhancement & filters`: **Remove screen moire and printed dot-pattern artifacts** (`partial`) — UI toggle & descreen blur/unsharp helper via `/api/ai` `cv_enhance` tested; interactive `/app/enhance` client editor uses preview only.
- `[should] ocr & ai tools`: **Translate recognized text or layout-preserving image translation** (`partial`) — BYOK DeepL/OpenAI/Gemini text translation wired in `/api/ai` & OCR UI preview; automated in-image layout pixel replacement not yet built.

### Could-Have (`14` partial)
- `[could] capture & scan modes`: **Auto page-turn, CountCam, Greeting Card, ID Photo preset maker, Measure, Mega Scan, Scrollshot** (`partial`) — Mode selectors and capture/utility workflows built; native Camera2/MediaProjection/ARCore/detection models not bundled.
- `[could] cloud sync, collaboration & web`: **Open CLI / MCP / API endpoints** (`partial`) — Authenticated REST API endpoints implemented & tested; standalone CLI & MCP wrapper not yet built.
- `[could] document editing & annotation`: **Layout-aware in-image text replacement** (`partial`) — Interactive text-box & erase overlays built; automatic matched-background text re-render not yet implemented.
- `[could] image enhancement & filters`: **Old photo restoration** (`partial`) — Pillow `restore_old_photo` wired in `/api/ai`, `/api/jobs/convert`, & `/app/ai-tools`; neural face super-resolution not bundled.
- `[could] ocr & ai tools`: **AI-generated image risk detection** (`partial`) — ELA frequency risk heuristic wired via `/api/ai` (`ai_detect`); bundled neural synthetic-image detector not present without BYOK API.
- `[could] ocr & ai tools`: **Mathematical formula extraction to LaTeX** (`partial`) — BYOK LLM & equation regex extractor wired in `/api/ai` & `.tex` export in `/api/jobs/convert`; visual bitmap Pix2Tex model not bundled.
- `[could] ocr & ai tools`: **Solver AI step-by-step solver** (`partial`) — Wired via `/api/ai` with BYOK OpenAI/Gemini & extractive fallback; original mobile layout unknown (`UI Spec Unknown`).
- `[could] pdf tools & conversion`: **Upgrade legacy Office formats (DOC/XLS/PPT)** (`partial`) — Tool selector built; headless LibreOffice binary not installed in container.

---

## Behaviour Diff (Flows `F01`–`F16`)

| Flow | Original Does | Clone Does | Decision |
| --- | --- | --- | --- |
| **F01 / F02 Scan -> HD PDF** | Adds `"Scanned with CamScanner"` watermark and caps HD quality / batch quotas unless upgrading to Premium. | Zero watermarks, zero upsell modals, unrestricted HD `%PDF-` downloads (`6` clicks), plus specimen fallback when hardware camera is absent. | **Keep** (strictly better UX; add Android Camera2 pipeline later) |
| **F02 / S08 Account & Sessions** | Prompts account sign-in/ads and restricts session controls to account security views. | Local-first entry (`Continue Offline / Local Only`), SQLite/email auth, plus Active Sessions list with per-session `Revoke` and `Sign Out Everywhere` on `/app/me` (`S08`). | **Keep** |
| **F03 / F06 / F09 Premium Gates** | Locks ID Card templates, multi-page `"Apply to All"` signatures, and PDF passwords behind Premium paywalls. | All ID templates, unlimited signatures (`S20`), 128-bit Ghostscript `/Encrypt` PDFs (`S22`/`S30`), and expiring `410` rate-limited `429` share links (`S24`) run free. | **Keep** |
| **F05 OCR & 40+ Languages** | Performs multi-language cloud OCR on INTSIG servers with Premium word-export limits. | Maps `41` UI languages in [ocr-languages.ts](file:///root/doc-scanner-replica/packages/shared/src/ocr-languages.ts) to `43` locally installed Tesseract `.traineddata` packs plus optional `OPENAI_API_KEY` Vision fallback and real `.docx` export. | **Keep** |
| **F08 / F14 PDF & Web Tools** | Processes conversions/locks via remote INTSIG endpoints with free-tier page/file caps. | Runs real Ghostscript encryption/compression + OpenXML `.docx`/`.xlsx`/`.pptx` Python workers across both `/app/pdf-tools` (`S23`) and public `/tools/[slug]` (`S30`) with zero quotas (`BUG-013`/`BUG-014` fixed in `4d6decc`). | **Keep** |
| **F10 Library, Search & Trash** | Caps free Trash retention at `7` days (`30` days Premium) and searches OCR text. | Unlimited Trash retention (`S09`) plus centered OCR snippet highlighting (`S05`) and owner-isolated server search (`403`/`404` on second-user queries). | **Keep** |
| **F11 Offline Sync & Cloud Drives** | Syncs via INTSIG cloud (`200 MB` free storage quota) and preconfigured third-party drive apps. | Offline sync log queues changes across routes, flushes via `/api/sync/push` with conflict detection (`conflicts`), unlimited local/S3 storage; 3P drive OAuth upload awaits developer keys. | **Keep** (complete 3P OAuth callbacks next) |
| **F15 AI Cleanup & Extraction** | Runs proprietary credit-metered server ML utilities (receipt JSON, handwriting eraser, tamper check, Q&A). | Exposes `POST /api/ai` + `/app/ai-tools` (`S25`) backed by Pillow ink/watermark/ELA workers, regex receipt parser, and optional BYOK OpenAI/Gemini/DeepL keys with honest fallback notices. | **Keep** (connect interactive `/app/enhance` canvas to `cv_enhance` next) |

---

## Top 5 Things to Build Next

1. **Interactive `/app/enhance` Server CV Pipeline Wiring (`5` should-haves):** Connect crease/stain flatten, bleed-through clamp, border finger cleanup, moiré descreen, and curve dewarp checkboxes in [enhance/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/app/enhance/page.tsx) directly to `POST /api/ai` (`cv_enhance`) so edits bake real processed PNGs into saved pages.
2. **Third-Party Cloud Drive OAuth Exchange & Auto-Upload (`should`):** Add `/api/connectors/[provider]/callback` token encryption (`TOKEN_ENCRYPTION_KEY`) and direct upload helpers for Google Drive, Dropbox, OneDrive, Box, and Evernote.
3. **Layout-Preserving In-Image Translation (`should`):** Pair OCR word bounding boxes (`pytesseract.image_to_data`) with Pillow background-patch fill and wrapped font rendering to support translated image export cleanly.
4. **Native Android Camera2, PrintManager & Auto-Shutter (`apps/mobile`):** Replace Expo Web/UI wrappers with real Camera2 document-edge tracking, auto page-turn shutter loop, and native Android `PrintManager` IPP printing.
5. **Diff Review & Positioning (`/replica-entrepreneur`):** Run `/replica-entrepreneur` to research real user pain points around PDF workflows, scanning speed, and privacy, and turn those findings into unfair UX advantages on top of the clean-room core.
