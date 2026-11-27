# Launch Plan: ReamVault

Date: `2026-11-27`

---

## 1. Pre-Launch Readiness & Observability
- **Waitlist / Beta Intake:** Add an optional self-hosted beta interest route/email capture via Resend (`EMAIL_FROM=ReamVault <no-reply@reamvault.com>`) or direct link to `https://reamvault.com/login` for testers to spin up a demo vault.
- **Health & Error Tracking:** Monitor `/api/health` (`service: 'reamvault-web'`, SQLite/Postgres ping, storage disk writeability) plus structured worker failures in SQLite `dead_letter_jobs` and Playwright/cron verification logs — **zero third-party analytics trackers or ad SDKs** in keeping with ReamVault's privacy positioning.
- **Store Asset Preparation Before Upload:**
  - **Screenshots:** Capture at current App Store Connect (`6.9"` iPhone `1320x2868` / `1290x2796` and `13"` iPad `2064x2752`) and Google Play (`1080x1920` phone + tablet) requirements, ensuring the very first two screenshots showcase (1) zero-ad capture -> unbranded PDF export and (2) 41-language offline OCR + desktop dashboard.
  - **Privacy Labels & Data Safety:** Declare email/display name for optional cloud sync auth only (`no tracking`, `no advertising`, `no data sold`, `account deletion inside Settings > Delete Account`).
  - **URLs & Rating:** Privacy Policy `https://reamvault.com/privacy` ([privacy/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/privacy/page.tsx)); Support `support@reamvault.com`; Age Rating `4+` / `Everyone`.
  - **Store Reviewer Demo Account:** `workspace@reamvault.local` / `demo-password-123` (pre-seeded multi-page agreement, receipt, locked ID copy, and public share token `northwind-msa-2026` ready immediately on boot).

---

## 2. Where Unhappy Users Already Discuss This Problem
*(Verified threads from our [feedback.md](file:///root/doc-scanner-replica/replica/feedback.md) / [reviews.csv](file:///root/doc-scanner-replica/replica/reviews.csv) research — answer genuinely with zero astroturfing and disclose affiliation as the builder.)*

1. **Software Recommendations StackExchange (`softwarerecs`):**
   - Desktop batch filter & PDF workflows ([q/93823](https://softwarerecs.stackexchange.com/questions/93823/camscanner-pdf-scanner-alternative-for-windows-pc-for-color-filter), [q/94852](https://softwarerecs.stackexchange.com/questions/94852/utility-for-document-ingres-scanning-cropping-filtering-saving), [q/34720](https://softwarerecs.stackexchange.com/questions/34720/easy-adjustment-alignment-of-scanned-photographed-pages-on-linux))
   - Android -> PC wireless transfer for Obsidian notes ([q/90487](https://softwarerecs.stackexchange.com/questions/90487/software-to-transfer-files-from-camscanner-on-android-to-pc))
2. **Hacker News Show HN / Open Scanner Discussions:**
   - Developer/privacy discussions around mobile scanners and OSS alternatives (e.g. threads referencing [hn:41570797](https://news.ycombinator.com/item?id=41570797), [hn:37595109](https://news.ycombinator.com/item?id=37595109), [hn:29269115](https://news.ycombinator.com/item?id=29269115)).
3. **Reddit Privacy / Android / Productivity Communities** *(discovered via search in recon/entrepreneur)*:
   - `r/androidapps`, `r/iosapps`, `r/selfhosted`, `r/ObsidianMD`, and `r/EngineeringStudents` discussions asking for ad-free, watermark-free scanners with self-hosted PC sync.

---

## 3. Show HN / Product Hunt Draft (Leads With the Fix)

> **Title:** ReamVault – Self-hosted, ad-free document scanner and 41-language OCR vault (Web + Android)
>
> **Post Body:**
> Most mobile document scanners make you watch multi-screen ads before saving a PDF, put watermarks on exports, or degrade scan quality unless you pay $60/year.
>
> I built ReamVault as a clean, privacy-first alternative you can run locally or host yourself:
> - **Zero ad SDKs or interruptions:** Scan single sheets, batches, two-sided ID cards, or book spreads straight into unbranded HD PDFs.
> - **Offline-first 41-language OCR:** Uses local Tesseract traineddata packs directly on your server/device (with optional bring-your-own-key APIs only when explicitly enabled).
> - **Mobile + Desktop PDF Workbench:** Upload from Windows/Mac/Linux or capture on mobile, convert to real `.docx`/`.xlsx`/`.pptx`, lock PDFs with Ghostscript 128-bit passwords, and share expiring links without third-party cloud lock-in.
> - **You own your database & files:** Runs on SQLite or PostgreSQL + local/S3 storage with active session controls and single-click full account deletion.
>
> Would love honest feedback from folks who scan handwritten notes into Obsidian/Markdown or submit compressed PDFs to university/government portals.

---

## 4. First 10 Hand-Picked Beta Users to Talk To
*(Manually outreach 1-to-1; ask them to scan 3 real multi-page documents and watch where they hesitate—never fabricate user counts or testimonials.)*
1. **Two university/grad students** who upload handwritten problem sets or take-home exams to Canvas/Gradescope portals (test scan speed under time pressure + `<5 MB` export legibility).
2. **Two Obsidian / plain-Markdown note takers** looking to turn hourly handwritten sketches into local desktop text/images cleanly.
3. **Two solo contractors / accountants** scanning paper expense receipts and extracting vendor/invoice JSON totals (`S25`).
4. **Two Linux/Windows desktop power users** who receive blurry photos via phone and need browser batch crop/enhance/merge (`S30` + `S13`).
5. **Two privacy-conscious lawyers / compliance users** testing App Lock PINs, blackout redaction, expiring password share links, and device session revocation (`S08` / `S19` / `S24`).
