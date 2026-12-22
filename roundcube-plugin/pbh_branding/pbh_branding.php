<?php

/**
 * PBH Branding & Role Login Plugin for Roundcube
 *
 * - Mendukung tema Gmail (roundcube-ultimate-gmail-theme) maupun Elastic sebagai fallback
 * - Mempertahankan logo & nama PT Purna Baja Harsco (light & dark mode), favicon, dan copyright footer
 * - Memungkinkan login cukup dengan username saja (tanpa @domain) dengan tab Pegawai / Mitra
 * - Tombol ikon mata untuk tampilkan / sembunyikan password di halaman login
 */
class pbh_branding extends rcube_plugin
{
    public $task = 'login|mail|addressbook|settings|logout';

    private $domains = array(
        'pegawai' => array(
            'role'   => 'pegawai',
            'label'  => 'Pegawai',
            'domain' => 'purnabajaharsco.co.id',
        ),
        'mitra' => array(
            'role'   => 'mitra',
            'label'  => 'Mitra',
            'domain' => 'mitra.purnabajaharsco.co.id',
        ),
    );

    public function init()
    {
        $this->add_hook('render_page', array($this, 'on_render_page'));
        $this->add_hook('authenticate', array($this, 'on_authenticate'));
    }

    private function detect_skin($rcmail)
    {
        $skin = '';
        if (isset($rcmail->output) && method_exists($rcmail->output, 'get_skin_name')) {
            $skin = (string) $rcmail->output->get_skin_name();
        }
        if ($skin === '') {
            $skin = (string) $rcmail->config->get('skin', 'elastic');
        }
        $skin = strtolower(trim($skin));
        return $skin !== '' ? $skin : 'elastic';
    }

    public function on_render_page($args)
    {
        $rcmail = rcmail::get_instance();
        $active_skin = $this->detect_skin($rcmail);
        $is_gmail = ($active_skin === 'gmail');

        // Muat CSS khusus sesuai skin aktif agar tidak bentrok dengan Tailwind v4 milik skin gmail
        $css_file = $is_gmail ? 'pbh-gmail.css' : 'pbh-modern.css';
        $this->include_stylesheet($css_file);
        $this->include_script('pbh-ui.js');

        $img_base = $is_gmail ? 'skins/gmail/images' : 'skins/elastic/images';
        $ver = '1.1.0';

        $rcmail->output->set_env('pbh_config', array(
            'skin'         => $active_skin,
            'company'      => 'PT Purna Baja Harsco',
            'year'         => date('Y'),
            'logoFull'     => $img_base . '/pbh-logo.png?v=' . $ver,
            'logoMark'     => $img_base . '/pbh-logo-mark-dark.png?v=' . $ver,
            'faviconUrl'   => $img_base . '/favicon.ico?v=' . $ver,
            'watermarkUrl' => $is_gmail
                ? 'skins/gmail/watermark.html?v=' . $ver
                : 'skins/elastic/pbh-watermark.html?v=' . $ver,
            'task'         => $rcmail->task,
            'template'     => isset($args['template']) ? $args['template'] : '',
            'domains'      => array_values($this->domains),
        ));

        return $args;
    }

    public function on_authenticate($args)
    {
        $user = isset($args['user']) ? trim($args['user']) : '';
        if ($user === '') {
            return $args;
        }

        // Ambil pilihan domain dari form login Pegawai / Mitra
        $allowed_domains = array();
        foreach ($this->domains as $cfg) {
            $allowed_domains[] = $cfg['domain'];
        }

        $selected_domain = rcube_utils::get_input_value('_pbh_domain', rcube_utils::INPUT_POST);
        $selected_domain = is_string($selected_domain) ? strtolower(trim($selected_domain)) : '';

        if (!in_array($selected_domain, $allowed_domains, true)) {
            $selected_domain = $this->domains['pegawai']['domain'];
        }

        // Jika user hanya mengetik username tanpa @, tambahkan @domain sesuai pilihan tab
        if (strpos($user, '@') === false) {
            $args['user'] = strtolower($user) . '@' . $selected_domain;
        }

        return $args;
    }
}
