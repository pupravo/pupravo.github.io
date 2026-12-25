// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const encodeRelPath = rel => rel.split('/').map(encodeURIComponent).join('/');

const ICON = {
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  arrL: '<svg viewBox="0 0 24 24"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
  arrR: '<svg viewBox="0 0 24 24"><path d="M4 12h16M14 6l6 6-6 6"/></svg>'
};

// ---------- theme & sidebars ----------
const THEME_KEY = 'theme';
const body = $('body');
const setTheme = (t, save) => {
  document.documentElement.dataset.theme = t;
  $('themeBtn').innerHTML = t === 'dark' ? ICON.sun : ICON.moon;
  $('themeBtn').setAttribute('aria-label', t === 'dark' ? 'Светла тема' : 'Тъмна тема');
  if (save) try { localStorage.setItem(THEME_KEY, t); } catch (e) { }
};
setTheme(document.documentElement.dataset.theme || 'dark');

const wide = () => matchMedia('(min-width:1181px)').matches;
const mobile = () => matchMedia('(max-width:760px)').matches;

document.addEventListener('click', e => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'left') mobile() ? body.classList.toggle('show-l') : body.classList.toggle('no-l');
  if (act === 'right') wide() ? body.classList.toggle('no-r') : body.classList.toggle('show-r');
  if (act === 'theme') setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
});

// ---------- markdown parser ----------
function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const headings = [];
  let i = 0;

  const inline = txt => {
    let s = esc(txt);
    const codeSpans = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => {
      codeSpans.push(`<code>${c}</code>`);
      return `\x00CODE${codeSpans.length - 1}\x00`;
    });
    s = s.replace(/\[([^\]]*(?:\[[^\]]*\][^\]]*)*)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    s = s.replace(/\x00CODE(\d+)\x00/g, (_, idx) => codeSpans[+idx]);
    return s;
  };

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (/^```/.test(line)) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) {
        buf.push(esc(lines[i]));
        i++;
      }
      i++;
      out.push(`<pre><code>${buf.join('\n')}</code></pre>`);
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line)) {
      out.push('<hr>');
      i++;
      continue;
    }

    // Headings
    const hm = line.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const level = hm[1].length;
      const raw = hm[2].trim();
      const hid = `h-${headings.length}`;
      if (level >= 2 && level <= 3) headings.push({ id: hid, level, text: raw });
      out.push(`<h${level} id="${hid}">${inline(raw)}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(inline(lines[i].replace(/^>\s?/, '')));
        i++;
      }
      out.push(`<blockquote><p>${buf.join('<br>')}</p></blockquote>`);
      continue;
    }

    // Table
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const splitRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => inline(c.trim()));
      const ths = splitRow(line).map(c => `<th>${c}</th>`).join('');
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(`<tr>${splitRow(lines[i]).map(c => `<td>${c}</td>`).join('')}</tr>`);
        i++;
      }
      out.push(`<table><thead><tr>${ths}</tr></thead><tbody>${rows.join('')}</tbody></table>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*[-*+]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph
    const p = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|>|\s*[-*+]\s+|\s*\d+\.\s+|(\*{3,}|-{3,}|_{3,})\s*$)/.test(lines[i])
    ) {
      p.push(inline(lines[i].trim()));
      i++;
    }
    out.push(`<p>${p.join(' ')}</p>`);
  }

  return { html: out.join('\n'), headings };
}

// ---------- reader state & logic ----------
const params = new URLSearchParams(location.search);
const pageId = params.get('pageId') || '';
const bookIdParam = params.get('id');
const fromIndex = params.get('from') === 'index';

$('backLink').href = fromIndex ? 'index.html' : 'books.html';

const book = (typeof BOOKS !== 'undefined')
  ? (BOOKS.find(b => b.pageId === pageId) || BOOKS.find(b => String(b.id) === String(bookIdParam)))
  : null;

const readerState = {
  pageId: pageId || book?.pageId || '',
  meta: null,
  flat: [],       // [{ chIdx, pgIdx, folder, page }]
  activeFlatIdx: 0,
  openChapters: new Set([0]),
  filter: '',
  lastHeadings: []
};

function renderBookHeader() {
  const title = book?.t || 'Книга';
  const author = book?.a || '';
  const bg = book?.bg || '#1d3557';
  const fg = book?.fg || '#ececea';
  const stats = readerState.meta
    ? `${readerState.meta.folderCount ?? readerState.meta.folders.length} глави · ${readerState.meta.pageCount ?? readerState.flat.length} теми`
    : '';

  document.title = `${title} — Правна библиотека`;
  $('topbarTitle').textContent = title;
}

function renderToc() {
  const folders = readerState.meta?.folders || [];
  const q = readerState.filter.trim().toLowerCase();
  const activeItem = readerState.flat[readerState.activeFlatIdx];

  const html = folders.map((f, chIdx) => {
    const pages = f.pages || [];
    const chMatches = !q || f.folder.toLowerCase().includes(q);
    const matchingPages = q
      ? pages.filter(p => chMatches || (p.title || '').toLowerCase().includes(q) || (p.number || '').toLowerCase().includes(q))
      : pages;

    if (q && matchingPages.length === 0) return '';

    const isActiveCh = activeItem && activeItem.chIdx === chIdx;
    const isOpen = q ? true : readerState.openChapters.has(chIdx);

    const pagesHtml = matchingPages.map(p => {
      const pgIdx = pages.indexOf(p);
      const flatIdx = readerState.flat.findIndex(x => x.chIdx === chIdx && x.pgIdx === pgIdx);
      const isAct = flatIdx === readerState.activeFlatIdx;
      return `<button class="toc-pg${isAct ? ' active' : ''}" data-flat="${flatIdx}">
        <span class="toc-pg-num">${esc(p.number || '')}</span>
        <span>${esc(p.title || p.file)}</span>
      </button>`;
    }).join('');

    return `<div class="toc-ch${isOpen ? ' open' : ''}${isActiveCh ? ' active' : ''}">
      <button class="toc-ch-btn" data-toggle-ch="${chIdx}">
        ${ICON.chev}
        <span>${esc(f.folder)}</span>
        <span class="toc-ch-count">${pages.length}</span>
      </button>
      <div class="toc-pages">${pagesHtml}</div>
    </div>`;
  }).join('');

  $('tocTree').innerHTML = html || '<p style="padding:12px;color:var(--dim);font-size:13px;">Няма намерени глави или теми.</p>';
}

function renderOutline(headings) {
  readerState.lastHeadings = headings || [];
  const infoHtml = book ? `
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid var(--line);">
      <div class="outline-title">За книгата</div>
      <div class="kv"><span>Автор</span><span>${esc(book.a || '—')}</span></div>
      ${book.category ? `<div class="kv"><span>Категория</span><span>${esc(book.category)}</span></div>` : ''}
      ${readerState.meta?.words ? `<div class="kv"><span>Думи</span><span>${readerState.meta.words.toLocaleString('bg-BG')}</span></div>` : ''}
    </div>` : '';

  const listHtml = headings.length
    ? headings.map(h => `<a class="outline-item lvl-${h.level}" href="#${h.id}">${esc(h.text)}</a>`).join('')
    : '<p style="color:var(--faint);font-size:13px;">Няма подзаглавия в тази тема.</p>';

  $('outlinePanel').innerHTML = `
    <div class="outline-title">В тази тема</div>
    <nav class="outline-list">${listHtml}</nav>
    ${infoHtml}`;
}

function updateProgressAndTopNav() {
  const total = readerState.flat.length;
  const idx = readerState.activeFlatIdx;
  $('topPrev').disabled = idx <= 0;
  $('topNext').disabled = idx >= total - 1;
  $('topPos').textContent = total ? `${idx + 1} / ${total}` : '';
  $('progressBar').style.width = total ? `${((idx + 1) / total) * 100}%` : '0%';
}

function syncUrlAndStorage(chIdx, pgIdx) {
  const url = new URL(location.href);
  url.searchParams.set('pageId', readerState.pageId);
  url.searchParams.set('ch', String(chIdx + 1));
  url.searchParams.set('p', String(pgIdx + 1));
  history.replaceState(null, '', url.toString());
  try {
    localStorage.setItem(`reader_pos_${readerState.pageId}`, JSON.stringify({ chIdx, pgIdx }));
  } catch (e) { }
}

async function openFlatIndex(flatIdx) {
  const item = readerState.flat[flatIdx];
  if (!item) return;

  readerState.activeFlatIdx = flatIdx;
  readerState.openChapters.add(item.chIdx);
  syncUrlAndStorage(item.chIdx, item.pgIdx);
  updateProgressAndTopNav();
  renderToc();

  const folders = readerState.meta.folders;
  const prevItem = readerState.flat[flatIdx - 1] || null;
  const nextItem = readerState.flat[flatIdx + 1] || null;

  // Chapter-level previous / next
  const prevChFirstIdx = item.chIdx > 0
    ? readerState.flat.findIndex(x => x.chIdx === item.chIdx - 1)
    : -1;
  const nextChFirstIdx = item.chIdx < folders.length - 1
    ? readerState.flat.findIndex(x => x.chIdx === item.chIdx + 1)
    : -1;

  $('readerArticle').innerHTML = '<div class="reader-loading">Зареждане на темата…</div>';

  try {
    const bundleText = window.CONTENT_REGISTRY?.[readerState.pageId]?.files?.[item.page.file];
    let mdText = bundleText;
    if (typeof mdText !== 'string') {
      const res = await fetch(`content/${encodeURIComponent(readerState.pageId)}/${encodeRelPath(item.page.file)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      mdText = await res.text();
    }
    const { html, headings } = renderMarkdown(mdText);

    const words = mdText.trim().split(/\s+/).length;
    const mins = Math.max(1, Math.round(words / 200));

    $('readerArticle').innerHTML = `
      <div class="reader-crumb">
        <span class="reader-crumb-badge">Глава ${item.chIdx + 1} от ${folders.length}</span>
        <span>${esc(item.folder.folder)}</span>
      </div>
      <div class="reader-meta-bar">
        ${item.page.number ? `<span>Тема ${esc(item.page.number)}</span>` : ''}
        <span>~${mins} мин четене (${words.toLocaleString('bg-BG')} думи)</span>
      </div>
      <div class="md-body">${html}</div>

      <div class="reader-pager">
        <button class="pager-card prev" ${prevItem ? `data-flat="${flatIdx - 1}"` : 'disabled'}>
          <span class="pager-dir">${ICON.arrL} Предишна тема</span>
          <span class="pager-title">${prevItem ? esc(prevItem.page.title) : 'Начало на книгата'}</span>
          ${prevItem ? `<span class="pager-sub">${esc(prevItem.folder.folder)}</span>` : ''}
        </button>
        <button class="pager-card next" ${nextItem ? `data-flat="${flatIdx + 1}"` : 'disabled'}>
          <span class="pager-dir">Следваща тема ${ICON.arrR}</span>
          <span class="pager-title">${nextItem ? esc(nextItem.page.title) : 'Край на книгата'}</span>
          ${nextItem ? `<span class="pager-sub">${esc(nextItem.folder.folder)}</span>` : ''}
        </button>
      </div>

      <div class="reader-chapter-nav">
        <button class="ch-jump-btn" ${prevChFirstIdx >= 0 ? `data-flat="${prevChFirstIdx}"` : 'disabled'}>← Предишна глава</button>
        <button class="ch-jump-btn" ${nextChFirstIdx >= 0 ? `data-flat="${nextChFirstIdx}"` : 'disabled'}>Следваща глава →</button>
      </div>
    `;

    renderOutline(headings);
    if (window.LAW_BRIDGE) {
      const mdEl = $('readerArticle').querySelector('.md-body');
      window.LAW_BRIDGE.linkifyLawReferences(mdEl);
    }
    $('readerScroll').scrollTo({ top: 0, behavior: 'auto' });

    if (mobile()) body.classList.remove('show-l');
  } catch (err) {
    $('readerArticle').innerHTML = `
      <div class="reader-empty">
        <h2>Грешка при зареждане на темата</h2>
        <p>Файлът <code>${esc(item.page.file)}</code> не можа да бъде зареден (${esc(err.message)}).</p>
        <a class="read-btn" style="display:inline-flex;width:auto;" href="${$('backLink').href}">Обратно към библиотеката</a>
      </div>`;
  }
}

function showMissingContent(reason) {
  renderBookHeader();
  $('tocTree').innerHTML = '';
  $('outlinePanel').innerHTML = '';
  updateProgressAndTopNav();
  const sampleId = '3acae491-ed54-8084-b9dc-fcd9e041e2f0';
  const sampleBtn = readerState.pageId !== sampleId
    ? `<a class="ch-jump-btn" style="text-decoration:none;display:inline-flex;align-items:center;" href="book.html?pageId=${sampleId}">Отвори наличната книга (Гражданско право)</a>`
    : '';
  $('readerArticle').innerHTML = `
    <div class="reader-empty">
      <h2>Съдържанието не е налично</h2>
      <p>${esc(reason)}</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <a class="read-btn" style="display:inline-flex;width:auto;" href="${$('backLink').href}">Обратно към библиотеката</a>
        ${sampleBtn}
      </div>
    </div>`;
}

function loadBookBundle(pid) {
  if (window.CONTENT_REGISTRY?.[pid]) return Promise.resolve(window.CONTENT_REGISTRY[pid]);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `content/${encodeURIComponent(pid)}/bundle.js`;
    s.async = true;
    s.onload = () => window.CONTENT_REGISTRY?.[pid] ? resolve(window.CONTENT_REGISTRY[pid]) : reject(new Error('Празен bundle'));
    s.onerror = () => reject(new Error('Няма bundle.js'));
    document.head.appendChild(s);
  });
}

async function init() {
  window.CONTENT_REGISTRY = window.CONTENT_REGISTRY || {};
  if (typeof window.registerBookContent !== 'function') {
    window.registerBookContent = (id, payload) => { window.CONTENT_REGISTRY[id] = payload; };
  }

  if (!readerState.pageId) {
    showMissingContent('Не е избрана книга (липсва pageId).');
    return;
  }

  renderBookHeader();

  try {
    let meta = window.CONTENT_REGISTRY[readerState.pageId]?.meta || null;
    if (!meta) {
      try {
        const res = await fetch(`content/${encodeURIComponent(readerState.pageId)}/meta.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        meta = await res.json();
      } catch (fetchErr) {
        const bundle = await loadBookBundle(readerState.pageId);
        meta = bundle.meta;
      }
    }
    readerState.meta = meta;

    const flat = [];
    (meta.folders || []).forEach((folder, chIdx) => {
      (folder.pages || []).forEach((page, pgIdx) => {
        flat.push({ chIdx, pgIdx, folder, page });
      });
    });
    readerState.flat = flat;

    if (!flat.length) {
      showMissingContent('В meta.json няма описани глави или теми за тази книга.');
      return;
    }

    renderBookHeader();

    // Determine starting chapter & page
    let startIdx = 0;
    const urlCh = parseInt(params.get('ch'), 10);
    const urlPg = parseInt(params.get('p'), 10);
    if (!Number.isNaN(urlCh) && urlCh >= 1) {
      const targetCh = urlCh - 1;
      const targetPg = !Number.isNaN(urlPg) && urlPg >= 1 ? urlPg - 1 : 0;
      const found = flat.findIndex(x => x.chIdx === targetCh && x.pgIdx === targetPg);
      if (found >= 0) startIdx = found;
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem(`reader_pos_${readerState.pageId}`) || 'null');
        if (saved) {
          const found = flat.findIndex(x => x.chIdx === saved.chIdx && x.pgIdx === saved.pgIdx);
          if (found >= 0) startIdx = found;
        }
      } catch (e) { }
    }

    await openFlatIndex(startIdx);
  } catch (err) {
    const hint = location.protocol === 'file:'
      ? 'Отворете приложението през локален уеб сървър (HTTP), за да могат да се зареждат meta.json и markdown файловете.'
      : `За тази книга (pageId: ${readerState.pageId}) все още няма добавено съдържание в папка content/.`;
    showMissingContent(hint);
  }
}

// ---------- event listeners ----------
$('tocTree').addEventListener('click', e => {
  const chBtn = e.target.closest('[data-toggle-ch]');
  if (chBtn) {
    const chIdx = +chBtn.dataset.toggleCh;
    if (readerState.openChapters.has(chIdx)) readerState.openChapters.delete(chIdx);
    else readerState.openChapters.add(chIdx);
    renderToc();
    return;
  }
  const pgBtn = e.target.closest('[data-flat]');
  if (pgBtn) openFlatIndex(+pgBtn.dataset.flat);
});

$('readerArticle').addEventListener('click', e => {
  const btn = e.target.closest('[data-flat]');
  if (btn && !btn.disabled) openFlatIndex(+btn.dataset.flat);
});

$('topPrev').addEventListener('click', () => {
  if (readerState.activeFlatIdx > 0) openFlatIndex(readerState.activeFlatIdx - 1);
});

$('topNext').addEventListener('click', () => {
  if (readerState.activeFlatIdx < readerState.flat.length - 1) openFlatIndex(readerState.activeFlatIdx + 1);
});

$('tocFilter').addEventListener('input', e => {
  readerState.filter = e.target.value;
  renderToc();
});

$('outlinePanel').addEventListener('click', e => {
  const a = e.target.closest('a[href^="#h-"]');
  if (a) {
    e.preventDefault();
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (mobile() || !wide()) body.classList.remove('show-r');
  }
});

function openLawDrawer() {
  $('lawDrawerBackdrop').classList.add('open');
  $('lawDrawer').classList.add('open');
  $('lawDrawer').setAttribute('aria-hidden', 'false');
}

function closeLawDrawer() {
  $('lawDrawerBackdrop').classList.remove('open');
  $('lawDrawer').classList.remove('open');
  $('lawDrawer').setAttribute('aria-hidden', 'true');
}

$('lawDrawerBackdrop').addEventListener('click', closeLawDrawer);

$('lawDrawer').addEventListener('click', e => {
  if (e.target.closest('[data-close-law]')) {
    closeLawDrawer();
    return;
  }
  const navArtBtn = e.target.closest('[data-law-nav]');
  if (navArtBtn) {
    openLawRefInSidebar(navArtBtn.dataset.lawNav, navArtBtn.dataset.artNav, '');
  }
});

async function openLawRefInSidebar(lawId, artNum, paraNum) {
  if (!window.LAW_BRIDGE) return;
  const drawer = $('lawDrawer');
  const drawerHead = title => `
    <div class="law-sb-head">
      <span class="law-sb-title">${esc(title)}</span>
      <button class="ib" data-close-law aria-label="Затвори">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>`;

  openLawDrawer();
  drawer.innerHTML = `${drawerHead('Нормативна уредба')}<div class="law-drawer-body"><div class="law-sb-loading">Зареждане на правна норма…</div></div>`;

  try {
    const law = await window.LAW_BRIDGE.ensureLawLoaded(lawId);
    const found = window.LAW_BRIDGE.findArticleInLaw(lawId, artNum);

    if (!found) {
      drawer.innerHTML = `
        ${drawerHead(`${law.abbr} — Чл. ${artNum}`)}
        <div class="law-drawer-body">
          <div class="law-sb-card">
            <div class="law-sb-badge">${esc(law.abbr)}</div>
            <h3 class="law-sb-art">Чл. ${esc(artNum)}</h3>
            <p class="law-sb-err">Член ${esc(artNum)} не е намерен в ${esc(law.name)}.</p>
            <a class="read-btn" href="laws.html#law=${encodeURIComponent(lawId)}" style="margin-top:12px;">Отвори ${esc(law.abbr)}</a>
          </div>
        </div>`;
      return;
    }

    const { chapterTitle, art, prevArt, nextArt } = found;
    const decisions = window.LAW_BRIDGE.findDecisionsForArticle(lawId, art.id);
    const cleanArtId = String(art.id || '').replace(/^art-/i, '') || artNum;

    const parasHtml = (art.paragraphs || []).map(p => {
      const isHl = paraNum && String(p.num) === String(paraNum);
      const numLabel = p.num !== null && p.num !== undefined ? `<span class="law-para-num">(${esc(p.num)})</span> ` : '';
      return `<p class="law-para${isHl ? ' hl' : ''}">${numLabel}${esc(p.text)}</p>`;
    }).join('');

    const decHtml = decisions.length ? `
      <div class="law-sb-practice">
        <div class="outline-title">Практика (${decisions.length})</div>
        ${decisions.map(d => `
          <div class="law-practice-item">
            <div class="law-practice-title">${esc(d.court ? `${d.court}: ` : '')}${esc(d.decision || d.title || 'Решение')}</div>
            ${d.summary ? `<p class="law-practice-sum">${esc(d.summary)}</p>` : ''}
          </div>`).join('')}
      </div>` : '';

    const prevNum = prevArt ? String(prevArt.id || '').replace(/^art-/i, '') : '';
    const nextNum = nextArt ? String(nextArt.id || '').replace(/^art-/i, '') : '';

    drawer.innerHTML = `
      ${drawerHead(`${law.abbr} — ${art.number || `Чл. ${artNum}.`}`)}
      <div class="law-drawer-body">
        <div class="law-sb-card">
          <div class="law-sb-law">
            <span class="law-sb-badge">${esc(law.abbr)}</span>
            <span class="law-sb-lawname">${esc(law.name)}</span>
          </div>
          ${chapterTitle ? `<div class="law-sb-chapter">${esc(chapterTitle)}</div>` : ''}
          <h3 class="law-sb-art">${esc(art.number || `Чл. ${artNum}.`)}</h3>
          <div class="law-sb-paras">${parasHtml}</div>

          <div class="law-sb-nav">
            <button class="ch-jump-btn" ${prevArt ? `data-law-nav="${esc(lawId)}" data-art-nav="${esc(prevNum)}"` : 'disabled'}>‹ ${prevArt ? esc(prevArt.number) : 'Начало'}</button>
            <button class="ch-jump-btn" ${nextArt ? `data-law-nav="${esc(lawId)}" data-art-nav="${esc(nextNum)}"` : 'disabled'}>${nextArt ? esc(nextArt.number) : 'Край'} ›</button>
          </div>

          <a class="read-btn" href="laws.html#law=${encodeURIComponent(lawId)}&art=${encodeURIComponent(cleanArtId)}" style="margin-top:12px;">
            Отвори в Нормативна уредба →
          </a>
        </div>
        ${decHtml}
      </div>`;
  } catch (err) {
    drawer.innerHTML = `
      ${drawerHead('Нормативна уредба')}
      <div class="law-drawer-body">
        <div class="law-sb-card">
          <p class="law-sb-err">${esc(err.message)}</p>
        </div>
      </div>`;
  }
}

$('readerArticle').addEventListener('click', e => {
  const refBtn = e.target.closest('.law-ref-link');
  if (refBtn) {
    openLawRefInSidebar(refBtn.dataset.lawRef, refBtn.dataset.artRef, refBtn.dataset.paraRef || '');
  }
});

addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('lawDrawer').classList.contains('open')) {
    closeLawDrawer();
    return;
  }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'ArrowLeft' && readerState.activeFlatIdx > 0) {
    openFlatIndex(readerState.activeFlatIdx - 1);
  } else if (e.key === 'ArrowRight' && readerState.activeFlatIdx < readerState.flat.length - 1) {
    openFlatIndex(readerState.activeFlatIdx + 1);
  }
});

init();
