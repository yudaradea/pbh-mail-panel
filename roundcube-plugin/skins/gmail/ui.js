(() => {
  // src/js/dir.js
  var isRtl = () => document.documentElement.dir === "rtl";

  // src/js/layout.js
  var BREAKPOINTS = [
    ["phone", 0, 480],
    ["small", 481, 1024],
    ["normal", 1025, 1200],
    ["large", 1201, Infinity]
  ];
  var html = document.documentElement;
  function screenMode() {
    const w = window.innerWidth;
    const mode = BREAKPOINTS.find(([, min, max]) => w >= min && w <= max)[0];
    for (const [name] of BREAKPOINTS) html.classList.toggle(`layout-${name}`, name === mode);
    return mode;
  }
  function detectTouch() {
    const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    html.classList.toggle("touch", touch);
    return touch;
  }
  function placeSidebar(mode) {
    const sidebar = document.getElementById("layout-sidebar");
    const menu = document.getElementById("layout-menu");
    const layoutEl = document.getElementById("layout");
    if (!sidebar || !menu || !layoutEl || document.body.classList.contains("task-settings")) return;
    const small2 = mode === "phone" || mode === "small";
    if (small2 && sidebar.parentElement !== menu) {
      menu.append(sidebar);
      sidebar.classList.add("gm-in-drawer");
    } else if (!small2 && sidebar.parentElement === menu) {
      const list = document.getElementById("layout-list");
      if (list) layoutEl.insertBefore(sidebar, list);
      else layoutEl.append(sidebar);
      sidebar.classList.remove("gm-in-drawer");
    }
  }
  function initPaneResizer() {
    const layoutEl = document.getElementById("layout");
    const listEl = document.getElementById("layout-list");
    const contentEl = document.getElementById("layout-content");
    if (!layoutEl || !listEl || !contentEl) return;
    if (contentEl.querySelector(":scope > .gm-pane-resizer")) return;
    const task = window.rcmail?.env?.task || (document.body.classList.contains("task-addressbook") ? "addressbook" : document.body.classList.contains("task-settings") ? "settings" : "mail");
    const storageKey = `gm.list_width.${task}`;
    const MIN_LIST = 260;
    const MIN_CONTENT = 320;
    const clampWidth = (desired) => {
      const lr = listEl.getBoundingClientRect();
      const box = layoutEl.getBoundingClientRect();
      const avail = (isRtl() ? lr.right - box.left : box.right - lr.left) - 16;
      if (avail <= MIN_LIST + MIN_CONTENT) return Math.max(MIN_LIST, Math.round(avail * 0.45));
      return Math.round(Math.min(avail - MIN_CONTENT, Math.max(MIN_LIST, desired)));
    };
    const applySaved = () => {
      if (window.innerWidth <= 1024 || document.body.classList.contains("layout-list")) return;
      try {
        const saved = parseInt(localStorage.getItem(storageKey) || "", 10);
        if (Number.isFinite(saved) && saved >= MIN_LIST) {
          layoutEl.style.setProperty("--gm-list-width", `${clampWidth(saved)}px`);
        }
      } catch {
      }
    };
    applySaved();
    window.addEventListener("resize", () => {
      if (layoutEl.style.getPropertyValue("--gm-list-width")) applySaved();
    });
    const saveWidth = (width) => {
      try {
        localStorage.setItem(storageKey, String(Math.round(width)));
      } catch {
      }
    };
    const resetWidth = () => {
      layoutEl.style.removeProperty("--gm-list-width");
      try {
        localStorage.removeItem(storageKey);
      } catch {
      }
    };
    const label13 = (name, fallback) => {
      const s = window.rcmail?.get_label?.(name);
      return s && s !== name ? s : fallback;
    };
    const resizer = document.createElement("div");
    resizer.className = "gm-pane-resizer";
    resizer.setAttribute("role", "separator");
    resizer.setAttribute("aria-orientation", "vertical");
    resizer.setAttribute("aria-controls", "layout-list");
    resizer.tabIndex = 0;
    resizer.title = label13(
      "gm_pane_resize",
      "Drag or use the arrow keys to resize. Double-click or Home to reset."
    );
    resizer.setAttribute("aria-label", resizer.title);
    contentEl.prepend(resizer);
    resizer.addEventListener("dblclick", (e) => {
      e.preventDefault();
      resetWidth();
    });
    resizer.addEventListener("keydown", (e) => {
      if (e.key === "Home") {
        e.preventDefault();
        resetWidth();
        return;
      }
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const step = (e.shiftKey ? 64 : 16) * (e.key === "ArrowLeft" !== isRtl() ? -1 : 1);
      const current2 = parseFloat(layoutEl.style.getPropertyValue("--gm-list-width")) || listEl.getBoundingClientRect().width;
      const width = clampWidth(current2 + step);
      layoutEl.style.setProperty("--gm-list-width", `${width}px`);
      saveWidth(width);
    });
    resizer.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = listEl.getBoundingClientRect().width;
      let currentWidth = startWidth;
      html.classList.add("gm-resizing");
      try {
        resizer.setPointerCapture(e.pointerId);
      } catch {
      }
      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        currentWidth = clampWidth(startWidth + (isRtl() ? -dx : dx));
        layoutEl.style.setProperty("--gm-list-width", `${currentWidth}px`);
      };
      const onEnd = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
        html.classList.remove("gm-resizing");
        saveWidth(currentWidth);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
    });
  }
  var layout = {
    mode: null,
    touch: false,
    placeSidebar,
    init() {
      document.addEventListener("keydown", (e) => {
        if (["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) {
          html.classList.add("kbd");
        }
      });
      document.addEventListener("pointerdown", () => html.classList.remove("kbd"), true);
      this.touch = detectTouch();
      this.mode = screenMode();
      placeSidebar(this.mode);
      initPaneResizer();
      window.addEventListener("resize", () => {
        const m = screenMode();
        if (m !== this.mode) {
          this.mode = m;
          placeSidebar(m);
          document.dispatchEvent(new CustomEvent("gm:layout", { detail: { mode: m } }));
        }
      });
      try {
        if (localStorage.getItem("gm.nav") === "collapsed") html.classList.add("nav-collapsed");
      } catch {
      }
    },
    toggleNav(force) {
      if (this.mode === "phone" || this.mode === "small") {
        html.classList.toggle("nav-open", force === void 0 ? void 0 : !force);
        return false;
      }
      const collapsed = html.classList.toggle("nav-collapsed", force);
      try {
        localStorage.setItem("gm.nav", collapsed ? "collapsed" : "expanded");
      } catch {
      }
      return collapsed;
    }
  };

  // src/js/theme.js
  var html2 = document.documentElement;
  var MODES = ["auto", "light", "dark"];
  var media = window.matchMedia("(prefers-color-scheme: dark)");
  function readMode() {
    return (document.cookie.match(/(?:^|;\s*)colorMode=(dark|light|auto)/) || [])[1] || "auto";
  }
  function isDark(mode) {
    return mode === "dark" || mode === "auto" && media.matches;
  }
  function paint(mode) {
    const dark = isDark(mode);
    html2.classList.toggle("dark-mode", dark);
    html2.setAttribute("data-theme", mode);
    for (const f of document.querySelectorAll("iframe")) {
      try {
        f.contentDocument?.documentElement?.classList.toggle("dark-mode", dark);
      } catch {
      }
    }
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const i = btn.querySelector(".ico");
      if (i) {
        i.className = `ico ico-lg ${mode === "auto" ? "ico-theme-auto" : dark ? "ico-light-mode" : "ico-dark-mode"}`;
      }
      btn.dataset.mode = mode;
    }
    document.dispatchEvent(new CustomEvent("gm:theme", { detail: { mode, dark } }));
  }
  var theme = {
    get mode() {
      return readMode();
    },
    get dark() {
      return isDark(readMode());
    },
    set(mode) {
      if (!MODES.includes(mode)) mode = "auto";
      if (window.rcmail?.set_cookie) rcmail.set_cookie("colorMode", mode, false);
      else document.cookie = `colorMode=${mode}; path=/; max-age=31536000; SameSite=Lax`;
      paint(mode);
      return false;
    },
    // header button: auto → light → dark → auto …
    cycle() {
      const i = MODES.indexOf(readMode());
      return this.set(MODES[(i + 1) % MODES.length]);
    },
    init() {
      paint(readMode());
      media.addEventListener("change", () => {
        if (readMode() === "auto") paint("auto");
      });
      document.addEventListener(
        "load",
        (e) => {
          if (e.target.tagName === "IFRAME") paint(readMode());
        },
        true
      );
    }
  };

  // src/js/quick-settings.js
  var html3 = document.documentElement;
  var DENSITIES = ["default", "comfortable", "compact"];
  function t(name, fallback) {
    const s = window.rcmail?.get_label?.(name);
    return s && s !== name ? s : fallback;
  }
  function readDensity() {
    const m = document.cookie.match(/(?:^|;\s*)gmDensity=(default|comfortable|compact)/);
    return m ? m[1] : "default";
  }
  function paintDensity(value) {
    for (const d of DENSITIES) html3.classList.toggle(`density-${d}`, d === value && d !== "default");
  }
  function setDensity(value) {
    if (!DENSITIES.includes(value)) value = "default";
    paintDensity(value);
    if (window.rcmail?.set_cookie) rcmail.set_cookie("gmDensity", value, false);
    else document.cookie = `gmDensity=${value}; path=/; max-age=31536000; SameSite=Lax`;
    window.dispatchEvent(new Event("resize"));
  }
  var panel = null;
  var trigger = null;
  function radioGroup(name, legend, options, current2, onChange) {
    const fs = document.createElement("fieldset");
    fs.className = "gm-qs-group";
    const lg = document.createElement("legend");
    lg.className = "gm-qs-legend";
    lg.textContent = legend;
    fs.append(lg);
    for (const opt of options) {
      const row2 = document.createElement("label");
      row2.className = "gm-qs-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = opt.value;
      input.checked = opt.value === current2;
      input.addEventListener("change", () => input.checked && onChange(opt.value));
      const text = document.createElement("span");
      text.className = "gm-qs-option-text";
      text.textContent = opt.label;
      row2.append(input, text);
      if (opt.thumb) row2.append(opt.thumb);
      fs.append(row2);
    }
    return fs;
  }
  function densityThumb(kind) {
    const el2 = document.createElement("span");
    el2.className = `gm-qs-thumb gm-qs-thumb-${kind}`;
    el2.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 3; i++) {
      const row2 = document.createElement("span");
      row2.className = "gm-qs-thumb-row";
      row2.innerHTML = "<i></i><b></b>";
      el2.append(row2);
    }
    return el2;
  }
  function build() {
    const rc = window.rcmail;
    panel = document.createElement("aside");
    panel.id = "gm-quick-settings";
    panel.className = "gm-qs";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-labelledby", "gm-qs-title");
    panel.tabIndex = -1;
    const head = document.createElement("div");
    head.className = "gm-qs-head";
    const title = document.createElement("h2");
    title.id = "gm-qs-title";
    title.className = "gm-qs-title";
    title.textContent = t("gm_quicksettings", "Quick settings");
    const close2 = document.createElement("button");
    close2.type = "button";
    close2.className = "gm-icon-btn gm-qs-close";
    close2.title = t("close", "Close");
    close2.setAttribute("aria-label", close2.title);
    close2.innerHTML = '<i class="ico ico-close" aria-hidden="true"></i>';
    close2.addEventListener("click", () => quickSettings.close());
    head.append(title, close2);
    const body = document.createElement("div");
    body.className = "gm-qs-body";
    const all = document.createElement("button");
    all.type = "button";
    all.className = "gm-btn gm-btn-outlined gm-qs-all";
    all.textContent = t("gm_allsettings", "See all settings");
    all.addEventListener("click", () => {
      quickSettings.close();
      rc?.command("settings");
    });
    body.append(all);
    body.append(
      radioGroup(
        "gm-qs-density",
        t("gm_density", "Density"),
        DENSITIES.map((d) => ({
          value: d,
          label: t(`gm_density_${d}`, d.charAt(0).toUpperCase() + d.slice(1)),
          thumb: densityThumb(d)
        })),
        readDensity(),
        setDensity
      )
    );
    if (html3.hasAttribute("data-gm-themes")) {
      body.append(
        radioGroup(
          "gm-qs-theme",
          t("gm_theme", "Theme"),
          [
            { value: "auto", label: t("gm_theme_system", "System default") },
            { value: "light", label: t("lightmode", "Light mode") },
            { value: "dark", label: t("darkmode", "Dark mode") }
          ],
          theme.mode,
          (mode) => theme.set(mode)
        )
      );
    }
    if (rc?.env?.task === "mail" && rc.message_list && rc.env.threads) {
      const fs = document.createElement("fieldset");
      fs.className = "gm-qs-group";
      const lg = document.createElement("legend");
      lg.className = "gm-qs-legend";
      lg.textContent = t("gm_conversationview", "Conversation view");
      const row2 = document.createElement("label");
      row2.className = "gm-qs-option gm-qs-switch";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.className = "gm-switch";
      input.checked = !!rc.env.threading;
      input.addEventListener("change", () => {
        rc.set_list_options(null, rc.env.sort_col, rc.env.sort_order, input.checked ? 1 : 0);
      });
      const text = document.createElement("span");
      text.className = "gm-qs-option-text";
      text.textContent = t("gm_conversationview_hint", "Group messages of a conversation");
      row2.append(text, input);
      fs.append(lg, row2);
      body.append(fs);
    }
    panel.append(head, body);
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        quickSettings.close();
      }
    });
    document.body.append(panel);
  }
  function onOutside(e) {
    if (!panel || panel.contains(e.target) || trigger?.contains(e.target)) return;
    if (e.target.closest?.(".popupmenu, .gm-menu, .gm-select-list, .gm-dialog, .gm-modal")) return;
    quickSettings.close();
  }
  var quickSettings = {
    get isOpen() {
      return !!panel && panel.classList.contains("gm-open");
    },
    open() {
      if (!panel) build();
      for (const r of panel.querySelectorAll('input[name="gm-qs-theme"]')) {
        r.checked = r.value === theme.mode;
      }
      for (const r of panel.querySelectorAll('input[name="gm-qs-density"]')) {
        r.checked = r.value === readDensity();
      }
      const sw = panel.querySelector(".gm-qs-switch input");
      if (sw) sw.checked = !!window.rcmail?.env?.threading;
      panel.classList.add("gm-open");
      html3.classList.add("gm-qs-open");
      trigger?.setAttribute("aria-expanded", "true");
      panel.focus({ preventScroll: true });
      document.addEventListener("pointerdown", onOutside, true);
    },
    close() {
      if (!panel) return;
      panel.classList.remove("gm-open");
      html3.classList.remove("gm-qs-open");
      trigger?.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", onOutside, true);
      if (panel.contains(document.activeElement)) trigger?.focus({ preventScroll: true });
    },
    toggle() {
      return this.isOpen ? this.close() : this.open();
    },
    init() {
      paintDensity(readDensity());
      trigger = document.querySelector("#layout-header .gm-icon-settings");
      if (!trigger) return;
      trigger.removeAttribute("onclick");
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-expanded", "false");
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        this.toggle();
      });
    }
  };

  // src/js/popup.js
  var openMenus = [];
  function place(menu, anchor) {
    const r = anchor.getBoundingClientRect();
    const m = menu.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const parent2 = anchor.closest(".popupmenu.gm-open, .gm-menu.gm-open");
    if (parent2 && parent2 !== menu) {
      const pr = parent2.getBoundingClientRect();
      const after = pr.right + 8;
      const before = pr.left - m.width - 8;
      let left2;
      if (isRtl()) left2 = before >= 8 ? before : Math.min(after, vw - m.width - 8);
      else left2 = after + m.width <= vw - 8 ? after : Math.max(8, before);
      let top2 = r.top - 6;
      if (top2 + m.height > vh - 8) top2 = Math.max(8, vh - m.height - 8);
      menu.style.left = `${Math.round(left2)}px`;
      menu.style.top = `${Math.round(top2)}px`;
      return;
    }
    const alignEnd = menu.dataset.align === "right";
    const rightEdge = isRtl() ? !alignEnd : alignEnd;
    let left = rightEdge ? r.right - m.width : r.left;
    if (!rightEdge && left + m.width > vw - 8) left = r.right - m.width;
    if (rightEdge && left < 8) left = r.left;
    let top = r.bottom + 4;
    if (top + m.height > vh - 8) top = Math.max(8, r.top - m.height - 4);
    left = Math.max(8, Math.min(left, vw - m.width - 8));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }
  function focusables(menu) {
    return [
      ...menu.querySelectorAll('a[href]:not(.disabled), button:not([disabled]), [tabindex="0"]')
    ].filter((el2) => el2.offsetParent !== null);
  }
  function isOpen(id) {
    return openMenus.some((m) => m.menu.id === id);
  }
  function open(id, anchor, event) {
    const menu = typeof id === "string" ? document.getElementById(id) : id;
    if (!menu) return false;
    if (isOpen(menu.id)) return close(menu.id);
    if (!(anchor && openMenus.some((m) => m.menu.contains(anchor)))) closeAll();
    document.body.append(menu);
    menu.querySelectorAll("ul.toolbarmenu").forEach((list) => list.classList.add("menu"));
    if (menu.id === "folder-selector") {
      for (const a of menu.querySelectorAll("a")) {
        if (a.dataset.gmFolderInset) continue;
        const depth = Math.max(0, parseFloat(a.style.paddingLeft) || 0) / 16;
        a.style.paddingLeft = "";
        a.style.setProperty("--gm-folder-depth", depth);
        a.dataset.gmFolderInset = "1";
      }
    }
    menu.classList.add("gm-open");
    menu.setAttribute("role", menu.getAttribute("role") || "menu");
    if (anchor) place(menu, anchor);
    else if (event) {
      const w = menu.getBoundingClientRect().width;
      const x = isRtl() ? event.clientX - w : event.clientX;
      menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - w - 8))}px`;
      menu.style.top = `${event.clientY}px`;
    }
    openMenus.push({ menu, anchor, returnFocus: document.activeElement });
    anchor?.setAttribute("aria-expanded", "true");
    anchor?.classList.add("gm-active");
    const first = focusables(menu)[0];
    if (first && !(event && event.pointerType === "mouse")) first.focus({ preventScroll: true });
    window.rcmail?.triggerEvent("menu-open", {
      name: menu.id,
      obj: menu,
      props: { menu: menu.id },
      originalEvent: event
    });
    return false;
  }
  function close(id) {
    const idx = openMenus.findIndex((m) => m.menu.id === id);
    if (idx < 0) return false;
    for (const m of openMenus.splice(idx)) {
      m.menu.classList.remove("gm-open");
      if (m.menu.style.display === "block") m.menu.style.display = "";
      m.anchor?.setAttribute("aria-expanded", "false");
      m.anchor?.classList.remove("gm-active");
      window.rcmail?.triggerEvent("menu-close", {
        name: m.menu.id,
        obj: m.menu,
        props: { menu: m.menu.id }
      });
      if (m.returnFocus && document.body.contains(m.returnFocus)) {
        m.returnFocus.focus({ preventScroll: true });
      }
    }
    return false;
  }
  function closeAll() {
    while (openMenus.length) close(openMenus[openMenus.length - 1].menu.id);
  }
  function onDocumentPointer(e) {
    if (!openMenus.length) return;
    if (e.target.closest(".gm-select-list")) return;
    if (openMenus.some((m) => m.menu.contains(e.target) || m.anchor?.contains(e.target))) return;
    closeAll();
  }
  function onKey(e) {
    if (!openMenus.length) return;
    const { menu } = openMenus[openMenus.length - 1];
    if (e.key === "Escape") {
      e.preventDefault();
      close(menu.id);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      const items = focusables(menu);
      if (!items.length) return;
      e.preventDefault();
      const i = items.indexOf(document.activeElement);
      const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    }
  }
  var popup = {
    open,
    close,
    closeAll,
    isOpen,
    init() {
      document.addEventListener("click", (e) => {
        const trigger2 = e.target.closest("[data-popup]");
        if (trigger2 && !trigger2.classList.contains("disabled")) {
          e.preventDefault();
          open(trigger2.dataset.popup, trigger2, e);
          return;
        }
        const item = e.target.closest('.gm-open .menu a, .gm-open [role="menuitem"]');
        if (item && !item.dataset.popup && !item.classList.contains("disabled") && item.getAttribute("aria-haspopup") !== "true" && !item.querySelector(".folder-selector-link")) {
          closeAll();
        }
      });
      document.addEventListener("pointerdown", onDocumentPointer, true);
      document.addEventListener("keydown", onKey);
      const hookFrame = (f) => {
        const attach = () => {
          try {
            f.contentDocument?.addEventListener("pointerdown", () => closeAll(), true);
          } catch {
          }
        };
        f.addEventListener("load", attach);
        attach();
      };
      document.querySelectorAll("iframe").forEach(hookFrame);
      new MutationObserver((muts) => {
        for (const m of muts) {
          for (const n of m.addedNodes) {
            if (n.nodeType === 1) {
              (n.tagName === "IFRAME" ? [n] : [...n.querySelectorAll?.("iframe") || []]).forEach(
                hookFrame
              );
            }
          }
        }
      }).observe(document.documentElement, { childList: true, subtree: true });
      window.addEventListener("blur", () => closeAll());
      window.addEventListener("resize", () => {
        for (const m of openMenus) if (m.anchor) place(m.menu, m.anchor);
      });
    }
  };

  // src/js/toast.js
  var stackId = "messagestack";
  var timers = /* @__PURE__ */ new WeakMap();
  function container() {
    let c = document.getElementById(stackId);
    if (!c) {
      c = document.createElement("div");
      c.id = stackId;
      document.body.append(c);
    }
    c.classList.add("gm-toasts");
    c.setAttribute("role", "status");
    c.setAttribute("aria-live", "polite");
    return c;
  }
  function show(text, o = {}) {
    const c = container();
    const t4 = document.createElement("div");
    t4.className = `gm-toast ${o.type || "notice"}`;
    const msg = document.createElement("span");
    msg.className = "gm-toast-text";
    if (o.html) msg.innerHTML = text;
    else msg.textContent = text;
    t4.append(msg);
    if (o.type === "loading") {
      const sp = document.createElement("span");
      sp.className = "gm-spinner";
      t4.prepend(sp);
    }
    if (o.action) {
      const a = document.createElement("button");
      a.type = "button";
      a.className = "gm-toast-action";
      a.textContent = o.action.label;
      a.addEventListener("click", () => {
        o.action.onClick?.();
        dismiss(t4);
      });
      t4.append(a);
    }
    if (o.dismissible !== false && o.type !== "loading") {
      const x = document.createElement("button");
      x.type = "button";
      x.className = "gm-toast-close";
      x.innerHTML = '<i class="ico ico-close" aria-hidden="true"></i>';
      x.setAttribute("aria-label", window.rcmail?.get_label?.("close") || "Close");
      x.addEventListener("click", () => dismiss(t4));
      t4.append(x);
    }
    const live = [...c.children].filter((k) => !k.classList.contains("gm-leaving"));
    for (const old of live.slice(0, Math.max(0, live.length - 2))) dismiss(old);
    c.append(t4);
    requestAnimationFrame(() => t4.classList.add("gm-visible"));
    const timeout = o.timeout ?? (o.type === "error" || o.type === "warning" ? 8e3 : o.type === "loading" ? 0 : 4e3);
    if (timeout > 0) {
      timers.set(
        t4,
        setTimeout(() => dismiss(t4), timeout)
      );
    }
    return t4;
  }
  function dismiss(t4) {
    if (!t4 || !t4.parentNode) return;
    clearTimeout(timers.get(t4));
    t4.classList.remove("gm-visible");
    t4.classList.add("gm-leaving");
    setTimeout(() => t4.remove(), 180);
  }
  var toast = {
    show,
    dismiss,
    init() {
      container();
      const html12 = document.documentElement;
      const inPopup = html12.classList.contains("gm-in-popup");
      window.rcmail?.addEventListener("message", (e) => {
        const node = e.object && (e.object.nodeType ? e.object : e.object[0]);
        if (!node) return;
        const text = node.textContent.trim();
        if (window.rcmail.env.action === "compose" && e.type === "confirmation" && text === window.rcmail.get_label("messagesaved")) {
          const when = (/* @__PURE__ */ new Date()).toLocaleTimeString(void 0, {
            hour: "2-digit",
            minute: "2-digit"
          });
          const status = `${text.replace(/\.$/, "")} \xB7 ${when}`;
          document.querySelectorAll(".gm-compose-status").forEach((s) => s.textContent = status);
          try {
            window.frameElement?.closest(".gm-cwin")?.querySelector(".gm-cwin-title")?.setAttribute("data-status", status);
          } catch {
          }
          window.rcmail.hide_message(node);
          return;
        }
        let cwin = null;
        try {
          cwin = window.frameElement?.closest?.(".gm-cwin") || null;
        } catch {
          cwin = null;
        }
        const inComposePopup = inPopup || html12.classList.contains("gm-in-popup") || Boolean(cwin);
        if (inComposePopup && e.type !== "loading") {
          try {
            const norm = (s) => (s || "").replace(/\.$/, "").trim().toLowerCase();
            const sentLabel = norm(window.rcmail?.get_label?.("messagesent"));
            const isSentMsg = e.type === "confirmation" && sentLabel && norm(text) === sentLabel;
            if (isSentMsg && cwin) {
              if (cwin.dataset.sentNotified === "1") {
                window.rcmail.hide_message(node);
                return;
              }
              cwin.dataset.sentNotified = "1";
            }
            window.parent.UI.toast.show(text, { type: e.type });
            window.rcmail.hide_message(node);
            return;
          } catch {
          }
        }
        node.classList.add("gm-toast", "gm-visible");
        if (e.type === "loading") {
          const sp = document.createElement("span");
          sp.className = "gm-spinner";
          node.prepend(sp);
        }
        if (e.type !== "loading" && !node.querySelector(".gm-toast-close")) {
          const x = document.createElement("button");
          x.type = "button";
          x.className = "gm-toast-close";
          x.innerHTML = '<i class="ico ico-close" aria-hidden="true"></i>';
          x.addEventListener("click", () => rcmail.hide_message(node));
          node.append(x);
        }
        const kids = [...container().children].filter((k) => !k.classList.contains("gm-leaving"));
        for (const old of kids.slice(0, Math.max(0, kids.length - 3))) {
          old.classList.add("gm-leaving");
          rcmail.hide_message(old);
        }
      });
    }
  };

  // src/js/modal.js
  var label = (name) => window.rcmail?.get_label ? rcmail.get_label(name) : name;
  var stack = [];
  function el(tag, cls, html12) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html12 != null) n.innerHTML = html12;
    return n;
  }
  function trapFocus(dialog, e) {
    const f = [
      ...dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    ].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  function openDialog(o = {}) {
    if (window !== window.top && !o.local) {
      try {
        const topUI = window.top.UI;
        if (topUI?.modal?.open && topUI.modal.open !== openDialog) {
          const opts = { ...o };
          if (o.content && typeof o.content === "object" && typeof o.content.nodeType === "number") {
            opts.content = window.top.document.adoptNode(o.content);
          }
          return topUI.modal.open(opts);
        }
      } catch {
      }
    }
    const scrim = el("div", "gm-scrim");
    const dialog = el("div", `gm-dialog ${o.dialogClass || ""}`.trim());
    dialog.setAttribute("role", o.role || "dialog");
    dialog.setAttribute("aria-modal", "true");
    if (o.width) dialog.style.width = typeof o.width === "number" ? `${o.width}px` : o.width;
    if (o.height) dialog.style.height = typeof o.height === "number" ? `${o.height}px` : o.height;
    const id = `gm-dialog-${Date.now().toString(36)}${stack.length}`;
    if (o.title) {
      const h = el("div", "gm-dialog-head");
      const t4 = el("h2", "gm-dialog-title");
      t4.id = `${id}-title`;
      t4.textContent = o.title;
      h.append(t4);
      if (o.closeButton !== false) {
        const x = el(
          "button",
          "gm-icon-btn gm-dialog-close",
          '<i class="ico ico-close" aria-hidden="true"></i>'
        );
        x.type = "button";
        x.title = label("close");
        x.addEventListener("click", () => handle2.close());
        h.append(x);
      }
      dialog.append(h);
      dialog.setAttribute("aria-labelledby", t4.id);
    }
    const body = el("div", "gm-dialog-body");
    if (o.content && typeof o.content === "object" && typeof o.content.nodeType === "number") {
      body.append(o.content);
    } else if (o.content != null) body.innerHTML = o.content;
    dialog.append(body);
    const buttons = (o.buttons || []).filter(Boolean);
    if (buttons.length) {
      const foot = el("div", "gm-dialog-actions");
      for (const b of buttons) {
        const btn = el(
          "button",
          `gm-btn ${b.mainaction ? "gm-btn-filled" : "gm-btn-text"} ${b.class || ""}`.trim()
        );
        btn.type = "button";
        btn.textContent = b.text;
        if (b.mainaction) btn.dataset.mainaction = "1";
        btn.addEventListener("click", (e) => {
          if (b.click) b.click.call(dialog, e, handle2);
          else handle2.close();
        });
        foot.append(btn);
      }
      dialog.append(foot);
    }
    scrim.append(dialog);
    document.body.append(scrim);
    document.documentElement.classList.add("gm-modal-open");
    const prevFocus = document.activeElement;
    const onKey2 = (e) => {
      if (stack[stack.length - 1] !== handle2) return;
      if (e.key === "Escape" && o.closeOnEscape !== false) {
        e.preventDefault();
        handle2.close();
      } else if (e.key === "Tab") trapFocus(dialog, e);
      else if (e.key === "Enter" && !["TEXTAREA", "SELECT"].includes(e.target.tagName) && !e.target.closest("[contenteditable]")) {
        const main = dialog.querySelector("[data-mainaction]");
        if (main && (e.target.tagName !== "BUTTON" || e.target === main)) {
          e.preventDefault();
          main.click();
        }
      }
    };
    document.addEventListener("keydown", onKey2);
    if (o.closeOnScrim !== false) {
      scrim.addEventListener("pointerdown", (e) => e.target === scrim && handle2.close());
    }
    const handle2 = {
      el: dialog,
      scrim,
      closed: false,
      close() {
        if (handle2.closed) return;
        handle2.closed = true;
        document.removeEventListener("keydown", onKey2);
        document.querySelectorAll(".gm-select-list.gm-open").forEach((n) => {
          n.classList.remove("gm-open");
          n.remove();
        });
        stack = stack.filter((h) => h !== handle2);
        scrim.remove();
        if (!stack.length) document.documentElement.classList.remove("gm-modal-open");
        o.onClose?.();
        if (prevFocus && document.body.contains(prevFocus)) prevFocus.focus({ preventScroll: true });
      },
      setOption(opts) {
        if (opts.width) {
          dialog.style.width = typeof opts.width === "number" ? `${opts.width}px` : opts.width;
        }
        if (opts.height) {
          dialog.style.height = typeof opts.height === "number" ? `${opts.height}px` : opts.height;
        }
        if (opts.title) {
          const t4 = dialog.querySelector(".gm-dialog-title");
          if (t4) t4.textContent = opts.title;
        }
      }
    };
    stack.push(handle2);
    requestAnimationFrame(() => {
      scrim.classList.add("gm-visible");
      const focusTarget = dialog.querySelector(
        "[autofocus], input:not([type=hidden]):not([disabled]), textarea, select"
      ) || dialog.querySelector("[data-mainaction]") || dialog.querySelector("button");
      focusTarget?.focus({ preventScroll: true });
    });
    return handle2;
  }
  var modal = {
    open: openDialog,
    alert(message, title) {
      return new Promise((resolve) => {
        openDialog({
          title: title || label("errortitle") || "Notice",
          content: el("p", "gm-dialog-text", escapeHtml(message)),
          dialogClass: "gm-dialog-sm",
          buttons: [
            { text: label("ok"), mainaction: true, click: (e, h) => (h.close(), resolve(true)) }
          ],
          onClose: () => resolve(true)
        });
      });
    },
    confirm(message, { title, okLabel, cancelLabel, danger } = {}) {
      return new Promise((resolve) => {
        let answered = false;
        openDialog({
          title: title || "",
          content: el("p", "gm-dialog-text", escapeHtml(message)),
          dialogClass: "gm-dialog-sm",
          buttons: [
            {
              text: cancelLabel || label("cancel"),
              click: (e, h) => (answered = true, resolve(false), h.close())
            },
            {
              text: okLabel || label("ok"),
              mainaction: true,
              class: danger ? "gm-btn-danger" : "",
              click: (e, h) => (answered = true, resolve(true), h.close())
            }
          ],
          onClose: () => !answered && resolve(false)
        });
      });
    },
    prompt(message, { title, value = "", okLabel, cancelLabel, placeholder } = {}) {
      return new Promise((resolve) => {
        let answered = false;
        const wrap = el("div", "gm-field");
        const p = el("label", "gm-dialog-text", escapeHtml(message));
        const input = el("input", "gm-input");
        input.type = "text";
        input.value = value;
        if (placeholder) input.placeholder = placeholder;
        p.append(input);
        wrap.append(p);
        openDialog({
          title: title || "",
          content: wrap,
          dialogClass: "gm-dialog-sm",
          buttons: [
            {
              text: cancelLabel || label("cancel"),
              click: (e, h) => (answered = true, resolve(null), h.close())
            },
            {
              text: okLabel || label("ok"),
              mainaction: true,
              click: (e, h) => (answered = true, resolve(input.value), h.close())
            }
          ],
          onClose: () => !answered && resolve(null)
        });
      });
    },
    closeAll() {
      for (const h of [...stack]) h.close();
    },
    get isOpen() {
      return stack.length > 0;
    }
  };
  function escapeHtml(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
    );
  }

  // src/js/controls.js
  var selectSeq = 0;
  function enhanceListbox(sel) {
    sel.dataset.gm = "1";
    const wrap = document.createElement("div");
    wrap.className = "gm-select gm-select-multiple";
    const list = document.createElement("div");
    list.className = "gm-choice-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-multiselectable", String(sel.multiple));
    const label13 = sel.labels?.[0];
    if (label13) {
      label13.id || (label13.id = `gm-choice-label-${++selectSeq}`);
      list.setAttribute("aria-labelledby", label13.id);
    }
    const render = () => {
      wrap.hidden = sel.hidden || sel.classList.contains("hidden") || sel.style.display === "none";
      wrap.style.display = wrap.hidden ? "none" : "";
      const activeIndex = list.contains(document.activeElement) ? document.activeElement.dataset.index : null;
      list.replaceChildren();
      for (const option of sel.options) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "gm-choice-option";
        item.dataset.index = option.index;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", String(option.selected));
        item.disabled = sel.disabled || option.disabled || !!option.parentElement.disabled;
        item.textContent = option.textContent;
        item.addEventListener("click", () => {
          if (sel.multiple) option.selected = !option.selected;
          else sel.selectedIndex = option.index;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
        });
        list.append(item);
      }
      if (activeIndex !== null) list.querySelector(`[data-index="${activeIndex}"]`)?.focus();
    };
    list.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const items = [...list.querySelectorAll("button:not(:disabled)")];
      const current2 = items.indexOf(document.activeElement);
      const index = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : current2 + (event.key === "ArrowDown" ? 1 : -1);
      items[Math.max(0, Math.min(items.length - 1, index))]?.focus();
    });
    sel.classList.add("gm-select-native");
    sel.tabIndex = -1;
    sel.setAttribute("aria-hidden", "true");
    sel.parentNode.insertBefore(wrap, sel);
    wrap.append(sel, list);
    sel.addEventListener("change", render);
    new MutationObserver(render).observe(sel, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "selected", "style", "class", "hidden"]
    });
    render();
  }
  function enhanceSelect(sel) {
    if (sel.dataset.gm === "1" || sel.closest(".gm-native")) {
      return;
    }
    if (sel.multiple || sel.size > 1) return enhanceListbox(sel);
    sel.dataset.gm = "1";
    const id = `gm-select-${++selectSeq}`;
    const wrap = document.createElement("div");
    wrap.className = "gm-select";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gm-select-btn";
    btn.id = `${id}-btn`;
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    if (sel.disabled) btn.disabled = true;
    const list = document.createElement("div");
    list.className = "gm-select-list gm-menu";
    list.id = `${id}-list`;
    list.setAttribute("role", "listbox");
    const render = () => {
      wrap.hidden = sel.hidden || sel.classList.contains("hidden") || sel.style.display === "none";
      wrap.style.display = wrap.hidden ? "none" : "";
      btn.disabled = sel.disabled;
      const opt = sel.options[sel.selectedIndex];
      btn.innerHTML = `<span class="gm-select-value">${escapeHtml(opt ? opt.textContent : "")}</span><i class="ico ico-arrow-drop-down" aria-hidden="true"></i>`;
      list.innerHTML = "";
      for (const o of sel.querySelectorAll("option, optgroup")) {
        if (o.tagName === "OPTGROUP") {
          const group = document.createElement("div");
          group.className = "gm-select-group";
          group.textContent = o.label;
          list.append(group);
          continue;
        }
        const item = document.createElement("div");
        item.className = "gm-select-option" + (o.selected ? " selected" : "") + (o.disabled || o.parentElement.disabled ? " disabled" : "");
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", o.selected ? "true" : "false");
        item.tabIndex = -1;
        item.dataset.index = o.index;
        item.textContent = o.textContent;
        list.append(item);
      }
    };
    render();
    const openList = () => {
      if (btn.disabled) return;
      list.classList.add("gm-open");
      btn.setAttribute("aria-expanded", "true");
      document.body.append(list);
      const r = btn.getBoundingClientRect();
      const availableWidth = document.documentElement.clientWidth - 16;
      list.style.minWidth = `${Math.min(r.width, availableWidth)}px`;
      list.style.maxWidth = `${availableWidth}px`;
      const listWidth = list.getBoundingClientRect().width;
      const start = isRtl() ? r.right - listWidth : r.left;
      list.style.left = `${Math.max(8, Math.min(start, document.documentElement.clientWidth - listWidth - 8))}px`;
      const below = window.innerHeight - r.bottom;
      const h = Math.min(list.scrollHeight, 360, Math.max(below - 8, r.top - 8));
      list.style.maxHeight = `${h}px`;
      list.style.top = below >= h + 8 ? `${r.bottom + 4}px` : `${r.top - h - 4}px`;
      (list.querySelector(".selected") || list.querySelector(".gm-select-option"))?.focus();
      setTimeout(() => document.addEventListener("pointerdown", onOutside2, true));
    };
    const closeList = (focusBtn = true) => {
      if (!list.classList.contains("gm-open")) return;
      list.classList.remove("gm-open");
      btn.setAttribute("aria-expanded", "false");
      list.remove();
      document.removeEventListener("pointerdown", onOutside2, true);
      if (focusBtn) btn.focus();
    };
    const onOutside2 = (e) => {
      if (!list.contains(e.target) && !btn.contains(e.target)) closeList(false);
    };
    const choose = (idx) => {
      if (!sel.options[idx] || sel.options[idx].disabled || sel.options[idx].parentElement.disabled) {
        return;
      }
      if (sel.selectedIndex !== idx) {
        sel.selectedIndex = idx;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }
      render();
      closeList();
    };
    btn.addEventListener(
      "click",
      () => list.classList.contains("gm-open") ? closeList() : openList()
    );
    btn.addEventListener("keydown", (e) => {
      if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        if (!list.classList.contains("gm-open")) {
          const n = sel.selectedIndex + (e.key === "ArrowDown" ? 1 : -1);
          if (n >= 0 && n < sel.options.length) choose(n);
        }
      }
    });
    list.addEventListener("click", (e) => {
      const it = e.target.closest(".gm-select-option");
      if (it) choose(+it.dataset.index);
    });
    list.addEventListener("keydown", (e) => {
      const items = [...list.querySelectorAll(".gm-select-option:not(.disabled)")];
      const i = items.indexOf(document.activeElement);
      if (e.key === "Escape") e.preventDefault(), e.stopPropagation(), closeList();
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(), e.stopPropagation(), i >= 0 && choose(+items[i].dataset.index);
      } else if (e.key === "ArrowDown") {
        e.preventDefault(), e.stopPropagation(), items[Math.min(i + 1, items.length - 1)]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault(), e.stopPropagation(), items[Math.max(i - 1, 0)]?.focus();
      } else if (e.key === "Tab") closeList(false);
    });
    sel.addEventListener("change", render);
    new MutationObserver(render).observe(sel, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "selected", "style", "class", "hidden"]
    });
    sel.classList.add("gm-select-native");
    sel.tabIndex = -1;
    sel.setAttribute("aria-hidden", "true");
    sel.parentNode.insertBefore(wrap, sel);
    wrap.append(sel, btn);
  }
  function enhanceFile(input) {
    if (input.dataset.gm === "1" || input.closest(".gm-native, form.hidden, [hidden], #uploadform, #upload-form") || input.classList.contains("hidden")) {
      return;
    }
    input.dataset.gm = "1";
    const wrap = document.createElement("div");
    wrap.className = "gm-file";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gm-btn gm-btn-outlined";
    btn.innerHTML = `<i class="ico ico-upload" aria-hidden="true"></i><span>${escapeHtml(window.rcmail?.get_label?.(input.multiple ? "choosefiles" : "choosefile") || "Choose file")}</span>`;
    const name = document.createElement("span");
    name.className = "gm-file-name";
    btn.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      name.textContent = [...input.files].map((f) => f.name).join(", ");
    });
    input.parentNode.insertBefore(wrap, input);
    wrap.append(input, btn, name);
    input.classList.add("gm-file-native");
    input.tabIndex = -1;
  }
  function enhance(root = document) {
    for (const s of root.querySelectorAll("select")) enhanceSelect(s);
    for (const f of root.querySelectorAll('input[type="file"]')) enhanceFile(f);
  }
  var controls = {
    enhance,
    init() {
      enhance(document);
      new MutationObserver((muts) => {
        for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) enhance(n);
      }).observe(document.body, { childList: true, subtree: true });
    }
  };

  // src/js/unload.js
  var label2 = (n) => window.rcmail?.get_label ? rcmail.get_label(n) : n;
  function dirty() {
    const rc = window.rcmail;
    return !!(rc && rc.env.action === "compose" && !rc.compose_skip_unsavedcheck && typeof rc.cmp_hash === "string" && rc.cmp_hash !== rc.compose_field_hash());
  }
  var unload = {
    init() {
      if (!window.rcmail) return;
      const rc = rcmail;
      const origHref = rc.location_href;
      rc.location_href = function(url, target, frame, replace) {
        if (!frame && dirty()) {
          modal.confirm(label2("notsentwarning"), {
            okLabel: label2("discard") || label2("ok"),
            danger: true
          }).then((ok) => {
            if (ok) {
              rc.compose_skip_unsavedcheck = true;
              origHref.call(rc, url, target, frame, replace);
            }
          });
          return;
        }
        return origHref.call(rc, url, target, frame, replace);
      };
    }
  };

  // src/js/compose-window.js
  var html4 = document.documentElement;
  var label3 = (n) => window.rcmail?.get_label ? rcmail.get_label(n) : n;
  var windows = [];
  var W = 600;
  var GAP = 16;
  function relayout() {
    const available = window.innerWidth - GAP * 2;
    const width = (w) => w.state === "min" ? 260 : Math.min(W, available);
    const total = () => windows.filter((w) => w.state !== "full").reduce((n, w) => n + width(w) + 12, -12);
    for (const w of windows) {
      if (total() <= available) break;
      if (w.state === "normal") {
        w.state = "min";
        w.el.dataset.state = "min";
      }
    }
    let offset = GAP;
    for (const w of windows) {
      if (w.state === "full") continue;
      w.el.style.insetInlineEnd = `${offset}px`;
      offset += width(w) + 12;
    }
    html4.classList.toggle(
      "gm-cwin-fullscreen",
      windows.some((w) => w.state === "full")
    );
  }
  window.addEventListener("resize", relayout);
  function isDirty(win) {
    try {
      const rc = win.frame.contentWindow.rcmail;
      return !!(rc && typeof rc.cmp_hash === "string" && rc.cmp_hash !== rc.compose_field_hash());
    } catch {
      return false;
    }
  }
  function frameRc(win) {
    try {
      return win.frame.contentWindow.rcmail;
    } catch {
      return null;
    }
  }
  var composeWindow = {
    get count() {
      return windows.length;
    },
    open(url) {
      if (windows.length >= 3) {
        toast.show(label3("windowopenerror") || "Too many compose windows", { type: "warning" });
        return null;
      }
      const el2 = document.createElement("div");
      el2.className = "gm-cwin";
      el2.dataset.state = "normal";
      el2.setAttribute("role", "dialog");
      el2.innerHTML = `
      <div class="gm-cwin-head">
        <span class="gm-cwin-title">${label3("compose")}</span>
        <span class="gm-cwin-actions">
          <button type="button" class="gm-cwin-btn min" title="${label3("minimize")}"><i class="ico ico-minimize" aria-hidden="true"></i></button>
          <button type="button" class="gm-cwin-btn full" title="${label3("fullscreen")}"><i class="ico ico-fullscreen" aria-hidden="true"></i></button>
          <button type="button" class="gm-cwin-btn close" title="${label3("close")}"><i class="ico ico-close" aria-hidden="true"></i></button>
        </span>
      </div>
      <div class="gm-cwin-loading" aria-hidden="true"><div class="gm-skel gm-skel-row"></div><div class="gm-skel gm-skel-row"></div><div class="gm-skel gm-skel-row short"></div><div class="gm-skel gm-skel-block"></div></div>
      <iframe class="gm-cwin-frame" title="${label3("compose")}"></iframe>`;
      const frame = el2.querySelector("iframe");
      const win = { el: el2, frame, state: "normal", url };
      windows.push(win);
      document.body.append(el2);
      relayout();
      requestAnimationFrame(() => el2.classList.add("gm-visible"));
      frame.src = url + (url.includes("?") ? "&" : "?") + "_extwin=1";
      frame.addEventListener("load", () => {
        el2.classList.add("gm-loaded");
        try {
          const w = frame.contentWindow;
          w.document.documentElement.classList.add("gm-in-popup");
          w.close = () => this.close(win, true);
          const subj = w.document.getElementById("compose-subject");
          const setTitle = () => {
            el2.querySelector(".gm-cwin-title").textContent = subj?.value?.trim() || label3("compose");
          };
          subj?.addEventListener("input", setTitle);
          setTitle();
          if (w.rcmail) w.rcmail.env.gm_popup = true;
          w.document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && !modal.isOpen && !w.document.querySelector(".popupmenu.gm-open")) {
              this.close(win);
            }
          });
        } catch {
        }
      });
      el2.querySelector(".min").addEventListener("click", () => this.toggleMin(win));
      el2.querySelector(".full").addEventListener("click", () => this.toggleFull(win));
      el2.querySelector(".close").addEventListener("click", () => this.close(win));
      el2.querySelector(".gm-cwin-head").addEventListener("dblclick", (e) => {
        if (!e.target.closest("button")) this.toggleMin(win);
      });
      return win;
    },
    toggleMin(win) {
      win.state = win.state === "min" ? "normal" : "min";
      win.el.dataset.state = win.state;
      html4.classList.remove("gm-cwin-fullscreen");
      relayout();
    },
    toggleFull(win) {
      win.state = win.state === "full" ? "normal" : "full";
      win.el.dataset.state = win.state;
      html4.classList.toggle("gm-cwin-fullscreen", win.state === "full");
      relayout();
    },
    async close(win, sent = false) {
      if (!windows.includes(win) || win.closing) return;
      win.closing = true;
      const rc = frameRc(win);
      if (!sent && rc && isDirty(win)) {
        const choice = await new Promise((resolve) => {
          const content = document.createElement("p");
          content.className = "gm-dialog-text";
          content.textContent = label3("savemessage");
          const answer = (value) => (e, h) => {
            resolve(value);
            h.close();
          };
          modal.open({
            title: label3("compose"),
            content,
            buttons: [
              { text: label3("cancel"), click: answer("cancel") },
              { text: label3("discard"), click: answer("discard") },
              { text: label3("save"), mainaction: true, click: answer("save") }
            ],
            onClose: () => resolve("cancel")
          });
        });
        if (choice === "cancel") {
          win.closing = false;
          return;
        }
        if (choice === "save") {
          rc.command("savedraft");
          const saved = await new Promise((resolve) => {
            const t0 = Date.now();
            const poll = () => {
              if (!rc.busy && rc.env.draft_id && !isDirty(win)) resolve(true);
              else if (Date.now() - t0 > 15e3) resolve(false);
              else setTimeout(poll, 100);
            };
            setTimeout(poll, 300);
          });
          if (!saved) {
            win.closing = false;
            toast.show(label3("errorsaving"), { type: "error" });
            return;
          }
        } else {
          rc.compose_skip_unsavedcheck = true;
        }
      }
      windows.splice(windows.indexOf(win), 1);
      win.el.classList.remove("gm-visible");
      html4.classList.remove("gm-cwin-fullscreen");
      setTimeout(() => win.el.remove(), 180);
      relayout();
      if (sent && !rc?.env?.gm_discarded && win.el.dataset.sentNotified !== "1") {
        win.el.dataset.sentNotified = "1";
        toast.show(label3("messagesent"), { type: "confirmation" });
      }
    },
    closeAll() {
      for (const w of [...windows]) this.close(w);
    }
  };

  // src/js/core-overrides.js
  var label4 = (n) => window.rcmail?.get_label ? rcmail.get_label(n) : n;
  function dialogShim(handle2) {
    const shim = [handle2.el];
    shim.dialog = (cmd, opts) => {
      if (cmd === "close" || cmd === "destroy") handle2.close();
      else if (cmd === "option" && opts) handle2.setOption(opts);
      else if (cmd === "isOpen") return !handle2.closed;
      return shim;
    };
    shim.remove = () => handle2.close();
    shim[0].jqref = () => shim;
    return shim;
  }
  function installCoreOverrides() {
    if (!window.rcmail) return;
    rcmail.show_popup_dialog = function(content, title, buttons, options = {}) {
      if (this.is_framed()) return parent.rcmail.show_popup_dialog(content, title, buttons, options);
      const btns = (buttons || []).map((b, i) => ({
        text: b.text === "*" ? "" : b.text,
        class: `${b.class || options.button_classes?.[i] || ""}${b.text === "*" ? " gm-btn-spacer" : ""}`,
        mainaction: /mainaction/.test(`${b.class || ""} ${options.button_classes?.[i] || ""}`),
        click: (e, h) => {
          const r = b.click?.call(shim[0], e);
          if (r !== false && !options.keep_open) h.close();
        }
      }));
      btns.sort((a, b) => Number(a.mainaction) - Number(b.mainaction));
      let node = content;
      if (typeof content === "string") node = content;
      else if (content && content.jquery) node = content[0];
      const handle2 = openDialog({
        title,
        content: node,
        buttons: btns,
        width: options.width,
        height: options.height,
        closeOnEscape: options.closeOnEscape !== false,
        dialogClass: options.dialogClass || options.classes?.["ui-dialog"] || "",
        onClose: () => options.close?.()
      });
      const shim = dialogShim(handle2);
      if (options.open) setTimeout(() => options.open.call(shim[0]), 0);
      this.triggerEvent("dialog-open", { obj: shim });
      return shim;
    };
    const userComposeExtwin = !!rcmail.env.compose_extwin;
    const coreOpenWindow = rcmail.open_window;
    rcmail.open_window = function(url, small2, toolbar) {
      const isCompose = /[?&]_action=compose(&|$)/.test(url || "");
      if (isCompose && this.env.framed && window.parent && window.parent !== window && window.parent.rcmail) {
        return window.parent.rcmail.open_window(url, small2, toolbar);
      }
      const smallScreen = layout.mode === "phone" || layout.mode === "small";
      if (isCompose && smallScreen && !userComposeExtwin && !this.env.extwin) {
        return this.redirect(url);
      }
      if (isCompose && !this.env.extwin && !this.env.gm_popup && !smallScreen && !this.env.standard_windows_force) {
        return composeWindow.open(url);
      }
      return coreOpenWindow.call(this, url, small2, toolbar);
    };
    if (typeof rcmail.open_compose_step === "function") {
      const coreOpenComposeStep = rcmail.open_compose_step;
      rcmail.open_compose_step = function(p) {
        if (this.env.framed && window.parent && window.parent !== window && window.parent.rcmail?.open_compose_step) {
          return window.parent.rcmail.open_compose_step(p);
        }
        return coreOpenComposeStep.call(this, p);
      };
    }
    if (!rcmail.env.extwin && rcmail.env.task === "mail" && rcmail.env.action !== "compose") {
      rcmail.env.compose_extwin = true;
    }
    rcmail.show_menu = function(prop, show3, event) {
      const name = typeof prop === "object" ? prop.menu : prop;
      const menu = document.getElementById(name);
      if (!menu) {
        this.triggerEvent("menu-open", { name, obj: null, props: prop, originalEvent: event });
        return false;
      }
      const anchor = event?.target?.closest?.("a, button") || typeof prop === "object" && prop.obj || null;
      if (show3 === false || show3 === void 0 && popup.isOpen(name)) popup.close(name);
      else popup.open(name, anchor, event);
      return false;
    };
    rcmail.hide_menu = function(name) {
      popup.close(name);
      return false;
    };
    const origCheck = rcmail.check_compose_input;
    rcmail.check_compose_input = function(cmd) {
      if (!this.mailvelope_editor && this.editor && !this.editor.get_content() && !this.env.gm_nobody_ok) {
        modal.confirm(label4("nobodywarning")).then((ok) => {
          if (ok) {
            this.env.gm_nobody_ok = true;
            this.command(cmd);
            this.env.gm_nobody_ok = false;
          }
        });
        return false;
      }
      return origCheck.call(this, cmd);
    };
    const origToggle = rcmail.toggle_editor;
    rcmail.toggle_editor = function(props = {}, obj, e) {
      if (props.html) {
        const warned = this.env.editor_warned;
        this.env.editor_warned = true;
        try {
          return origToggle.call(this, props, obj, e);
        } finally {
          this.env.editor_warned = warned;
        }
      }
      const content = this.editor?.is_html?.() ? this.editor.get_content() : "";
      if (!this.env.editor_warned && content.replace(/<[^>]+>|&nbsp;|\s/g, "")) {
        modal.confirm(label4("editorwarning")).then((ok) => {
          if (ok) {
            this.env.editor_warned = true;
            origToggle.call(this, props, obj, e);
          } else if (obj?.tagName === "SELECT") obj.value = "html";
        });
        return false;
      }
      return origToggle.call(this, props, obj, e);
    };
    window.onbeforeunload = function() {
      return void 0;
    };
    window.alert = (m) => void modal.alert(String(m));
    window.confirm = () => {
      console.warn("window.confirm() is disabled in roundcube-gmail \u2014 use UI.modal.confirm()");
      return false;
    };
  }

  // src/js/message-colors.js
  var ATTRS = "[bgcolor], [background], font[color], [text]";
  var STYLE_COLOUR = /(?:^|[;{\s])(?:background(?:-color|-image)?|color)\s*:/i;
  function hasOwnColours(part) {
    if (part.querySelector(ATTRS)) return true;
    for (const el2 of part.querySelectorAll('[style*="color" i], [style*="background" i]')) {
      if (STYLE_COLOUR.test(el2.getAttribute("style") || "")) return true;
    }
    for (const style of part.querySelectorAll("style")) {
      if (STYLE_COLOUR.test(style.textContent || "")) return true;
    }
    return false;
  }
  var messageColours = {
    init() {
      for (const part of document.querySelectorAll("#messagebody div.message-htmlpart")) {
        part.classList.toggle("gm-own-colors", hasOwnColours(part));
      }
    }
  };

  // src/js/recipients.js
  var ADDRESS = '(\\S+|("[^"]+"))@\\S+';
  var RX_ANGLE = new RegExp("(<" + ADDRESS + ">)");
  var RX_PLAIN = new RegExp("(" + ADDRESS + ")");
  var RX_TOKENS = /(?=\S)[^",;]*(?:"[^\\"]*(?:\\[,;\S][^\\"]*)*"[^",;]*)*/g;
  function parseRecipients(text) {
    text = text.replace(/[,;\s]*[\r\n]+/g, ",").trim();
    const recipients2 = [];
    for (const raw of text.match(RX_TOKENS) || []) {
      let str = raw;
      if (!str.length) continue;
      let m = RX_ANGLE.exec(str) || RX_PLAIN.exec(str);
      if (!m) continue;
      text = text.replace(raw, "");
      let email = m[1];
      while (str.length && str.indexOf(email) === 0) {
        recipients2.push({
          name: "",
          email: email.replace(/(^<|>$)/g, "").replace(/[^\p{L}\p{N}]$/u, "")
        });
        str = str.replace(email, "").trim();
        m = RX_ANGLE.exec(str) || RX_PLAIN.exec(str);
        if (!m) break;
        email = m[1];
      }
      if (m && str.length) {
        const name = str.replace(m[1], "").trim().replace(/^"|"$/g, "");
        recipients2.push({ name, email: m[1].replace(/(^<|>$)/g, "") });
      }
    }
    text = text.replace(/[,;]+/, ",").replace(/^[,;\s]+/, "");
    return { recipients: recipients2, text };
  }
  function formatRecipient(name, email) {
    if (!name) return email;
    const quoted = /[",;<>@]/.test(name) ? `"${name.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"` : name;
    return `${quoted} <${email}>`;
  }
  function recipientInput(orig) {
    if (orig.dataset.gmChips) return;
    orig.dataset.gmChips = "1";
    const rc = window.rcmail;
    const list = document.createElement("ul");
    list.className = "form-control recipient-input ac-input";
    const inputLi = document.createElement("li");
    inputLi.className = "input";
    const input = document.createElement("input");
    input.type = "text";
    input.spellcheck = false;
    input.autocomplete = "off";
    input.tabIndex = orig.tabIndex || 1;
    input.setAttribute("aria-label", orig.getAttribute("aria-label") || orig.id.replace(/^_/, ""));
    inputLi.append(input);
    list.append(inputLi);
    const apply2 = () => {
      const chips = [...list.querySelectorAll("li.recipient")].map((li) => li.dataset.recipient);
      const rest = input.value.trim();
      orig.value = chips.concat(rest ? [rest] : []).join(", ");
    };
    const insert = (name, email, replace) => {
      const li = document.createElement("li");
      li.className = "recipient";
      li.dataset.recipient = formatRecipient(name, email);
      li.title = name ? `${name} <${email}>` : email;
      li.innerHTML = `<span class="name">${escapeHtml(name || email)}</span><span class="email">${escapeHtml(name ? ` <${email}>` : "")},</span><a class="button icon remove" href="#remove" title="${escapeHtml(rc?.get_label?.("delete") || "Remove")}"></a>`;
      li.querySelector("a.remove").addEventListener("click", (e) => {
        e.preventDefault();
        li.remove();
        apply2();
        input.focus();
        rc && rc.compose_type_activity++;
      });
      li.querySelector(".name").addEventListener("dblclick", () => {
        li.remove();
        input.value = li.dataset.recipient + (input.value ? ", " + input.value : "");
        apply2();
        input.focus();
      });
      if (replace) replace.replaceWith(li);
      else inputLi.before(li);
      apply2();
    };
    const update = (text) => {
      text = (text ?? input.value).replace(/[,;\s]+$/, "");
      const result = parseRecipients(text);
      for (const r of result.recipients) insert(r.name, r.email);
      input.value = result.text;
      apply2();
      return result.recipients.length > 0;
    };
    const parse = (e, ac, trigger2) => {
      if (trigger2 === false) return;
      let value = input.value;
      if (e?.type === "paste") {
        const paste = (e.clipboardData || window.clipboardData)?.getData("text") || "";
        value = value.substring(0, input.selectionStart) + paste + value.substring(input.selectionEnd);
        e.preventDefault();
      } else if (ac) {
        const last = list.querySelector("li.recipient:last-of-type");
        if (last && input.value.indexOf(last.dataset.recipient.replace(/[ ,]+$/, "")) > -1) {
          last.remove();
        }
      }
      update(value);
    };
    input.addEventListener("paste", parse);
    input.addEventListener("change", (e) => parse(e));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value.length) {
        list.querySelector("li.recipient:last-of-type")?.remove();
        apply2();
        e.preventDefault();
        return;
      }
      if (e.key === "," || e.key === ";" || e.key === "Enter" && !(rc && rc.ksearch_visible())) {
        if (update()) e.preventDefault();
      }
      if (e.key === "Tab") update();
    });
    input.addEventListener("blur", () => {
      list.classList.remove("focus");
      setTimeout(() => {
        if (!(rc && rc.ksearch_visible())) update();
      }, 150);
    });
    input.addEventListener("focus", () => list.classList.add("focus"));
    list.addEventListener("click", (e) => {
      if (!window.getSelection()?.toString().length && !e.target.closest("a")) input.focus();
    });
    Object.assign(orig.style, {
      position: "absolute",
      opacity: "0",
      width: "10px",
      height: "10px",
      clipPath: "inset(50%)",
      pointerEvents: "none"
    });
    orig.tabIndex = -1;
    orig.setAttribute("aria-hidden", "true");
    orig.after(list);
    orig.addEventListener("focus", (e) => {
      e.preventDefault();
      input.focus();
    });
    orig.addEventListener("change", () => {
      list.querySelectorAll("li.recipient").forEach((li) => li.remove());
      input.value = orig.value;
      update();
    });
    if (orig.value) update(orig.value);
    if (rc) {
      const props = rc.env.autocomplete_threads > 0 ? { threads: rc.env.autocomplete_threads, sources: rc.env.autocomplete_sources } : void 0;
      input.addEventListener("keydown", (e) => {
        if (rc.ksearch_keydown(e, input, props) === false) e.preventDefault();
      });
      input.setAttribute("aria-autocomplete", "list");
      input.setAttribute("aria-expanded", "false");
      input.setAttribute("role", "combobox");
      const hide2 = (e) => {
        if (rc.ksearch_pane && e.target === rc.ksearch_pane.get?.(0)) return;
        rc.ksearch_hide();
      };
      document.addEventListener("click", hide2);
      document.addEventListener("scroll", hide2, true);
      rc.addEventListener("autocomplete_insert", (e) => {
        if (e.field === input) parse(null, true);
      });
    }
    return { list, input, insert, update, apply: apply2 };
  }
  var recipients = {
    parse: parseRecipients,
    attach: recipientInput,
    init(root = document) {
      for (const el2 of root.querySelectorAll("[data-recipient-input]")) recipientInput(el2);
    }
  };

  // src/js/compose.js
  var html5 = document.documentElement;
  var label5 = (n) => window.rcmail?.get_label ? rcmail.get_label(n) : n;
  var compose = {
    show_header(name) {
      const row2 = document.getElementById(`compose_${name}`);
      if (!row2) return false;
      row2.classList.remove("hidden");
      document.querySelector(`.gm-hlink[data-header="${name}"]`)?.classList.add("hidden");
      const input = row2.querySelector("ul.recipient-input input, input, textarea");
      input?.focus();
      return false;
    },
    header_reset(id) {
      const input = document.getElementById(id);
      const row2 = input?.closest(".gm-hrow");
      if (!input || !row2) return false;
      input.value = "";
      row2.querySelectorAll("ul.recipient-input > li.recipient").forEach((li) => li.remove());
      row2.querySelectorAll("ul.recipient-input input").forEach((i) => i.value = "");
      row2.classList.add("hidden");
      document.querySelector(`.gm-hlink[data-header="${id.replace(/^_/, "")}"]`)?.classList.remove("hidden");
      if (window.rcmail) rcmail.compose_type_activity++;
      return false;
    },
    discard() {
      const rc = window.rcmail;
      if (!rc) return false;
      const dirty2 = typeof rc.cmp_hash === "string" && rc.cmp_hash !== rc.compose_field_hash();
      const go = () => {
        rc.compose_skip_unsavedcheck = true;
        rc.env.gm_discarded = true;
        if (rc.env.extwin) window.close();
        rc.command("list");
      };
      if (dirty2) {
        modal.confirm(label5("notsentwarning"), { okLabel: label5("discard"), danger: true }).then((ok) => ok && go());
      } else go();
      return false;
    },
    toggle_toolbar() {
      const rc = window.rcmail;
      if (rc?.editor && !rc.editor.is_html()) {
        rc.command("toggle-editor", { id: rc.env.composebody || "composebody", html: true });
        html5.classList.remove("gm-editor-toolbar-hidden");
        return false;
      }
      html5.classList.toggle("gm-editor-toolbar-hidden");
      return false;
    },
    init() {
      const ssLabel = document.querySelector("#ss-inline-schedule .ss-label");
      if (ssLabel) ssLabel.textContent = ssLabel.textContent.replace(/^[^\p{L}\p{N}]+/u, "").trim();
      const rc = window.rcmail;
      if (!rc || rc.env.action !== "compose") return;
      const subject = document.getElementById("compose-subject");
      const subjectLabel = document.querySelector('label[for="compose-subject"]');
      if (subject && subjectLabel && !subject.placeholder) {
        subject.placeholder = subjectLabel.textContent.trim();
      }
      const spellMenu = document.getElementById("spell-menu");
      if (spellMenu) {
        const list = document.createElement("ul");
        list.className = "menu listing";
        for (const [code, name] of Object.entries(rc.env.spell_langs || {})) {
          const item = document.createElement("li");
          const link = document.createElement("a");
          link.href = "#";
          link.className = "active";
          link.textContent = name;
          link.dataset.lang = code;
          link.addEventListener("click", (event) => {
            event.preventDefault();
            rc.spellcheck_lang_set(code);
            rc.hide_menu("spell-menu");
          });
          item.append(link);
          list.append(item);
        }
        spellMenu.replaceChildren(list);
        const trigger2 = document.querySelector('[data-popup="spell-menu"]');
        if (trigger2 && list.children.length) {
          trigger2.classList.remove("disabled");
          trigger2.parentElement.classList.remove("disabled");
        }
        rc.addEventListener("menu-open", ({ name }) => {
          if (name !== "spell-menu") return;
          const current2 = rc.spellcheck_lang();
          for (const link of list.querySelectorAll("a")) {
            const selected = link.dataset.lang === current2;
            link.classList.toggle("selected", selected);
            link.setAttribute("aria-selected", String(selected));
          }
        });
      }
      recipients.init();
      let dragDepth = 0;
      document.addEventListener("dragenter", (e) => {
        if (!e.dataTransfer?.types?.includes("Files")) return;
        dragDepth++;
        html5.classList.add("gm-dragging");
      });
      document.addEventListener("dragleave", () => {
        if (--dragDepth <= 0) dragDepth = 0, html5.classList.remove("gm-dragging");
      });
      document.addEventListener(
        "drop",
        () => (dragDepth = 0, html5.classList.remove("gm-dragging"))
      );
      for (const name of ["cc", "bcc", "replyto", "followupto"]) {
        const input = document.getElementById(`_${name}`);
        if (input && input.value.trim()) this.show_header(name);
      }
      rc.addEventListener("editor-init", (e) => {
        const c = e.config;
        c.menubar = false;
        c.statusbar = false;
        c.toolbar_location = "bottom";
        c.toolbar_mode = "sliding";
        c.toolbar = "undo redo | fontselect fontsizeselect | bold italic underline forecolor | alignleft aligncenter alignright | numlist bullist outdent indent | blockquote link image | removeformat";
        c.content_style = (c.content_style || "") + " body{font-family:Roboto Flex,Roboto,system-ui,sans-serif;font-size:14px;line-height:1.5;margin:8px 0}";
        if (html5.classList.contains("dark-mode")) c.skin = "oxide-dark";
        if (isRtl()) c.directionality = "rtl";
        c.toolbar += " | ltr rtl";
        const gmToxIcons = {
          undo: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M288 768V696H576Q626 696 661 661Q696 626 696 576Q696 526 661 491Q626 456 576 456H330L423 549L372 600L192 420L372 240L423 291L330 384H576Q656 384 712 440Q768 496 768 576Q768 656 712 712Q656 768 576 768Z"/></svg>',
          redo: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M384 768Q304 768 248 712Q192 656 192 576Q192 496 248 440Q304 384 384 384H630L537 291L588 240L768 420L588 600L537 549L630 456H384Q334 456 299 491Q264 526 264 576Q264 626 299 661Q334 696 384 696H672V768Z"/></svg>',
          bold: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M266 768V192H494Q561 192 618 233Q674 275 674 348Q674 399 652 428Q629 456 609 469Q635 481 665 512Q695 543 695 603Q695 694 628 731Q561 768 502 768ZM393 650H498Q546 650 556 626Q566 601 566 590Q566 579 556 554Q545 530 494 530H393ZM393 418H486Q519 418 534 400Q550 383 550 363Q550 339 533 324Q516 309 489 309H393Z"/></svg>',
          italic: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M216 768V672H376L500 288H336V192H744V288H596L472 672H624V768Z"/></svg>',
          underline: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M240 816V744H720V816ZM279 455V144H376V461Q376 514 403 547Q429 580 480 580Q531 580 557 547Q584 514 584 461V144H681V455Q681 553 628 613Q576 672 480 672Q384 672 332 613Q279 553 279 455Z"/></svg>',
          "strike-through": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M486 764Q414 764 360 722Q306 680 288 611L369 578Q385 629 416 655Q446 681 488 681Q533 681 560 660Q586 638 586 602Q586 586 580 572Q574 559 562 548H665Q670 559 672 572Q673 584 673 601Q673 673 621 718Q569 764 486 764ZM96 476V404H864V476ZM480 188Q544 188 586 215Q628 242 654 301L576 335Q565 305 540 286Q514 268 482 268Q445 268 420 286Q396 304 394 332H307Q309 269 358 228Q407 188 480 188Z"/></svg>',
          "text-color": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M257 624 437 144H523L703 624H620L577 501H384L340 624ZM408 432H552L482 238H478Z"/><path id="tox-icon-text-color__color" d="M120 864V768H840V864Z"/></svg>',
          "highlight-bg-color": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M216 51 267 0 605 338Q625 358 624 385Q624 412 605 431L431 605Q411 625 384 625Q357 625 337 605L163 430Q144 411 143 384Q142 357 163 337L333 168ZM384 219 219 384H549ZM648 588Q648 568 658 546Q669 523 692 491Q700 480 710 467Q721 454 732 441Q742 454 752 466Q763 479 772 491Q788 514 802 538Q816 562 816 588Q816 623 792 648Q767 672 732 672Q697 672 672 648Q648 623 648 588Z"/><path id="tox-icon-highlight-bg-color__color" d="M120 864V768H840V864Z"/></svg>',
          "align-left": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M144 816V744H816V816ZM144 666V594H624V666ZM144 516V444H816V516ZM144 366V294H624V366ZM144 216V144H816V216Z"/></svg>',
          "align-center": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M144 816V744H816V816ZM288 666V594H672V666ZM144 516V444H816V516ZM288 366V294H672V366ZM144 216V144H816V216Z"/></svg>',
          "align-right": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M144 216V144H816V216ZM336 366V294H816V366ZM144 516V444H816V516ZM336 666V594H816V666ZM144 816V744H816V816Z"/></svg>',
          "align-justify": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M144 816V744H816V816ZM144 666V594H816V666ZM144 516V444H816V516ZM144 366V294H816V366ZM144 216V144H816V216Z"/></svg>',
          "ordered-list": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M144 816V768H240V744H192V696H240V672H144V624H264Q274 624 281 631Q288 638 288 648V696Q288 706 281 713Q274 720 264 720Q274 720 281 727Q288 734 288 744V792Q288 802 281 809Q274 816 264 816ZM144 576V480Q144 470 151 463Q158 456 168 456H240V432H144V384H264Q274 384 281 391Q288 398 288 408V480Q288 490 281 497Q274 504 264 504H192V528H288V576ZM192 336V192H144V144H240V336ZM360 720V648H816V720ZM360 516V444H816V516ZM360 312V240H816V312Z"/></svg>',
          "unordered-list": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M360 720V648H816V720ZM360 516V444H816V516ZM360 312V240H816V312ZM216 756Q186 756 165 735Q144 714 144 684Q144 654 165 633Q186 612 216 612Q246 612 267 633Q288 654 288 684Q288 714 267 735Q246 756 216 756ZM216 552Q186 552 165 531Q144 510 144 480Q144 450 165 429Q186 408 216 408Q246 408 267 429Q288 450 288 480Q288 510 267 531Q246 552 216 552ZM216 348Q186 348 165 327Q144 306 144 276Q144 246 165 225Q186 204 216 204Q246 204 267 225Q288 246 288 276Q288 306 267 327Q246 348 216 348Z"/></svg>',
          outdent: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M144 816V744H816V816ZM432 666V594H816V666ZM432 516V444H816V516ZM432 366V294H816V366ZM144 216V144H816V216ZM288 624 144 480 288 336Z"/></svg>',
          indent: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M144 816V744H816V816ZM432 666V594H816V666ZM432 516V444H816V516ZM432 366V294H816V366ZM144 216V144H816V216ZM144 624V336L288 480Z"/></svg>',
          quote: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M253 672 327 543Q280 543 244 506Q208 468 208 416Q208 362 245 325Q282 288 336 288Q390 288 427 325Q464 362 464 416Q464 431 460 446Q455 462 446 479L336 672ZM541 672 615 543Q568 543 532 506Q496 468 496 416Q496 362 533 325Q570 288 624 288Q678 288 715 325Q752 362 752 416Q752 433 748 449Q743 465 735 479L624 672ZM336 472Q359 472 376 456Q392 439 392 416Q392 393 376 376Q359 360 336 360Q313 360 296 376Q280 393 280 416Q280 439 296 456Q313 472 336 472ZM624 472Q647 472 664 456Q680 439 680 416Q680 393 664 376Q647 360 624 360Q601 360 584 376Q568 393 568 416Q568 439 584 456Q601 472 624 472Z"/></svg>',
          link: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M432 672H288Q208 672 152 616Q96 560 96 480Q96 400 152 344Q208 288 288 288H432V360H288Q238 360 203 395Q168 430 168 480Q168 530 203 565Q238 600 288 600H432ZM336 516V444H624V516ZM528 672V600H672Q722 600 757 565Q792 530 792 480Q792 430 757 395Q722 360 672 360H528V288H672Q752 288 808 344Q864 400 864 480Q864 560 808 616Q752 672 672 672Z"/></svg>',
          unlink: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M754 652 698 597Q740 586 766 553Q792 521 792 480Q792 430 757 395Q722 360 672 360H528V288H672Q752 288 808 344Q864 400 864 480Q864 535 834 581Q805 627 754 652ZM618 516 546 444H624V516ZM768 870 90 192 141 141 819 819ZM432 672H288Q208 672 152 616Q96 560 96 480Q96 416 134 366Q172 316 242 287L312 360H289Q238 360 203 395Q168 430 168 480Q168 530 203 565Q238 600 288 600H432ZM336 516V444H392L463 516Z"/></svg>',
          image: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M216 816Q186 816 165 794Q144 773 144 744V216Q144 187 165 166Q186 144 216 144H744Q774 144 795 166Q816 187 816 216V744Q816 773 795 794Q774 816 744 816ZM216 744H744V216H216V744ZM264 672H696L552 480L444 624L372 528Z"/></svg>',
          "remove-formatting": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M503 402 430 329 342 241H768V337H531ZM768 871 442 545 366 721H262L369 472L90 193L141 142L819 820Z"/></svg>',
          "more-drawer": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M264 552Q234 552 213 531Q192 510 192 480Q192 450 213 429Q234 408 264 408Q294 408 315 429Q336 450 336 480Q336 510 315 531Q294 552 264 552ZM480 552Q450 552 429 531Q408 510 408 480Q408 450 429 429Q450 408 480 408Q510 408 531 429Q552 450 552 480Q552 510 531 531Q510 552 480 552ZM696 552Q666 552 645 531Q624 510 624 480Q624 450 645 429Q666 408 696 408Q726 408 747 429Q768 450 768 480Q768 510 747 531Q726 552 696 552Z"/></svg>',
          "chevron-down": '<svg width="16" height="16" viewBox="0 0 960 960"><path d="M480 627 240 387 291 336 480 525 669 336 720 387Z"/></svg>',
          close: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M291 720 240 669 429 480 240 291 291 240 480 429 669 240 720 291 531 480 720 669 669 720 480 531Z"/></svg>',
          sourcecode: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M336 720 96 480 336 240 387 291 198 480 387 669ZM624 720 573 669 762 480 573 291 624 240 864 480Z"/></svg>',
          search: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M765 816 526 577Q496 599 460 612Q424 624 384 624Q284 624 214 554Q144 484 144 384Q144 284 214 214Q284 144 384 144Q484 144 554 214Q624 284 624 384Q624 424 612 460Q599 496 577 526L816 765ZM384 552Q454 552 503 503Q552 454 552 384Q552 314 503 265Q454 216 384 216Q314 216 265 265Q216 314 216 384Q216 454 265 503Q314 552 384 552Z"/></svg>',
          table: '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M744 816H216Q187 816 166 794Q144 773 144 744V216Q144 186 166 165Q187 144 216 144H744Q773 144 794 165Q816 186 816 216V744Q816 773 794 794Q773 816 744 816ZM216 324H744V216H216ZM312 396H216V744H312ZM648 396V744H744V396ZM576 396H384V744H576Z"/></svg>',
          "horizontal-rule": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M192 516V444H768V516Z"/></svg>',
          "color-picker": '<svg width="20" height="20" viewBox="0 0 960 960"><path d="M480 864Q401 864 331 834Q261 804 208 752Q156 699 126 629Q96 559 96 480Q96 400 126 330Q157 261 210 208Q264 156 336 126Q407 96 488 96Q566 96 634 123Q703 150 754 197Q805 244 834 307Q864 370 864 442Q864 538 797 605Q730 672 634 672H566Q558 672 552 677Q546 682 546 690Q546 705 561 715Q576 725 576 768Q576 805 549 834Q522 864 480 864ZM264 516Q289 516 306 498Q324 481 324 456Q324 431 306 414Q289 396 264 396Q239 396 222 414Q204 431 204 456Q204 481 222 498Q239 516 264 516ZM384 372Q409 372 426 354Q444 337 444 312Q444 287 426 270Q409 252 384 252Q359 252 342 270Q324 287 324 312Q324 337 342 354Q359 372 384 372ZM576 372Q601 372 618 354Q636 337 636 312Q636 287 618 270Q601 252 576 252Q551 252 534 270Q516 287 516 312Q516 337 534 354Q551 372 576 372ZM696 516Q721 516 738 498Q756 481 756 456Q756 431 738 414Q721 396 696 396Q671 396 654 414Q636 431 636 456Q636 481 654 498Q671 516 696 516ZM480 792Q491 792 498 784Q504 775 504 768Q504 752 489 740Q474 728 474 690Q474 652 500 626Q527 600 565 600H634Q700 600 746 554Q792 508 792 442Q792 327 704 248Q615 168 488 168Q354 168 261 259Q168 350 168 480Q168 610 259 701Q350 792 480 792Z"/></svg>'
        };
        const prevSetup = c.setup_callback;
        c.setup_callback = (ed) => {
          if (ed?.ui?.registry?.addIcon) {
            for (const [k, svg] of Object.entries(gmToxIcons)) {
              ed.ui.registry.addIcon(k, svg);
            }
          }
          ed.on?.("init SetContent", () => {
            const doc = ed.getDoc?.();
            if (!doc?.body) return;
            doc.documentElement.classList.toggle("gm-own-colors", hasOwnColours(doc.body));
          });
          if (typeof prevSetup === "function") prevSetup(ed);
        };
      });
      const obs = new MutationObserver(() => {
        for (const name of ["cc", "bcc"]) {
          const row2 = document.getElementById(`compose_${name}`);
          document.querySelector(`.gm-hlink[data-header="${name}"]`)?.classList.toggle("hidden", row2 && !row2.classList.contains("hidden"));
        }
      });
      for (const name of ["cc", "bcc"]) {
        const row2 = document.getElementById(`compose_${name}`);
        if (row2) obs.observe(row2, { attributes: true, attributeFilter: ["class"] });
      }
    }
  };

  // src/js/smart-field.js
  function row(area, value, field, after) {
    const wrap = document.createElement("div");
    wrap.className = "input-group";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "form-control";
    input.value = value;
    input.name = `${field.name}[]`;
    if (field.dataset.size) input.size = field.dataset.size;
    if (field.title) input.title = field.title;
    if (field.placeholder) input.placeholder = field.placeholder;
    const reset = document.createElement("a");
    reset.href = "#";
    reset.className = "icon reset input-group-text";
    reset.title = window.rcmail?.get_label?.("delete") || "Delete";
    reset.innerHTML = '<i class="ico ico-close" aria-hidden="true"></i>';
    wrap.append(input, reset);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        row(area, "", field, wrap).querySelector("input").focus();
      } else if ((e.key === "Backspace" || e.key === "Delete") && input.value === "" && area.children.length > 1) {
        e.preventDefault();
        const sib = wrap.previousElementSibling || wrap.nextElementSibling;
        wrap.remove();
        sib?.querySelector("input")?.focus();
      }
    });
    reset.addEventListener("click", (e) => {
      e.preventDefault();
      if (area.children.length > 1) {
        const sib = wrap.nextElementSibling || wrap.previousElementSibling;
        wrap.remove();
        sib?.querySelector("input")?.focus();
      } else {
        input.value = "";
        input.focus();
      }
    });
    for (const el2 of [input, reset]) {
      el2.addEventListener("focus", () => area.parentElement.classList.add("focused"));
      el2.addEventListener("blur", () => area.parentElement.classList.remove("focused"));
    }
    if (after) after.after(wrap);
    else area.append(wrap);
    return wrap;
  }
  function smartFieldInit(field) {
    if (!field || document.getElementById(`${field.id}_list`)) return;
    const area = document.createElement("div");
    area.className = "multi-input";
    area.id = `${field.id}_list`;
    const content = document.createElement("div");
    content.className = "content";
    const feedback = document.createElement("div");
    feedback.className = "invalid-feedback";
    area.append(content, feedback);
    const values = field.value ? field.value.split("\n") : [""];
    for (const v of values) row(content, v, field);
    if (field.disabled || field.dataset.hidden) area.hidden = true;
    field.disabled = true;
    field.classList.add("gm-smart-source");
    if (field.classList.contains("is-invalid")) {
      area.classList.add("is-invalid");
      feedback.textContent = field.dataset.errorMsg || "";
    }
    field.after(area);
  }
  function smartFieldReset(field, data = []) {
    const area = document.getElementById(`${field.id}_list`)?.querySelector(".content");
    if (!area) return;
    area.innerHTML = "";
    for (const v of data.length ? data : [""]) row(area, v, field);
  }

  // src/js/shim.js
  var label6 = (n) => window.rcmail?.get_label ? rcmail.get_label(n) : n;
  function buildUI() {
    const UI = {
      modal,
      popup,
      toast,
      theme,
      layout,
      controls,
      compose,
      composeWindow,
      // ---- template helpers ----
      toggle_nav() {
        layout.toggleNav();
        return false;
      },
      about_dialog(elem) {
        const rc = window.rcmail;
        rc.http_request("settings/about", {}, rc.set_busy(true, "loading"), "GET");
        fetch(`${rc.url("settings/about", { _framed: 1 })}`, { credentials: "same-origin" }).then((r) => r.text()).then((html12) => {
          const doc = new DOMParser().parseFromString(html12, "text/html");
          const body = doc.querySelector("#layout-content, body");
          const div = document.createElement("div");
          div.className = "gm-about";
          div.innerHTML = body ? body.innerHTML : html12;
          div.querySelectorAll("script, link, style").forEach((n) => n.remove());
          openDialog({
            title: label6("about"),
            content: div,
            buttons: [{ text: label6("close"), mainaction: true }]
          });
        }).finally(() => rc.set_busy(false));
        elem?.blur?.();
        return false;
      },
      // list selection mode (checkbox column) — same contract as Elastic
      toggle_list_selection(obj, list_id) {
        const list = document.getElementById(list_id);
        if (!list) return;
        const on = list.classList.toggle("withselection");
        obj?.classList.toggle("selected", on);
        const w = window.rcmail?.[list.dataset.list];
        if (w) w.checkbox_selection = on;
        return false;
      },
      // ---- plugin ABI (Elastic names) ----
      switch_nav_list(elem) {
        elem?.classList?.toggle("expanded");
        return false;
      },
      smart_field_init(field) {
        smartFieldInit(field);
      },
      smart_field_reset(field, data) {
        smartFieldReset(field, data);
      },
      form_errors(tips) {
        for (const t4 of tips || []) {
          const el2 = document.getElementById(t4[0]) || document.querySelector(`[name="${t4[0]}"]`);
          el2?.classList.add("is-invalid");
          el2?.setAttribute("title", t4[2] || t4[1] || "");
          el2?.addEventListener("input", () => el2.classList.remove("is-invalid"), { once: true });
        }
        if (tips?.length) {
          toast.show(tips[0][2] || tips[0][1] || label6("formincomplete"), { type: "error" });
        }
      },
      compose_status(id, status) {
        const el2 = document.getElementById(`compose-${id}`) || document.querySelector(`.gm-compose-status[data-status="${id}"]`);
        if (el2) el2.classList.toggle("active", !!status);
      },
      recipient_selector(field, opts = {}) {
        const rc = window.rcmail;
        const picker = document.getElementById("recipient-dialog");
        if (!rc || !picker || !rc.contact_list) return false;
        const parent2 = picker.parentNode;
        if (field) rc.env.focused_field = `#_${field}`;
        rc.contact_list.clear_selection();
        rc.contact_list.multiselect = opts.multiselect ?? true;
        picker.classList.remove("popupmenu");
        picker.style.display = "block";
        const close2 = (event) => {
          document.getElementById(`_${event.field}`)?.dispatchEvent(new Event("change"));
          handle2.close();
        };
        const handle2 = openDialog({
          title: label6(opts.title || "insertcontact"),
          content: picker,
          local: true,
          dialogClass: "gm-dialog-lg gm-recipient-dialog",
          buttons: [
            { text: label6("cancel") },
            {
              text: label6(opts.button || "insert"),
              mainaction: true,
              click: () => {
                if (opts.action) {
                  opts.action();
                  handle2.close();
                } else rc.command("add-recipient", field);
              }
            }
          ],
          onClose: () => {
            rc.removeEventListener("add-recipient", close2);
            parent2.append(picker);
            picker.classList.add("popupmenu");
            picker.style.display = "none";
            document.querySelector(opts.focus || rc.env.focused_field)?.focus();
          }
        });
        rc.addEventListener("add-recipient", close2);
        picker.querySelector("#directorylist a")?.click();
        return false;
      },
      header_reset(id) {
        return compose.header_reset(id);
      },
      // message view: "▾" toggles the detailed header table; "Headers" opens the raw headers
      headers_show(toggle) {
        const details = document.querySelector("#message-header .header-headers");
        const link = document.querySelector("#message-header a.headers-summary");
        if (!details) return false;
        const show3 = toggle === true ? !details.classList.contains("details") : !!toggle;
        details.classList.toggle("details", show3);
        link?.classList.toggle("expanded", show3);
        link?.setAttribute("aria-expanded", show3 ? "true" : "false");
        return false;
      },
      headers_dialog() {
        const rc = window.rcmail;
        if (!rc) return false;
        const box = document.createElement("div");
        box.className = "gm-headers-raw";
        box.textContent = rc.get_label("loading");
        const handle2 = openDialog({
          title: rc.get_label("allheaders") || "Headers",
          content: box,
          dialogClass: "gm-dialog-lg",
          buttons: [{ text: rc.get_label("close") }]
        });
        fetch(rc.url("headers", { _uid: rc.env.uid, _mbox: rc.env.mailbox, _framed: 1 }), {
          credentials: "same-origin"
        }).then((r) => r.text()).then((txt) => {
          const doc = new DOMParser().parseFromString(txt, "text/html");
          const src = doc.querySelector("#dialog-content, .dialog-content, .headers-raw") || doc.body;
          box.innerHTML = src.innerHTML.replace(/^\s+|\s+$/g, "");
          box.querySelectorAll("script, style").forEach((n) => n.remove());
        }).catch(() => {
          box.textContent = rc.get_label("errorloadingheaders");
        });
        return handle2 ? false : false;
      },
      show_sidebar() {
        return false;
      },
      show_popup(name, show3, ev) {
        return window.rcmail?.show_menu(name, show3, ev);
      },
      escapeHtml,
      version: "0.1.0"
    };
    return UI;
  }

  // src/js/avatars.js
  var PALETTE = [
    "#0b57d0",
    "#146c2e",
    "#b3261e",
    "#7d4ea3",
    "#00639b",
    "#8a5a00",
    "#3c6e56",
    "#a8437c",
    "#5b5f97",
    "#0f766e"
  ];
  function colorFor(str) {
    let h = 0;
    for (const ch of String(str)) h = h * 31 + ch.charCodeAt(0) >>> 0;
    return PALETTE[h % PALETTE.length];
  }
  function initial(name) {
    const s = String(name || "").trim();
    const m = s.match(/[\p{L}\p{N}]/u);
    return m ? m[0].toUpperCase() : "?";
  }
  function apply(el2, name) {
    el2.textContent = initial(name);
    el2.style.background = colorFor(name);
  }
  var avatars = {
    colorFor,
    initial,
    apply,
    init() {
      for (const el2 of document.querySelectorAll(".gm-avatar-initial[data-username]")) {
        apply(el2, el2.dataset.username);
      }
    }
  };

  // src/js/sender.js
  var ANGLE = /^\s*(.*?)\s*<\s*([^<>\s]+@[^<>\s]+)\s*>\s*$/;
  function parseSender(el2) {
    if (!el2) return { name: "", email: "" };
    const text = (el2.textContent || "").trim();
    let email = (el2.getAttribute?.("title") || "").trim();
    let name = text;
    const m = text.match(ANGLE);
    if (m) {
      name = m[1] || m[2];
      email = email || m[2];
    } else if (!email && /^[^\s<>]+@[^\s<>]+$/.test(text)) {
      email = text;
    }
    if (!email) {
      const href = el2.getAttribute?.("href") || "";
      if (href.startsWith("mailto:")) email = decodeURIComponent(href.slice(7).split("?")[0]);
    }
    return { name: name || email, email: email.toLowerCase() };
  }

  // src/js/mail.js
  var html6 = document.documentElement;
  var label7 = (n) => window.rcmail?.get_label ? rcmail.get_label(n) : n;
  function onSmallScreen() {
    return layout.mode === "phone" || layout.mode === "small";
  }
  function showPanel(name) {
    if (name === "sidebar" && document.querySelector("#layout-menu > #layout-sidebar")) {
      html6.classList.add("nav-open");
      return;
    }
    if (!document.getElementById(`layout-${name}`)) name = "content";
    for (const id of ["layout-sidebar", "layout-list", "layout-content"]) {
      document.getElementById(id)?.classList.toggle("selected", id === `layout-${name}`);
    }
    html6.dataset.panel = name;
  }
  function rowAction(uid, action) {
    const rc = window.rcmail;
    const list = rc.message_list;
    if (!list) return;
    if (action === "read" || action === "unread") {
      rc.mark_message(action, uid);
      return;
    }
    list.select_row(uid, 0, false);
    if (action === "archive") {
      rc.command(rc.commands["plugin.archive"] !== void 0 ? "plugin.archive" : "delete");
    } else if (action === "snooze") rc.command("plugin.snoozed_messages.snooze");
    else rc.command(action);
  }
  function decorateRow(row2) {
    const el2 = row2?.obj;
    if (!el2 || el2.dataset.gm) return;
    el2.dataset.gm = "1";
    const selCell = el2.querySelector("td.selection");
    if (selCell) {
      selCell.addEventListener("mousedown", (e) => e.stopPropagation());
    }
    const subjectCell = el2.querySelector("td.subject");
    const flagsCell = el2.querySelector("td.flags");
    if (!subjectCell) return;
    const indent = subjectCell.style.getPropertyValue("padding-left");
    if (indent && parseFloat(indent) > 0) {
      subjectCell.style.removeProperty("padding-left");
      subjectCell.style.setProperty("padding-inline-start", indent, "important");
      subjectCell.classList.add("gm-thread-child");
    }
    for (const t4 of subjectCell.querySelectorAll(
      ":scope > .subject a, :scope > .fromto .adr, :scope > .fromto > span:not(.adr)"
    )) {
      t4.setAttribute("dir", "auto");
    }
    const star = flagsCell?.querySelector("span.flag");
    if (star) subjectCell.prepend(star);
    const att = flagsCell?.querySelector("span.attachment");
    if (att) subjectCell.append(att);
    const from = subjectCell.querySelector(":scope > .fromto");
    if (from && !subjectCell.querySelector(".gm-avatar-initial")) {
      const { name, email } = parseSender(from.querySelector(".rcmContactAddress") || from);
      const a = document.createElement("span");
      a.className = "gm-avatar gm-avatar-sm gm-avatar-initial";
      apply(a, name);
      if (email) a.dataset.email = email;
      a.setAttribute("aria-hidden", "true");
      subjectCell.prepend(a);
    }
    const rc = window.rcmail;
    if (!html6.classList.contains("touch")) {
      const actions = document.createElement("span");
      actions.className = "gm-row-actions";
      const items = [
        rc.env.archive_folder || rc.commands?.["plugin.archive"] !== void 0 ? ["archive", "archive"] : null,
        ["delete", "delete"],
        [
          el2.classList.contains("unread") ? "read" : "unread",
          el2.classList.contains("unread") ? "markread" : "markunread"
        ],
        rc.commands?.["plugin.snoozed_messages.snooze"] !== void 0 ? ["snooze", "snooze"] : null
      ].filter(Boolean);
      for (const [cls, lab] of items) {
        const a = document.createElement("a");
        a.href = `#${cls}`;
        a.className = cls;
        a.title = label7(lab);
        a.setAttribute("aria-label", label7(lab));
        a.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          rowAction(row2.uid, a.className);
        });
        a.addEventListener("mousedown", (e) => e.stopPropagation());
        actions.append(a);
      }
      subjectCell.append(actions);
    }
  }
  var dateWidthQueued = false;
  function syncDateWidth() {
    if (dateWidthQueued) return;
    dateWidthQueued = true;
    requestAnimationFrame(() => {
      dateWidthQueued = false;
      const table = document.getElementById("messagelist");
      if (!table) return;
      const range = document.createRange();
      let widest = 0;
      for (const date of table.querySelectorAll("td.subject > .date")) {
        range.selectNodeContents(date);
        widest = Math.max(widest, range.getBoundingClientRect().width);
      }
      if (widest) table.style.setProperty("--gm-date-w", `${Math.max(72, Math.ceil(widest) + 2)}px`);
    });
  }
  function syncReadAction(uid) {
    const rc = window.rcmail;
    const row2 = rc.message_list?.rows?.[uid]?.obj;
    const a = row2?.querySelector(".gm-row-actions > a.read, .gm-row-actions > a.unread");
    if (!a) return;
    const unread = row2.classList.contains("unread");
    a.className = unread ? "read" : "unread";
    a.title = label7(unread ? "markread" : "markunread");
  }
  function openListOptions() {
    const rc = window.rcmail;
    const tpl = document.getElementById("listoptions-menu");
    if (!rc || !tpl) return false;
    const form = tpl.cloneNode(true);
    form.removeAttribute("id");
    form.className = "gm-listoptions propform";
    form.querySelector("h3.voice")?.remove();
    for (const wrap of form.querySelectorAll(".gm-select")) {
      const sel = wrap.querySelector("select");
      if (sel) {
        delete sel.dataset.gm;
        sel.classList.remove("gm-select-native");
        sel.removeAttribute("tabindex");
        sel.removeAttribute("aria-hidden");
        wrap.replaceWith(sel);
      }
    }
    for (const sel of form.querySelectorAll("select")) sel.id = `${sel.id}-dialog`;
    for (const l of form.querySelectorAll("label[for]")) l.htmlFor = `${l.htmlFor}-dialog`;
    const val = (name, v) => {
      const sel = form.querySelector(`select[name="${name}"]`);
      if (sel) sel.value = v;
    };
    val("sort_col", rc.env.sort_col || "");
    val("sort_ord", rc.env.sort_order || "ASC");
    val("mode", rc.env.threading ? "threads" : "list");
    enhance(form);
    openDialog({
      title: label7("listoptionstitle"),
      content: form,
      dialogClass: "gm-dialog-sm",
      buttons: [
        { text: label7("cancel") },
        {
          text: label7("save"),
          mainaction: true,
          click(e, handle2) {
            const get = (name) => form.querySelector(`select[name="${name}"]`)?.value;
            rc.set_list_options(
              [],
              get("sort_col"),
              get("sort_ord"),
              get("mode") === "threads" ? 1 : 0
            );
            handle2.close();
            document.getElementById("listmenulink")?.focus();
          }
        }
      ]
    });
    return false;
  }
  var AUTHRES = {
    status_pass: ["ico-verified-user", "ok"],
    status_partial_pass: ["ico-verified-user", "partial"],
    status_fail: ["ico-block", "fail"],
    status_warn: ["ico-warning", "warn"],
    status_nores: ["ico-help", "none"],
    status_nosig: ["ico-shield", "none"],
    status_third: ["ico-shield", "third"]
  };
  function replaceAuthresIcons(root = document) {
    for (const img of root.querySelectorAll("img.authres-status-img")) {
      const key = (img.getAttribute("src") || "").match(/(status_[a-z_]+)\.png/)?.[1];
      const [cls, state] = AUTHRES[key] || ["ico-help", "none"];
      const i = document.createElement("i");
      i.className = `ico gm-authres ${cls}`;
      i.dataset.state = state;
      i.title = img.title || img.alt || "";
      i.setAttribute("aria-label", img.alt || img.title || "");
      img.replaceWith(i);
    }
  }
  function buildSummary() {
    const header = document.querySelector("#message-header");
    const details = header?.querySelector(".header-headers");
    const summary = header?.querySelector(".header-summary");
    if (!header || !details || !summary || header.querySelector(".gm-msg-summary")) return;
    const rows = {};
    for (const tr of details.querySelectorAll("tr")) {
      const title = tr.querySelector(".header-title")?.textContent.trim().toLowerCase();
      const cell = tr.querySelector("td:not(.header-title)");
      if (!cell) continue;
      if (title) rows[title] = cell;
      for (const key of ["from", "sender", "to", "cc", "bcc", "replyto", "date"]) {
        if (cell.classList.contains(key)) rows[key] = cell;
      }
    }
    const fromCell = rows.from || rows.sender;
    const from = fromCell?.querySelector(".adr");
    if (!from) return;
    const { name, email } = parseSender(from.querySelector(".rcmContactAddress"));
    const date = rows.date?.textContent.trim() || summary.querySelector(".date")?.textContent.trim() || "";
    const who = (cell) => [...cell?.querySelectorAll(".rcmContactAddress") || []].map((a) => {
      const text = a.textContent.trim();
      const email2 = (a.getAttribute("href") || "").replace(/^mailto:/i, "") || a.title || text;
      const name2 = text.replace(/\s*<[^<>]*>$/, "").trim();
      return { email: email2, name: name2 && name2 !== email2 ? name2 : email2.split("@")[0] };
    });
    const me = window.rcmail?.env?.identities ? Object.values(window.rcmail.env.identities).map((i) => i.email) : [];
    const toList = [...who(rows.to), ...who(rows.cc)];
    const toLabel = toList.length ? toList.map((r) => me.includes(r.email) ? "me" : r.name).slice(0, 3).join(", ") + (toList.length > 3 ? ` +${toList.length - 3}` : "") : "";
    const el2 = document.createElement("div");
    el2.className = "gm-msg-summary";
    el2.innerHTML = `
    <div class="gm-msg-line1">
      <span class="gm-msg-name" dir="auto"></span>
      <span class="gm-msg-email" dir="ltr"></span>
      <span class="gm-msg-flags"></span>
      <span class="gm-msg-date"></span>
    </div>
    <div class="gm-msg-line2">
      <button type="button" class="gm-msg-to" aria-expanded="false"></button>
    </div>`;
    el2.querySelector(".gm-msg-name").textContent = name;
    if (email && email !== name) el2.querySelector(".gm-msg-email").textContent = `<${email}>`;
    el2.querySelector(".gm-msg-date").textContent = date;
    const fraud = from.querySelector(".suspicious-address-warning");
    if (fraud) {
      el2.querySelector(".gm-msg-name").before(fraud.cloneNode(true));
      el2.classList.add("gm-msg-suspicious");
    }
    for (const i of summary.querySelectorAll(".gm-authres, img.authres-status-img, img")) {
      el2.querySelector(".gm-msg-flags").append(i);
    }
    const toBtn = el2.querySelector(".gm-msg-to");
    const toText = document.createElement("span");
    toText.textContent = toLabel ? `${label7("to")} ${toLabel}` : label7("details");
    const caret = document.createElement("i");
    caret.className = "ico ico-arrow-drop-down";
    caret.setAttribute("aria-hidden", "true");
    toBtn.replaceChildren(toText, caret);
    toBtn.addEventListener("click", () => {
      const open3 = details.classList.toggle("details");
      toBtn.setAttribute("aria-expanded", open3 ? "true" : "false");
      header.querySelector("a.headers-summary")?.classList.toggle("expanded", open3);
    });
    summary.after(el2);
    summary.classList.add("gm-hidden");
    const add = fromCell.querySelector("a.rcmaddcontact");
    if (add) el2.querySelector(".gm-msg-email").after(add.cloneNode(true));
  }
  var RTL_CHAR = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
  var STRONG_CHAR = /[A-Za-z\u00c0-\u02af\u0370-\u052f\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
  function textDir(text) {
    const c = (text || "").match(STRONG_CHAR)?.[0];
    return c && RTL_CHAR.test(c) ? "rtl" : "ltr";
  }
  function decorateMessageHeader() {
    replaceAuthresIcons();
    buildSummary();
    const subject = document.querySelector("#message-header h2.subject");
    if (subject && !subject.hasAttribute("dir")) {
      const own = [...subject.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("");
      subject.setAttribute("dir", textDir(own));
    }
    for (const el2 of document.querySelectorAll(
      "#messagebody div.message-part > div.pre, #messagebody div.message-part > pre, #messagebody div.message-htmlpart"
    )) {
      if (!el2.hasAttribute("dir")) el2.setAttribute("dir", "auto");
    }
    const img = document.querySelector("#message-header img.contactphoto");
    if (!img) return;
    const { name, email: addr } = parseSender(
      document.querySelector("#message-header .header-summary .adr .rcmContactAddress") || document.querySelector("#message-header .header-summary .adr")
    );
    const fallback = document.createElement("span");
    fallback.className = "contactphoto gm-avatar-initial gm-msg-avatar";
    apply(fallback, name || "?");
    if (addr) fallback.dataset.email = addr;
    const isPlaceholder = () => /contactpic|contactgroup/.test(img.getAttribute("src") || "") || img.complete && img.naturalWidth === 0;
    const settle = () => {
      if (isPlaceholder()) {
        img.replaceWith(fallback);
      } else {
        img.classList.add("gm-loaded");
      }
    };
    if (img.complete) settle();
    else {
      img.addEventListener("load", settle, { once: true });
      img.addEventListener("error", () => img.replaceWith(fallback), { once: true });
    }
  }
  var mailUI = {
    showPanel,
    init() {
      const rc = window.rcmail;
      if (!rc || rc.env.task !== "mail") return;
      rc.addEventListener("insertrow", (e) => {
        decorateRow(e.row);
        syncDateWidth();
      });
      rc.addEventListener("listupdate", syncDateWidth);
      rc.addEventListener("menu-open", (p) => {
        if (p?.name === "messagelistmenu") return openListOptions();
        return void 0;
      });
      if (["show", "preview", "print"].includes(rc.env.action)) decorateMessageHeader();
      const coreSetMessage = rc.set_message;
      if (typeof coreSetMessage === "function") {
        rc.set_message = function(uid, flag, status) {
          const result = coreSetMessage.call(this, uid, flag, status);
          syncReadAction(uid);
          return result;
        };
      }
      document.addEventListener("click", (e) => {
        const a = e.target.closest("a.back-list-button, a.back-sidebar-button, a.task-menu-button");
        if (!a) return;
        e.preventDefault();
        if (a.classList.contains("back-sidebar-button")) showPanel("sidebar");
        else if (a.classList.contains("task-menu-button")) html6.classList.toggle("nav-open");
        else if (!document.getElementById("layout-list") && a.closest("#layout-content")) {
          rc.command("list");
        } else showPanel("list");
      });
      rc.addEventListener("init", () => {
        const list = rc.message_list;
        if (list) {
          list.enable_checkbox_selection();
          document.getElementById("messagelist")?.classList.add("withselection");
          const selBtn = document.querySelector("#messagelist-header a.select");
          const syncSel = () => {
            const total = Object.keys(list.rows || {}).length;
            const n = list.get_selection().length;
            selBtn?.classList.toggle("gm-all", total > 0 && n === total);
            selBtn?.classList.toggle("gm-some", n > 0 && n < total);
            selBtn?.classList.toggle("disabled", total === 0);
            document.getElementById("layout-list")?.classList.toggle("gm-has-selection", n > 0);
            const count = document.querySelector(".gm-selection-count");
            if (count) count.textContent = String(n);
          };
          if (selBtn) {
            selBtn.removeAttribute("data-popup");
            selBtn.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              rc.command(list.get_selection().length ? "select-none" : "select-all", "page");
              syncSel();
            });
            const caret = document.createElement("a");
            caret.href = "#select-menu";
            caret.className = "select-caret";
            caret.dataset.popup = "listselect-menu";
            caret.title = selBtn.title;
            caret.innerHTML = '<span class="inner">\u25BE</span>';
            selBtn.after(caret);
          }
          list.addEventListener("select", (l) => {
            syncSel();
            if (onSmallScreen() && l.get_single_selection() && !l.multi_selecting && !rc.dummy_select && rc.env.layout !== "list") {
              showPanel("content");
            }
          });
          rc.addEventListener("listupdate", syncSel);
          rc.addEventListener("afterlist", syncSel);
        }
        if (rc.env.action === "show" && onSmallScreen()) showPanel("content");
        else if (onSmallScreen()) showPanel("list");
      });
      document.getElementById("mailboxlist")?.addEventListener("click", (e) => {
        if (onSmallScreen() && e.target.closest("a")) {
          html6.classList.remove("nav-open");
          showPanel("list");
        }
      });
      document.addEventListener("pointerdown", (e) => {
        if (html6.classList.contains("nav-open") && !e.target.closest("#layout-menu, #nav-toggle, .task-menu-button")) {
          html6.classList.remove("nav-open");
        }
      });
      document.addEventListener("gm:layout", () => {
        if (!onSmallScreen()) {
          for (const id of ["layout-sidebar", "layout-list", "layout-content"]) {
            document.getElementById(id)?.classList.add("selected");
          }
        } else {
          showPanel(rc.env.action === "show" || rc.env.action === "compose" ? "content" : "list");
        }
      });
    }
  };

  // src/js/reading-actions.js
  var label8 = (n, fallback) => {
    const s = window.rcmail?.get_label?.(n);
    return s && s !== n ? s : fallback;
  };
  function commandTarget(rc) {
    try {
      if (rc.env.framed && window.parent !== window && window.parent.rcmail?.message_list) {
        return window.parent.rcmail;
      }
    } catch {
    }
    return rc;
  }
  function glyphFor(li) {
    if (li.classList.contains("image")) return "ico-image";
    if (li.classList.contains("pdf")) return "ico-picture-as-pdf";
    if (li.classList.contains("text") || li.classList.contains("msword")) return "ico-description";
    return "ico-attachment";
  }
  function decorateAttachments(rc) {
    const list = document.getElementById("attachment-list");
    if (!list) return;
    for (const li of list.querySelectorAll(":scope > li")) {
      if (li.dataset.gmCard) continue;
      li.dataset.gmCard = "1";
      const part = (li.id || "").replace(/^attach/, "");
      const preview = document.createElement("span");
      preview.className = "gm-att-preview";
      preview.setAttribute("aria-hidden", "true");
      preview.innerHTML = `<i class="ico ${glyphFor(li)}"></i>`;
      li.prepend(preview);
      if (!part) continue;
      const dl = document.createElement("button");
      dl.type = "button";
      dl.className = "gm-icon-btn gm-att-download";
      const name = li.querySelector(".attachment-name")?.textContent || "";
      dl.title = label8("download", "Download");
      dl.setAttribute("aria-label", `${dl.title} ${name}`.trim());
      dl.innerHTML = '<i class="ico ico-download" aria-hidden="true"></i>';
      dl.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        rc.command("download-attachment", part, dl, e);
      });
      li.append(dl);
    }
  }
  var readingActions = {
    init() {
      const rc = window.rcmail;
      if (!rc || rc.env.task !== "mail" || !["show", "preview"].includes(rc.env.action)) return;
      for (const btn of document.querySelectorAll(".gm-reply-actions [data-gm-command]")) {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          commandTarget(rc).command(btn.dataset.gmCommand, "", btn, e);
        });
      }
      decorateAttachments(rc);
    }
  };

  // src/js/search.js
  var search = {
    init() {
      const btn = document.querySelector(".gm-search .button.options");
      const panel2 = document.getElementById("searchmenu");
      if (!btn || !panel2) return;
      const isOpen2 = () => !panel2.classList.contains("hidden");
      const set = (open3) => {
        panel2.classList.toggle("hidden", !open3);
        btn.classList.toggle("gm-active", open3);
        btn.setAttribute("aria-expanded", open3 ? "true" : "false");
        if (open3) panel2.querySelector("input, select, button")?.focus({ preventScroll: true });
      };
      btn.setAttribute("aria-controls", "searchmenu");
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        set(!isOpen2());
      });
      panel2.querySelector(".formbuttons button.search")?.addEventListener("click", () => set(false));
      document.addEventListener("pointerdown", (e) => {
        if (isOpen2() && !e.target.closest("#searchmenu, .gm-search, .gm-select-list")) set(false);
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isOpen2()) {
          set(false);
          btn.focus();
        }
      });
      window.rcmail?.addEventListener("menu-close", (p) => {
        if (p?.name === "searchmenu") set(false);
      });
    }
  };

  // src/js/search-chips.js
  var label9 = (n, fallback) => {
    const s = window.rcmail?.get_label?.(n);
    return s && s !== n ? s : fallback;
  };
  var FILTERS = [
    (v) => v === "UNSEEN",
    (v) => v === "FLAGGED",
    (v) => /Content-Type multipart\/m/.test(v)
    // "With attachment"
  ];
  function setSelect(sel, value) {
    sel.value = value;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  var searchChips = {
    init() {
      const rc = window.rcmail;
      const header = document.getElementById("messagelist-header");
      if (!rc || rc.env.task !== "mail" || !header) return;
      const resolve = (o, id) => (typeof o === "string" ? document.getElementById(o) : o) || document.getElementById(id);
      const filter = () => resolve(rc.gui_objects?.search_filter, "searchfilter");
      const interval = () => resolve(rc.gui_objects?.search_interval, "s_interval");
      if (!filter()) return;
      const bar = document.createElement("div");
      bar.className = "gm-search-chips";
      bar.setAttribute("role", "toolbar");
      bar.setAttribute("aria-label", label9("searchmod", "Search modifiers"));
      bar.hidden = true;
      header.after(bar);
      const apply2 = () => rc.filter_mailbox(filter().value);
      const chips = [];
      for (const test of FILTERS) {
        const opt = [...filter().options].find((o) => test(o.value));
        if (!opt) continue;
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "gm-chip";
        chip.setAttribute("aria-pressed", "false");
        chip.innerHTML = '<i class="ico ico-check" aria-hidden="true"></i><span></span>';
        chip.querySelector("span").textContent = opt.textContent;
        chip.addEventListener("click", () => {
          setSelect(filter(), filter().value === opt.value ? "ALL" : opt.value);
          apply2();
        });
        chips.push({ chip, value: opt.value });
        bar.append(chip);
      }
      let dateChip = null;
      const sel = interval();
      if (sel) {
        dateChip = document.createElement("button");
        dateChip.type = "button";
        dateChip.className = "gm-chip gm-chip-menu";
        dateChip.innerHTML = '<span></span><i class="ico ico-arrow-drop-down" aria-hidden="true"></i>';
        const menu = document.createElement("div");
        menu.id = "gm-interval-menu";
        menu.className = "popupmenu";
        const ul = document.createElement("ul");
        ul.className = "menu listing";
        ul.setAttribute("role", "menu");
        for (const o of sel.options) {
          const li = document.createElement("li");
          li.setAttribute("role", "none");
          const a = document.createElement("a");
          a.href = "#";
          a.setAttribute("role", "menuitem");
          a.textContent = o.value ? o.textContent : label9("gm_anytime", "Any time");
          a.addEventListener("click", (e) => {
            e.preventDefault();
            close(menu.id);
            setSelect(sel, o.value);
            apply2();
          });
          li.append(a);
          ul.append(li);
        }
        menu.append(ul);
        document.body.append(menu);
        dateChip.addEventListener("click", (e) => {
          e.preventDefault();
          open(menu, dateChip, e);
        });
        bar.append(dateChip);
      }
      const sync = () => {
        const f = filter().value;
        const i = sel ? sel.value : "";
        for (const { chip, value } of chips) {
          const on = f === value;
          chip.classList.toggle("gm-on", on);
          chip.setAttribute("aria-pressed", on ? "true" : "false");
        }
        if (dateChip) {
          const o = [...sel.options].find((x) => x.value === i);
          dateChip.querySelector("span").textContent = i && o ? o.textContent : label9("gm_anytime", "Any time");
          dateChip.classList.toggle("gm-on", !!i);
        }
        bar.hidden = !(rc.env.search_request || f && f !== "ALL" || i);
        document.getElementById("layout-list")?.classList.toggle("gm-has-chips", !bar.hidden);
      };
      rc.addEventListener("listupdate", sync);
      rc.addEventListener("afterlist", sync);
      rc.addEventListener("init", sync);
      sync();
    }
  };

  // src/js/contacts.js
  var html7 = document.documentElement;
  var onSmallScreen2 = () => layout.mode === "phone" || layout.mode === "small";
  function showPanel2(name) {
    if (name === "sidebar" && document.querySelector("#layout-menu > #layout-sidebar")) {
      html7.classList.add("nav-open");
      return;
    }
    if (!document.getElementById(`layout-${name}`)) name = "content";
    for (const id of ["layout-sidebar", "layout-list", "layout-content"]) {
      document.getElementById(id)?.classList.toggle("selected", id === `layout-${name}`);
    }
    html7.dataset.panel = name;
  }
  function decorate(row2) {
    const td = row2.querySelector("td.name");
    if (!td || td.dataset.initial) return;
    const name = td.textContent.trim();
    td.dataset.initial = initial(name);
    td.style.setProperty("--gm-avatar-bg", colorFor(name));
  }
  var contactsUI = {
    init() {
      const rc = window.rcmail;
      if (!rc || rc.env.task !== "addressbook") return;
      const photo = document.querySelector("#contactpic.image-upload");
      const upload = document.querySelector("#upload-form");
      if (photo && upload) {
        const input = upload.querySelector('input[type="file"]');
        if (input) {
          upload.hidden = true;
          const choose = document.createElement("button");
          choose.type = "button";
          choose.className = "gm-photo-choose";
          choose.textContent = rc.gettext("addphoto");
          choose.addEventListener("click", () => input.click());
          photo.append(choose);
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "btn gm-photo-remove";
          remove.textContent = rc.gettext("delete");
          remove.addEventListener("click", () => rc.command("delete-photo"));
          photo.closest(".contact-header").after(remove);
          const update = () => {
            const absent = document.getElementById("ff_photo")?.value === "-del-";
            choose.textContent = rc.gettext(absent ? "addphoto" : "replacephoto");
            remove.hidden = absent;
          };
          photo.querySelector("img")?.addEventListener("load", update);
          update();
        }
      }
      rc.addEventListener("insertrow", (e) => decorate(e.row.obj || e.row));
      document.querySelectorAll("#contacts-table tbody tr").forEach(decorate);
      document.addEventListener("click", (e) => {
        const a = e.target.closest("a.back-list-button, a.back-sidebar-button, a.task-menu-button");
        if (!a) return;
        e.preventDefault();
        if (a.classList.contains("back-sidebar-button")) showPanel2("sidebar");
        else if (a.classList.contains("task-menu-button")) html7.classList.toggle("nav-open");
        else showPanel2("list");
      });
      rc.addEventListener("init", () => {
        rc.contact_list?.addEventListener("select", (l) => {
          if (onSmallScreen2() && l.get_single_selection()) showPanel2("content");
        });
        if (onSmallScreen2()) showPanel2("list");
      });
      document.getElementById("directorylist")?.addEventListener("click", (e) => {
        if (onSmallScreen2() && e.target.closest("a")) {
          html7.classList.remove("nav-open");
          showPanel2("list");
        }
      });
      document.addEventListener("gm:layout", () => {
        if (!onSmallScreen2()) {
          for (const id of ["layout-sidebar", "layout-list", "layout-content"]) {
            document.getElementById(id)?.classList.add("selected");
          }
        }
      });
    }
  };

  // src/js/lists.js
  var ICONS = { messagelist: "ico-inbox", contactlist: "ico-contacts", folderlist: "ico-folder" };
  function emptyStateFor(list) {
    const info = document.createElement("div");
    info.className = "gm-list-empty hidden";
    const icon = Object.keys(ICONS).find((k) => list.classList.contains(k));
    info.innerHTML = `<i class="ico ${icon ? ICONS[icon] : "ico-description"}" aria-hidden="true"></i><span class="gm-list-empty-text"></span>`;
    list.after(info);
    let timer;
    const update = () => {
      info.classList.add("hidden");
      clearTimeout(timer);
      if (window.rcmail?.busy || !list.offsetParent) {
        timer = setTimeout(update, 250);
        return;
      }
      timer = setTimeout(() => {
        const body = list.tagName === "UL" ? list : list.tBodies[0] || list;
        const visible = [...body.children].some(
          (r) => r.offsetParent !== null || r.tagName === "TR" && r.style.display !== "none" && !r.hidden
        );
        let msg = list.dataset.labelMsg;
        if (!msg || visible) return;
        const ext = list.dataset.labelExt;
        const cmd = list.dataset.createCommand;
        if (ext && (!cmd || window.rcmail?.commands?.[cmd])) msg += ` ${ext}`;
        info.querySelector(".gm-list-empty-text").textContent = msg;
        info.classList.remove("hidden");
      }, 50);
    };
    new MutationObserver(update).observe(list, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class"]
    });
    update();
  }
  var lists = {
    init() {
      document.querySelectorAll("ul[data-label-msg], table[data-label-msg]").forEach(emptyStateFor);
      const rc = window.rcmail;
      if (!rc) return;
      const html12 = document.documentElement;
      rc.addEventListener("requestlist", () => html12.classList.add("gm-list-loading"));
      rc.addEventListener("requestsearch", () => html12.classList.add("gm-list-loading"));
      for (const ev of ["responseafterlist", "responseaftersearch", "listupdate"]) {
        rc.addEventListener(ev, () => html12.classList.remove("gm-list-loading"));
      }
    }
  };

  // src/js/loading.js
  function watch(frame) {
    if (frame.dataset.gmLoad) return;
    frame.dataset.gmLoad = "1";
    const wrap = frame.parentElement;
    if (!wrap) return;
    const overlay = document.createElement("div");
    overlay.className = "gm-frame-loading";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<div class="gm-skel gm-skel-title"></div><div class="gm-skel gm-skel-row"></div><div class="gm-skel gm-skel-row short"></div><div class="gm-skel gm-skel-block"></div>';
    wrap.append(overlay);
    const isBlank = () => !frame.getAttribute("src") || /blank|_blank\.html$/.test(frame.getAttribute("src"));
    const show3 = () => {
      if (!isBlank()) wrap.classList.add("gm-loading");
    };
    const hide2 = () => wrap.classList.remove("gm-loading");
    new MutationObserver(show3).observe(frame, { attributes: true, attributeFilter: ["src"] });
    frame.addEventListener("load", hide2);
    frame.gmShowLoading = show3;
  }
  function hookLocationHref() {
    const rc = window.rcmail;
    if (!rc || rc.gm_location_hooked) return;
    rc.gm_location_hooked = true;
    const orig = rc.location_href;
    rc.location_href = function(url, target, frame) {
      if (frame && target && target !== window) {
        for (const f of document.querySelectorAll(".iframe-wrapper > iframe")) {
          if (f.contentWindow === target && !/_blank\.html|about:blank/.test(String(url))) {
            f.gmShowLoading?.();
          }
        }
      }
      return orig.call(this, url, target, frame);
    };
  }
  var loading = {
    watch,
    init() {
      document.querySelectorAll(".iframe-wrapper > iframe").forEach(watch);
      hookLocationHref();
    }
  };

  // src/js/datetime.js
  var html8 = document.documentElement;
  var open2 = null;
  var pad = (n) => String(n).padStart(2, "0");
  var lang = () => document.documentElement.lang || navigator.language || "en";
  var monthName = (d) => new Intl.DateTimeFormat(lang(), { month: "long", year: "numeric" }).format(d);
  var weekdays = () => {
    const first = firstDay();
    const fmt = new Intl.DateTimeFormat(lang(), { weekday: "narrow" });
    return Array.from({ length: 7 }, (_, i) => ({
      s: fmt.format(new Date(2024, 0, 7 + (first + i) % 7)),
      dow: (first + i) % 7
    }));
  };
  var firstDay = () => {
    const v = window.rcmail?.env?.first_day_of_week;
    return typeof v === "number" ? v : 1;
  };
  function formatJq(d, fmt) {
    return fmt.replace(/yy|y|mm|m|dd|d|MM|M|DD|D/g, (t4) => {
      switch (t4) {
        case "yy":
          return String(d.getFullYear());
        case "y":
          return String(d.getFullYear()).slice(-2);
        case "mm":
          return pad(d.getMonth() + 1);
        case "m":
          return String(d.getMonth() + 1);
        case "dd":
          return pad(d.getDate());
        case "d":
          return String(d.getDate());
        case "MM":
          return new Intl.DateTimeFormat(lang(), { month: "long" }).format(d);
        case "M":
          return new Intl.DateTimeFormat(lang(), { month: "short" }).format(d);
        case "DD":
          return new Intl.DateTimeFormat(lang(), { weekday: "long" }).format(d);
        case "D":
          return new Intl.DateTimeFormat(lang(), { weekday: "short" }).format(d);
        default:
          return t4;
      }
    });
  }
  function parseValue(v, kind) {
    if (!v) return null;
    if (kind === "datetime") {
      const m = v.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
      if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    }
    const iso = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3]);
    const dmy = v.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
    if (dmy) return new Date(+dmy[3], +dmy[2] - 1, +dmy[1]);
    const t4 = Date.parse(v);
    return Number.isNaN(t4) ? null : new Date(t4);
  }
  function serialize(d, kind, jqFormat) {
    if (kind === "datetime") {
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    if (kind === "jq") return formatJq(d, jqFormat || "yy-mm-dd");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function display(d, kind) {
    if (!d) return "";
    const opts = { year: "numeric", month: "short", day: "numeric" };
    if (kind === "datetime") Object.assign(opts, { hour: "2-digit", minute: "2-digit" });
    return new Intl.DateTimeFormat(lang(), opts).format(d);
  }
  function label10(n, fallback) {
    const s = window.rcmail?.get_label?.(n);
    return s && s !== n ? s : fallback;
  }
  function closePicker() {
    if (!open2) return;
    open2.el.remove();
    open2.btn.setAttribute("aria-expanded", "false");
    open2 = null;
  }
  function openPicker(input, btn, kind, jqFormat) {
    closePicker();
    const now = /* @__PURE__ */ new Date();
    let value = parseValue(input.value, kind) || (kind === "datetime" ? new Date(now.getTime() + 60 * 60 * 1e3) : null);
    let view = new Date((value || now).getFullYear(), (value || now).getMonth(), 1);
    let hours = value ? value.getHours() : now.getHours();
    let minutes = value ? Math.round(value.getMinutes() / 5) * 5 : 0;
    const el2 = document.createElement("div");
    el2.className = "gm-dt gm-menu gm-open";
    el2.setAttribute("role", "dialog");
    el2.tabIndex = -1;
    document.body.append(el2);
    open2 = { el: el2, btn, input };
    const commit = (d) => {
      const out = new Date(
        d.getFullYear(),
        d.getMonth(),
        d.getDate(),
        kind === "datetime" ? hours : 0,
        kind === "datetime" ? minutes % 60 : 0
      );
      input.value = serialize(out, kind, jqFormat);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      btn.querySelector(".gm-dt-value").textContent = display(out, kind);
      btn.classList.remove("gm-dt-empty");
      closePicker();
      btn.focus();
    };
    const render = () => {
      const days = [];
      const first = new Date(view.getFullYear(), view.getMonth(), 1);
      const start2 = (first.getDay() - firstDay() + 7) % 7;
      const dim = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      for (let i = 0; i < start2; i++) days.push(null);
      for (let d = 1; d <= dim; d++) days.push(d);
      while (days.length % 7) days.push(null);
      const isSame = (d, ref) => ref && d === ref.getDate() && view.getMonth() === ref.getMonth() && view.getFullYear() === ref.getFullYear();
      el2.innerHTML = `
      <div class="gm-dt-head">
        <button type="button" class="gm-icon-btn gm-dt-prev" title="${label10("previous", "Previous")}"><i class="ico ico-chevron-left" aria-hidden="true"></i></button>
        <span class="gm-dt-month" aria-live="polite">${monthName(view)}</span>
        <button type="button" class="gm-icon-btn gm-dt-next" title="${label10("next", "Next")}"><i class="ico ico-chevron-right" aria-hidden="true"></i></button>
      </div>
      <div class="gm-dt-grid" role="grid">
        ${weekdays().map((w2) => `<span class="gm-dt-dow">${w2.s}</span>`).join("")}
        ${days.map((d) => d ? `<button type="button" class="gm-dt-day${isSame(d, now) ? " today" : ""}${isSame(d, value) ? " selected" : ""}" data-day="${d}">${d}</button>` : "<span></span>").join("")}
      </div>
      ${kind === "datetime" ? `
      <div class="gm-dt-time">
        <label class="gm-dt-field"><span>${label10("hours", "Hour")}</span><input type="text" inputmode="numeric" class="gm-dt-h" value="${pad(hours)}" maxlength="2" aria-label="${label10("hours", "Hour")}"></label>
        <span class="gm-dt-colon">:</span>
        <label class="gm-dt-field"><span>${label10("minutes", "Minute")}</span><input type="text" inputmode="numeric" class="gm-dt-m" value="${pad(minutes % 60)}" maxlength="2" aria-label="${label10("minutes", "Minute")}"></label>
      </div>` : ""}
      <div class="gm-dt-actions">
        <button type="button" class="gm-btn gm-btn-text gm-dt-clear">${label10("clear", "Clear")}</button>
        <span class="gm-dt-spacer"></span>
        <button type="button" class="gm-btn gm-btn-text gm-dt-today">${label10("today", "Today")}</button>
        ${kind === "datetime" ? `<button type="button" class="gm-btn gm-btn-filled gm-dt-ok">${label10("ok", "OK")}</button>` : ""}
      </div>`;
      el2.querySelector(".gm-dt-prev").onclick = () => {
        view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
        render();
      };
      el2.querySelector(".gm-dt-next").onclick = () => {
        view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
        render();
      };
      el2.querySelectorAll(".gm-dt-day").forEach((b) => {
        b.onclick = () => {
          const d = new Date(view.getFullYear(), view.getMonth(), +b.dataset.day);
          if (kind === "datetime") {
            value = d;
            render();
          } else commit(d);
        };
      });
      el2.querySelector(".gm-dt-clear").onclick = () => {
        input.value = "";
        input.dispatchEvent(new Event("change", { bubbles: true }));
        btn.querySelector(".gm-dt-value").textContent = btn.dataset.placeholder || "";
        btn.classList.add("gm-dt-empty");
        closePicker();
      };
      el2.querySelector(".gm-dt-today").onclick = () => {
        view = new Date(now.getFullYear(), now.getMonth(), 1);
        if (kind === "datetime") {
          value = new Date(now);
          render();
        } else commit(now);
      };
      el2.querySelector(".gm-dt-ok")?.addEventListener("click", () => commit(value || now));
      el2.querySelector(".gm-dt-h")?.addEventListener("input", (e) => {
        hours = Math.min(23, Math.max(0, parseInt(e.target.value, 10) || 0));
      });
      el2.querySelector(".gm-dt-m")?.addEventListener("input", (e) => {
        minutes = Math.min(59, Math.max(0, parseInt(e.target.value, 10) || 0));
      });
    };
    render();
    const r = btn.getBoundingClientRect();
    const w = el2.offsetWidth;
    const h = el2.offsetHeight;
    const start = isRtl() ? r.right - w : r.left;
    const left = Math.min(start, document.documentElement.clientWidth - w - 8);
    let top = r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
    el2.style.left = `${Math.max(8, left)}px`;
    el2.style.top = `${top}px`;
    btn.setAttribute("aria-expanded", "true");
    (el2.querySelector(".gm-dt-day.selected") || el2.querySelector(".gm-dt-day")).focus();
    el2.addEventListener("keydown", (e) => {
      const cur = e.target.closest(".gm-dt-day");
      const move = (delta) => {
        const all = [...el2.querySelectorAll(".gm-dt-day")];
        const i = all.indexOf(cur);
        const n = all[i + delta];
        if (n) n.focus();
        else {
          view = new Date(view.getFullYear(), view.getMonth() + (delta > 0 ? 1 : -1), 1);
          render();
          const list = el2.querySelectorAll(".gm-dt-day");
          (delta > 0 ? list[0] : list[list.length - 1]).focus();
        }
      };
      if (e.key === "Escape") {
        e.preventDefault();
        closePicker();
        btn.focus();
      } else if (cur && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        move(e.key === "ArrowRight" !== isRtl() ? 1 : -1);
      } else if (cur && e.key === "ArrowDown") {
        e.preventDefault();
        move(7);
      } else if (cur && e.key === "ArrowUp") {
        e.preventDefault();
        move(-7);
      }
    });
  }
  function enhance2(input) {
    if (input.dataset.gmDt) return;
    input.dataset.gmDt = "1";
    const kind = input.type === "datetime-local" ? "datetime" : input.type === "date" ? "date" : "jq";
    const jqFormat = window.rcmail?.env?.date_format || "yy-mm-dd";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gm-dt-btn";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.dataset.placeholder = input.placeholder || input.title || label10(
      kind === "datetime" ? "date" : "date",
      kind === "datetime" ? "Pick date & time" : "Pick a date"
    );
    const v = parseValue(input.value, kind);
    btn.innerHTML = `<i class="ico ${kind === "datetime" ? "ico-schedule" : "ico-calendar"}" aria-hidden="true"></i><span class="gm-dt-value">${v ? display(v, kind) : btn.dataset.placeholder}</span>`;
    btn.classList.toggle("gm-dt-empty", !v);
    if (input.disabled) btn.disabled = true;
    input.classList.add("gm-dt-native");
    input.tabIndex = -1;
    input.setAttribute("aria-hidden", "true");
    input.after(btn);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (open2?.btn === btn) closePicker();
      else openPicker(input, btn, kind, jqFormat);
    });
    input.addEventListener("change", () => {
      const d = parseValue(input.value, kind);
      btn.querySelector(".gm-dt-value").textContent = d ? display(d, kind) : btn.dataset.placeholder;
      btn.classList.toggle("gm-dt-empty", !d);
    });
  }
  var datetime = {
    enhance: enhance2,
    scan(root = document) {
      root.querySelectorAll('input[type="datetime-local"], input[type="date"], input.datepicker').forEach(enhance2);
    },
    init() {
      this.scan();
      const mo = new MutationObserver((muts) => {
        for (const m of muts) {
          for (const n of m.addedNodes) {
            if (n.nodeType === 1) this.scan(n.querySelectorAll ? n : document);
          }
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
      document.addEventListener("pointerdown", (e) => {
        if (open2 && !e.target.closest(".gm-dt, .gm-dt-btn")) closePicker();
      });
      window.addEventListener("resize", closePicker);
      window.addEventListener("blur", closePicker);
      html8.addEventListener("gm:popup-close", closePicker);
    }
  };

  // src/js/tooltip.js
  var tip;
  var showTimer;
  var current;
  function ensure() {
    if (tip) return tip;
    tip = document.createElement("div");
    tip.className = "gm-tooltip";
    tip.setAttribute("role", "tooltip");
    document.body.append(tip);
    return tip;
  }
  function textFor(el2) {
    if (el2.hasAttribute("title")) {
      const t4 = el2.getAttribute("title");
      el2.dataset.tip = t4;
      el2.removeAttribute("title");
      if (!el2.hasAttribute("aria-label") && !el2.textContent.trim()) el2.setAttribute("aria-label", t4);
    }
    return el2.dataset.tip || "";
  }
  function restore(el2) {
    if (el2 && el2.dataset.tip !== void 0 && !el2.hasAttribute("title")) {
      el2.setAttribute("title", el2.dataset.tip);
    }
  }
  function place2(el2) {
    const r = el2.getBoundingClientRect();
    const t4 = ensure();
    const w = t4.offsetWidth;
    const h = t4.offsetHeight;
    let left = r.left + r.width / 2 - w / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = r.top - h - 8;
    t4.style.left = `${left}px`;
    t4.style.top = `${top}px`;
  }
  function show2(el2) {
    const text = textFor(el2);
    if (!text) return;
    current = el2;
    clearTimeout(showTimer);
    showTimer = setTimeout(() => {
      if (current !== el2 || !el2.isConnected) return;
      const t4 = ensure();
      t4.textContent = text;
      t4.classList.add("gm-visible");
      place2(el2);
    }, 320);
  }
  function hide() {
    clearTimeout(showTimer);
    restore(current);
    current = null;
    tip?.classList.remove("gm-visible");
  }
  var SELECTOR = "[title]:not(iframe):not(body):not(html), [data-tip]";
  var tooltip = {
    show: show2,
    hide,
    init() {
      const noHover = window.matchMedia?.("(hover: none)");
      document.addEventListener("pointerover", (e) => {
        if (e.pointerType === "touch" || noHover?.matches) return;
        const el2 = e.target.closest(SELECTOR);
        if (!el2 || el2 === current) return;
        if (el2.closest(".tox, .gm-tooltip")) return;
        if (/^(IFRAME|HTML|BODY|FORM|TABLE|TBODY|THEAD|SECTION|MAIN)$/.test(el2.tagName)) return;
        show2(el2);
      });
      document.addEventListener("pointerout", (e) => {
        if (current && !current.contains(e.relatedTarget)) hide();
      });
      document.addEventListener("pointerdown", hide, true);
      document.addEventListener("keydown", (e) => e.key === "Escape" && hide());
      document.addEventListener("focusin", (e) => {
        const el2 = e.target.closest(SELECTOR);
        if (el2 && document.documentElement.classList.contains("kbd")) show2(el2);
      });
      document.addEventListener("focusout", hide);
      window.addEventListener("scroll", hide, true);
    }
  };

  // src/js/shortcuts.js
  var html9 = document.documentElement;
  var COOKIE = "gmShortcuts";
  function t2(name, fallback, domain) {
    const s = window.rcmail?.get_label?.(name, domain);
    return s && s !== name && s !== `${domain}.${name}` ? s : fallback;
  }
  function enabled() {
    return new RegExp(`(?:^|;\\s*)${COOKIE}=1`).test(document.cookie);
  }
  function setEnabled(on) {
    const v = on ? "1" : "0";
    if (window.rcmail?.set_cookie) rcmail.set_cookie(COOKIE, v, false);
    else document.cookie = `${COOKIE}=${v}; path=/; max-age=31536000; SameSite=Lax`;
  }
  function mainRc() {
    try {
      if (window.parent !== window && window.parent.rcmail?.message_list) return window.parent.rcmail;
    } catch {
    }
    return window.rcmail;
  }
  function run(cmd, prop) {
    const rc = mainRc();
    if (rc?.commands?.[cmd]) {
      rc.command(cmd, prop || "");
      return true;
    }
    return false;
  }
  function moveSelection(rc, delta) {
    const list = rc.message_list;
    if (!list) return run(delta > 0 ? "nextmessage" : "previousmessage");
    const current2 = list.get_single_selection() || (list.get_selection().length ? list.last_selected : null);
    const row2 = current2 ? delta > 0 ? list.get_next_row(current2) : list.get_prev_row(current2) : list.rows[list.get_first_row()];
    if (!row2) return false;
    list.select_row(row2.uid, false, false);
    list.scrollto(row2.uid);
    return true;
  }
  function toggleStar(rc) {
    const list = rc.message_list;
    const uid = list?.get_single_selection() || rc.env.uid;
    if (!uid) return false;
    const row2 = list?.rows?.[uid];
    const flagged = row2 ? row2.flagged : rc.env.flagged;
    return run("mark", flagged ? "unflagged" : "flagged");
  }
  function toggleRow(rc) {
    const list = rc.message_list;
    const id = list?.last_selected;
    if (!list || !id) return false;
    list.select_row(id, window.CONTROL_KEY || 2, true);
    return true;
  }
  function goTo(folder) {
    const rc = mainRc();
    if (!folder || !rc) return false;
    if (rc.env.task === "mail" && rc.commands?.list) rc.command("list", folder);
    else rc.goto_url?.("mail", { _mbox: folder });
    return true;
  }
  function keymap(rc) {
    const archive = t2("buttontext", "Archive", "archive");
    return [
      ["c", t2("compose", "Compose"), () => run("compose")],
      [
        "/",
        t2("search", "Search"),
        () => {
          const box = document.querySelector("#mailsearchform, #contactsearchform, #quicksearchbox");
          if (!box) return false;
          box.focus();
          box.select?.();
          return true;
        }
      ],
      ["j", t2("nextmessage", "Show next message"), () => moveSelection(rc, 1)],
      ["k", t2("previousmessage", "Show previous message"), () => moveSelection(rc, -1)],
      ["o", t2("open", "Open"), () => run("show")],
      ["u", t2("backtolist", "Back to message list"), () => run("list")],
      ["e", archive, () => run("plugin.archive")],
      ["#", t2("delete", "Delete"), () => run("delete")],
      ["!", t2("markasjunk", "Mark as junk", "markasjunk"), () => run("plugin.markasjunk.junk")],
      ["r", t2("reply", "Reply"), () => run("reply")],
      ["a", t2("replyall", "Reply all"), () => run("reply-all")],
      ["f", t2("forward", "Forward"), () => run("forward")],
      ["s", t2("markasflagged", "Mark as flagged"), () => toggleStar(rc)],
      ["x", t2("select", "Select"), () => toggleRow(rc)],
      ["I", t2("markasread", "Mark as read"), () => run("mark", "read")],
      ["U", t2("markasunread", "Mark as unread"), () => run("mark", "unread")],
      ["g i", t2("inbox", "Inbox"), () => goTo("INBOX")],
      ["g t", t2("sent", "Sent"), () => goTo(rc.env.sent_mbox)],
      ["g d", t2("drafts", "Drafts"), () => goTo(rc.env.drafts_mbox)],
      ["g c", t2("contacts", "Contacts"), () => run("addressbook")],
      ["?", t2("gm_shortcuts", "Keyboard shortcuts"), () => openSheet()]
    ];
  }
  var sheetOpen = false;
  function openSheet() {
    if (sheetOpen) return true;
    const rc = mainRc() || window.rcmail;
    const wrap = document.createElement("div");
    wrap.className = "gm-shortcuts";
    const row2 = document.createElement("label");
    row2.className = "gm-shortcuts-toggle";
    const text = document.createElement("span");
    text.textContent = t2("gm_shortcuts_on", "Keyboard shortcuts on");
    const sw = document.createElement("input");
    sw.type = "checkbox";
    sw.className = "gm-switch";
    sw.checked = enabled();
    sw.addEventListener("change", () => setEnabled(sw.checked));
    row2.append(text, sw);
    wrap.append(row2);
    const table = document.createElement("dl");
    table.className = "gm-shortcuts-list";
    for (const [key, desc] of keymap(rc)) {
      const dt = document.createElement("dt");
      for (const part of key.split(" ")) {
        const k = document.createElement("kbd");
        k.textContent = part === "I" || part === "U" ? `\u21E7 ${part.toLowerCase()}` : part;
        dt.append(k);
      }
      const dd = document.createElement("dd");
      dd.textContent = desc;
      table.append(dt, dd);
    }
    wrap.append(table);
    sheetOpen = true;
    openDialog({
      title: t2("gm_shortcuts", "Keyboard shortcuts"),
      content: wrap,
      dialogClass: "gm-dialog-shortcuts",
      buttons: [{ text: t2("close", "Close"), mainaction: true, click: (e, h) => h.close() }],
      onClose: () => {
        sheetOpen = false;
      }
    });
    return true;
  }
  function typing(e) {
    const el2 = e.target;
    if (!el2 || !el2.closest) return false;
    return !!el2.closest(
      'input, textarea, select, [contenteditable=""], [contenteditable="true"], .gm-modal, .tox'
    );
  }
  var pending = null;
  var pendingTimer = 0;
  function handle(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
    if (html9.classList.contains("gm-modal-open") && e.key !== "Escape") return;
    const key = e.key;
    if (key === "?") {
      e.preventDefault();
      openSheet();
      return;
    }
    if (!enabled()) return;
    const map = keymap(mainRc() || window.rcmail);
    let combo = key.length === 1 ? key : null;
    if (!combo) return;
    if (pending) {
      combo = `${pending} ${key}`;
      pending = null;
      clearTimeout(pendingTimer);
    } else if (key === "g") {
      pending = "g";
      pendingTimer = setTimeout(() => pending = null, 1500);
      e.preventDefault();
      return;
    }
    const entry = map.find(([k]) => k === combo);
    if (entry && entry[2]()) e.preventDefault();
  }
  var shortcuts = {
    enabled,
    openSheet,
    init() {
      if (!window.rcmail) return;
      if (window.parent !== window) {
        try {
          if (window.parent.UI?.shortcuts) {
            document.addEventListener("keydown", (e) => {
              if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
              window.parent.UI.shortcuts.handleKey(e);
            });
            return;
          }
        } catch {
        }
      }
      if (window.UI) window.UI.shortcuts = { handleKey: handle, openSheet };
      document.addEventListener("keydown", handle);
      for (const a of document.querySelectorAll("a.gm-shortcuts-link")) {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          openSheet();
        });
      }
    }
  };

  // src/js/contact-dialog.js
  var label11 = (n, fb) => {
    const s = window.rcmail?.get_label?.(n);
    return s && s !== n ? s : fb;
  };
  function parseAddress(value) {
    const m = String(value || "").match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
    if (m) return { name: m[1].trim(), email: m[2].trim() };
    return { name: "", email: String(value || "").trim() };
  }
  function splitName(name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length < 2) return { first: name, last: "" };
    return { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] };
  }
  function openAddContact(value, source) {
    const rc = window.rcmail;
    const { name, email } = parseAddress(value);
    const frame = document.createElement("iframe");
    frame.className = "gm-picker-frame";
    frame.title = label11("addcontact", "Add contact");
    const params = { _task: "addressbook", _framed: 1, _gm_dialog: 1 };
    if (source) params._source = source;
    frame.src = rc.url("add", params);
    let saved = false;
    const handle2 = openDialog({
      title: label11("addcontact", "Add contact"),
      content: frame,
      dialogClass: "gm-dialog-lg gm-contact-dialog",
      buttons: [
        { text: label11("cancel", "Cancel") },
        {
          text: label11("save", "Save"),
          mainaction: true,
          click() {
            frame.contentWindow?.rcmail?.command("save");
          }
        }
      ]
    });
    frame.addEventListener("load", () => {
      let w;
      try {
        w = frame.contentWindow;
      } catch {
        return;
      }
      const url = String(w.location.href);
      const hasEditForm = Boolean(w.document?.querySelector('#editform, form[name="editform"]'));
      if (/_action=show/.test(url) || saved && !hasEditForm && /_action=add/.test(url) === false) {
        handle2.close();
        toast.show(label11("addedsuccessfully", "Contact added"), { type: "confirmation" });
        rc.triggerEvent("gm:contact-added", { email });
        return;
      }
      saved = false;
      w.document.documentElement.classList.add("gm-in-dialog");
      const set = (id, v) => {
        const el2 = w.document.getElementById(id);
        if (el2 && v && !el2.value) {
          el2.value = v;
          el2.dispatchEvent(new Event("input", { bubbles: true }));
        }
      };
      const { first, last } = splitName(name);
      set("ff_firstname", first);
      set("ff_surname", last);
      set("ff_email0", email);
      (w.document.getElementById("ff_firstname") || w.document.getElementById("ff_email0"))?.focus();
      w.rcmail?.addEventListener("beforesave", () => {
        saved = true;
      });
    });
    return handle2;
  }
  var contactDialog = {
    init() {
      const rc = window.rcmail;
      if (!rc || rc.env.extwin) return;
      if (rc.env.framed) {
        rc.add_contact = function(value, reload, source) {
          if (!value) return false;
          try {
            if (window.parent && window.parent !== window && window.parent.rcmail?.add_contact) {
              return window.parent.rcmail.add_contact(value, reload, source);
            }
          } catch {
          }
          return false;
        };
        return;
      }
      rc.add_contact = function(value, reload, source) {
        if (!value) return false;
        openAddContact(value, source);
        return false;
      };
    }
  };

  // src/js/fab.js
  var fab = {
    init() {
      const src = document.querySelector(
        "#layout-content .toolbar a[data-fab], #layout-content .toolbar a.create"
      );
      const list = document.getElementById("layout-list");
      if (!src || !list || document.querySelector(".gm-fab")) return;
      const btn = document.createElement("a");
      btn.href = "#";
      btn.className = "gm-fab";
      btn.setAttribute("role", "button");
      btn.setAttribute("aria-label", src.title || src.textContent.trim());
      btn.dataset.tip = src.title || src.textContent.trim();
      btn.innerHTML = '<i class="ico ico-add" aria-hidden="true"></i>';
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        src.click();
        if (layout.mode === "phone" || layout.mode === "small") {
          document.getElementById("layout-content")?.classList.add("selected");
          list.classList.remove("selected");
        }
      });
      const sync = () => btn.classList.toggle("disabled", src.classList.contains("disabled"));
      new MutationObserver(sync).observe(src, { attributes: true, attributeFilter: ["class"] });
      sync();
      list.append(btn);
    }
  };

  // src/js/mobile.js
  var html10 = document.documentElement;
  var label12 = (n, fallback) => {
    const s = window.rcmail?.get_label?.(n);
    return s && s !== n ? s : fallback;
  };
  function small() {
    return layout.mode === "phone" || layout.mode === "small";
  }
  function composeButton(rc, list) {
    const btn = document.createElement("a");
    btn.href = "#compose";
    btn.className = "gm-fab gm-fab-compose";
    btn.setAttribute("role", "button");
    const text = label12("compose", "Compose");
    btn.setAttribute("aria-label", text);
    btn.innerHTML = '<i class="ico ico-compose" aria-hidden="true"></i><span class="gm-fab-label"></span>';
    btn.querySelector(".gm-fab-label").textContent = text;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      rc.command("compose");
    });
    list.append(btn);
    const scroller = document.getElementById("messagelist-content");
    let last = 0;
    scroller?.addEventListener(
      "scroll",
      () => {
        const y = scroller.scrollTop;
        if (y < 8 || y < last - 4) btn.classList.remove("gm-fab-shrunk");
        else if (y > last + 4) btn.classList.add("gm-fab-shrunk");
        last = y;
      },
      { passive: true }
    );
    return btn;
  }
  function avatarSelection() {
    const table = document.getElementById("messagelist");
    if (!table) return;
    const onAvatar = (e) => html10.classList.contains("touch") && small() && e.target.closest?.("td.subject > .gm-avatar-initial");
    for (const type of ["mousedown", "touchstart", "touchend", "pointerdown"]) {
      table.addEventListener(type, (e) => onAvatar(e) && e.stopPropagation(), true);
    }
    table.addEventListener(
      "click",
      (e) => {
        const avatar = onAvatar(e);
        if (!avatar) return;
        e.preventDefault();
        e.stopPropagation();
        avatar.closest("tr")?.querySelector("td.selection")?.click();
      },
      true
    );
  }
  var mobile = {
    init() {
      const rc = window.rcmail;
      if (!rc || rc.env.task !== "mail" || rc.env.action) return;
      const list = document.getElementById("layout-list");
      if (!list) return;
      const btn = composeButton(rc, list);
      rc.addEventListener("init", () => btn.classList.toggle("disabled", !rc.commands?.compose));
      avatarSelection();
    }
  };

  // src/js/ai.js
  var html11 = document.documentElement;
  var seq = 0;
  var pending2 = /* @__PURE__ */ new Map();
  var t3 = (n) => window.rcmail?.get_label?.(n, "gm_core") || n;
  function request(op, data = {}) {
    const rc = window.rcmail;
    const reqid = `ai${++seq}`;
    return new Promise((resolve, reject) => {
      pending2.set(reqid, { resolve, reject });
      rc.http_post(
        "plugin.gm_core.ai",
        { _op: op, _reqid: reqid, _lang: rc.env.locale || "", ...data },
        rc.set_busy(true, "gm_core.aiworking")
      );
      setTimeout(() => {
        if (pending2.has(reqid)) {
          pending2.delete(reqid);
          reject(new Error("timeout"));
        }
      }, 9e4);
    });
  }
  function onResult(p) {
    const w = pending2.get(p.reqid);
    if (!w) return;
    pending2.delete(p.reqid);
    if (p.error) w.reject(new Error(p.error));
    else w.resolve(p.text || "");
  }
  function editorText(selectionOnly) {
    const rc = window.rcmail;
    const ed = rc?.editor;
    if (!ed) return "";
    if (ed.is_html?.()) {
      const tm = window.tinymce?.get(ed.id);
      if (!tm) return "";
      if (selectionOnly) {
        const sel = tm.selection.getContent({ format: "text" });
        if (sel.trim()) return sel;
      }
      return tm.getContent({ format: "text" });
    }
    const ta = document.getElementById(ed.id);
    if (!ta) return "";
    if (selectionOnly && ta.selectionStart !== ta.selectionEnd) {
      return ta.value.slice(ta.selectionStart, ta.selectionEnd);
    }
    return ta.value;
  }
  function editorInsert(text, mode) {
    const rc = window.rcmail;
    const ed = rc?.editor;
    if (!ed) return;
    if (ed.is_html?.()) {
      const tm = window.tinymce?.get(ed.id);
      if (!tm) return;
      const htmlText = escapeHtml(text).split(/\n{2,}/).map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`).join("");
      if (mode === "replace") tm.setContent(htmlText);
      else tm.execCommand("mceInsertContent", false, htmlText);
      tm.focus();
    } else {
      const ta = document.getElementById(ed.id);
      if (!ta) return;
      if (mode === "replace") ta.value = text;
      else {
        const s = ta.selectionStart ?? ta.value.length;
        const e = ta.selectionEnd ?? s;
        ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
      }
      ta.focus();
    }
    rc.compose_type_activity++;
  }
  function resultDialog(op, text, rerun) {
    const box = document.createElement("div");
    box.className = "gm-ai-result";
    box.innerHTML = `<div class="gm-ai-text"></div><div class="gm-ai-note"><i class="ico ico-ai" aria-hidden="true"></i>${escapeHtml(t3("aidisclaimer"))}</div>`;
    box.querySelector(".gm-ai-text").textContent = text;
    const buttons = [
      { text: t3("regenerate"), click: () => rerun() },
      {
        text: t3("copy"),
        click: () => navigator.clipboard?.writeText(text).then(() => toast.show(t3("copy") + " \u2713", { type: "confirmation" }))
      }
    ];
    if (op !== "summarize") {
      buttons.push({
        text: t3("replace"),
        click: (e, h) => {
          editorInsert(text, "replace");
          h.close();
        }
      });
      buttons.push({
        text: t3("insert"),
        mainaction: true,
        click: (e, h) => {
          editorInsert(text, "insert");
          h.close();
        }
      });
    } else buttons.push({ text: window.rcmail.get_label("close"), mainaction: true });
    openDialog({ title: t3(op), content: box, dialogClass: "gm-dialog-lg gm-ai-dialog", buttons });
  }
  async function runComposeOp(op) {
    const rc = window.rcmail;
    let prompt = "";
    if (op === "write" || op === "translate" || op === "reply") {
      prompt = await modal.prompt(op === "translate" ? t3("translate") : t3("aiprompt"), {
        title: t3(op),
        placeholder: op === "translate" ? "English" : ""
      });
      if (prompt === null) return;
    }
    const selectionOnly = [
      "improve",
      "shorten",
      "expand",
      "fix",
      "translate",
      "formal",
      "friendly"
    ].includes(op);
    const text = editorText(selectionOnly);
    if (!text.trim() && op !== "write") {
      toast.show(t3("aiempty"), { type: "warning" });
      return;
    }
    const subject = document.getElementById("compose-subject")?.value || "";
    const go = () => request(op, { _text: text, _subject: subject, _prompt: prompt }).then((out) => resultDialog(op, out, go)).catch(
      (e) => toast.show(e.message === "timeout" ? t3("aierror") : e.message, { type: "error" })
    );
    go();
    void rc;
  }
  function initCompose() {
    const tools = document.querySelector(".gm-compose-tools");
    if (!tools) return;
    const ops = (window.rcmail.env.gm_ai?.ops || []).filter((o) => o !== "summarize");
    if (!ops.length) return;
    const menu = document.createElement("div");
    menu.id = "ai-menu";
    menu.className = "popupmenu gm-menu";
    menu.innerHTML = `<h3 class="voice">${escapeHtml(t3("aiassistant"))}</h3><ul class="menu listing" role="menu">${ops.map(
      (o) => `<li role="menuitem"><a href="#${o}" class="ai-op ai-${o}" data-op="${o}">${escapeHtml(t3(o))}</a></li>`
    ).join("")}</ul>`;
    document.body.append(menu);
    menu.addEventListener("click", (e) => {
      const a = e.target.closest("a.ai-op");
      if (!a) return;
      e.preventDefault();
      popup.closeAll();
      runComposeOp(a.dataset.op);
    });
    const rc = window.rcmail;
    const btn = document.createElement("a");
    btn.href = "#ai";
    btn.id = "gm-ai-button";
    btn.className = "ai";
    btn.title = t3("aiassistant");
    btn.setAttribute("role", "button");
    btn.innerHTML = `<span class="inner">${escapeHtml(t3("ai"))}</span>`;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!btn.classList.contains("disabled")) popup.open("ai-menu", btn, e);
    });
    tools.insertBefore(btn, tools.querySelector("a.more") || null);
    rc.register_command("plugin.gm-ai", (props, obj, e) => popup.open("ai-menu", btn, e), true);
    if (Array.isArray(rc.env.compose_commands) && !rc.env.compose_commands.includes("plugin.gm-ai")) {
      rc.env.compose_commands.push("plugin.gm-ai");
    }
    rc.register_button(
      "plugin.gm-ai",
      "gm-ai-button",
      "link",
      "ai active",
      "ai active selected",
      "ai active"
    );
    rc.addEventListener("init", () => rc.enable_command("plugin.gm-ai", true));
  }
  function initMessage() {
    const links = document.querySelector("#message-header .header-links");
    const body = document.getElementById("messagebody");
    if (!links || !body || !(window.rcmail.env.gm_ai?.ops || []).includes("summarize")) return;
    const a = document.createElement("a");
    a.href = "#summarize";
    a.className = "ai-summarize";
    a.textContent = t3("summarize");
    links.prepend(a);
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const existing = document.querySelector(".gm-ai-card");
      if (existing) {
        existing.remove();
        return;
      }
      const text = body.innerText.slice(0, 24e3);
      const subjectNode = document.querySelector("#message-header h2.subject")?.cloneNode(true);
      subjectNode?.querySelectorAll("script, style, .voice, a, button").forEach((n) => n.remove());
      const subject = subjectNode?.textContent.replace(/\s+/g, " ").trim() || "";
      request("summarize", { _text: text, _subject: subject }).then((out) => {
        const card = document.createElement("div");
        card.className = "gm-ai-card";
        card.innerHTML = `<div class="gm-ai-card-head"><i class="ico ico-ai" aria-hidden="true"></i><span>${escapeHtml(t3("summary"))}</span><button type="button" class="gm-icon-btn gm-ai-card-close" title="${escapeHtml(window.rcmail.get_label("close"))}"><i class="ico ico-close" aria-hidden="true"></i></button></div><div class="gm-ai-card-text"></div><div class="gm-ai-note">${escapeHtml(t3("aidisclaimer"))}</div>`;
        card.querySelector(".gm-ai-card-text").textContent = out;
        card.querySelector(".gm-ai-card-close").addEventListener("click", () => card.remove());
        body.parentElement.insertBefore(card, body);
      }).catch(
        (err) => toast.show(err.message === "timeout" ? t3("aierror") : err.message, { type: "error" })
      );
    });
  }
  var ai = {
    init() {
      const rc = window.rcmail;
      if (!rc?.env?.gm_ai?.enabled) return;
      html11.classList.add("gm-ai");
      rc.addEventListener("plugin.gm_core.ai_result", onResult);
      if (rc.env.task === "mail" && rc.env.action === "compose") initCompose();
      if (rc.env.task === "mail" && ["show", "preview"].includes(rc.env.action)) initMessage();
    }
  };

  // src/js/apps.js
  var apps = {
    init() {
      const list = window.rcmail?.env?.gm_apps;
      const ul = document.querySelector("#apps-menu .gm-apps-card .menu.listing");
      if (!Array.isArray(list) || !list.length || !ul) return;
      for (const app of list) {
        const li = document.createElement("li");
        li.setAttribute("role", "menuitem");
        const a = document.createElement("a");
        a.href = app.url;
        a.target = app.target || "_blank";
        if (a.target === "_blank") a.rel = "noopener";
        a.className = "gm-app-ext";
        a.innerHTML = `<i class="ico ico-${escapeHtml(app.icon || "language")}" aria-hidden="true"></i>${escapeHtml(app.label)}`;
        if (app.color) a.style.setProperty("--gm-app-color", app.color);
        li.append(a);
        ul.append(li);
      }
    }
  };

  // src/js/avatar-images.js
  var seen = /* @__PURE__ */ new Map();
  function endpoint() {
    return window.rcmail?.env?.gm_avatars?.url || null;
  }
  function probe(email) {
    const url = endpoint();
    if (!url) return Promise.resolve(null);
    if (seen.has(email)) {
      return Promise.resolve(
        seen.get(email) === "ok" ? `${url}&_email=${encodeURIComponent(email)}` : null
      );
    }
    const src = `${url}&_email=${encodeURIComponent(email)}`;
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        seen.set(email, "ok");
        resolve(src);
      };
      img.onerror = () => {
        seen.set(email, "miss");
        resolve(null);
      };
      img.src = src;
    });
    seen.set(email, p);
    return p;
  }
  function upgrade(el2, email) {
    if (!el2 || !email || el2.dataset.gmImg) return;
    el2.dataset.gmImg = "1";
    probe(email.toLowerCase()).then((src) => {
      if (!src || !el2.isConnected) return;
      const img = document.createElement("img");
      img.className = "gm-avatar-img";
      img.alt = "";
      img.src = src;
      img.loading = "lazy";
      el2.textContent = "";
      el2.style.background = "transparent";
      el2.append(img);
    });
  }
  var avatarImages = {
    upgrade,
    // observe letter avatars that carry data-email (mail.js / contacts.js set it)
    init() {
      if (!endpoint()) return;
      const scan = (root) => root.querySelectorAll?.(".gm-avatar-initial[data-email]").forEach((el2) => upgrade(el2, el2.dataset.email));
      scan(document);
      new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.type === "attributes") {
            delete m.target.dataset.gmImg;
            upgrade(m.target, m.target.dataset.email);
            continue;
          }
          for (const n of m.addedNodes) if (n.nodeType === 1) scan(n);
        }
      }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-email"]
      });
    }
  };

  // src/js/index.js
  window.UI = buildUI();
  layout.init();
  theme.init();
  popup.init();
  installCoreOverrides();
  unload.init();
  var boot = () => {
    toast.init();
    quickSettings.init();
    controls.init();
    avatars.init();
    mailUI.init();
    readingActions.init();
    compose.init();
    search.init();
    searchChips.init();
    contactsUI.init();
    lists.init();
    loading.init();
    datetime.init();
    tooltip.init();
    shortcuts.init();
    contactDialog.init();
    fab.init();
    mobile.init();
    ai.init();
    apps.init();
    avatarImages.init();
    messageColours.init();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
//# sourceMappingURL=ui.js.map
