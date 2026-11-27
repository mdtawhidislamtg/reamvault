# Differentiation & Fix Plan: DocScanner Suite

Source dataset: [reviews.csv](file:///root/doc-scanner-replica/replica/reviews.csv) (**`350`** collected, **`343`** unique deduplicated entries from **`5`** public sources; `243` with star ratings; `7` duplicates removed) analyzed via `reviews.py` ([feedback.md](file:///root/doc-scanner-replica/replica/feedback.md)) with category rules in [themes.json](file:///root/doc-scanner-replica/replica/themes.json).

> **Collection & Integrity Note:** Every quote below is copied verbatim from official public feeds/APIs (`itunes.apple.com` US/GB/CA RSS, `hn.algolia.com`, `api.stackexchange.com`). Direct automated requests to Reddit JSON (`HTTP 403`) and Trustpilot (`HTTP 403`) were blocked and skipped without bypassing. Changelog check ([camscanner.com/agent-docs/changelog/](https://www.camscanner.com/agent-docs/changelog/)) confirmed Office-to-PDF (`v1.1.8`) and receipt JSON (`v1.1.4`) are already shipped in CamScanner and were not treated as unshipped gaps.

---

## 1. What They Hate (Complaints)

1. **Ads and pre-save interruptions** (`78` reviews, `3` sources, avg `2.0*`, rank score `58.3`)
   Users face intrusive video ads between scanning steps, before saving exams on deadlines, and even after paying for Pro.
   - `"Ong I just submitted an exam late because CamScanner gave me an ad. Save it for after file usage."` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id30538560
   - `"This app is just adds!! 😡. I pay for this app and every time I try to do anything on it I have to watch an add!! It is so annoying!!"` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id508162450
2. **Price, quotas, watermarks and paywalls** (`43` reviews, `4` sources, avg `1.4*`, rank score `34.4`)
   Free users hit hard scan-count send limits, degraded resolution gates, and expensive recurring subscriptions.
   - `"Terrible if you want more than five scans to send they try to make you pay."` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id1992574222
   - `"I use it a couple times a month when my work needs me to send in paperwork, but not frequently enough to warrant $50-$70/yr."` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id18912220
3. **Billing, cancelling, trials and refunds *(thin — single source)*** (`18` reviews, `1` source `app-store`, avg `1.2*`, rank score `17.4`)
   Unexpected $60 auto-renewals after free trials and surprise Pro upgrades during app updates. *(Feeds `/replica-launch` pricing & zero-dark-pattern policy.)*
   - `"Do NOT sign up for the free trial because they say they will remind you before charging you SIXTY DOLLARS for a scanning app and they won’t."` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id117650046
   - `"I clicked the “update” and it enrolled me to premium account without me knowing"` — (`app-store`, `2*`) https://itunes.apple.com/us/reviews/id533603309
4. **Updates degraded the app or broke paid access** (`16` reviews, `4` sources, avg `1.4*`, rank score `11.0`)
   Longtime free and previously paid users feel penalized by bloated UI updates and intrusive upsells.
   - `"J’ai acheté CamScanner Pro au départ et là ils me bourrent de pubs. J’ai acheté la version PRO et maintenant ils mettent des pubs partout."` — (`app-store`, `1*`) https://itunes.apple.com/ca/reviews/id165450489
   - `"I have been getting more and more frustrated with CamScanner as the UI degrades with each version push, even as a paid user."` — (`hacker-news`) https://news.ycombinator.com/item?id=37595109
5. **Privacy, malware history and permissions** (`27` reviews, `3` sources, avg `1.0*` rated, rank score `8.8`)
   Historical ad-SDK Trojan alerts and privacy policy skepticism drive privacy-sensitive users away.
   - `"I usually use CamScanner to scan my documents. After updating to the last version, ESET told me I have to remove it, because this app has Trojan"` — (`stackexchange-android`) https://android.stackexchange.com/questions/215184/camscanner-trojan-detected-by-eset
   - `"You need to grant them all sorts of permissions and their privacy policies, oft times, leaves a lot to be desired."` — (`hacker-news`) https://news.ycombinator.com/item?id=20831052
6. **Degraded image quality and forced compression** (`20` reviews, `4` sources, rank score `7.1`)
   Users report scan sharpness intentionally gated behind paid tiers, image quality degrading over time, and compression when transferring externally.
   - `"Genuinely useless app at this point, it intentionally kills the quality and makes it to where the apps only useable if you pay them $9000"` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id1783192655
   - `"am endlessly frustrated that after I get a good image, it degrades over time. I have to go back and rescan musical scores to be able to read the details."` — (`app-store`, `4*`) https://itunes.apple.com/us/reviews/id163494704
7. **Sync, updates and lost documents** (`10` reviews, `5` sources, avg `1.0*` rated, rank score `3.7`) & **Bugs and crashes** (`13` reviews, `3` sources, avg `2.2*`, rank score `5.7`)
   App updates wiping local files and frozen ad overlays interrupting exports.
   - `"An absolute nightmare! After the update, all the files that were stored on this device within the CamScanner app have disappeared!"` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id929353539
   - `"To make matters worse there is no share button so I can’t share it the good old fashioned way, either."` — (`app-store`, `1*`) https://itunes.apple.com/ca/reviews/id1529572105

*Thin complaint themes (`<3` reviews or `1` source):* `Slow, laggy, heavy` (`3` reviews, `1` source), `Login and account problems` (`2` reviews, `2` sources), `Support that does not answer` (`2` reviews, `2` sources).

---

## 2. What Is Missing (Asked For by Name)

1. **Cross-platform desktop (Windows/Mac/Linux) & iPad-optimized post-scan editor** (`35` reviews, `5` sources, score `11.1`)
   Users frequently capture handwritten notes or hold existing photos/PDFs and want clean cropping, deskewing, and enhancement on desktop or iPad without mobile adware.
   - `"I frequently scan handwritten notes using my mobile phone, but I prefer to do the final editing and processing on my Windows 11 PC."` — (`stackexchange-softwarerecs`) https://softwarerecs.stackexchange.com/questions/93823/camscanner-pdf-scanner-alternative-for-windows-pc-for-color-filter
   - `"Not Optimized For iPad. Please make the app fully optimized for iPads."` — (`app-store`, `4*`) https://itunes.apple.com/us/reviews/id890082805
2. **Predefined batch auto-filter presets on imported photos/PDFs** (`13` reviews, `5` sources, score `5.2`)
   Desktop alternatives like NAPS2 require tuning per-page sliders manually; users want 1-click batch `Magic Color` / B&W / flatten presets.
   - `"I am specifically looking for a solution that offers batch processing or predefined auto-filters for document enhancement, which NAPS2 lacks."` — (`stackexchange-softwarerecs`) https://softwarerecs.stackexchange.com/questions/93823/camscanner-pdf-scanner-alternative-for-windows-pc-for-color-filter
3. **Frictionless lossless transfer to PC / Markdown vaults (Obsidian) without lossy chat apps** (`14` reviews, `4` sources, score `4.3`)
   Sending small hourly batches via email/Telegram compresses images or risks leaking work chats.
   - `"I am writing my notes by hand in paper and scanning them using camscanner to put into my obsidian vault... I tried telegram but it is compressing my images."` — (`stackexchange-softwarerecs`) https://softwarerecs.stackexchange.com/questions/90487/software-to-transfer-files-from-camscanner-on-android-to-pc
4. **Attach multiple PDFs to a single email** (`Teams and sharing` `8` reviews, `3` sources + direct feature request)
   - `"The one feature I wish it had, is the ability to attach multiple PDFs to a single email."` — (`app-store`, `1*`) https://itunes.apple.com/us/reviews/id18912220

---

## 3. What Is Unsolved (Underserved Jobs & Segments)

1. **Desktop & Linux/Windows Note-Takers Processing Existing Photos/Scans:** Tools either scan directly from flatbed hardware (lacking photo perspective/color filters) or force phone-first adware (`softwarerecs:94852`, `softwarerecs:93823`, `softwarerecs:34720`). Nobody pairs mobile capture cleanly with an instant ad-free desktop batch processor & local clipboard/Obsidian exporter.
2. **Deadline-Bound Students Submitting Exams & Homework:** Students under timed upload portals literally suffer missed deadlines (`id30538560`, `id1823350092`, `id1012151892`) when forced through pre-save ads and unpredictable multi-MB PDF exports (`hn:35278398`). They need guaranteed zero-ad express capture plus explicit file-size ceiling targeting (`<2 MB` / `<5 MB`).
3. **Privacy-First Professionals, Musicians & Field Workers Requiring Lossless Longevity:** Users scanning sheet music (`id163494704`), architectural/construction sheets (`id248242712`), and legal/tax paperwork (`hn:32443638`) cannot risk an update wiping local storage (`id929353539`), opaque telemetry, or compression degrading archival readability.

---

## 4. Ranked Fix Plan (Top 7 High-Leverage Additions -> `features.csv` `original=no`)

| # | Fix / Feature to Build | Size | Owner Skill | Evidence |
| --- | --- | --- | --- | --- |
| 1 | **Strict Local-Only Privacy Airgap Mode** (`S08` toggle + header lock indicator that blocks all outbound API/telemetry/BYOK calls while keeping capture, crop, filters, Tesseract OCR, and client PDF export offline-operational) | `S` | `/replica-build` | Privacy/malware history (`27` reviews, `3` sources; `android:215184`, `hn:20831052`) + Ads/interruption backlash (`78` reviews, `3` sources) |
| 2 | **1-Click Full Local Workspace Archive & Restore (`.zip`)** (export lossless original images, enhanced PNGs, OCR text, and PDF settings in one portable archive + non-destructive import restore) | `M` | `/replica-build` | Sync/updates losing all stored files (`10` reviews, `5` sources; `id929353539`) + Rescanning degraded scans (`20` reviews, `4` sources; `id163494704`) |
| 3 | **Desktop Batch Preset Auto-Enhancement Pipeline** (drag-drop N photos/PDFs on `/app/import` -> apply preset profile e.g. `Magic Color Ink + Dewarp/Creases` across all pages at once via `/api/ai` `cv_enhance` -> export clean merged PDF) | `M` | `/replica-build` | Desktop/Linux requests (`35` reviews, `5` sources) + Predefined auto-filter batching (`13` reviews, `5` sources; `softwarerecs:93823`, `softwarerecs:94852`) |
| 4 | **Target File-Size PDF Guarantee (`<2 MB` / `<5 MB` / `<10 MB` / `Lossless`)** (`S22` export ceiling selector running Ghostscript preset search and displaying verified exact byte size before download) | `S` | `/replica-build` | Forced compression quality complaints (`20` reviews, `4` sources; `id1783192655`, `id163494704`) + Student portal deadlines (`id30538560`, `hn:35278398`) |
| 5 | **Lossless Phone-to-PC Instant Inbox + Copy Markdown/Image Bundle for Obsidian/Notes** (`S17`/`S18`/`S24` 1-click clipboard copy + instant Web Dashboard inbox auto-refresh) | `M` | `/replica-build` | PC transfer & Obsidian notes workflow (`14` reviews, `4` sources; `softwarerecs:90487`) |
| 6 | **Multi-PDF Single-Email Pack** (select multiple documents on `/app/files` `S04` -> `"Email Multiple PDFs Together"` in `/api/documents/[id]/email-self` / multi-doc pack endpoint) | `S` | `/replica-build` | Verbatim feature request (`id18912220`: *"ability to attach multiple PDFs to a single email"*) + Teams/sharing (`8` reviews, `3` sources) |
| 7 | **Responsive iPad & Desktop Split-Pane Crop/Filter Studio** (side-by-side live crop/filter workspace on `768px–1440px` tablets & desktop browsers) | `S` | `/replica-design` + `/replica-build` | iPad optimization complaints (`id890082805`, `id534523169`) + Desktop UI requests (`35` reviews, `5` sources) |

*(Pricing fairness, zero-trial-trap pledge, and free-tier messaging route to `/replica-launch`.)*

---

## 5. Positioning Angles

### Option 1 *(Recommended)* — Privacy-First, Zero-Ad Mobile & Desktop Scanner
> **For privacy-conscious students, researchers, and office workers** who hate scanning sensitive documents through ad-flooded, subscription-trapped apps that silently degrade quality and hold scans hostage behind updates, **DocScanner Suite** gives you instant zero-ad mobile-to-PC scanning, strict offline airgap mode, lossless ZIP backups, and unlocked 41-language OCR.
> **Evidence:** Ads and pre-save interruptions (`78` reviews across `3` sources), Price/quotas/watermarks/paywalls (`43` reviews across `4` sources), and Privacy/malware history/permissions (`27` reviews across `3` sources).

### Option 2 — Desktop & Knowledge-Worker Note Workflow
> **For Windows, macOS, Linux, and iPad note-takers** who hate tweaking tedious per-page image sliders or losing sharpness over messaging apps just to transfer phone scans into Obsidian or clean PDFs, **DocScanner Suite** runs predefined batch auto-filters across imported photos and lands lossless PDFs + Markdown directly in your desktop workspace.
> **Evidence:** Desktop/iPad/Linux requests (`35` reviews across `5` sources), Predefined batch auto-filters (`13` reviews across `5` sources), and PC transfer/local workflows (`14` reviews across `4` sources).

### Option 3 — Reliable Exam & Submission Utility
> **For deadline-driven students and field professionals** who hate losing scans to forced app updates or missing portal cutoffs behind unskippable video ads and unpredictable trial traps, **DocScanner Suite** delivers interruption-free capture, guaranteed `<2 MB`/`<5 MB` portal PDF sizing, multi-PDF emails, and self-owned local backups.
> **Evidence:** Ads and pre-save interruptions (`78` reviews across `3` sources), Degraded quality & compression (`20` reviews across `4` sources), and Sync/updates/lost documents (`10` reviews across `5` sources).

**Why Option 1 wins:** It speaks directly to the #1 and #2 verified pain themes (`121` combined review hits across 3–4 sources) while bundling privacy airgap + full offline backup + zero-ad desktop transfer as concrete product proofs rather than vague marketing promises.
