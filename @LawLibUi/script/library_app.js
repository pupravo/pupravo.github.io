// =============================================================================
// СПОДЕЛЕН КОНТРОЛЕР ЗА КАТАЛОГА (Учебници и Материали)
// Конфигурира се чрез window.LIBRARY_CONFIG = { mode, fromParam, rowAction }
// =============================================================================
(function () {
  const CFG = window.LIBRARY_CONFIG || { mode: 'books', fromParam: '', rowAction: 'panel' };
  const isMaterials = CFG.mode === 'materials';
  const itemNoun = isMaterials ? 'материал' : 'книга';
  const itemPlural = isMaterials ? 'материали' : 'книги';

  const I = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
  const ICON = {
    menu: I('<path d="M4 7h16M4 12h16M4 17h10"/>'),
    side: I('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>'),
    back: I('<path d="M15 6l-6 6 6 6"/>'),
    fwd: I('<path d="M9 6l6 6-6 6"/>'),
    caret: I('<path d="M6 9l6 6 6-6"/>'),
    search: I('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    doc: I('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M3 7v12a2 2 0 002 2"/>'),
    bell: I('<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"/>'),
    arrL: I('<path d="M20 12H4M10 6l-6 6 6 6"/>'),
    arrR: I('<path d="M4 12h16M14 6l6 6-6 6"/>'),
    sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),
    moon: I('<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>'),
    x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    sort: I('<path d="M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4"/>')
  };

  const CAT_PALETTE = ['#5b7cf0', '#9b6cf6', '#3bb08f', '#e0607e', '#e0a93b', '#3f7ccc', '#2f9e7a', '#c9843f'];
  const LEGAL_CATS = [...new Set(BOOKS.map(b => b.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'bg'));
  const catColor = name => CAT_PALETTE[Math.max(0, LEGAL_CATS.indexOf(name)) % CAT_PALETTE.length];
  const catShort = name => (name || 'П').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

  const STATUS_KEY = 'lawlib_reading_status_v1';
  const loadStatuses = () => { try { return JSON.parse(localStorage.getItem(STATUS_KEY) || '{}'); } catch (e) { return {}; } };
  const saveStatuses = map => { try { localStorage.setItem(STATUS_KEY, JSON.stringify(map)); } catch (e) {} };
  const readingStatusMap = loadStatuses();

  const getReaderPos = pageId => {
    try { return pageId ? JSON.parse(localStorage.getItem(`reader_pos_${pageId}`) || 'null') : null; } catch (e) { return null; }
  };
  const getBookStatus = b => {
    const key = b.pageId || String(b.id);
    if (readingStatusMap[key]) return readingStatusMap[key];
    return getReaderPos(b.pageId) ? 'reading' : 'unread';
  };
  const cycleBookStatus = b => {
    const key = b.pageId || String(b.id);
    const cur = getBookStatus(b);
    const next = cur === 'unread' ? 'reading' : cur === 'reading' ? 'done' : 'unread';
    if (next === 'unread') delete readingStatusMap[key];
    else readingStatusMap[key] = next;
    saveStatuses(readingStatusMap);
  };

  const TABS = [['rec', 'Препоръчани'], ['new', 'Последно добавени']];
  const PANEL_EMPTY = `Изберете ${itemNoun} от таблицата, за да видите детайлите тук.`;
  const PAGE_SIZES = [5, 8, 10, 15];
  const state = { tab: 'rec', q: '', cat: '', dir: 0, page: 1, size: 8, sel: null };

  const $ = id => document.getElementById(id);
  const fmt = r => `${String(r).replace('.', ',')}<span>/5</span>`;

  const cover = b => `<div class="cv" style="background:${b.bg};color:${b.fg};background-size:cover;"></div>`;
  const bookUrl = b => {
    const extra = CFG.fromParam ? `&from=${encodeURIComponent(CFG.fromParam)}` : '';
    return `book.html?pageId=${encodeURIComponent(b.pageId)}&id=${b.id}${extra}`;
  };
  const card = b => `<article class="bk" data-book="${b.id}" tabindex="0" role="link" aria-label="${b.t}"><a class="bk-link" href="${bookUrl(b)}">${cover(b)}<p class="bt">${b.t}</p><p class="ba">${b.a || ''}</p><p class="br">${fmt(b.r)}</p></a></article>`;

  const status = b => {
    const st = getBookStatus(b);
    const pos = getReaderPos(b.pageId);
    const posHint = pos ? `Глава ${pos.chIdx + 1}, тема ${pos.pgIdx + 1}` : 'Кликни за промяна';
    if (st === 'done') return `<button class="st take" data-cycle-status="${b.id}" title="Промени статус">Прочетена<small>Готово</small></button>`;
    if (st === 'reading') return `<button class="st ret" data-cycle-status="${b.id}" title="Промени статус">В процес<small>${posHint}</small></button>`;
    return `<button class="st ret" style="opacity:.75" data-cycle-status="${b.id}" title="Промени статус">Непрочетена<small>Кликни за статус</small></button>`;
  };

  const rowHTML = (b, i) => {
    const catName = b.category || 'Право';
    const color = catColor(catName);
    return `<div class="g row${b.id === state.sel ? ' sel' : ''}" data-row="${b.id}" tabindex="0" style="animation-delay:${i * 35}ms">
      <div class="ti">${cover(b)}<div><p>${b.t}</p><b>${b.a || ''}</b></div></div>
      <div class="rt">${fmt(b.r)}</div>
      <div class="cat"><span class="dot" style="background:${color}33;color:${color}">${catShort(catName)}</span>${catName}</div>
      <div>${status(b)}</div></div>`;
  };

  $('lib').innerHTML = `
    <div class="filters">
      <label class="search"><input id="q" placeholder="Търсене по заглавие или автор" autocomplete="off">${ICON.search}</label>
      <div class="sel"><select id="cat"><option value="">Всички категории</option>${LEGAL_CATS.map(c => `<option value="${c}">${c}</option>`).join('')}</select>${ICON.caret}</div>
    </div>
    <div class="tabs" id="tabs"></div>
    <div class="car" id="car"></div>
    <div class="ctl"><button class="ib" id="prev" aria-label="Предишни">${ICON.arrL}</button><div class="track"><i id="thumb"></i></div><button class="ib" id="next" aria-label="Следващи">${ICON.arrR}</button></div>
    <div class="tw"><div class="tbl">
      <div class="g th"><button data-sort>Заглавие ${ICON.sort}</button><span>Оценка</span><span>Категория</span><span>Статус</span></div>
      <div id="rows"></div>
    </div></div>
    <div class="pager" id="pager"></div>`;

  const matches = b => (!state.cat || b.category === state.cat) && (b.t + ' ' + (b.a || '')).toLowerCase().includes(state.q);
  const drawTabs = () => $('tabs').innerHTML = TABS.map(([k, t]) => `<button class="tab${state.tab === k ? ' on' : ''}" data-tab="${k}">${t}</button>`).join('');
  const thumb = () => {
    const c = $('car'), t = $('thumb'), w = c.scrollWidth || 1;
    t.style.width = Math.min(100, c.clientWidth / w * 100) + '%';
    t.style.left = c.scrollLeft / w * 100 + '%';
  };
  const drawCar = () => {
    const list = BOOKS.filter(matches);
    $('car').innerHTML = (state.tab === 'new' ? [...list].reverse() : list).map(card).join('') || `<p class="empty">Няма намерени ${itemPlural}</p>`;
    $('car').scrollTo({ left: 0 });
    thumb();
  };
  const pageList = (cur, total) => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const set = new Set([1, total, cur - 1, cur, cur + 1]);
    const nums = [...set].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
    return nums.flatMap((n, i) => i && n - nums[i - 1] > 1 ? ['…', n] : [n]);
  };
  const pagerHTML = (total, pages) => {
    const from = total ? (state.page - 1) * state.size + 1 : 0;
    const to = Math.min(total, state.page * state.size);
    return `<div class="per">Редове на страница <select id="size">${PAGE_SIZES.map(n => `<option${n === state.size ? ' selected' : ''}>${n}</option>`).join('')}</select><span>${from}–${to} от ${total}</span></div>
    <nav class="pages" aria-label="Pagination">
      <button class="pg" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''} aria-label="Previous page">${ICON.back}</button>
      ${pageList(state.page, pages).map(n => n === '…' ? '<span class="dots">…</span>' : `<button class="pg${n === state.page ? ' on' : ''}" data-page="${n}" ${n === state.page ? 'aria-current="page"' : ''}>${n}</button>`).join('')}
      <button class="pg" data-page="${state.page + 1}" ${state.page >= pages ? 'disabled' : ''} aria-label="Next page">${ICON.fwd}</button>
    </nav>`;
  };
  const drawRows = () => {
    const list = BOOKS.filter(matches).sort((a, b) => state.dir * a.t.localeCompare(b.t) || a.id - b.id);
    const pages = Math.max(1, Math.ceil(list.length / state.size));
    state.page = Math.min(Math.max(1, state.page), pages);
    const start = (state.page - 1) * state.size;
    $('rows').innerHTML = list.slice(start, start + state.size).map(rowHTML).join('') || `<p class="empty">Няма намерени ${itemPlural}</p>`;
    $('pager').innerHTML = pagerHTML(list.length, pages);
  };

  drawTabs();
  drawCar();
  drawRows();

  const kv = (k, v) => `<div class="kv"><span>${k}</span><span>${v}</span></div>`;
  const panelHTML = b => {
    const catName = b.category || 'Право';
    const color = catColor(catName);
    return `
      <div class="phead"><span>Детайли</span><button class="ib" data-close aria-label="Затвори">${ICON.x}</button></div>
      <div class="pcover">${cover(b)}</div>
      <h2 class="ptitle">${b.t}</h2><p class="pauthor">${b.a || ''}</p>
      <div class="pmeta"><span class="rt">${fmt(b.r)}</span><span class="cat"><span class="dot" style="background:${color}33;color:${color}">${catShort(catName)}</span>${catName}</span></div>
      <div class="pactions"><a class="read-btn" href="${bookUrl(b)}">Отвори за четене</a></div>
      <div class="sec"><div class="head">Статус</div>${status(b)}</div>
      <div class="sec"><div class="head">Описание</div><p class="pdesc">${b.desc || `Учебен материал по ${catName}.`}</p></div>
      <div class="sec"><div class="head">Информация</div>
        ${kv('Категория', catName)}${kv('Език', 'Български')}${kv('Page ID', b.pageId ? b.pageId.slice(0, 8) + '…' : '—')}</div>`;
  };

  const drawPanel = () => {
    if (CFG.rowAction !== 'panel') return;
    const b = BOOKS.find(x => x.id === state.sel);
    $('right').innerHTML = `<div class="rin">${b ? panelHTML(b) : `<div class="phead"><span>Детайли</span><button class="ib" data-close aria-label="Затвори">${ICON.x}</button></div><div class="pempty">${ICON.doc}<p>${PANEL_EMPTY}</p></div>`}</div>`;
  };
  drawPanel();

  const THEME_KEY = 'theme';
  const body = $('body');
  const setTheme = (t, save) => {
    if (typeof window.syncAppTheme === 'function') window.syncAppTheme(t, save);
    else {
      document.documentElement.dataset.theme = t;
      $('themeBtn').innerHTML = t === 'dark' ? ICON.sun : ICON.moon;
      if (save) try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    }
  };
  setTheme(document.documentElement.dataset.theme || 'dark');

  const wide = () => matchMedia('(min-width:1181px)').matches;
  const setPanel = open => wide() ? body.classList.toggle('no-r', !open) : body.classList.toggle('show-r', open);
  const find = id => BOOKS.find(b => b.id === +id);

  const handleRowActivate = id => {
    const b = find(id);
    if (!b) return;
    if (CFG.rowAction === 'open') {
      location.href = bookUrl(b);
      return;
    }
    state.sel = id;
    drawPanel();
    setPanel(true);
    document.querySelectorAll('.row').forEach(r => r.classList.toggle('sel', +r.dataset.row === id));
  };

  document.addEventListener('click', e => {
    const t = e.target, hit = s => t.closest(s);
    const act = hit('[data-act]')?.dataset.act;
    if (act === 'left') matchMedia('(max-width:760px)').matches ? body.classList.toggle('show-l') : body.classList.toggle('no-l');
    else if (body.classList.contains('show-l') && !hit('.left')) body.classList.remove('show-l');
    if (act === 'theme') setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
    if (act === 'right') wide() ? body.classList.toggle('no-r') : body.classList.toggle('show-r');
    if (hit('[data-close]')) setPanel(false);
    if (hit('.row') && !hit('button, a')) handleRowActivate(+hit('.row').dataset.row);
    if (hit('[data-tab]')) { state.tab = hit('[data-tab]').dataset.tab; drawTabs(); drawCar(); }
    if (hit('[data-sort]')) { state.dir = state.dir === 1 ? -1 : 1; state.page = 1; drawRows(); }
    if (hit('[data-page]') && !hit('[data-page]').disabled) { state.page = +hit('[data-page]').dataset.page; drawRows(); document.querySelector('.tw').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (hit('#prev')) $('car').scrollBy({ left: -$('car').clientWidth * .8, behavior: 'smooth' });
    if (hit('#next')) $('car').scrollBy({ left: $('car').clientWidth * .8, behavior: 'smooth' });
    if (hit('[data-cycle-status]')) {
      const b = find(hit('[data-cycle-status]').dataset.cycleStatus);
      if (b) { cycleBookStatus(b); drawRows(); drawPanel(); }
    }
  });

  $('pager').addEventListener('change', e => {
    if (e.target.id === 'size') {
      state.size = +e.target.value;
      state.page = 1;
      drawRows();
    }
  });

  $('rows').addEventListener('keydown', e => {
    const r = e.target.closest('.row');
    if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleRowActivate(+r.dataset.row);
    }
  });

  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      setPanel(false);
      body.classList.remove('show-l');
    }
  });

  $('car').addEventListener('scroll', thumb, { passive: true });
  addEventListener('resize', thumb);

  $('q').addEventListener('input', e => {
    state.q = e.target.value.trim().toLowerCase();
    state.page = 1;
    drawCar();
    drawRows();
  });

  $('cat').addEventListener('change', e => {
    state.cat = e.target.value;
    state.page = 1;
    drawCar();
    drawRows();
  });
})();
