#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PLUGIN_SRC="$SCRIPT_DIR/pbh_branding"
RC_ROOT="/var/lib/roundcube"

if [ ! -d "$RC_ROOT" ]; then
  echo "[PBH Roundcube] Direktori $RC_ROOT tidak ditemukan — melewati instalasi tema Roundcube."
  exit 0
fi

# Deteksi document root publik (HestiaCP v1.10+ menggunakan /var/lib/roundcube/public_html)
if [ -d "$RC_ROOT/public_html" ]; then
  RC_PUBLIC="$RC_ROOT/public_html"
else
  RC_PUBLIC="$RC_ROOT"
fi

# Deteksi file config.inc.php Roundcube di HestiaCP
RC_CONFIG=""
for candidate in "/etc/roundcube/config.inc.php" "$RC_ROOT/config/config.inc.php"; do
  if [ -f "$candidate" ]; then
    RC_CONFIG="$candidate"
    break
  fi
done

if [ -z "$RC_CONFIG" ]; then
  echo "[PBH Roundcube] File config.inc.php tidak ditemukan!"
  exit 1
fi

echo "==> [Roundcube 1/4] Menyalin plugin & logo PBH (public root: $RC_PUBLIC)..."
mkdir -p "$RC_ROOT/plugins/pbh_branding"
rm -rf "$RC_ROOT/plugins/pbh_branding/"*
cp -r "$PLUGIN_SRC/"* "$RC_ROOT/plugins/pbh_branding/"

# Pastikan plugin asset juga tersedia dari document root publik (/var/lib/roundcube/public_html/plugins/pbh_branding)
if [ "$RC_PUBLIC" != "$RC_ROOT" ]; then
  mkdir -p "$RC_PUBLIC/plugins"
  if [ -L "$RC_PUBLIC/plugins/pbh_branding" ]; then
    echo "    (Symlink $RC_PUBLIC/plugins/pbh_branding sudah ada, dipertahankan.)"
  elif [ ! -e "$RC_PUBLIC/plugins" ] || [ "$(realpath "$RC_PUBLIC/plugins" 2>/dev/null || true)" != "$(realpath "$RC_ROOT/plugins" 2>/dev/null || true)" ]; then
    mkdir -p "$RC_PUBLIC/plugins/pbh_branding"
    rm -rf "$RC_PUBLIC/plugins/pbh_branding/"*
    cp -r "$PLUGIN_SRC/"* "$RC_PUBLIC/plugins/pbh_branding/"
  fi
fi

# Salin juga logo, favicon & watermark ke folder skins/elastic agar tampil di rel kiri, tab browser & preview pane kanan
# Gunakan rm -f sebelum cp -f agar jika file lama berupa symlink ke /usr/share/roundcube ikut terganti aman
mkdir -p "$RC_PUBLIC/images" "$RC_PUBLIC/skins/elastic/images"
rm -f "$RC_PUBLIC/favicon.ico" \
      "$RC_PUBLIC/images/pbh-logo.png" "$RC_PUBLIC/images/pbh-logo-mark.png" "$RC_PUBLIC/images/pbh-logo-mark-dark.png" \
      "$RC_PUBLIC/skins/elastic/images/pbh-logo.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark-dark.png" \
      "$RC_PUBLIC/skins/elastic/images/favicon.ico" \
      "$RC_PUBLIC/skins/elastic/pbh-watermark.html" "$RC_PUBLIC/skins/elastic/watermark.html"

cp -f "$PLUGIN_SRC/assets/favicon.ico" "$RC_PUBLIC/favicon.ico"
cp -f "$PLUGIN_SRC/assets/logo-pbh.png" "$RC_PUBLIC/images/pbh-logo.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh-mark.png" "$RC_PUBLIC/images/pbh-logo-mark.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh-mark-dark.png" "$RC_PUBLIC/images/pbh-logo-mark-dark.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh-mark.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh-mark-dark.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark-dark.png"
cp -f "$PLUGIN_SRC/assets/favicon.ico" "$RC_PUBLIC/skins/elastic/images/favicon.ico"
cp -f "$PLUGIN_SRC/watermark.html" "$RC_PUBLIC/skins/elastic/pbh-watermark.html"
cp -f "$PLUGIN_SRC/watermark.html" "$RC_PUBLIC/skins/elastic/watermark.html"

if [ "$RC_PUBLIC" != "$RC_ROOT" ]; then
  mkdir -p "$RC_ROOT/skins/elastic/images"
  rm -f "$RC_ROOT/skins/elastic/images/pbh-logo.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark-dark.png" \
        "$RC_ROOT/skins/elastic/images/favicon.ico" \
        "$RC_ROOT/skins/elastic/pbh-watermark.html" "$RC_ROOT/skins/elastic/watermark.html"
  cp -f "$PLUGIN_SRC/assets/logo-pbh.png" "$RC_ROOT/skins/elastic/images/pbh-logo.png"
  cp -f "$PLUGIN_SRC/assets/logo-pbh-mark.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark.png"
  cp -f "$PLUGIN_SRC/assets/logo-pbh-mark-dark.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark-dark.png"
  cp -f "$PLUGIN_SRC/assets/favicon.ico" "$RC_ROOT/skins/elastic/images/favicon.ico"
  cp -f "$PLUGIN_SRC/watermark.html" "$RC_ROOT/skins/elastic/pbh-watermark.html"
  cp -f "$PLUGIN_SRC/watermark.html" "$RC_ROOT/skins/elastic/watermark.html"
  chmod 644 "$RC_ROOT/skins/elastic/images/pbh-logo.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark-dark.png" \
            "$RC_ROOT/skins/elastic/images/favicon.ico" \
            "$RC_ROOT/skins/elastic/pbh-watermark.html" "$RC_ROOT/skins/elastic/watermark.html"
fi

chmod -R a+rX "$RC_ROOT/plugins/pbh_branding"
if [ -d "$RC_PUBLIC/plugins/pbh_branding" ]; then
  chmod -R a+rX "$RC_PUBLIC/plugins/pbh_branding"
fi
chmod 644 "$RC_PUBLIC/favicon.ico" \
          "$RC_PUBLIC/images/pbh-logo.png" "$RC_PUBLIC/images/pbh-logo-mark.png" "$RC_PUBLIC/images/pbh-logo-mark-dark.png" \
          "$RC_PUBLIC/skins/elastic/images/pbh-logo.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark-dark.png" \
          "$RC_PUBLIC/skins/elastic/images/favicon.ico" \
          "$RC_PUBLIC/skins/elastic/pbh-watermark.html" "$RC_PUBLIC/skins/elastic/watermark.html"

if id hestiamail >/dev/null 2>&1; then
  chown -R hestiamail:www-data "$RC_ROOT/plugins/pbh_branding"
  if [ -d "$RC_PUBLIC/plugins/pbh_branding" ] && [ ! -L "$RC_PUBLIC/plugins/pbh_branding" ]; then
    chown -R hestiamail:www-data "$RC_PUBLIC/plugins/pbh_branding"
  fi
  chown hestiamail:www-data "$RC_PUBLIC/favicon.ico" \
                            "$RC_PUBLIC/images/pbh-logo.png" "$RC_PUBLIC/images/pbh-logo-mark.png" "$RC_PUBLIC/images/pbh-logo-mark-dark.png" \
                            "$RC_PUBLIC/skins/elastic/images/pbh-logo.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark.png" "$RC_PUBLIC/skins/elastic/images/pbh-logo-mark-dark.png" \
                            "$RC_PUBLIC/skins/elastic/images/favicon.ico" \
                            "$RC_PUBLIC/skins/elastic/pbh-watermark.html" "$RC_PUBLIC/skins/elastic/watermark.html"
  if [ "$RC_PUBLIC" != "$RC_ROOT" ]; then
    chown hestiamail:www-data "$RC_ROOT/skins/elastic/images/pbh-logo.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark-dark.png" \
                              "$RC_ROOT/skins/elastic/images/favicon.ico" \
                              "$RC_ROOT/skins/elastic/pbh-watermark.html" "$RC_ROOT/skins/elastic/watermark.html"
  fi
fi

echo "==> [Roundcube 2/4] Mengaktifkan plugin & branding di $RC_CONFIG..."
php "$SCRIPT_DIR/update-roundcube-config.php" "$RC_CONFIG"

# Jaga permission & ownership config.inc.php sesuai standar HestiaCP
if id hestiamail >/dev/null 2>&1; then
  chown hestiamail:www-data "$RC_CONFIG"
fi
chmod 640 "$RC_CONFIG"

echo "==> [Roundcube 3/4] Memverifikasi sintaks PHP..."
php -l "$RC_CONFIG"
php -l "$RC_ROOT/plugins/pbh_branding/pbh_branding.php"

echo "==> [Roundcube 4/4] Memuat ulang PHP-FPM agar perubahan langsung aktif..."
systemctl reload php*-fpm 2>/dev/null || true

echo "==> Selesai! Tema modern PBH & login Pegawai/Mitra sudah aktif di Roundcube."
