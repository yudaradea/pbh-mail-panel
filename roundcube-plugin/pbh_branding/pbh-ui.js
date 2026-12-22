(function () {
  'use strict';

  function getConfig() {
    var env =
      (window.rcmail && window.rcmail.env && window.rcmail.env.pbh_config) ||
      {};
    var domains =
      Array.isArray(env.domains) && env.domains.length > 0
        ? env.domains
        : [
            {
              role: 'pegawai',
              label: 'Pegawai',
              domain: 'purnabajaharsco.co.id',
            },
            {
              role: 'mitra',
              label: 'Mitra',
              domain: 'mitra.purnabajaharsco.co.id',
            },
          ];
    return {
      skin: env.skin || 'gmail',
      company: env.company || 'PT Purna Baja Harsco',
      year: env.year || String(new Date().getFullYear()),
      logoFull: env.logoFull || 'skins/gmail/images/pbh-logo.png?v=1.1.0',
      logoMark:
        env.logoMark || 'skins/gmail/images/pbh-logo-mark-dark.png?v=1.1.0',
      faviconUrl: env.faviconUrl || 'skins/gmail/images/favicon.ico?v=1.1.0',
      watermarkUrl:
        env.watermarkUrl || 'skins/gmail/watermark.html?v=1.1.0',
      domains: domains,
    };
  }

  function createIconSvg(role) {
    if (role === 'mitra') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>';
  }

  function enhanceLoginPage(cfg) {
    var form = document.getElementById('login-form');
    var userInput = document.getElementById('rcmloginuser');
    if (!form || !userInput) return;
    if (form.dataset.pbhEnhanced === '1') return;
    form.dataset.pbhEnhanced = '1';

    var originalLayout = document.getElementById('layout');

    // Bangun shell + card milik kita sendiri, lalu PINDAHKAN form asli ke dalamnya.
    // Memindahkan node (bukan cloning) menjaga semua event & token CSRF Roundcube tetap utuh.
    var shell = document.createElement('div');
    shell.className = 'pbh-login-shell';
    var card = document.createElement('div');
    card.className = 'pbh-login-card';
    shell.appendChild(card);

    // Pastikan #messagestack (notifikasi error login) tetap terlihat
    var msgStack = document.getElementById('messagestack');
    if (msgStack && originalLayout && originalLayout.contains(msgStack)) {
      document.body.appendChild(msgStack);
    }

    // Logo baru (tidak memakai #logo bawaan agar tidak terkena style Elastic)
    var logoEl = document.createElement('img');
    logoEl.className = 'pbh-login-logo';
    logoEl.alt = cfg.company;
    logoEl.onerror = function () {
      if (!logoEl.dataset.pbhFallback) {
        logoEl.dataset.pbhFallback = '1';
        logoEl.src = 'images/pbh-logo.png';
      }
    };
    logoEl.src = cfg.logoFull;
    card.appendChild(logoEl);

    // Tambah header brand badge + judul di bawah logo
    var brandHead = document.createElement('div');
    brandHead.className = 'pbh-login-brand-head';
    brandHead.innerHTML =
      '<h1 class="pbh-login-subtitle">Selamat Datang</h1>' +
      '<p class="pbh-login-desc">Pilih tipe akun lalu masukkan username email Anda.</p>';

    card.appendChild(brandHead);
    card.appendChild(form);
    // Hapus teks footer bawaan ("Purna Baja Harsco Webmail") di bawah tombol login
    Array.prototype.forEach.call(
      document.querySelectorAll(
        '#login-footer, .login-footer, #bottomline, #login-form [role="contentinfo"]',
      ),
      function (el) {
        el.parentNode && el.parentNode.removeChild(el);
      },
    );
    var formBtns = form.querySelector('p.formbuttons');
    if (formBtns) {
      var sibling = formBtns.nextElementSibling;
      while (sibling) {
        var next = sibling.nextElementSibling;
        if (sibling.tagName !== 'INPUT') {
          sibling.parentNode && sibling.parentNode.removeChild(sibling);
        }
        sibling = next;
      }
    }
    document.body.insertBefore(shell, document.body.firstChild);
    document.body.classList.add('pbh-login-ready');

    // Hidden input _pbh_domain (dikirim ke hook authenticate PHP)
    var hiddenDomain = document.createElement('input');
    hiddenDomain.type = 'hidden';
    hiddenDomain.name = '_pbh_domain';
    hiddenDomain.id = 'pbh-selected-domain';
    hiddenDomain.value = cfg.domains[0].domain;
    form.appendChild(hiddenDomain);

    // Segmented switcher: Pegawai | Mitra
    var switcher = document.createElement('div');
    switcher.className = 'pbh-role-switcher';
    switcher.setAttribute('role', 'tablist');
    switcher.setAttribute('aria-label', 'Pilih tipe akun login');

    // Wrap #rcmloginuser dengan suffix @domain tanpa merusak event Roundcube
    var inputGroup = document.createElement('div');
    inputGroup.className = 'pbh-user-input-group';
    userInput.parentNode.insertBefore(inputGroup, userInput);
    inputGroup.appendChild(userInput);

    var domainSuffix = document.createElement('span');
    domainSuffix.className = 'pbh-domain-suffix';
    domainSuffix.textContent = '@' + cfg.domains[0].domain;
    inputGroup.appendChild(domainSuffix);

    // Hint kecil di bawah input username
    var hintEl = document.createElement('div');
    hintEl.className = 'pbh-user-hint';
    hintEl.textContent = 'Cukup ketik username saja tanpa @domain.';
    inputGroup.parentNode.appendChild(hintEl);

    // Ubah label Username & placeholder
    var userLabel = form.querySelector('label[for="rcmloginuser"]');
    if (userLabel) userLabel.textContent = 'Username';
    userInput.setAttribute('autocomplete', 'username');

    var pwdInput = document.getElementById('rcmloginpwd');
    if (pwdInput) {
      pwdInput.setAttribute('placeholder', 'Masukkan password Anda');

      // Bungkus input password dengan wrapper + tombol mata lihat/sembunyikan password
      if (!pwdInput.parentNode.classList.contains('pbh-pwd-wrapper')) {
        var pwdWrap = document.createElement('div');
        pwdWrap.className = 'pbh-pwd-wrapper';
        pwdInput.parentNode.insertBefore(pwdWrap, pwdInput);
        pwdWrap.appendChild(pwdInput);

        var eyeOpenSvg =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
        var eyeOffSvg =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

        var toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'pbh-pwd-toggle';
        toggleBtn.setAttribute('aria-label', 'Tampilkan password');
        toggleBtn.setAttribute('aria-pressed', 'false');
        toggleBtn.setAttribute('title', 'Tampilkan password');
        toggleBtn.innerHTML = eyeOpenSvg;

        toggleBtn.addEventListener('click', function () {
          var isHidden = pwdInput.type === 'password';
          pwdInput.type = isHidden ? 'text' : 'password';
          toggleBtn.innerHTML = isHidden ? eyeOffSvg : eyeOpenSvg;
          var label = isHidden ? 'Sembunyikan password' : 'Tampilkan password';
          toggleBtn.setAttribute('aria-label', label);
          toggleBtn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
          toggleBtn.setAttribute('title', label);
          pwdInput.focus();
        });

        pwdWrap.appendChild(toggleBtn);
      }
    }

    var roleButtons = {};
    var activeDomainCfg = cfg.domains[0];

    function setActiveRole(roleKey) {
      var found = cfg.domains.find(function (d) {
        return d.role === roleKey || d.domain === roleKey;
      });
      if (!found) found = cfg.domains[0];
      activeDomainCfg = found;

      hiddenDomain.value = found.domain;
      domainSuffix.textContent = '@' + found.domain;

      var isMitra = found.role === 'mitra';
      inputGroup.classList.toggle('is-mitra', isMitra);
      domainSuffix.classList.toggle('is-mitra', isMitra);

      userInput.setAttribute(
        'placeholder',
        isMitra ? 'contoh: nama.mitra' : 'contoh: nama.pegawai',
      );

      Object.keys(roleButtons).forEach(function (k) {
        var btn = roleButtons[k];
        var active = k === found.role;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      var submitBtn = document.getElementById('rcmloginsubmit');
      if (submitBtn) {
        submitBtn.textContent = 'Masuk sebagai ' + found.label;
      }

      try {
        window.localStorage.setItem('pbh_webmail_role', found.role);
      } catch (e) {
        // ignore storage error
      }
    }

    cfg.domains.forEach(function (d) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pbh-role-btn';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('data-role', d.role);
      btn.innerHTML = createIconSvg(d.role) + '<span>' + d.label + '</span>';
      btn.addEventListener('click', function () {
        setActiveRole(d.role);
        userInput.focus();
      });
      roleButtons[d.role] = btn;
      switcher.appendChild(btn);
    });

    form.insertBefore(switcher, form.firstChild);

    // Jika user menempelkan email lengkap (misal yuda@mitra.purnabajaharsco.co.id),
    // otomatis pindahkan tab & bersihkan @domain agar tinggal username saja
    function autoDetectDomain() {
      var val = userInput.value.trim();
      var atIdx = val.indexOf('@');
      if (atIdx !== -1) {
        var typedUser = val.slice(0, atIdx).toLowerCase();
        var typedDomain = val.slice(atIdx + 1).toLowerCase();
        var matched = cfg.domains.find(function (d) {
          return d.domain === typedDomain;
        });
        if (matched) {
          setActiveRole(matched.role);
          userInput.value = typedUser;
        }
      }
    }

    userInput.addEventListener('blur', autoDetectDomain);
    userInput.addEventListener('paste', function () {
      window.setTimeout(autoDetectDomain, 10);
    });
    form.addEventListener('submit', function () {
      autoDetectDomain();
      if (userInput.value.indexOf('@') !== -1) {
        userInput.value = userInput.value.split('@')[0].trim();
      }
      if (!hiddenDomain.value) {
        hiddenDomain.value = activeDomainCfg.domain;
      }
    });

    // Baca query string (?pbh_role=mitra&pbh_user=yuda) dari PBH Mail Admin
    var params = new URLSearchParams(window.location.search);
    var roleFromUrl = params.get('pbh_role');
    var userFromUrl = params.get('pbh_user');
    var savedRole = null;
    try {
      savedRole = window.localStorage.getItem('pbh_webmail_role');
    } catch (e) {
      savedRole = null;
    }

    setActiveRole(roleFromUrl || savedRole || cfg.domains[0].role);

    if (userFromUrl && !userInput.value) {
      userInput.value = userFromUrl;
      if (pwdInput) pwdInput.focus();
    }

    // Copyright footer di bawah card login
    if (!document.querySelector('.pbh-login-copyright')) {
      var footer = document.createElement('div');
      footer.className = 'pbh-login-copyright';
      footer.innerHTML =
        '© ' +
        cfg.year +
        ' <strong>' +
        cfg.company +
        '</strong>. All rights reserved.<br>' +
        '<span>Internal &amp; Partner Webmail Portal</span>';
      shell.appendChild(footer);
    }
  }

  function enhanceAppUI(cfg) {
    // Pada tema Gmail, biarkan header logo light/dark & watermark bawaan skins/gmail/watermark.html bekerja alami.
    // Cukup tambahkan footer copyright yang menyatu rapi di bawah quota sidebar (otomatis sembunyi saat nav-collapsed).
    if (cfg.skin === 'gmail') {
      // Pastikan klik icon bintang (flag/star) selalu bisa menandai/menghapus tanda pesan
      // tanpa ikut membuka email atau terblokir handler baris di list.js
      if (!document.documentElement.dataset.pbhStarBound) {
        document.documentElement.dataset.pbhStarBound = '1';

        var findStar = function (target) {
          return target && target.closest
            ? target.closest('table.messagelist:not(.records-table) span.flag')
            : null;
        };

        var blockRowSelect = function (e) {
          if (findStar(e.target)) {
            e.stopPropagation();
          }
        };

        document.addEventListener('mousedown', blockRowSelect, true);
        document.addEventListener('pointerdown', blockRowSelect, true);

        document.addEventListener(
          'click',
          function (e) {
            var star = findStar(e.target);
            if (!star) return;
            var rc = window.rcmail;
            if (!rc || !rc.message_list) return;
            var tr = star.closest('tr');
            if (!tr) return;

            var uid = null;
            var rowObj = null;
            if (typeof rc.message_list.get_row_uid === 'function' && tr.id) {
              uid = rc.message_list.get_row_uid(tr.id);
              rowObj = uid && rc.message_list.rows ? rc.message_list.rows[uid] : null;
            }
            if (!uid && rc.message_list.rows) {
              var keys = Object.keys(rc.message_list.rows);
              for (var i = 0; i < keys.length; i += 1) {
                var r = rc.message_list.rows[keys[i]];
                if (r && r.obj === tr) {
                  uid = r.uid || keys[i];
                  rowObj = r;
                  break;
                }
              }
            }
            if (!uid) return;

            e.preventDefault();
            e.stopPropagation();

            var isFlagged = Boolean(
              (rowObj && rowObj.flagged) ||
                star.classList.contains('flagged') ||
                tr.classList.contains('flagged') ||
                star.querySelector('.flagged'),
            );
            var nextFlag = isFlagged ? 'unflagged' : 'flagged';

            if (typeof rc.mark_message === 'function') {
              rc.mark_message(nextFlag, uid);
            } else {
              rc.message_list.select_row(uid, 0, false);
              rc.command('mark', nextFlag);
            }

            // Sinkronisasi kelas visual pada span.flag & <tr>
            var nowFlagged = !isFlagged;
            star.classList.toggle('flagged', nowFlagged);
            star.classList.toggle('unflagged', !nowFlagged);
            tr.classList.toggle('flagged', nowFlagged);
            var innerSpan = star.querySelector('span');
            if (innerSpan) {
              innerSpan.classList.toggle('flagged', nowFlagged);
              innerSpan.classList.toggle('unflagged', !nowFlagged);
            }
            if (rowObj) {
              rowObj.flagged = nowFlagged;
            }
          },
          true,
        );
      }

      var gmSidebarFooter = document.querySelector('#layout-sidebar > .footer');
      if (gmSidebarFooter && !gmSidebarFooter.querySelector('.pbh-gm-copyright')) {
        var gmCopy = document.createElement('div');
        gmCopy.className = 'pbh-gm-copyright';
        gmCopy.textContent = '© ' + cfg.year + ' ' + cfg.company;
        gmSidebarFooter.appendChild(gmCopy);
      } else if (!gmSidebarFooter) {
        var gmSidebar = document.getElementById('layout-sidebar');
        if (gmSidebar && !gmSidebar.querySelector('.pbh-gm-copyright')) {
          var footerWrap = document.createElement('div');
          footerWrap.className = 'footer small';
          var gmCopyAlt = document.createElement('div');
          gmCopyAlt.className = 'pbh-gm-copyright';
          gmCopyAlt.textContent = '© ' + cfg.year + ' ' + cfg.company;
          footerWrap.appendChild(gmCopyAlt);
          gmSidebar.appendChild(footerWrap);
        }
      }
      return;
    }

    // Fallback untuk skin Elastic:
    // Arahkan blankpage env & iframe watermark kanan ke halaman watermark PBH (bebas cache & symlink)
    if (window.rcmail && window.rcmail.env) {
      window.rcmail.env.blankpage = cfg.watermarkUrl;
    }

    var previewFrame =
      document.getElementById('messagecontframe') ||
      document.querySelector('iframe[name="messagecontframe"]');
    if (previewFrame) {
      var rawSrc = previewFrame.getAttribute('src') || '';
      var liveHref = '';
      try {
        liveHref =
          (previewFrame.contentWindow &&
            previewFrame.contentWindow.location.href) ||
          '';
      } catch (e) {
        liveHref = '';
      }
      var checkTarget = rawSrc + ' ' + liveHref;
      if (
        checkTarget.indexOf('watermark.html') !== -1 &&
        checkTarget.indexOf('pbh-watermark.html') === -1
      ) {
        previewFrame.setAttribute('src', cfg.watermarkUrl);
      }
    }

    // Ganti logo kecil di menu kiri Roundcube dengan emblem transparan PBH (versi gelap)
    var menuLogo = document.querySelector(
      '#layout-menu #logo, #layout-menu a.logo img',
    );
    if (menuLogo && menuLogo.tagName === 'IMG') {
      menuLogo.onerror = function () {
        if (!menuLogo.dataset.pbhFallback) {
          menuLogo.dataset.pbhFallback = '1';
          menuLogo.src = 'images/pbh-logo-mark-dark.png';
        }
      };
      menuLogo.src = cfg.logoMark;
      menuLogo.alt = cfg.company;
    }

    // Tambahkan copyright kecil di bagian bawah sidebar (tanpa strip logo tambahan agar header sejajar)
    var sidebar = document.getElementById('layout-sidebar');
    if (sidebar && !sidebar.querySelector('.pbh-app-copyright')) {
      var copyright = document.createElement('div');
      copyright.className = 'pbh-app-copyright';
      copyright.textContent = '© ' + cfg.year + ' ' + cfg.company;
      sidebar.appendChild(copyright);
    }
  }

  function setFavicon(cfg) {
    if (!document.head || !cfg.faviconUrl) return;
    var existing = document.querySelectorAll('link[rel*="icon"]');
    Array.prototype.forEach.call(existing, function (el) {
      el.parentNode && el.parentNode.removeChild(el);
    });
    var ico = document.createElement('link');
    ico.rel = 'icon';
    ico.type = 'image/x-icon';
    ico.href = cfg.faviconUrl;
    document.head.appendChild(ico);

    var shortcut = document.createElement('link');
    shortcut.rel = 'shortcut icon';
    shortcut.type = 'image/x-icon';
    shortcut.href = cfg.faviconUrl;
    document.head.appendChild(shortcut);
  }

  function bootstrap() {
    var cfg = getConfig();
    setFavicon(cfg);
    if (document.body.classList.contains('task-login')) {
      enhanceLoginPage(cfg);
    } else {
      enhanceAppUI(cfg);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
