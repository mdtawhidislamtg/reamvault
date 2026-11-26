# Recon map: CamScanner (Android + Web Companion)

Scope: Complete Document Scanner & PDF Productivity Suite (all publicly documented Free and Premium capabilities across Android mobile and Web companion tools/dashboard, built 100% free with no paywalls, subscriptions, ads, usage quotas, or forced watermarks)
For: Personal or internal business tool (own code, own backend & object storage, official APIs, and legally usable libraries)
Date: 2026-11-26

> **Clean-Room & Terms Notice:** [CamScanner.apk](file:///root/doc-scanner-replica/CamScanner.apk) in the workspace was **never inspected, unpacked, or decompiled**. CamScanner's Terms of Service explicitly prohibit reverse engineering and using an account/service to build a competing product, so this reconnaissance relies exclusively on public web pages, public API/agent documentation, app store listings, public reference screenshots (`replica/screens/`), and public press/help sources. Features or sub-flows that could not be verified from public sources are explicitly marked `unknown` with limitations documented below and in [features.csv](file:///root/doc-scanner-replica/replica/features.csv).

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Official website & tools nav | https://www.camscanner.com/ | Verified scan modes, online PDF tools list, AI enhancements diagram, language switcher |
| 2 | Official FAQ & Help Center | https://www.camscanner.com/faq | 6 categories (182 total Qs); `Editing & OCR` (58 Qs) fully read; remaining tabs dynamic/JS |
| 3 | Google Play Store listing | https://play.google.com/store/apps/details?id=com.intsig.camscanner&hl=en&gl=us | Android package `com.intsig.camscanner`, core feature pitch, subscription model, fax notes, 8 screenshots (`gp-01.png`–`gp-08.png`) |
| 4 | Apple App Store listing | https://apps.apple.com/us/app/camscanner-pdf-scanner-app/id388627783 | Direct fetch hit HTTP 429; feature summary gathered via web search |
| 5 | Agent API Docs (Overview) | https://www.camscanner.com/agent-docs/ | Official public capability catalog (`Skill`, `MCP`, `CLI`) and changelog |
| 6 | Agent Docs: Scan Enhancement | https://www.camscanner.com/agent-docs/capabilities/scan-enhancement/ | Filters, shadow/moiré/dot/handwriting removal, upscaling, old-photo restoration |
| 7 | Agent Docs: OCR & Extraction | https://www.camscanner.com/agent-docs/capabilities/ocr/ | Plain text OCR, math formula extraction, structured invoice/receipt JSON fields |
| 8 | Agent Docs: Format Conversion | https://www.camscanner.com/agent-docs/capabilities/conversion/ | Supported input/output matrix (PDF, JPG/ZIP, Word, Excel, PPT, TXT, Markdown, 40 MB Office cap) |
| 9 | Agent Docs: Protection & Auth | https://www.camscanner.com/agent-docs/capabilities/document-protection/ | Text watermarks, watermark removal (100-page PDF limit), tamper & AI-image risk detection |
| 10 | Agent Docs: Batch Processing | https://www.camscanner.com/agent-docs/capabilities/batch-processing/ | Up to 100 images/batch merged in explicit order to PDF, Word, Excel, or TXT/Markdown |
| 11 | Agent Docs: Cloud Doc Mgmt | https://www.camscanner.com/agent-docs/capabilities/cloud-document-management/ | Folder tree, combined search (keyword/time/type/OCR), move, download PDF or JPG ZIP |
| 12 | Agent Docs: Translation & Edit | https://www.camscanner.com/agent-docs/capabilities/translation-editing/ | Layout analysis (text/table/image/stamp regions, char indexes), replace/delete/move, translation |
| 13 | Agent Docs: Changelog/MCP/CLI | https://www.camscanner.com/agent-docs/changelog/ | Also `/platforms/for-agents/mcp/` and `/cli/`; versioned rollout history (`v1.1.1`–`v1.1.8`) |
| 14 | Web Online PDF Tools | https://www.camscanner.com/merge-pdf | Also `/extract-pdf-pages`, `/sign-pdf`, `/protect-pdf`; browser upload/cloud import -> process -> download |
| 15 | Security & Compliance Center | https://www.camscanner.com/security | ISO/IEC 27001, 27701, 20000 certifications; 256-bit SSL, DLP claims |
| 16 | Smart Devices Store & Terms | https://www.camscanner.com/smartdevice | Also `https://store.camscanner.com/policies/terms-of-service` (hardware products out of scope) |
| 17 | Enterprise Portal | https://www.camscanner.com/globalenterprise | Client-side shell; team collaboration concepts corroborated via public docs/search |
| 18 | 2025 AI Capabilities Release | https://www.globenewswire.com/news-release/2025/01/08/3006188/0/en/camscanner-elevates-ai-offerings-for-smarter-work-and-learning-in-2025.html | CS AI, Solver AI, Formula Extraction, Auto Page-Turn, Magic Pro Filter |
| 19 | Official Video Archive | https://www.youtube.com/@CamScanner_Archive/videos | Public walkthrough & feature showcase archive |
| 20 | Pricing & Tier Comparisons | https://www.camscanner.com/user/premium/index | Client-rendered shell; Free vs Premium gating gathered from `/faq` + Play Store + public comparisons |

## Core loop

Capture or import paper documents, IDs, books, or PDFs on Android (or upload on Web), auto-detect edges and enhance readability with clean filters, extract/convert/edit/sign/protect them into watermark-free high-definition PDFs or Office files, and organize, search (by OCR text and tags), sync, and share them securely across devices—with zero paywalls, ads, or quotas.

## Screens

Platform tags: `[Android]` mobile app screens (`S01`–`S25`), `[Web]` companion portal & online tools (`S26`–`S30`).

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | App Lock / Splash `[Android]` | App launch when App Lock enabled | Gate sensitive local library | PIN keypad, pattern grid, biometric prompt, unlock fallback | locked, error/cooldown, unlocked, disabled |
| S02 | Sign In & Account Auth `[Android]` | Onboarding or `Me > Sign In` | Connect to self-hosted cloud sync (optional in local-first clone) | Email/password inputs, OAuth buttons, "Continue Offline / Local Only" CTA, password reset link | idle, loading, error, offline |
| S03 | Home Dashboard `[Android]` | Bottom nav tab `Home` | Recent scans & 1-tap capture/tool launchpad | Search bar, sync badge, quick-action tiles (Smart Scan, ID Card, Import PDF/Images, OCR, Test Eraser, PDF Tools), recent docs feed, camera FAB | empty onboarding, loading, filled, offline badge, sync error |
| S04 | Files & Folders Library `[Android]` | Bottom nav tab `Files` | Browse nested folders, filter/sort docs, batch select | Breadcrumb/folder tree, list/grid toggle, sort dropdown, tag filter chips, doc cards (thumbnail, page count, PDF badge, sync icon), multi-select bar | empty, loading, filled, multi-select, locked folder prompt |
| S05 | Smart Search & Tag Manager `[Android]` | Tap search bar on `S03`/`S04` or `Tags` drawer | Find docs by filename, tag, date, type, or OCR full text; manage tags | Search input, filter chips (Date, Type, Tags), tag CRUD list with color dots, OCR snippet highlights | empty query, recent searches, results, zero results |
| S06 | Shared With Me & Team Hub `[Android]` | `Files > Shared` or side drawer | Access shared folders/docs from teammates | Shared folder list, role badges (Viewer/Editor/Commenter), activity indicator, invite action | empty, loading, filled, permission denied |
| S07 | Tools Directory `[Android]` | Bottom nav tab `Tools` | Entry point to all PDF, Conversion, Scan, and AI tools | Categorized tool grid (Convert, Edit PDF, Scan Modes, AI Tools), `Document Conversion Results` link | default, job running badge, empty history |
| S08 | Me / Profile & Settings `[Android]` | Bottom nav tab `Me` | Manage account, sync rules, defaults, security, storage | Profile header, storage meter, `Sync` settings, `Doc Scan` settings, `Export/PDF` settings, `App Lock`, `OCR Languages`, `Recycle Bin`, `Clear Storage`, `Help/FAQ` | signed-in, local-only, syncing, error |
| S09 | Recycle Bin / Trash `[Android]` | `Me > Recycle Bin` or drawer `Trash` | Recover or permanently purge deleted docs/folders | Deleted items list with deletion date, `Restore`, `Delete Permanently`, `Empty Trash` | empty, filled, confirm purge modal |
| S10 | Camera Capture `[Android]` | Tap Camera FAB on `S03`/`S04` | Capture scans in specialized modes | Top bar (Close, Flash, HD toggle, Star default filter, `...` menu: Auto-Crop, Auto-Capture, Orientation, Grid); viewfinder with live edge polygon; bottom mode rail (`Single`, `Batch`, `ID Card`, `Book`, `PPT`, `Question`, `Word`, `Excel`, `Extract Text`, `Timestamp`, `QR`); Album import, shutter, batch thumbnail badge | permission denied, live preview, auto-capturing, batch queued, low-light warning |
| S11 | ID Card & Passport Capture `[Android]` | Mode `ID Card` in `S10` (seen in `gp-04.png`) | Guided front/back card capture onto composite A4 sheet | Template preview card (`ID Card`, `Passport`, `Driver License`, `Bank Card`, `More IDs`), `Make it now` CTA, front/back step overlay, anti-theft watermark prompt | template picker, capturing front, capturing back, composite preview |
| S12 | Book Dual-Page Capture `[Android]` | Mode `Book` in `S10` | Scan open 2-page spread and split/flatten pages | Landscape A/B split overlay, center green dashed spine guide, A/B page selector, `Auto Page-Turn` toggle | aligning, captured A/B, reviewing split pages |
| S13 | Import Gallery & Docs Queue `[Android]` | Album icon on `S10` or `Import` on `S03`/`S04` | Import multiple photos or existing PDF/Office files | Media picker grid, file browser (`PDF/DOCX/XLSX/PPTX`), batch reorder/crop option, file size check | permission denied, selecting, importing, unsupported/corrupt error |
| S14 | Crop, Perspective & Rotate `[Android]` | Post-capture screen or `Edit > Rotate & Crop` (`gp-01.png`) | Adjust 4-corner perspective warp & page orientation | Interactive quad border + 8 handles + corner zoom loupe, `Auto-Fit`, `Full Image`, `Rotate L/R`, `Batch Rotate`, page carousel (if batch) | single page, batch carousel, processing |
| S15 | Filter & AI Enhancement `[Android]` | `Next` from `S14` or `Edit > Filter` | Clean shadows/noise and maximize legibility | Filter strip (`Original`, `Lighten`, `Magic Color`, `Grayscale`, `B&W`, `Eco`, `Remove Shadow`, `Enhance & Sharpen`, `Super/HD`), Brightness/Contrast/Detail sliders (on active filter tap), AI clean toggles (Creases, Bleed-through, Fingers, Moiré/Dots), `Apply to All/Selected` | previewing, tuning sliders, AI processing, error |
| S16 | Document Detail (Multi-Page) `[Android]` | Tap document card on `S03`/`S04` (`gp-08.png`) | Inspect, reorder, batch-edit, and export multi-page doc | Editable header title, tag chips, page grid with drag-reorder & multi-select, imported-PDF indicator badge, bottom bar (`+ Add Page`, `Share`, `PDF`, `OCR/Word`, `More`), overflow (`PDF Password`, `PDF Settings`, `Collage`, `Merge`, `Rename`, `Move`, `Print`) | single-page, multi-page, multi-select mode, password-locked prompt, syncing |
| S17 | Page Detail (Single Page) `[Android]` | Tap a page inside `S16` (`gp-03.png`, `gp-06.png`) | View/edit one page and switch between image & OCR text | Top bar (`<- 01`, Re-crop, Share, `...`); segmented control `Image | Text`; bottom bar (`Rotate`, `Markup`, `Word`, `Signature`, `Note`); secondary actions (`Filter`, `Insert Text`, `Brush`, `Watermark`, `Anti-Theft`, `AI Erase`, `Retake Page`, `Comments`) | image view, text overlay, editing, loading |
| S18 | OCR, Translate & Word Export `[Android]` | `Word`/`OCR` on `S17` or `Extract Text` mode (`gp-05.png`, `gp-07.png`) | Extract, edit, translate, and export text/tables | Top bar (`<`, editable page title, `Image | Word` toggle); highlighted text + selection handles; Local vs Cloud OCR switch, 40+ language picker (<=2 recommended); bottom bar (`Identification range`, `Translate`, `Copy text`, `Export as Word/TXT/MD`) | recognizing, result ready, editing, translating, no-text error, offline fallback |
| S19 | Markup, Text Box & AI Erase `[Android]` | `Markup` / `Edit` on `S17` | Annotate, redact, watermark, or erase handwriting/marks | Brush/highlighter/blackout pen tool, `Insert Text` boxes (color + pinch resize), `Note`, `Stamp`, `Watermark`, `Anti-Theft` (text, color, opacity, size), `AI Erase Marks`, Undo/Redo | tool active, dirty unsaved, saving, error |
| S20 | E-Signature & Stamp Studio `[Android]` | `Signature` on `S17` or `Edit > Sign` (`gp-06.png`) | Create, store, and place signatures or stamps | Signature template tray (unlimited in clone), draw canvas, camera scan paper signature, import PNG/JPG, stamp presets (color/thickness), interactive rotate/resize box, `Apply to All Pages` | empty tray, creating signature, placing box, applied |
| S21 | Collage / Jigsaw & Long Image `[Android]` | `S16 > ... > Collage` or `Share > Long Image` | Combine IDs/pages onto single A4 layout or vertical strip | Template selector (1x2, 2x2, ID A4, vertical stitch), spacing/border/background toggles, live sheet preview | selecting pages, layout preview, exporting |
| S22 | PDF Preview & Properties `[Android]` | `PDF` button on `S16` (`gp-08.png`) | Configure PDF output specs, compression, and password | Live paginated PDF preview, `Reduce Size` compression presets, `PDF Settings` (Size: A4/Letter/A3/A5/Legal; Orientation; Margins; Page Numbers), `PDF Password` modal (`Enter` + `Re-enter`), Export/Share/Print | previewing, compressing, password-modal, error |
| S23 | PDF Tools & Converter Workspace `[Android]` | `S07` Tools tab or `S16 > More` | Merge, Split, Extract, Delete, Rotate, Reorder, Convert PDFs | Multi-file picker (across folders), page thumbnail selector with range input, output format selector (`Word`, `Excel`, `PPT`, `JPG`, `Long Image`, `TXT`, `MD`), progress queue, `Conversion Results` list | picking files, configuring pages, converting, completed, file-too-large/corrupt error |
| S24 | Share & Export Action Sheet `[Android]` | `Share` on `S04`/`S16`/`S17` (`gp-08.png`) | Deliver docs in any format via local, cloud, or link | Quick format tiles (`PDF`, `JPG`, `Long Image`, `Word`, `Excel`, `TXT`), `Email to Myself`, `Share as Link` (password + expiry + role), Cloud drives (`Google Drive`, `Dropbox`, `OneDrive`, `Box`, `Evernote`), `Wireless Print`, OS Share Sheet | default, link-config, password-modal, offline queued |
| S25 | Specialized AI Utilities Hub `[Android]` | `S07` Tools or `S10` specialized modes | Run Test Eraser, Photo Restore, Receipt JSON, Formula, Tamper, Ask/Solver AI, Measure, CountCam | Tool-specific input capture/import, preview split slider (Before/After), structured JSON/LaTeX/chat output card, `Save to Document/Cloud` | idle, processing (internet/key required), result ready, unverified sub-UI (`unknown`) |
| S26 | Web Landing & Tools Directory `[Web]` | `https://your-domain/` (mirrors `camscanner.com`) | Public web entry to browser PDF tools & sign-in | Hero, categorized tool menu (Scan info, Convert PDF, Edit PDF, Organize, Protect, Sign), `Use Web App` / `Sign In` CTA | anonymous visitor, signed-in |
| S27 | Web Sign-In / Registration `[Web]` | `/login` | Authenticate into web workspace | Email/password form, OAuth providers, QR-code scan-from-Android login (`unknown` exact layout) | idle, loading, error |
| S28 | Web Cloud Dashboard `[Web]` | `/file/recent` (signed-in) | Manage cloud library on desktop browser | Left sidebar (`My Documents`, `Shared with me`, `Tags`, `Trash`, Storage bar), search bar (title/OCR/date/type), drag-drop uploader, folder tree, doc grid/list, batch toolbar | empty, loading, filled, uploading, error |
| S29 | Web Document Viewer & Collaboration `[Web]` | Click doc in `S28` | Inspect, reorder, OCR, annotate, sign, comment, and share | Multi-page thumbnail rail, large page canvas, OCR text side panel, comment thread, share-link modal (password + expiry), Download (`PDF`, `JPG ZIP`, `Word`, `Excel`) | viewing, editing, saving, permission denied |
| S30 | Web Online PDF Tool Workspace `[Web]` | `/merge-pdf`, `/split-pdf`, `/sign-pdf`, `/protect-pdf`, `/pdf-to-word`, etc. | Browser-based file processing without installing app | Drag-drop zone + "Import from Cloud" button, page grid / reorder / form controls, primary action button (`Merge`, `Sign`, `Protect`), result download + Save to Cloud | dropzone, configured, processing, result ready, error |

## Flows

```
F01 First-Run Single Scan to Watermark-Free HD PDF Export
    S03 Home -> S10 Camera (Single, HD on) -> S14 Crop/Warp -> S15 Filter (Magic Color) -> S16 Document Detail -> S22 PDF Preview -> S24 Share/Save
    happy path clicks: 6 (FAB -> Shutter -> Confirm Crop -> Confirm Filter -> PDF -> Save/Share)
    edge: camera permission denied (fallback to S13 gallery import), blurry/dark frame, auto-crop misses corner (manual quad adjust)

F02 Batch Multi-Page Scan, Bulk Edit & Combined PDF Export
    S03 Home -> S10 Camera (Batch mode, multiple shots) -> S14 Batch Crop/Rotate carousel -> S15 Filter (Apply to All Pages) -> S16 Document Detail (drag reorder) -> S22 PDF Preview (A4, Page Numbers, Compress) -> S24 Export
    happy path clicks: 5 + N shots
    edge: accidental duplicate shot (delete in carousel), mixed portrait/landscape pages (Batch Rotate), low memory on >50 high-res pages (stream disk cache)

F03 ID Card / Passport 2-Sided Copy onto Single A4 Page
    S03/S10 -> S11 ID Card Picker (select ID/Passport/Bank Card -> Make it now) -> capture Front -> capture Back -> S14/S15 Auto-align A4 composite -> S19 Optional Anti-Theft Watermark -> S24 Print/Export PDF
    happy path clicks: 7
    edge: unsupported card dimensions (fallback to Collage/Jigsaw S21), glare on laminated card, extracting unformatted original later (long-press -> Extract ID)

F04 Open Book Dual-Page Scan & Spine Dewarp
    S10 Camera (Book mode, landscape) -> S12 Dual A/B Overlay (align binding on center line, optional Auto Page-Turn) -> capture spreads -> auto-split A & B into separate pages + curve flatten -> S16 Document Detail -> S22 PDF Export
    happy path clicks: 4 + N spreads
    edge: finger holding corners (trigger Finger Occlusion removal), curved inner margin text, auto page-turn triggers prematurely (manual undo/retake)

F05 OCR Text Extraction, Translation & Word/Excel Conversion
    Path A (From saved doc): S16 -> S17 Page Detail -> tap Word/OCR -> S18 OCR Screen (select <=2 languages, Identification range) -> edit/copy or Translate or Export .docx/.xlsx/.txt
    Path B (Direct mode): S10 Camera (Scan to Word / Scan to Excel / Extract Text) -> S14 Crop -> S18 Result -> S23 Conversion Results
    happy path clicks: 4
    edge: offline mode falls back to fast local OCR (no cloud layout/translation), table outer border cropped out (warn user on blank Excel conversion), >100 MB PDF (prompt split first)

F06 E-Signature Creation & Multi-Page Signing
    S16 -> S17 Page Detail -> tap Signature -> S20 Signature Studio (draw / scan white-paper sig / import PNG) -> place & resize/rotate box -> optional "Apply to All Pages" -> save/export signed PDF via S22/S24
    happy path clicks: 6 (first time) / 4 (saved template)
    edge: non-transparent PNG signature background (auto threshold background to alpha), electronic PDF signature vs image-page signature handling

F07 Document Markup, Text Box, Redaction & Anti-Theft Watermark
    S17 Page Detail -> tap Markup/Edit -> S19 Editor (Brush/Highlight/Blackout, Insert Text, Note, Regular Watermark or Anti-Theft tiled watermark) -> save non-destructive layer or watermarked export copy
    happy path clicks: 5
    edge: user wants to undo blackout redaction later (keep non-destructive edit layer on original, flatten only on exported copy), font size/color adjustment

F08 PDF Merge, Split, Organize & Compress
    S07 Tools (or S30 Web Tool) -> S23 PDF Workspace -> pick multiple PDFs/docs across folders (Merge) OR single PDF (Split/Extract/Delete/Rotate/Reorder/Compress) -> configure range/order/quality -> process -> save to S04 Files & S23 Conversion Results
    happy path clicks: 5
    edge: password-protected input PDF (prompt decrypt password first), >40 MB Office conversion limit, empty page selection guard

F09 Encrypted PDF & Expiring Share Link
    S16 Document Detail -> Overflow / Share -> S22 `Set PDF Access Password` (`gp-08.png`) OR S24 `Share as Link` (set access password + expiration date + view/edit role) -> copy link / export encrypted PDF
    happy path clicks: 5
    edge: mismatched password re-entry, expired link visited by recipient (410 expired screen), recipient forgot password (owner resets/regenerates)

F10 Library Organization, Full-Text Search & Recycle Bin Recovery
    S04 Files -> create nested folder / apply custom tags / rename via template -> S05 Search (keyword + OCR text + tag + date filter) -> delete doc -> S09 Recycle Bin -> Restore or Permanent Delete
    happy path clicks: 4 (search) / 3 (restore)
    edge: search while OCR background job still pending (show partial-index badge), deleting non-empty folder (move subtree to Trash preserving parent path for restore)

F11 Offline-First Sync, Web Handoff & Cloud Auto-Upload
    Scan offline on Android (S10->S16) -> queued in local sync log -> network restored (respecting Wi-Fi-only toggle on S08) -> background upload to own S3/API -> visible immediately in S28 Web Dashboard -> optional auto-upload webhook to Google Drive/Dropbox/OneDrive
    happy path clicks: 0 (automatic once configured)
    edge: same document edited on Android & Web while offline (version conflict banner: keep both or choose newer), OAuth token revoked on third-party drive

F12 Shared Folder Collaboration & Page Comments
    S04 Files -> Share Folder / Invite Collaborator -> assign role (Viewer / Commenter / Editor) -> collaborator views in S06 (Android) or S28/S29 (Web) -> adds page comments/notes -> owner reviews notifications
    happy path clicks: 5
    edge: Viewer attempts edit/delete (blocked with clear permission state), collaborator removed mid-session (sync revokes access)

F13 App Lock & Private Folder Protection
    S08 Me -> Enable App Lock (PIN/Pattern/Biometric) + optionally lock specific folders -> background/relaunch app -> S01 App Lock prompt -> unlock to access S03/S04
    happy path clicks: 4 (setup) / 1 biometric touch (unlock)
    edge: biometric failed 5x (fallback to PIN), forgotten PIN recovery via verified account/local recovery key

F14 Browser Online PDF Tool Flow
    S26 Web Landing -> pick tool (e.g., `/merge-pdf`, `/sign-pdf`, `/protect-pdf`) -> S30 Workspace -> drag-drop local file or import from S28 Cloud -> configure order/signatures/password -> Process -> Download result or Save to Cloud
    happy path clicks: 4
    edge: anonymous upload size limits, unsupported legacy format, browser tab closed mid-job

F15 Specialized AI Document Flows (Test Eraser, Invoice JSON, Photo Restore, PPT)
    S03/S07/S10 -> pick specialized tool (`Test Paper Eraser`, `Receipt/Invoice`, `Photo HD Restore`, `PPT/Slide`, `Formula`, `Tamper Check`) -> capture or import -> S25 Processing & Preview -> export JSON/LaTeX/image/PDF
    happy path clicks: 4
    edge: offline state (AI endpoints require connectivity unless local model bundled), poor handwriting/faded contrast, low-confidence tamper/receipt field flagged as uncertain

F16 Wireless Print & Email-to-Myself Quick Output
    S16 Document Detail -> S24 Share Sheet -> tap `Wireless Print` (Android PrintManager / IPP discovery) OR `Email to Myself` (auto-filled bound email + PDF/JPG attachment)
    happy path clicks: 3
    edge: no printer discovered on LAN, email attachment exceeds SMTP limit (auto-prompt compress PDF or Share as Link)
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Bottom Navigation Bar | 4-tab mobile bar (`Home`, `Files`, `Tools`, `Me`) + center/floating Camera FAB | active, inactive, badge count | S03, S04, S07, S08 |
| Top App Bar | Back+Title+Actions, Search Header, Selection Mode Bar, Camera Overlay Bar | default, scrolling, multi-select, dark camera overlay | S03–S25 |
| Segmented Toggle (`Image \| Text` / `Image \| Word`) | 2-option pill/underline tab switcher | active, inactive, disabled (while OCR loading) | S17, S18 (`gp-03.png`, `gp-05.png`) |
| Document Card / Grid Tile | List row, Grid thumbnail card, Shared card, Trash card | normal, selected checkbox, syncing spinner, sync-error, password-locked badge | S03, S04, S05, S06, S09, S28 |
| Folder Breadcrumb & Tree Node | Horizontal breadcrumb, collapsible sidebar tree | collapsed, expanded, active, locked | S04, S06, S28 |
| Tag Chip & Tag Picker | Colored pill chip, removable filter chip, add-tag input | unselected, selected, editable | S04, S05, S16, S28 |
| Camera Quad Overlay & Loupe | Live polygon edge detector, 8-handle perspective cropper + corner zoom loupe | auto-snapped, dragging corner, invalid/self-intersecting quad | S10, S14 |
| Filter Carousel & Parameter Sliders | Horizontal thumbnail strip (`Original`, `Lighten`, `Magic Color`, `Grayscale`, `B&W`, `Eco`, `Remove Shadow`, `Enhance`) + slider drawer | unselected, active (shows slider trigger), processing | S15 |
| Bottom Action Toolbar | Icon+label horizontal toolbar (dark translucent or white card) | enabled, disabled, active tool (`Rotate`, `Markup`, `Word`, `Signature`, `Note`) | S16, S17, S18 (`gp-03.png`, `gp-05.png`) |
| Interactive Transform Box | Bounding box with 4 corner resize/rotate handles + `...` context menu (`Apply to All Pages`) | idle, dragging, scaling, rotating | S19, S20 (`gp-06.png`) |
| Modal Dialog & Bottom Sheet | Confirmation modal, Password input modal (`Enter` + `Re-enter`), Share action sheet with format tiles + list actions | closed, open, validation error, loading | S01, S09, S16, S22, S24 (`gp-08.png`) |
| Web Drag-and-Drop Dropzone | Full-width file drop card + cloud import button + progress bar | idle, drag-over, uploading, processing, error | S28, S30 |
| Status Toast & Progress Banner | Sync progress bar, OCR/conversion job toast, error retry snackbar | info, progress, success, error | all |

## Inferred data model

```
User              id, email, display_name, avatar_url, password_hash, oauth_providers (json),
                  default_email_self, storage_used_bytes, preferences (json: wifi_only_sync,
                  default_filter, default_page_size, default_ocr_langs, naming_template),
                  app_lock_enabled, app_lock_pin_hash, created_at, updated_at
                  evidence: S01, S02, S08, FAQ "Account & Security", "Sync"
                  confidence: high

Folder            id, owner_id, parent_id (nullable self-fk), name, is_locked, lock_pin_hash,
                  is_trashed, trashed_at, original_parent_id, created_at, updated_at
                  evidence: S04, S09, S28, agent-docs cloud-document-management
                  confidence: high

Document          id, owner_id, folder_id (nullable), title, doc_type (scan | imported_pdf | office_conversion),
                  source_format, page_count, total_size_bytes, is_password_protected, pdf_password_hash,
                  pdf_settings (json: page_size, orientation, margin_mm, show_page_numbers),
                  sync_status (local_only | pending_upload | synced | conflict), version,
                  is_trashed, trashed_at, created_at, updated_at
                  evidence: S03, S04, S16, S22, gp-08.png, FAQ "PDF properties"
                  confidence: high

Page              id, document_id, page_index, raw_image_key, cropped_image_key, enhanced_image_key,
                  crop_quad (json: 4 normalized xy points), rotation_deg (0|90|180|270),
                  filter_mode (original|lighten|magic_color|grayscale|bw|eco|remove_shadow|enhance),
                  filter_params (json: brightness, contrast, detail), ai_enhancements (json:
                  remove_creases, remove_bleed, remove_fingers, remove_moire),
                  retake_parent_page_id, width_px, height_px, created_at, updated_at
                  evidence: S14, S15, S16, S17, FAQ "Filter", "Crop", "Retake This Page"
                  confidence: high

AnnotationLayer   id, page_id, type (brush | highlight | redact | text_box | note | stamp | watermark | anti_theft),
                  payload (json: strokes/text/color/opacity/font_size/rect_norm/rotation),
                  z_index, created_by, created_at, updated_at
                  evidence: S19, gp-03.png, FAQ "Insert Text", "Anti-theft watermark", "Brush"
                  confidence: high

SignatureTemplate id, user_id, name, kind (signature | stamp), image_key (transparent PNG),
                  source_type (drawn | scanned_paper | imported), default_color, stroke_width,
                  created_at
                  evidence: S20, gp-06.png, FAQ "Signature", "Add a stamp" (original caps at 10; clone unlimited)
                  confidence: high

PageSignature     id, page_id, signature_template_id, x_norm, y_norm, width_norm, height_norm,
                  rotation_deg, applied_to_all_pages, created_at
                  evidence: S20, gp-06.png, FAQ "Add signatures in bulk"
                  confidence: high

OCRResult         id, page_id, engine (local_fast | cloud_precise), languages (text[]),
                  raw_text, layout_blocks (json: regions/lines/bboxes/tables/formulas),
                  structured_data (json: optional invoice/receipt fields), translated_text (json),
                  status (pending | completed | failed), updated_at
                  evidence: S18, gp-05.png, gp-07.png, agent-docs OCR & translation-editing
                  confidence: high

Tag               id, owner_id, name, color_hex, created_at
                  evidence: S05, S28, web portal docs
                  confidence: high

DocumentTag       document_id, tag_id, created_at
                  evidence: S04, S05, S28
                  confidence: high

ShareLink         id, document_id, created_by, token, access_role (view | comment | edit),
                  password_hash (nullable), expires_at (nullable), is_revoked,
                  download_allowed, view_count, created_at
                  evidence: S24, S29, Google Play "Share as Link", FAQ "password & expiry"
                  confidence: high

SharedMember      id, resource_type (document | folder), resource_id, user_id, invited_email,
                  role (viewer | commenter | editor), invited_by, accepted_at, created_at
                  evidence: S06, S28, S29, collaboration & shared folder docs
                  confidence: medium (exact granular permission flags on mobile UI are unknown)

PageComment       id, document_id, page_id (nullable), author_id, body, anchor_xy (json nullable),
                  resolved, created_at, updated_at
                  evidence: S06, S17, S29, collaboration commenter role & Note button
                  confidence: medium

ConversionJob     id, user_id, job_type (pdf_to_word | pdf_to_excel | pdf_to_ppt | pdf_to_jpg |
                  img_to_word | img_to_excel | office_to_pdf | merge_pdf | split_pdf | compress_pdf |
                  test_erase | photo_restore | tamper_check | watermark_remove),
                  input_refs (json), options (json), status (queued | running | completed | failed),
                  output_file_key, output_format, error_message, created_at, completed_at
                  evidence: S07, S23, S25, S30, FAQ "Document Conversion Results", agent-docs
                  confidence: high

CloudConnector    id, user_id, provider (google_drive | dropbox | onedrive | box | evernote),
                  encrypted_oauth_tokens, auto_upload_enabled, target_folder_path,
                  filter_tag_ids (json), last_synced_at, status
                  evidence: S08, S24, FAQ & Apple App Store description
                  confidence: medium (exact OAuth conflict/WebDAV support in v7.25 unknown)

SyncOperation     id, user_id, device_id, entity_type, entity_id, operation (upsert | delete),
                  base_version, payload_hash, state (pending | synced | conflict), created_at
                  evidence: S03, S08, F11 offline-first mobile-to-web sync
                  confidence: guess (exact original sync wire protocol/CRDT rules not public)
```

Relationships:
`User 1-n Folder`, `Folder 1-n Folder` (tree), `Folder 1-n Document`, `User 1-n Document`, `Document 1-n Page`, `Page 1-n AnnotationLayer`, `Page 1-1 OCRResult`, `User 1-n SignatureTemplate`, `Page 1-n PageSignature`, `Document m-n Tag` (via `DocumentTag`), `Document 1-n ShareLink`, `Folder/Document 1-n SharedMember`, `Document 1-n PageComment`, `User 1-n ConversionJob`, `User 1-n CloudConnector`, `User 1-n SyncOperation`.

## Feature matrix

See [features.csv](file:///root/doc-scanner-replica/replica/features.csv). Total rows: `128` (`124` counted parity items + `4` skipped). Must: `56`, should: `47`, could: `21`, skip: `4`. Items marked `original=unknown`: `10`.

## Unknowns & Verification Limitations

Per clean-room rules (`no binary inspection/decompilation of CamScanner.apk`) and ToS restrictions (`no authenticated scraping or account testing`), the following details could not be verified from public sources and are explicitly tracked as `unknown`:
1. **Unexpanded FAQ Categories (124 of 182 Qs):** On `/faq`, `Editing & OCR` (58 Qs) is rendered in static HTML, while `Share, Upload & Fax` (31), `Creating & Saving Documents` (26), `Sync & Backup` (15), `Sign-Up & Account` (19), and `Download & Purchase` (33) load dynamically via JS. Key workflows were corroborated via search & public tool pages, but exact wording of unexpanded FAQ answers is `unknown`.
2. **Client-Rendered Pricing & Enterprise Pages:** `/user/premium/index` and `/globalenterprise` render client-side shells without JS execution, and App Store returned HTTP 429; exact localized tier pricing, exact monthly credit quotas for newer AI tools, and enterprise admin console sub-screens are `unknown` (irrelevant to the clone's monetization since the clone is 100% free/unlimited).
3. **App-Only & Newer AI Sub-Screens:** `Measure`, `CountCam`, `Scrollshot`, `Mega Scan`, `Greeting Card`, `Solver AI`, and `AI Tamper Detection` are documented publicly by name and capability, but their exact Android sub-screen layouts, calibration/template presets, and error dialogs are `unknown`.
4. **Exhaustive Settings & Sync Conflict Rules:** Exact full list of `Me > More Settings` toggles in Android v7.25.x, exact auto-capture frame-stability threshold/timer, self-defined naming template token syntax, exact third-party WebDAV/cloud provider additions, and exact multi-device offline sync conflict UI are `unknown`.
5. **Signed-In Web SPA Routes & Collaborator Matrix:** Exact signed-in sub-routes under `/file/recent` and exact granular mobile toggles between `Viewer` / `Commenter` / `Editor` roles are `unknown`.

## Out of scope (cannot or should not be cloned)

- **Ads, Premium paywalls, subscriptions, points/quotas, and forced CamScanner watermarks (`skip`):** Excluded per user requirement; every feature in the clone is 100% free, ad-free, watermark-free, and unrestricted.
- **Remote PSTN international fax carrier service (`skip`):** Sending faxes to physical PSTN fax numbers requires paid third-party telecom fax gateways and per-page billing; out of scope for the standalone software suite unless the user supplies a paid fax API later.
- **CamScanner Smart Devices hardware store & firmware (`skip`):** Physical scanners (`Apex 1 Pro`), thermal printers (`P1`/`P2 Pro`), and stands sold by INTSIG are hardware products; OS wireless printing covers software printing.
- **INTSIG proprietary user network, private APIs, and WeChat Mini Program (`skip`):** The clone uses the user's own backend, database, object storage, and authentication rather than CamScanner's account network or WeChat Mini Program.

## Size

Screens: `30` (`S01`–`S30`: 25 Android + 5 Web). Flows: `16` (`F01`–`F16`). Entities: `16`.
Hard parts:
1. **On-device Android computer vision pipeline** (real-time edge detection, perspective dewarping, book spine curve flattening, shadow/bleed-through/moiré/finger removal at fast mobile frame rates).
2. **Document format fidelity & OCR accuracy** (layout-preserving PDF <-> Word/Excel/PPT conversion, 40+ language offline+cloud OCR, equation/receipt/handwriting-erase pipelines).
3. **Offline-first multi-device sync & conflict resolution** (queued large binary image/PDF uploads across unreliable mobile networks, version conflict merging, encrypted sharing & RBAC).
4. **Full PDF manipulation engine** (client + server rendering, non-destructive annotations/signatures/watermarks vs flattened encrypted PDFs, compression without text blur).

Size: **L (a quarter)** for complete parity across Android + own Cloud Backend + Web Companion.

### Recommended Milestone Roadmap (Preview for `/replica-architect`)

- **M1 — Vertical Slice (Core Android Scanner):** `S03`, `S10`, `S13`, `S14`, `S15`, `S16`, `S17`, `S22`, `S24` (Single/Batch capture, auto-edge + manual crop, core filters, watermark-free HD PDF export & OS share).
- **M2 — Library, Search, Local OCR & Security:** `S01`, `S04`, `S05`, `S08`, `S09`, `S18` (Folders, tags, recycle bin, offline OCR + full-text search, App Lock, PDF password).
- **M3 — Annotations, E-Sign, Collage & Specialized Capture:** `S11`, `S12`, `S19`, `S20`, `S21` (ID/Passport A4, Book A/B split, markup/redaction/text boxes, unlimited signatures/stamps, anti-theft watermark, collage/long image).
- **M4 — Self-Hosted Cloud Sync, Sharing & Web Companion:** `S02`, `S06`, `S26`, `S27`, `S28`, `S29`, `S30` (Own backend + S3 storage, sync queue, expiring/encrypted share links, collaboration/comments, Web dashboard & online PDF tools).
- **M5 — Office Conversions, Print & Cloud Drive Connectors:** `S07`, `S23`, `S24` (PDF <-> Word/Excel/PPT/JPG/TXT, Merge/Split/Compress/Page Numbers, Google Drive/Dropbox/OneDrive auto-upload, Wireless Print).
- **M6 — AI & Niche Productivity Suite:** `S25` + remaining `S10` modes (Test handwriting eraser, AI mark/watermark removal, Invoice/Receipt JSON, Formula extraction, Photo restoration, Translation, Tamper detection, Ask/Solver AI, Timestamp/QR, Measure/CountCam/Scrollshot).
