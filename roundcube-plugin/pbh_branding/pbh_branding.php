<?php

/**
 * PBH Branding & Role Login Plugin for Roundcube
 *
 * - Mempercantik tampilan halaman login & UI webmail (Elastic skin) dengan brand Purna Baja Harsco
 * - Menambahkan logo perusahaan & copyright footer di halaman login dan di dalam Roundcube
 * - Memungkinkan login cukup dengan username saja (tanpa @domain) dengan tab Pegawai / Mitra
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

    public function on_render_page($args)
    {
        $rcmail = rcmail::get_instance();
        $asset_ver = '1.0.0';

        // Sisipkan stylesheet & script plugin tanpa query string (?v=)
        // karena Roundcube memeriksa file_exists() dan otomatis menambah ?s=<mtime>
        $this->include_stylesheet('pbh-modern.css');
        $this->include_script('pbh-ui.js');

        $rcmail->output->set_env('pbh_config', array(
            'company'      => 'PT Purna Baja Harsco',
            'year'         => date('Y'),
            'logoFull'     => 'skins/elastic/images/pbh-logo.png?v=1.0.3',
            'logoMark'     => 'skins/elastic/images/pbh-logo-mark-dark.png?v=1.0.3',
            'faviconUrl'   => 'skins/elastic/images/favicon.ico?v=1.0.3',
            'watermarkUrl' => 'skins/elastic/pbh-watermark.html?v=1.0.3',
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
