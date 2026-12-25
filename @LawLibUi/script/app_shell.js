// =============================================================================
// ЦЕНТРАЛНА КОНФИГУРАЦИЯ И ОБЩ ИНТЕРФЕЙС НА ПРИЛОЖЕНИЕТО
// Всички модули (Лекции/Материали, Учебници, Нормативна уредба) се описват
// тук, за да споделят консистентна навигация, тема и странична лента.
// =============================================================================
(function () {
  const I = p => `<svg viewBox="0 0 24 24">${p}</svg>`;

  const SHELL_ICONS = {
    materials: I('<path d="M12 5v14M5 12h14"></path>'),
    books: I('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>'),
    laws: I('<path d="M12 3v18"></path><path d="M5 7h14"></path><path d="M3 14l2-7 2 7a2 2 0 0 1-4 0z"></path><path d="M17 14l2-7 2 7a2 2 0 0 1-4 0z"></path><path d="M8 21h8"></path>'),
    pin: I('<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"></path>'),
    caret: I('<path d="M6 9l6 6 6-6"></path>'),
    sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),
    moon: I('<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>')
  };

  window.LAWLIB_CONFIG = {
    appTitle: 'Правна Библиотека',
    modules: [
      { id: 'materials', label: 'Материали', href: 'index.html', icon: 'materials', description: 'Записки и лекции' },
      { id: 'books', label: 'Учебници', href: 'books.html', icon: 'books', description: 'Правни учебници' },
      { id: 'laws', label: 'Нормативна уредба', href: 'laws.html', icon: 'laws', description: 'Закони, практика и казуси' }
    ],
    pinned: [
      { id: 'pin-books', label: 'Библиотека учебници', href: 'books.html' },
      { id: 'pin-krb', label: 'КРБ & Практика на КС', href: 'laws.html#law=krb' },
      { id: 'pin-gpk', label: 'Граждански процес (ГПК)', href: 'laws.html#law=gpk' },
      { id: 'pin-zzd', label: 'Закон за задълженията (ЗЗД)', href: 'laws.html#law=zzd' }
    ]
  };

  window.syncAppTheme = function (theme, save) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    const btn = document.getElementById('themeBtn');
    if (btn) {
      btn.innerHTML = t === 'dark' ? SHELL_ICONS.sun : SHELL_ICONS.moon;
      btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
    if (save) {
      try {
        localStorage.setItem('theme', t);
        localStorage.setItem('krb_pro_theme_v1', t);
      } catch (e) {}
    }
    if (typeof state === 'object' && state && 'theme' in state) {
      state.theme = t;
    }
  };

  window.initAppShell = function (activeModuleId) {
    const cfg = window.LAWLIB_CONFIG;
    const navEl = document.getElementById('nav');
    const pinnedEl = document.getElementById('pinned');

    if (navEl) {
      navEl.innerHTML = cfg.modules.map(m => {
        const active = m.id === activeModuleId ? ' on' : '';
        return `<a class="nav${active}" data-nav="${m.id}" href="${m.href}" title="${m.description || m.label}">${SHELL_ICONS[m.icon] || ''}${m.label}</a>`;
      }).join('');
    }

    if (pinnedEl) {
      const hash = location.hash;
      const page = location.pathname.split('/').pop() || 'index.html';
      pinnedEl.innerHTML = `
        <div class="label">Бърз достъп ${SHELL_ICONS.caret}</div>
        ${cfg.pinned.map(p => {
          const isOn = (page + hash) === p.href || (page === p.href && !hash);
          return `<a class="nav pin${isOn ? ' on' : ''}" href="${p.href}" style="text-decoration:none;">${SHELL_ICONS.pin}${p.label}</a>`;
        }).join('')}`;
    }

    const currentTheme = document.documentElement.dataset.theme || 'dark';
    window.syncAppTheme(currentTheme, false);
  };
})();
