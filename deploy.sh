#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "==> [1/4] Menarik pembaruan terbaru dari Git..."
git pull

echo "==> [2/4] Menginstal dependensi backend & frontend..."
npm --prefix server install --omit=dev
npm --prefix client install

echo "==> [3/4] Build frontend React (client/dist)..."
npm run build

echo "==> [4/4] Menjalankan ulang server via PM2..."
if pm2 describe pbh-mail-console >/dev/null 2>&1; then
  pm2 restart pbh-mail-console
else
  pm2 start server/index.js --name pbh-mail-console
  pm2 save
fi

echo "==> Selesai! PBH Mail Console sudah diperbarui."
