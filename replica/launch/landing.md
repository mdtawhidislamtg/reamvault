# Landing Page Copy: ReamVault

Built in [apps/web/src/app/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/page.tsx) using our ReamVault Royal Violet palette (`#5b21b6` primary accent, `#ffffff`/`#f6f7f9` surfaces, `32/32` WCAG AA passing). Zero fabricated metrics, press logos, star ratings, or reviewer quotes.

---

## 1. Hero
- **Badge:** `Zero Ads · Zero Watermarks · Local-First Vault`
- **Headline (`<h1>`):** `Keep crisp scans, searchable text, and private PDFs in your own vault.`
- **Subtitle:** `Turn paper sheets into unbranded PDFs, extract text in 41 languages, sign, and lock files offline or on your own server — built for students, researchers, and everyday paperwork.`
- **Primary Button:** `Open ReamVault Workspace` -> `/app`
- **Secondary Action:** `Open Web Dashboard` -> `/dashboard`
- **Product Preview Visual:** Real desktop workspace capture (`public/preview-workspace.png`, copied from [S28.png](file:///root/doc-scanner-replica/replica/clone-screens/S28.png)) showing folders, OCR search, and clean cloud library.

## 2. The Problem (Top Hate Themes, Paraphrased Plainly)
1. **Ads Shouldn't Block Deadline Uploads:** Many mobile scanning tools insert multi-screen video ads right before saving or exporting a file—even on paid plans—slowing down simple student exams and office receipts. ReamVault contains zero ad SDKs and zero pre-save interruptions.
2. **Your Documents Shouldn't Shrink Behind Paywalls:** Users regularly lose sharp scan fidelity, hit five-scan send limits, or discover vanished local files after forced updates. ReamVault keeps high-definition rendering, passwords, signatures, and full exports unlocked locally on your own device or self-hosted backend.

## 3. How It Works (3 Core Steps)
1. **Capture or Drop Any Page:** Snap single sheets, multi-page batches, two-sided ID cards, or open book spreads—or drop existing PDFs and photos from Windows, macOS, or Linux.
2. **Enhance, OCR & Sign Locally:** Auto-crop four corners, flatten shadows, extract editable text across 41 local Tesseract languages (with optional BYOK vision API), or add reusable signatures and blackout redactions.
3. **Export Cleanly Anywhere:** Download unbranded PDFs (standard or 128-bit password encrypted), Word, Excel, PowerPoint, or share password-protected links hosted on your own server.

## 4. Product Fixes First (What Makes ReamVault Different)
- **Zero-Ad Express Workspace:** No ad networks, no telemetry trackers, and zero upgrade popups blocking Scan -> Save -> Export.
- **41-Language Local OCR + BYOK Freedom:** 41 languages mapped cleanly to locally installed Tesseract traineddata packs for offline privacy, with optional own-key (`OPENAI_API_KEY` / `GEMINI_API_KEY` / `DEEPL_API_KEY`) helpers when you want them.
- **Desktop + Mobile PDF Suite Together:** Run 18 online browser PDF tools (`/tools/[slug]`)—including real Ghostscript encryption, `.docx`/`.xlsx`/`.pptx` generation, and test-paper ink erasing—alongside your mobile scanner library.
- **Self-Custody Sessions & Deletion:** View active sessions, revoke individual devices cleanly, keep Recycle Bin files until you choose to purge, or delete your entire account and local storage anytime.

## 5. Pricing Summary
*(Full breakdown in [pricing.md](file:///root/doc-scanner-replica/replica/launch/pricing.md))*
- **Offline Personal Vault — `$0` forever:** Unlimited local capture, filters, PDFs, signatures, App Lock, and local 41-language OCR.
- **Self-Hosted Sync & Web Portal — `$0` open software:** Run on your own SQLite/PostgreSQL + local/S3 storage with live multi-device sync, password share links, and full PDF/Office workers.
- **BYOK AI & Optional Managed Cloud — Direct cost only:** Bring your own OpenAI/Gemini/DeepL API keys and email host (`Resend`) with zero ReamVault markup.

## 6. FAQ
- **Can I import existing scans, photos, and PDFs from other scanner apps?** Yes. Open `/app/import` or any `/tools/[slug]` dropzone on phone or desktop to import JPG, PNG, WebP, PDF, DOCX, XLSX, or PPTX files up to 100 MB (40 MB for Office uploads) and re-export clean unbranded PDFs.
- **Do exported PDFs carry corner logos or scan watermarks?** Never. Every PDF exported from capture, preview, share links, or web tools is unbranded unless you deliberately stamp your own confidentiality watermark in Markup (`S19`).
- **What still works if I turn off internet access?** Camera fallback capture, corner cropping, all 9 image filters, 41-language local Tesseract OCR, canvas e-signatures, blackout redactions, and client-side PDF generation continue working locally (`LocalStorage` + sync queue).
- **Do you train AI models or track my documents?** No. Scans stay in your browser, local container disk, or self-hosted PostgreSQL/S3 database.

## 7. Final Call to Action
- **Headline:** `Scan paper cleanly. Keep your files yours.`
- **CTA Button:** `Start Scanning Now` -> `/app/capture` (`Web Online PDF Tools` secondary link -> `/tools/merge-pdf`)
