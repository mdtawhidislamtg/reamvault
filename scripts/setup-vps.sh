#!/usr/bin/env bash
# ReamVault automated VPS installer (Ubuntu 22.04/24.04 & Debian 12)
# Sets up Deno, Next.js web server, Python/Tesseract/Ghostscript worker,
# systemd services, hourly cleanup timer, and HTTPS reverse proxy via Caddy.
set -euo pipefail

REPO_URL="${REAMVAULT_REPO_URL:-https://github.com/mdtawhidislamtg/reamvault.git}"
BRANCH="${REAMVAULT_BRANCH:-master}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEFAULT_INSTALL_DIR="/opt/reamvault"
if [ -f "${SCRIPT_DIR}/../apps/web/package.json" ] && [ -f "${SCRIPT_DIR}/../services/worker/doc_processor.py" ]; then
  DEFAULT_INSTALL_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
fi

INSTALL_DIR="${DEFAULT_INSTALL_DIR}"
DATA_DIR="/var/lib/reamvault"
APP_PORT="3000"
DOMAIN=""
PUBLIC_IP=""
ALL_LANGS=0
UPDATE_REPO=0

usage() {
  cat <<'EOF'
Usage: sudo bash scripts/setup-vps.sh [options]

Options:
  --domain <domain>       Optional domain name (enables automatic Let's Encrypt HTTPS)
  --ip <ipv4>             Public VPS IPv4 address (auto-detected if omitted)
  --install-dir <path>    Install path (default: current checkout or /opt/reamvault)
  --data-dir <path>       Persistent SQLite & upload directory (default: /var/lib/reamvault)
  --port <port>           Internal Next.js listen port (default: 3000)
  --repo-url <url>        Git repository URL to clone if --install-dir is empty
  --branch <branch>       Git branch to clone/update (default: master)
  --all-langs             Install full tesseract-ocr-all language pack (~1 GB)
  --update                Run git pull --ff-only if --install-dir already exists
  -h, --help              Show this help text
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --domain) DOMAIN="$2"; shift 2 ;;
    --ip) PUBLIC_IP="$2"; shift 2 ;;
    --install-dir) INSTALL_DIR="$2"; shift 2 ;;
    --data-dir) DATA_DIR="$2"; shift 2 ;;
    --port) APP_PORT="$2"; shift 2 ;;
    --repo-url) REPO_URL="$2"; shift 2 ;;
    --branch) BRANCH="$2"; shift 2 ;;
    --all-langs) ALL_LANGS=1; shift ;;
    --update) UPDATE_REPO=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

if [ "$(id -u)" -ne 0 ]; then
  echo "Error: run this script with sudo or as root." >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

echo "==> [1/7] Installing system packages (Python, Tesseract, Ghostscript, OpenSSL, Caddy)..."
apt-get update -qq
apt-get install -y -qq \
  ca-certificates curl git unzip openssl \
  python3 python3-pip python3-pil python3-pyzbar libzbar0 \
  ghostscript tesseract-ocr tesseract-ocr-eng

for pkg in \
  tesseract-ocr-ben tesseract-ocr-ara tesseract-ocr-spa tesseract-ocr-fra \
  tesseract-ocr-deu tesseract-ocr-hin tesseract-ocr-chi-sim tesseract-ocr-jpn \
  tesseract-ocr-kor tesseract-ocr-rus tesseract-ocr-por tesseract-ocr-ita
do
  apt-get install -y -qq "${pkg}" >/dev/null 2>&1 || true
done

if [ "${ALL_LANGS}" -eq 1 ]; then
  echo "==> Installing full tesseract-ocr-all packs..."
  apt-get install -y -qq tesseract-ocr-all || true
fi

if ! python3 -c "import pytesseract" >/dev/null 2>&1; then
  echo "==> Installing pytesseract..."
  python3 -m pip install --break-system-packages --quiet pytesseract \
    || python3 -m pip install --quiet pytesseract
fi

if ! command -v caddy >/dev/null 2>&1; then
  echo "==> Installing Caddy web server..."
  if apt-cache show caddy >/dev/null 2>&1; then
    apt-get install -y -qq caddy
  else
    apt-get install -y -qq debian-keyring debian-archive-keyring apt-transport-https
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
    apt-get update -qq && apt-get install -y -qq caddy
  fi
fi

DENO_BIN="$(command -v deno || true)"
if [ -z "${DENO_BIN}" ] && [ -x /root/.deno/bin/deno ]; then
  DENO_BIN="/root/.deno/bin/deno"
fi
if [ -z "${DENO_BIN}" ]; then
  echo "==> Installing Deno..."
  curl -fsSL https://deno.land/install.sh | DENO_INSTALL=/usr/local sh -s -- -y
  DENO_BIN="/usr/local/bin/deno"
elif [ "${DENO_BIN}" != "/usr/local/bin/deno" ] && [ ! -e /usr/local/bin/deno ]; then
  ln -sf "${DENO_BIN}" /usr/local/bin/deno
  DENO_BIN="/usr/local/bin/deno"
fi

echo "==> [2/7] Preparing repository at ${INSTALL_DIR}..."
if [ -f "${INSTALL_DIR}/apps/web/package.json" ]; then
  if [ "${UPDATE_REPO}" -eq 1 ] && [ -d "${INSTALL_DIR}/.git" ]; then
    git -C "${INSTALL_DIR}" pull --ff-only origin "${BRANCH}"
  fi
else
  mkdir -p "$(dirname "${INSTALL_DIR}")"
  git clone --depth 1 --branch "${BRANCH}" "${REPO_URL}" "${INSTALL_DIR}"
fi

if [ -z "${PUBLIC_IP}" ]; then
  PUBLIC_IP="$(curl -4fsS --max-time 5 https://api.ipify.org || ip -4 route get 1.1.1.1 | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}' || true)"
fi
if [ -z "${PUBLIC_IP}" ] && [ -z "${DOMAIN}" ]; then
  echo "Error: could not determine public IPv4 address. Pass --ip <ipv4> or --domain <domain>." >&2
  exit 1
fi

PUBLIC_HOST="${DOMAIN:-${PUBLIC_IP}}"
APP_URL="https://${PUBLIC_HOST}"

echo "==> [3/7] Configuring runtime environment & secrets in /etc/reamvault/env..."
mkdir -p "${DATA_DIR}/uploads" "${DATA_DIR}/downloads" /etc/reamvault/tls
umask 077

if [ ! -f "${DATA_DIR}/downloads/ReamVault-latest.apk" ]; then
  curl -fsSL --max-time 25 \
    "https://github.com/mdtawhidislamtg/reamvault/releases/latest/download/ReamVault-latest.apk" \
    -o "${DATA_DIR}/downloads/ReamVault-latest.apk" || rm -f "${DATA_DIR}/downloads/ReamVault-latest.apk"
fi

if [ ! -f /etc/reamvault/env ]; then
  cat > /etc/reamvault/env <<EOF
APP_URL=${APP_URL}
NODE_ENV=production
HOSTNAME=127.0.0.1
PORT=${APP_PORT}
LOCAL_DB_PATH=${DATA_DIR}/reamvault.db
LOCAL_UPLOAD_DIR=${DATA_DIR}/uploads
WORKER_DIR=${INSTALL_DIR}/services/worker
SESSION_SECRET=$(openssl rand -hex 32)
TOKEN_ENCRYPTION_KEY=$(openssl rand -hex 32)
WORKER_WEBHOOK_SECRET=$(openssl rand -hex 32)
CRON_SECRET=$(openssl rand -hex 32)
EOF
  chmod 600 /etc/reamvault/env
else
  sed -i "s|^APP_URL=.*|APP_URL=${APP_URL}|" /etc/reamvault/env
  sed -i "s|^PORT=.*|PORT=${APP_PORT}|" /etc/reamvault/env
  sed -i "s|^LOCAL_DB_PATH=.*|LOCAL_DB_PATH=${DATA_DIR}/reamvault.db|" /etc/reamvault/env
  sed -i "s|^LOCAL_UPLOAD_DIR=.*|LOCAL_UPLOAD_DIR=${DATA_DIR}/uploads|" /etc/reamvault/env
  if grep -q '^WORKER_DIR=' /etc/reamvault/env; then
    sed -i "s|^WORKER_DIR=.*|WORKER_DIR=${INSTALL_DIR}/services/worker|" /etc/reamvault/env
  else
    echo "WORKER_DIR=${INSTALL_DIR}/services/worker" >> /etc/reamvault/env
  fi
fi
umask 022

echo "==> [4/7] Installing JS dependencies & building Next.js production bundle..."
(
  cd "${INSTALL_DIR}/apps/web"
  "${DENO_BIN}" install --allow-scripts
  set -a
  # shellcheck disable=SC1091
  source /etc/reamvault/env
  set +a
  "${DENO_BIN}" run -A node_modules/next/dist/bin/next build
)

echo "==> [5/7] Configuring TLS certificates & Caddy reverse proxy..."
if [ -n "${PUBLIC_IP}" ]; then
  IP_SAN_CERT="/etc/reamvault/tls/ip-cert.pem"
  IP_SAN_KEY="/etc/reamvault/tls/ip-key.pem"
  NEED_CERT=1
  if [ -f "${IP_SAN_CERT}" ] && [ -f "${IP_SAN_KEY}" ]; then
    if openssl x509 -in "${IP_SAN_CERT}" -noout -text 2>/dev/null | grep -q "IP Address:${PUBLIC_IP}"; then
      NEED_CERT=0
    fi
  fi
  if [ "${NEED_CERT}" -eq 1 ]; then
    openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 825 \
      -keyout "${IP_SAN_KEY}" \
      -out "${IP_SAN_CERT}" \
      -subj "/CN=${PUBLIC_IP}" \
      -addext "subjectAltName=IP:${PUBLIC_IP},DNS:localhost" >/dev/null 2>&1
  fi
  if id -u caddy >/dev/null 2>&1; then
    chown -R caddy:caddy /etc/reamvault/tls
  fi
  chmod 750 /etc/reamvault/tls
  chmod 640 /etc/reamvault/tls/*.pem
fi

if [ -n "${DOMAIN}" ] && [ -n "${PUBLIC_IP}" ]; then
  cat > /etc/caddy/Caddyfile <<EOF
${DOMAIN} {
  encode gzip zstd
  handle_path /downloads/* {
    root * ${DATA_DIR}/downloads
    file_server
  }
  handle {
    reverse_proxy 127.0.0.1:${APP_PORT} {
      header_up X-Forwarded-Proto https
    }
  }
}

https://${PUBLIC_IP}:443 {
  tls /etc/reamvault/tls/ip-cert.pem /etc/reamvault/tls/ip-key.pem
  encode gzip zstd
  handle_path /downloads/* {
    root * ${DATA_DIR}/downloads
    file_server
  }
  handle {
    reverse_proxy 127.0.0.1:${APP_PORT} {
      header_up X-Forwarded-Proto https
    }
  }
}

http://${PUBLIC_IP}:80 {
  redir https://${PUBLIC_IP}{uri} permanent
}
EOF
elif [ -n "${DOMAIN}" ]; then
  cat > /etc/caddy/Caddyfile <<EOF
${DOMAIN} {
  encode gzip zstd
  handle_path /downloads/* {
    root * ${DATA_DIR}/downloads
    file_server
  }
  handle {
    reverse_proxy 127.0.0.1:${APP_PORT} {
      header_up X-Forwarded-Proto https
    }
  }
}
EOF
else
  cat > /etc/caddy/Caddyfile <<EOF
:443 {
  tls /etc/reamvault/tls/ip-cert.pem /etc/reamvault/tls/ip-key.pem
  encode gzip zstd
  handle_path /downloads/* {
    root * ${DATA_DIR}/downloads
    file_server
  }
  handle {
    reverse_proxy 127.0.0.1:${APP_PORT} {
      header_up X-Forwarded-Proto https
    }
  }
}

:80 {
  redir https://${PUBLIC_IP}{uri} permanent
}
EOF
fi

caddy validate --config /etc/caddy/Caddyfile

echo "==> [6/7] Installing systemd services (reamvault-web, reamvault-cron.timer)..."
cat > /etc/systemd/system/reamvault-web.service <<EOF
[Unit]
Description=ReamVault Next.js Web Application
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=${INSTALL_DIR}/apps/web
EnvironmentFile=/etc/reamvault/env
ExecStart=${DENO_BIN} run -A node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${APP_PORT}
Restart=always
RestartSec=3
TimeoutStopSec=15

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/reamvault-cron.service <<EOF
[Unit]
Description=ReamVault Hourly Cleanup Cron
After=reamvault-web.service

[Service]
Type=oneshot
EnvironmentFile=/etc/reamvault/env
ExecStart=/bin/bash -c 'curl -fsS -X POST -H "Authorization: Bearer \${CRON_SECRET}" "http://127.0.0.1:\${PORT}/api/internal/cron" >/dev/null'
EOF

cat > /etc/systemd/system/reamvault-cron.timer <<EOF
[Unit]
Description=Run ReamVault Hourly Cleanup Cron

[Timer]
OnCalendar=hourly
Persistent=true

[Install]
WantedBy=timers.target
EOF

if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp >/dev/null || true
  ufw allow 443/tcp >/dev/null || true
fi

systemctl daemon-reload
systemctl enable --now reamvault-web.service reamvault-cron.timer
systemctl restart reamvault-web.service
systemctl enable --now caddy.service
systemctl restart caddy.service

echo "==> [7/7] Verifying live local and HTTPS endpoints..."
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${APP_PORT}/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

curl -fsS "http://127.0.0.1:${APP_PORT}/api/health"
echo ""
curl -kfsS "https://${PUBLIC_IP:-127.0.0.1}/api/health"
echo ""

echo "================================================================"
echo "ReamVault is live!"
echo "  HTTPS URL:  https://${PUBLIC_HOST}/"
if [ -n "${PUBLIC_IP}" ] && [ -n "${DOMAIN}" ]; then
  echo "  IP HTTPS:   https://${PUBLIC_IP}/"
fi
echo "  Web App:    https://${PUBLIC_HOST}/app"
echo "  PDF Suite:  https://${PUBLIC_HOST}/tools/merge-pdf"
echo "  Env file:   /etc/reamvault/env"
echo "  Data dir:   ${DATA_DIR}"
if [ -z "${DOMAIN}" ]; then
  echo "  TLS Note:   Bare-IP HTTPS uses a generated X.509 SAN certificate (/etc/reamvault/tls/ip-cert.pem)."
  echo "              Accept the browser security prompt once, or re-run with --domain yourdomain.com for Let's Encrypt."
fi
echo "================================================================"
