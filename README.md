# ReamVault

Private, zero-advertisement document scanner, 41-language OCR engine, PDF suite, and synced cloud document vault.

## Included Modules

- **Web App & API (`apps/web`)**: Next.js 15 App Router workspace (`/app`), Web Cloud Library (`/dashboard`), Share Center (`/app/share/[id]`), 10+ PDF/Office tools (`/tools/*`), PWA web manifest (`/manifest.webmanifest`), SQLite/PostgreSQL storage, and session-backed REST endpoints (`/api/*`).
- **Shared Package (`packages/shared`)**: TypeScript store, scan/PDF models, and 41-language OCR catalog (`@reamvault/shared`).
- **Python Processing Worker (`services/worker`)**: Pure clean-room document worker (`doc_processor.py`) powered by Pillow, Tesseract OCR, `pyzbar`, Ghostscript CLI, and pure-Python DOCX/XLSX/PPTX builders.
- **Mobile Client (`apps/android`)**: Native Android app (`app.reamvault.suite`) built via Gradle with camera scan picker, `Downloads` saver for PDF/DOCX/XLSX/PPTX exports, Android Print support, configurable VPS URL, and pinned TLS support for self-hosted IP certificates.
- **Expo Mobile Prototype (`apps/mobile`)**: Expo 52 / React Native (`app.reamvault.suite`) UI screens backed by `@reamvault/shared`.
- **E2E & Security Tests (`e2e/`, `apps/web/tests/`, `services/worker/test_doc_processor.py`)**: Unit tests, backend security integration suite, and Playwright + axe verification across all 35 routes.

---

## Download from GitHub

### Android App (`.apk`)
Download the consistently signed release APK directly from GitHub Releases:
- **Latest Signed APK:** https://github.com/mdtawhidislamtg/reamvault/releases/latest/download/ReamVault-latest.apk
- **GitHub Releases:** https://github.com/mdtawhidislamtg/reamvault/releases

> **Consistent Upgrade Signing Certificate:** All GitHub release builds are signed automatically by `.github/workflows/android-apk.yml` using a single fixed RSA-2048 keystore stored in encrypted GitHub Actions Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD`), with SHA-256 fingerprint:
> `EF:BC:D1:A4:3F:A3:0E:34:2C:6A:C8:42:AB:CF:63:41:BC:86:44:58:A4:A7:7D:73:1F:45:8C:D3:7D:FC:C9:27`
> Future releases (`v1.0.1`, `v1.0.2`, ...) increment `versionCode` cleanly with the **exact same signature**, so Android installs updates in place without signature-mismatch errors.

### Option A: Clone repository (Server / Development)
```bash
git clone https://github.com/mdtawhidislamtg/reamvault.git
cd reamvault
```

### Option B: Download Release Archive
Download the packaged `.tar.gz` or `.zip` source archive directly from the [GitHub Releases](https://github.com/mdtawhidislamtg/reamvault/releases) page:
```bash
curl -fL https://github.com/mdtawhidislamtg/reamvault/archive/refs/tags/v1.0.0.tar.gz -o reamvault-v1.0.0.tar.gz
tar -xzf reamvault-v1.0.0.tar.gz
cd reamvault-1.0.0
```

---

## One-Command VPS Setup (Ubuntu / Debian)

Run as `root` or with `sudo` on your fresh VPS. The installer sets up Deno, Next.js build, Python + Tesseract + Ghostscript worker dependencies, `/etc/reamvault/env` secrets, SQLite persistence in `/var/lib/reamvault`, `systemd` services, hourly cleanup timer, and **Caddy HTTPS**:

### Mode 1: HTTPS directly on your VPS IP address
```bash
git clone https://github.com/mdtawhidislamtg/reamvault.git /opt/reamvault
cd /opt/reamvault
sudo bash scripts/setup-vps.sh
```
Or specify your VPS IP explicitly:
```bash
sudo bash scripts/setup-vps.sh --ip YOUR_VPS_IP
```
> **Note on Bare-IP HTTPS:** Certificate Authorities like Let's Encrypt require a domain name for automatic CA validation, so bare-IP mode configures TLS using a generated 825-day IP SAN X.509 certificate (`/etc/reamvault/tls/ip-cert.pem`). Accept the browser certificate prompt once when opening `https://YOUR_VPS_IP/`, or switch to Mode 2 below with a domain for a green padlock.

### Mode 2: Automatic Let's Encrypt HTTPS with a Domain
Point an `A` DNS record for `vault.example.com` to your VPS IP, then run:
```bash
sudo bash scripts/setup-vps.sh --domain vault.example.com --ip YOUR_VPS_IP
```

### Useful Options (`scripts/setup-vps.sh`)
- `--all-langs`: Install the full `tesseract-ocr-all` package (~1 GB) instead of the default 13-language multi-script set.
- `--install-dir /opt/reamvault`: Custom checkout/install path.
- `--data-dir /var/lib/reamvault`: Custom persistent SQLite DB + uploaded blobs directory.
- `--update`: Pull latest changes (`git pull --ff-only`) and rebuild.

### Managing the Service on Your VPS
```bash
systemctl status reamvault-web caddy reamvault-cron.timer
journalctl -u reamvault-web -f
```

---

## Local Development & Verification

Prerequisites: Deno 2+, Python 3 (`pillow`, `pytesseract`, `pyzbar`), `tesseract-ocr`, `ghostscript`.

```bash
cd apps/web
deno install --allow-scripts
deno run -A node_modules/next/dist/bin/next dev
```

Run tests from repository root:
```bash
# 1. Worker unit suite
python3 services/worker/test_doc_processor.py -v

# 2. Typecheck & Next.js production build
cd apps/web && deno run -A node_modules/typescript/bin/tsc --noEmit && deno run -A node_modules/next/dist/bin/next build && cd ../..

# 3. Backend security & API integration tests
python3 apps/web/tests/backend_e2e.py

# 4. Playwright + axe end-to-end suite (35 routes, mobile & desktop viewports)
deno run -A e2e/run.ts
```

> **Mobile APK Build Note:** `apps/mobile` contains the Expo 52 / React Native client (`app.reamvault.suite`). To produce a standalone Android `.apk` or App Bundle, build with EAS (`eas build -p android --profile preview`) or Android Studio / Gradle locally. On mobile browsers over HTTPS, you can also install the ReamVault PWA directly via **Add to Home Screen**.
