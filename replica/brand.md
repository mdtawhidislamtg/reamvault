# Brand Guide: ReamVault

Date: 2026-11-27  Positioning basis: **Option 1** from [fixes.md](file:///root/doc-scanner-replica/replica/fixes.md) — privacy-first, zero-ad mobile & desktop document scanner and PDF vault.

---

## 1. Name Exploration & Shortlist

### 20 Candidates Generated Across 5 Styles
- **Descriptive:** `PaperVault`, `CleanScan`, `LocalScan`, `SheetFolio`
- **Compound:** `FolioPress`, `VellumKeep`, `QuireVault`, `ReamVault`, `CrispFolio`
- **Invented:** `Papira`, `Veltra`, `Foliq`, `Tomea`
- **Metaphor:** `Bindery`, `Pressmark`, `PageCairn`, `ClearQuire`
- **Verb:** `VaultIt`, `SheetIt`, `LeafBind`

### Cut to Top 5 (Category Confusion & Spelling Filter)
Excluded names colliding directly with existing store scanners (`Papira`, `Bindery`, `Folio`, `Vellum` variants) or containing `"Cam"`/`"Scan"`/`"Doc"` cues:
1. **`ReamVault`** *(Selected)* — Two concrete English words (`Ream` = bundle of fresh paper + `Vault` = private storage). Instantly spellable on first hearing, fits the offline privacy & desktop vault angle, and showed zero App Store, GitHub, PyPI, npm, or major web conflicts on `2026-11-27`.
2. **`QuireVault`** — Archival folded paper stack + vault; clean `.com`/`.app`/`github` availability, slightly harder to spell `"Quire"` on audio.
3. **`ClearQuire`** — Crisp, clutter-free sheets; `.com`/`.app` unregistered in RDAP, though `Clearquire` exists as a browser invoice PDF helper.
4. **`PageCairn`** — Trail-marker book metaphor; `.app`/GitHub/App Store clean, though `.com` and a self-hosted wiki tool exist.
5. **`VellumKeep`** — Archival parchment metaphor; `.app`/GitHub clean, though `.com` is registered and used by a music moniker.

---

## 2. Screening Checks (`2026-11-27`)

> **Disclaimer:** Automated web, RDAP, package-registry, and Apple Store queries are early screening only—not legal clearance. Run official trademark searches or instruct a trademark attorney before spending on registration or ads. Every gated portal below is honestly marked **`to run`**.

| Candidate | US Trademark (USPTO) | EU Trademark (EUIPO) | Canada (CIPO) | Global (WIPO) | Domain (RDAP) | App Store & Play | Handles (GitHub / PyPI / npm / Social) | Web Search (`"name" app/trademark`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **ReamVault** *(Winner)* | **to run** (Class 9, 42) | **to run** | **to run** | **to run** | `reamvault.com`: `404` unregistered; `reamvault.app`: `404` unregistered (`2026-11-27` RDAP) | Apple App Store exact match: `0` hits (`Penviora` only); Google Play: **to run** directly | GitHub `reamvault`: `404`; PyPI: `404`; npm: `404` (`2026-11-27`); X/IG/TikTok: **to run** | Clean: zero major apps/trademarks returned (`2026-11-27` web search) |
| **QuireVault** | **to run** | **to run** | **to run** | **to run** | `quirevault.com`: `404`; `quirevault.app`: `404` (`2026-11-27` RDAP) | Apple App Store exact match: `0` hits; Google Play: **to run** | GitHub/PyPI/npm `404` (`2026-11-27`); social: **to run** | Clean on web search (`2026-11-27`) |
| **ClearQuire** | **to run** | **to run** | **to run** | **to run** | `clearquire.com`: `404`; `clearquire.app`: `404` (`2026-11-27` RDAP) | Apple App Store exact match: `0` hits; Google Play: **to run** | GitHub/PyPI/npm `404` (`2026-11-27`); social: **to run** | Collision noted (`2026-11-27`): existing client-side PDF invoice tool (`Clearquire`) |
| **PageCairn** | **to run** | **to run** | **to run** | **to run** | `pagecairn.com`: `200` registered; `pagecairn.app`: `404` (`2026-11-27` RDAP) | Apple App Store: `[]` (`0` results `2026-11-27`); Google Play: **to run** | GitHub/PyPI/npm `404` (`2026-11-27`); social: **to run** | Collision noted (`2026-11-27`): live `pagecairn.com` & GitHub wiki tool |
| **VellumKeep** | **to run** | **to run** | **to run** | **to run** | `vellumkeep.com`: `200` registered; `vellumkeep.app`: `404` (`2026-11-27` RDAP) | Apple App Store exact match: `0` hits; `Vellum Scan`/`VellumDoc` exist on Play (`2026-11-27`) | GitHub/PyPI/npm `404` (`2026-11-27`); social: **to run** | Collision noted (`2026-11-27`): `vellumkeep.com` + music moniker; Play `"Vellum"` cousins |

---

## 3. Color Palette & WCAG Verification

CamScanner uses cyan-teal trade dress (`#00aa9a` / `#07494f`, ~`174°` hue); our neutral pre-brand placeholder used blue `#2f5bea`. **ReamVault** moves to **Deep Royal Violet (`#5b21b6`, ~`263°` hue — `89°` separated from teal)** on warm-clean crisp paper white (`#ffffff` / `#f6f7f9`) and dark ink (`#14171c`).

| Role | Token | New Value | Usage & Verified Contrast |
| --- | --- | --- | --- |
| Primary Accent | `--color-accent` | `#5b21b6` | Primary buttons, focus outlines, brand seal (`8.98:1` AAA on `#ffffff` & with `#ffffff` ink) |
| Accent Hover | `--color-accent-hover` | `#4c1d95` | Hover/pressed state (`10.95:1` AAA with `#ffffff`) |
| Accent Soft | `--color-accent-soft` | `#f5f3ff` | Active sidebar row, highlight pill, selection card |
| Accent Text | `--color-accent-text` | `#4c1d95` | Brand links & badge text (`9.99:1` AAA on `#f5f3ff`, `10.95:1` AAA on `#ffffff`) |
| Focus Ring | `--color-focus-ring` | `#5b21b6` | Keyboard focus indicator (`8.98:1` on `bg`, `8.38:1` on `surface`) |
| Avoided Colors | `replica/brand.json` | `#00aa9a`, `#07494f`, `#2f5bea` | Swept across codebase by `sweep.py` |

Validation via `python3 replica-design/contrast.py replica/design/tokens.json`: **`32 pairs, 0 failing AA`**.

---

## 4. Logo Brief

- **One-Line Idea:** Three stepped archival sheets seated cleanly inside a vertical vault keystone silhouette — communicating crisp multi-page digitization locked safely under your control.
- **Mark Type:** Geometric symbol (favicon/app icon) + clean geometric sans wordmark (`ReamVault`).
- **Scaling Requirements:**
  - `16x16` / `32x32` favicon ([icon.svg](file:///root/doc-scanner-replica/apps/web/src/app/icon.svg)): 3 clean stepped rectangles/bars + centered top arch cutout in solid `#5b21b6` + white `#ffffff` so there are no thin lines that blur below `20px`.
  - `1024x1024` Mobile App Icon (`apps/mobile`): solid opaque `#5b21b6` rounded-full background (no alpha channel for iOS App Store submission).
  - `1200x630` Social OpenGraph image ([opengraph-image.tsx](file:///root/doc-scanner-replica/apps/web/src/app/opengraph-image.tsx)): ReamVault mark + headline + offline privacy guarantee pill.
- **Trade-Dress Check Against Original:** Zero teal/mint (`#00aa9a`), zero `"CS"` monogram cutouts, and no stylized cursive corner curl—unmistakably distinct when placed side-by-side.

---

## 5. Brand Voice & Top 10 Rewritten Strings

### Three Voice Words (+ Boundaries)
1. **Direct, not abrupt** — Name the exact outcome on every control cleanly without barking or burying actions in submenus.
2. **Grounded, not technical** — Speak about paper, scans, PDFs, and your vault rather than sync internals or crypto acronyms.
3. **Calm, not dry** — Reassure users cleanly when offline or recovering mistakes without exclamation-mark noise or manipulative upsell urgency.

### Five Do & Don't Pairs
| Do (ReamVault Voice) | Don't |
| --- | --- |
| `Offline — saved on this device` | `WARNING: CLOUD SYNC UNAVAILABLE!!` |
| `Export watermark-free PDF` | `Claim Free PDF (Upgrade to Remove Watermark)` |
| `Keep crisp scans, searchable text, and private PDFs in your own vault.` | `#1 AI Super Intelligent PDF Productivity Ecosystem!` |
| `Unable to load workspace storage. Retry below.` | `Fatal SyncPipelineException (0x400)` |
| `Delete permanently — this cannot be undone.` | `Nuke Forever!` |

### 10 Most-Seen Strings Rewritten in Code
| # | Surface | Previous String | ReamVault Rewritten Copy |
| --- | --- | --- | --- |
| 1 | `<title>` ([layout.tsx](file:///root/doc-scanner-replica/apps/web/src/app/layout.tsx)) | `DocScanner Suite — Clean-Room Document Scanner & PDF Tools` | `ReamVault — Private Document Scanner, OCR & PDF Vault` |
| 2 | Landing Hero `<h1>` ([page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/page.tsx)) | `Scan paper to HD PDF, extract text with OCR, and edit PDFs anywhere.` | `Keep crisp scans, searchable text, and private PDFs in your own vault.` |
| 3 | Landing Badge & Subcopy ([page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/page.tsx)) | `100% Free · Zero Watermarks · Own Backend & Storage` | `Zero Ads · Zero Watermarks · Local-First Vault` / `Turn paper sheets into watermark-free PDFs, extract text in 41 languages, sign, and lock files locally or on your own backend — permanently ad-free.` |
| 4 | Mobile Home Empty State ([app/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/app/page.tsx)) | `No scanned documents yet` | `Your vault is ready` (`Tap Scan to turn paper pages, receipts, or IDs into private PDFs.`) |
| 5 | Mobile Auth Header ([app/auth/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/app/auth/page.tsx)) | `DocScanner Mobile` | `ReamVault Mobile Vault` |
| 6 | Web Login Heading ([login/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/login/page.tsx)) | `Sign in to DocScanner Web` | `Sign in to ReamVault` |
| 7 | App Sidebar Brand ([app-shell.tsx](file:///root/doc-scanner-replica/apps/web/src/components/app/app-shell.tsx)) | `DocScanner Suite` | `ReamVault` |
| 8 | Privacy Policy Summary ([privacy/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/privacy/page.tsx)) | `DocScanner Suite stores your scans...` | `ReamVault stores your scans, PDFs, OCR text, and signatures in your own database and storage bucket — with zero ad networks or tracking SDKs.` |
| 9 | Auth Verification Email ([email.ts](file:///root/doc-scanner-replica/apps/web/src/server/email.ts)) | `Verify your DocScanner email address` | `Verify your ReamVault email address` (`Welcome to ReamVault...`) |
| 10 | Shared Link Footer CTA ([s/[token]/page.tsx](file:///root/doc-scanner-replica/apps/web/src/app/s/%5Btoken%5D/page.tsx)) | `Go to DocScanner Home` / `DocScanner` | `Open ReamVault` / `ReamVault` |

---

## 6. Verification Checklist
- `replica/brand.json` written and verified via `sweep.py --config replica/brand.json` (0 hits across all shipped app, package, worker, mobile, test, and asset files).
- Updated [icon.svg](file:///root/doc-scanner-replica/apps/web/src/app/icon.svg), added [opengraph-image.tsx](file:///root/doc-scanner-replica/apps/web/src/app/opengraph-image.tsx), updated titles/email templates/mobile config ([app.json](file:///root/doc-scanner-replica/apps/mobile/app.json)), and re-verified full `next build` + `backend_e2e.py` + `e2e/run.ts`.
