#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "==> [1/5] Menarik pembaruan terbaru dari Git..."
git pull

echo "==> [2/5] Menginstal dependensi backend & frontend..."
npm --prefix server install --omit=dev
npm --prefix client install

echo "==> [3/5] Build frontend React (client/dist)..."
npm run build

echo "==> [4/5] Menjalankan ulang server via PM2..."
if pm2 describe pbh-mail-console >/dev/null 2>&1; then
  pm2 restart pbh-mail-console
else
  pm2 start server/index.js --name pbh-mail-console
  pm2 save
fi

echo "==> [5/5] Memasang / memperbarui tema modern Roundcube (jika tersedia)..."
if [ -d "/var/lib/roundcube" ] && [ -f "roundcube-plugin/install-roundcube-theme.sh" ]; then
  chmod +x roundcube-plugin/install-roundcube-theme.sh
  bash roundcube-plugin/install-roundcube-theme.sh
else
  echo "    (Lewati: /var/lib/roundcube tidak ditemukan di lingkungan ini.)"
fi

echo "==> Selesai! PBH Mail Console & Roundcube Branding sudah diperbarui."
