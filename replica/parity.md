# Parity Report: DocScanner Suite

Build: `38ecabe` (docs verified at `6bcd0ff`)  Date: 2026-11-26  Matrix: [features.csv](file:///root/doc-scanner-replica/replica/features.csv)

## Summary & Verdict

- **Overall Parity Score:** **`78.7 / 100`** (`80% features + 20% visual layout` via `parity.py --visual`)
- **Feature Parity:** **`92.2 / 100`** (`124` counted features: `94 yes`, `30 partial`, `0 no`; `4` out-of-scope excluded)
- **Must-Haves:** **`55 of 56` done** (`1` must-have remains `partial`: `High-accuracy OCR across 40+ languages with language selector` — local container ships `eng` & `osd` Tesseract packs only)
- **Layout Diff Average:** **`24.8 / 100`** across `7` matched `gp-*.png` store banner comparisons (see framing caveat below)
- **Open QA Bugs:** **`0` open** (`12` of `12` reproduced S1–S3 bugs fixed in `38ecabe`; `0` open S1/S2; [bugs.md](file:///root/doc-scanner-replica/replica/bugs.md))
- **Verdict:** **`not shippable`** — All `S1`/`S2` QA bugs are resolved (`0` open), and automated test suites are green (`21/21` Playwright+Axe E2E, `11/11` backend security suites, `3/3` worker unit tests), **however `1` must-have feature (`40+` language OCR packs) is still `partial`**, which keeps the rubric verdict at `not shippable` until multi-language `.traineddata` packs or a BYOK Cloud OCR endpoint are connected.

---

## Layout Diff (`imgdiff.py` — 7 Screens Compared)

> **Important Reference Caveat:** Public screenshots in [replica/screens/](file:///root/doc-scanner-replica/replica/screens) (`gp-01.png`–`gp-08.png`, `333x592`) are Google Play store marketing banners containing headline typography and a hardware phone bezel around the app UI (`gp-02.png` is purely stock photography with `"SCAN ANYTHING TO PDF"` and no app UI, so it was not paired). Clone screenshots in [replica/clone-screens/](file:///root/doc-scanner-replica/replica/clone-screens) (`390x844`) capture full-bleed viewports (`+21.8%` taller aspect ratio). `imgdiff.py` therefore compares store-banner chrome + vertically shifted bezels against bare viewports, lowering the numeric layout score even when functional structure aligns.

| Original Reference | Clone Screen | Score | Verdict | Height Delta | Diff Artifact |
| --- | --- | --- | --- | --- | --- |
| `gp-03.png` (Page Detail) | `S17.png` | `13.6` | `DIFFERENT` | `+21.8%` | [gp03-S17.png](file:///root/doc-scanner-replica/replica/diffs/gp03-S17.png) |
| `gp-08.png` (Protect PDF modal) | `S22.png` | `14.7` | `DIFFERENT` | `+21.8%` | [gp08-S22.png](file:///root/doc-scanner-replica/replica/diffs/gp08-S22.png) |
| `gp-06.png` (Sign doc) | `S20.png` | `21.8` | `DIFFERENT` | `+21.8%` | [gp06-S20.png](file:///root/doc-scanner-replica/replica/diffs/gp06-S20.png) |
| `gp-04.png` (ID Card 2-sided) | `S11.png` | `25.8` | `DIFFERENT` | `+21.8%` | [gp04-S11.png](file:///root/doc-scanner-replica/replica/diffs/gp04-S11.png) |
| `gp-01.png` (Scan / Crop preview) | `S14.png` | `27.8` | `DIFFERENT` | `+21.8%` | [gp01-S14.png](file:///root/doc-scanner-replica/replica/diffs/gp01-S14.png) |
| `gp-05.png` (PDF to Word OCR) | `S18.png` | `31.8` | `DIFFERENT` | `+21.8%` | [gp05-S18.png](file:///root/doc-scanner-replica/replica/diffs/gp05-S18.png) |
| `gp-07.png` (Extract OCR text) | `S18.png` | `38.4` | `DIFFERENT` | `+21.8%` | [gp07-S18.png](file:///root/doc-scanner-replica/replica/diffs/gp07-S18.png) |

---

## Feature Score by Area (`parity.py` Output)

- `ocr & ai tools`: **`70.4`** (`14` features)
- `image enhancement & filters`: **`87.5`** (`18` features)
- `cloud sync, collaboration & web`: **`91.9`** (`13` features)
- `capture & scan modes`: **`93.6`** (`28` features)
- `pdf tools & conversion`: **`96.1`** (`15` features)
- `auth & security`: **`97.4`** (`8` features)
- `document editing & annotation`: **`98.6`** (`15` features)
- `library & organization`: **`100.0`** (`8` features)
- `settings & system`: **`100.0`** (`5` features)

---

## Missing / Partial Features (In Build Order)

### Must-Have (`1` remaining)
- `[must] ocr & ai tools`: **High-accuracy OCR across 40+ languages with language selector** (`partial`) — `41` languages are selectable in [ocr/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/app/docs/[id]/ocr/page.tsx); local container Tesseract only has `eng` and `osd` installed — bundle additional `.traineddata` packs or connect a BYOK Cloud OCR API key.

### Should-Have (`12` remaining)
- `[should] cloud sync, collaboration & web`: **Third-party cloud export & auto-upload (Google Drive, Dropbox, OneDrive, Box, Evernote)** (`partial`) — OAuth starter URLs & `cloud_connectors` schema built; live callback token exchange & provider uploads await user developer keys.
- `[should] cloud sync, collaboration & web`: **Wireless printing via Android Print Framework / IPP** (`partial`) — Web `window.print()` wired; native Android `PrintManager` / IPP bridge not yet built in `apps/mobile`.
- `[should] image enhancement & filters`: **Automatic curve correction for non-flat paper** (`partial`) — Book A/B UI & split flow built; 3D spline dewarp CV pass not yet implemented.
- `[should] image enhancement & filters`: **Remove creases and stains enhancement** (`partial`) — UI toggle/state built; crease/stain CV filter not yet implemented.
- `[should] image enhancement & filters`: **Remove finger occlusion and restore covered corners** (`partial`) — UI toggle/state built; finger inpainting CV pass not yet implemented.
- `[should] image enhancement & filters`: **Remove paper bleed-through / show-through** (`partial`) — UI toggle/state built; bleed-through suppression CV pass not yet implemented.
- `[should] image enhancement & filters`: **Remove screen moire and printed dot-pattern artifacts** (`partial`) — UI toggle/state built; FFT moiré removal CV pass not yet implemented.
- `[should] ocr & ai tools`: **AI Erase Marks / Remove in-document watermark** (`partial`) — Interactive eraser stroke & PDF tool UI built; automated AI watermark inpainting worker not yet implemented.
- `[should] ocr & ai tools`: **Structured invoice and receipt field extraction (JSON)** (`partial`) — UI JSON output & seed extraction verified; live invoice parser/LLM extractor not yet connected.
- `[should] ocr & ai tools`: **Test paper handwriting eraser** (`partial`) — UI utility & job flow built; handwriting segmentation worker not yet implemented.
- `[should] ocr & ai tools`: **Translate recognized text or layout-preserving image translation** (`partial`) — Preview prefix & `DEEPL_API_KEY` env slot wired; live translation/inpainting call not yet implemented.
- `[should] pdf tools & conversion`: **Convert images or PDFs to PowerPoint (.pptx)** (`partial`) — UI & job route wired; server OpenXML `.pptx` serializer not yet implemented in `doc_processor.py`.

### Could-Have (`17` remaining)
- `[could] auth & security`: Active devices and session security management (`partial`) — `logout-all` works across sessions; per-device session list UI not built.
- `[could] capture & scan modes`: Auto page-turn hands-free capture, CountCam, Greeting Card, ID Photo preset maker, Measure, Mega Scan, Scrollshot (`partial`) — Mode selectors / UI workflows built; dedicated Android camera/AR/ML pipelines not yet implemented.
- `[could] cloud sync, collaboration & web`: Open CLI / MCP / API endpoints (`partial`) — REST API built; standalone CLI/MCP wrapper not yet built.
- `[could] document editing & annotation`: Layout-aware in-image text replacement (`partial`) — Interactive text boxes/erasure built; automatic matched-background re-rendering not yet built.
- `[could] image enhancement & filters`: Old photo restoration (`partial`) — UI/job stub built; neural photo restoration model not connected.
- `[could] ocr & ai tools`: AI Tamper Detection, AI-generated image risk detection, Ask AI Q&A, Math Formula extraction (LaTeX), Solver AI (`partial`) — UI & job/output cards built; live forensic/LaTeX/BYOK LLM handlers not yet connected.
- `[could] pdf tools & conversion`: Upgrade legacy Office formats (`DOC/XLS/PPT` -> `DOCX/XLSX/PPTX`) (`partial`) — Tool selector built; headless LibreOffice not installed in runtime.

---

## Behaviour Diff (Flows `F01`–`F16`)

| Flow | Original Does | Clone Does | Decision |
| --- | --- | --- | --- |
| **F01 / F02 Scan -> HD PDF** | Adds `"Scanned with CamScanner"` watermark and caps HD quality / batch limits unless upgrading to Premium. | Zero watermarks, zero upsell modals, unrestricted HD PDF downloads (`6` core clicks), specimen canvas fallback when no hardware webcam exists. | **Keep** (strictly better UX; add Android native Camera2 CV pass later) |
| **F02 / S02 Account Onboarding** | Prompts account creation/ads across launch & cloud features; limits free Trash retention to `7` days. | Local-first offline workspace with zero forced login (`Continue Offline / Local Only`), zero ads, unrestricted Trash retention (`S09`). | **Keep** |
| **F03 / F06 / F09 Premium Gates** | Locks ID Card templates, multi-page `"Apply to All"` signatures, and PDF open passwords behind Premium crown prompts. | Every ID template, unlimited signature library (`S20`), 128-bit Ghostscript PDF password (`S22`), and expiring share links (`S24`) work free in `4`–`7` clicks. | **Keep** |
| **F05 OCR & 40+ Languages** | Cloud OCR handles 40+ languages and rich layout reconstruction on INTSIG servers. | Local Tesseract (`eng` + `osd`) works offline immediately; UI lists 41 languages, but non-English `.traineddata` packs or BYOK Cloud OCR are needed for real multi-language accuracy. | **Fix** (#1 priority must-have gap) |
| **F10 Full-Text Search (`S05`)** | Searches OCR index across saved documents and highlights matched terms. | Centered OCR snippet window (fixed in `BUG-012`) highlights matched terms anywhere in multi-hundred-char text across instant client + SQLite search. | **Keep** |
| **F11 Multi-Device Sync & Share** | Syncs through INTSIG cloud; caps free storage at `200 MB` / points quotas. | Unlimited self-hosted S3/R2/local sync; share links persist in own SQLite/Postgres (`/s/[token]`) and verify passwords securely without INTSIG servers. | **Keep** |
| **F15 AI Cleanup & Extraction** | Runs server-side CV/ML models for crease/finger/moiré cleanup, handwriting erase, LaTeX, and layout translation (credit-metered). | UI flows, job queue, and safety disclaimers work cleanly without quotas, while actual CV/ML/LLM inference currently uses previews/stubs pending Python CV / BYOK API wiring. | **Fix** (implement real CV & BYOK workers progressively) |
| **F16 Transactional Emails & OAuth** | INTSIG sends automated emails and manages centralized OAuth keys. | Own Resend/dev `email_outbox` + user-owned minimal-scope OAuth starters (`drive.file`, `AppFolder`); `Mail to Inbox` and OAuth work cleanly once user provides host keys. | **Keep** |

---

## Top 5 Things to Build Next

1. **Multi-language OCR Packs / BYOK Cloud OCR (Unblocks Must-Have `56/56` -> Shippable):** Install `.traineddata` language packs for the `41` UI-selectable languages alongside Tesseract in `services/worker` (or add a configurable BYOK Cloud OCR provider) and map UI language names cleanly to ISO codes in `/api/ocr`.
2. **Real Live Cloud Drive OAuth Exchange & Upload + `.pptx` Serializer:** Complete `/api/connectors/[provider]/callback` token storage (encrypted via `TOKEN_ENCRYPTION_KEY`) and direct upload calls for Google Drive/Dropbox/OneDrive/Box/Evernote, plus a standard-library OpenXML `build_pptx_bytes` generator in [doc_processor.py](file:///root/doc-scanner-replica/services/worker/doc_processor.py).
3. **Computer Vision Cleanup & Native Mobile Camera Pipeline:** Implement non-flat curve flattening, crease/shadow/bleed-through/moiré cleanup in Python CV workers, and replace the Expo UI shell (`apps/mobile`) with native Camera2 + edge-detection capture & Android `PrintManager`.
4. **Live BYOK AI Endpoints & Test Paper Eraser:** Connect `OPENAI_API_KEY` / `GEMINI_API_KEY` / `DEEPL_API_KEY` server routes for `Ask AI`, `Solver AI`, structured invoice extraction, and image-layout translation, plus OpenCV ink-color segmentation for `Test Paper Handwriting Eraser`.
5. **Apples-to-Apples Reference Screen Capture & Active Session List:** Capture raw (unframed, promo-free) app UI reference screens if comparing mobile visual layout cleanly via `imgdiff.py`, and add a per-device active sessions table + individual revoke button to `/app/me` (`S08`).
