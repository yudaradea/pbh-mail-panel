#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PLUGIN_SRC="$SCRIPT_DIR/pbh_branding"
RC_ROOT="/var/lib/roundcube"

if [ ! -d "$RC_ROOT" ]; then
  echo "[PBH Roundcube] Direktori $RC_ROOT tidak ditemukan — melewati instalasi tema Roundcube."
  exit 0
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

echo "==> [Roundcube 1/3] Menyalin plugin & logo PBH ke $RC_ROOT/plugins/pbh_branding..."
mkdir -p "$RC_ROOT/plugins/pbh_branding"
rm -rf "$RC_ROOT/plugins/pbh_branding/"*
cp -r "$PLUGIN_SRC/"* "$RC_ROOT/plugins/pbh_branding/"

# Salin juga logo ke folder images Roundcube untuk $config['skin_logo']
mkdir -p "$RC_ROOT/images" "$RC_ROOT/skins/elastic/images"
cp -f "$PLUGIN_SRC/assets/logo-pbh.png" "$RC_ROOT/images/pbh-logo.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh-mark.png" "$RC_ROOT/images/pbh-logo-mark.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh.png" "$RC_ROOT/skins/elastic/images/pbh-logo.png"
cp -f "$PLUGIN_SRC/assets/logo-pbh-mark.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark.png"

chmod -R a+rX "$RC_ROOT/plugins/pbh_branding"
chmod 644 "$RC_ROOT/images/pbh-logo.png" "$RC_ROOT/images/pbh-logo-mark.png" \
          "$RC_ROOT/skins/elastic/images/pbh-logo.png" "$RC_ROOT/skins/elastic/images/pbh-logo-mark.png"

echo "==> [Roundcube 2/3] Mengaktifkan plugin & branding di $RC_CONFIG..."
php -r '
$file = $argv[1];
$content = file_get_contents($file);
if ($content === false) {
    fwrite(STDERR, "Gagal membaca config.inc.php\n");
    exit(1);
}

// Hapus blok PBH lama agar selalu idempoten
$pattern = "/\n?\/\/ BEGIN PBH BRANDING.*?\/\/ END PBH BRANDING\n?/s";
$content = preg_replace($pattern, "\n", $content);

// Hapus tag penutup PHP ?> di akhir jika ada
$content = preg_replace("/\?>\s*$/", "", $content);

$block = <<<'\''PHP'\''

// BEGIN PBH BRANDING
$config['product_name'] = 'Purna Baja Harsco Webmail';
$config['skin'] = 'elastic';
$config['skin_logo'] = array(
    'elastic:login'        => 'images/pbh-logo.png',
    'elastic:login[small]' => 'images/pbh-logo.png',
    'elastic:*[small]'     => 'images/pbh-logo-mark.png',
    'elastic:*'            => 'images/pbh-logo-mark.png',
    'login'                => 'images/pbh-logo.png',
);
if (!isset($config['plugins']) || !is_array($config['plugins'])) {
    $config['plugins'] = array();
}
if (!in_array('pbh_branding', $config['plugins'], true)) {
    $config['plugins'][] = 'pbh_branding';
}
// END PBH BRANDING
PHP;

$updated = rtrim($content) . "\n" . $block . "\n";
if (file_put_contents($file, $updated) === false) {
    fwrite(STDERR, "Gagal menulis config.inc.php\n");
    exit(1);
}
' "$RC_CONFIG"

# Verifikasi sintaks PHP config.inc.php & plugin
php -l "$RC_CONFIG"
php -l "$RC_ROOT/plugins/pbh_branding/pbh_branding.php"

echo "==> [Roundcube 3/3] Selesai! Tema modern PBH & login Pegawai/Mitra sudah aktif di Roundcube."
