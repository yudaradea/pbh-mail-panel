<?php

if ($argc < 2 || empty($argv[1])) {
    fwrite(STDERR, "Usage: php update-roundcube-config.php <path-to-config.inc.php>\n");
    exit(1);
}

$file = $argv[1];
$content = file_get_contents($file);
if ($content === false) {
    fwrite(STDERR, "Gagal membaca $file\n");
    exit(1);
}

// Hapus blok PBH lama agar selalu idempoten
$pattern = "/\n?\/\/ BEGIN PBH BRANDING.*?\/\/ END PBH BRANDING\n?/s";
$content = preg_replace($pattern, "\n", $content);

// Hapus tag penutup PHP di akhir file jika ada
$content = preg_replace("/\\?" . ">\\s*$/", "", $content);

$block = <<<'PHP'

// BEGIN PBH BRANDING
$config['product_name'] = 'Purna Baja Harsco';
$config['skin'] = 'gmail';
$config['skin_logo'] = array(
    'gmail:login'          => 'skins/gmail/images/pbh-logo.png',
    'gmail:login[dark]'    => 'skins/gmail/images/pbh-logo.png',
    'gmail:*'              => 'skins/gmail/images/pbh-logo-mark.png',
    'gmail:*[dark]'        => 'skins/gmail/images/pbh-logo-mark-dark.png',
    'gmail:*[small]'       => 'skins/gmail/images/pbh-logo-mark.png',
    'gmail:*[small-dark]'  => 'skins/gmail/images/pbh-logo-mark-dark.png',
    'elastic:login'        => 'skins/elastic/images/pbh-logo.png',
    'elastic:login[small]' => 'skins/elastic/images/pbh-logo.png',
    'elastic:*[small]'     => 'skins/elastic/images/pbh-logo-mark-dark.png',
    'elastic:*'            => 'skins/elastic/images/pbh-logo-mark-dark.png',
    'login'                => 'skins/gmail/images/pbh-logo.png',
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
    fwrite(STDERR, "Gagal menulis $file\n");
    exit(1);
}

echo "Berhasil memperbarui $file\n";
