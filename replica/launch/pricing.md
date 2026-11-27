# Pricing & Billing Ethics: ReamVault

Date read: `2026-11-27`

## 1. Public Competitor Pricing Comparison

| Product | Public URL | Date Read | Free Tier Limits | Paid Subscription Prices (USD) |
| --- | --- | --- | --- | --- |
| **CamScanner** | [Apple App Store (id388627783)](https://apps.apple.com/us/app/camscanner-pdf-scanner-app/id388627783) | `2026-11-27` | Watermarked PDFs, ad interruptions, send/export quotas & gated OCR/Office conversions | `$6.99/wk`, `$4.99–$9.99/mo`, `$49.99–$69.99/yr` IAPs (`$59.99/yr` common tier) |
| **Adobe Scan** | [Apple App Store (id1199564834)](https://apps.apple.com/us/app/adobe-scan-pdf-doc-scanner/id1199564834) | `2026-11-27` | Core capture free (Adobe account prompt); compressing, combining, passwords, & Word/Excel gated | `$4.99–$9.99/mo`, `$19.99–$69.99/yr` IAPs |
| **Genius Scan** | [The Grizzly Labs Pricing](https://thegrizzlylabs.com/genius-scan/pricing) | `2026-11-27` | Local capture & basic PDF free; OCR, web/cloud sync, passwords & search require upgrade | `$39.99/yr` (`Ultra`), `$20–$40` add-on tiers |
| **OSS Document Scanner** | [GitHub (Akylas/OSS-DocumentScanner)](https://github.com/Akylas/OSS-DocumentScanner) | `2026-11-27` | Free & open source mobile app; no hosted web dashboard or online PDF conversion portal | `$0` (open source) |

## 2. What Users Hate About Competitor Pricing & Billing ([feedback.md](file:///root/doc-scanner-replica/replica/feedback.md))

- **Price, quotas, watermarks and paywalls:** **`43` reviews across `4` sources** (`12%` of total dataset, avg **`1.4*`**) report five-scan limits, resolution throttling behind paywalls, and $50–$70/yr renewals for basic PDF sharing.
- **Billing, cancelling, trials and refunds *(thin — single source)*:** **`18` reviews on `1` source** (`app-store`, avg **`1.2*`**) describe $60 auto-renewals after unreminded trials, unintentional update-button enrollments, and difficult cancellation flows.

## 3. ReamVault Tier Structure (`$0` Free Forever Software Model)

Per the project's clean-room requirements (`100% free, zero paywalls, zero ads, zero quotas, own backend & storage`), **ReamVault charges `$0` across all features**:

| Plan | Who It Is For | Price | What Is Included |
| --- | --- | --- | --- |
| **Personal Local Vault** | Students, travelers, and privacy-first individuals | **`$0` forever** (no account required) | Unlimited single/batch/ID/book scans, 9 filters, 41-language offline Tesseract OCR, e-signatures, redaction, App Lock, and unbranded HD PDF exports. |
| **Self-Hosted Sync & Portal** | Multi-device PC/phone users and Markdown/Obsidian workflows | **`$0` open software** (you own DB/disk/S3) | Live sync across mobile & web dashboard, 18 online PDF tools, `.docx`/`.xlsx`/`.pptx` workers, password share links, session management, and Email-to-Myself (`Resend`). |
| **BYOK AI & Optional Hosted Team** | Power users needing cloud LLM Q&A or teams wanting managed infra | **Direct BYOK key cost only (`$0` software markup)** | Plug in optional `OPENAI_API_KEY`, `GEMINI_API_KEY`, or `DEEPL_API_KEY` in env; optional commercial hosting/support SLA only if deployed for paying orgs later. |

## 4. Billing & Commercialization Guardrails
- **Zero Stripe / Paywall Code Currently Shipped:** No Stripe checkout, webhooks, or feature gates exist in ReamVault (`apps/web/src/app/privacy/page.tsx`: `Payments: None`).
- **If Optional Paid Managed Hosting Is Added Before SaaS Launch:**
  1. Never lock core scan/export/OCR features or degrade scan clarity behind a paywall.
  2. Never run auto-renewing weekly/annual trial traps (`$0` free tier requires zero credit card).
  3. Provide a 1-click **Cancel Hosted Plan** control inside `/app/me`, explicit 7-day advance renewal email receipts, and flat workspace storage pricing (no per-seat surprise jumps).
  4. **Suggested Stripe Products (not created in this build):** `reamvault_managed_sync_monthly` (`$5/mo` flat hosted storage) and `reamvault_managed_sync_annual` (`$50/yr`, 2 months free), plus `$0` core forever.
