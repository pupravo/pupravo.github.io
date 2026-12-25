// =============================================================================
// МОСТ МЕЖДУ КНИГИТЕ (.md) И НОРМАТИВНАТА УРЕДБА (lex-flex)
// Разпознава правни препратки в текста и зарежда съответните норми и практика
// директно от manifest.js и регистрите на lex-flex.
// =============================================================================
(function () {
  window.LAW_REGISTRY = window.LAW_REGISTRY || {};
  window.PRACTICE_REGISTRY = window.PRACTICE_REGISTRY || {};
  if (typeof window.registerLaw !== 'function') {
    window.registerLaw = function (id, payload) {
      window.LAW_REGISTRY[id] = payload;
    };
  }
  if (typeof window.registerPractice !== 'function') {
    window.registerPractice = function (id, payload) {
      window.PRACTICE_REGISTRY[id] = payload;
    };
  }

  const LEX_BASE = 'lex-flex/';
  const scriptPromises = {};

  function loadScriptOnce(relPath) {
    const src = LEX_BASE + relPath;
    if (scriptPromises[src]) return scriptPromises[src];
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(src);
      s.onerror = () => {
        delete scriptPromises[src];
        reject(new Error(`Неуспешно зареждане: ${src}`));
      };
      document.head.appendChild(s);
    });
    scriptPromises[src] = p;
    return p;
  }

  // Псевдоними на закони към техните ID-та в LEGAL_MANIFEST
  const EXTRA_ALIASES = [
    ['Конституцията на Република България', 'krb'],
    ['Конституцията на РБ', 'krb'],
    ['Конституцията', 'krb'],
    ['Закона за задълженията и договорите', 'zzd'],
    ['Закон за задълженията и договорите', 'zzd'],
    ['Гражданския процесуален кодекс', 'gpk'],
    ['Търговския закон', 'tz'],
    ['Семейния кодекс', 'sk'],
    ['Закона за собствеността', 'zs'],
    ['Кодекса на труда', 'kt'],
    ['Наказателния кодекс', 'nk'],
    ['Наказателно-процесуалния кодекс', 'npk'],
    ['Административнопроцесуалния кодекс', 'apk'],
    ['Закона за административните нарушения и наказания', 'zann'],
    ['Закона за съдебната власт', 'zsv'],
    ['Закона за българското гражданство', 'zbg'],
    ['Закона за гражданската регистрация', 'zgr'],
    ['Закона за политическите партии', 'zpp'],
    ['Закона за Министерството на вътрешните работи', 'zmvr']
  ];

  function buildAliasMap() {
    const map = new Map();
    const manifest = window.LEGAL_MANIFEST || { laws: [] };
    for (const law of manifest.laws || []) {
      if (law.abbr) map.set(law.abbr.toLowerCase(), law.id);
      if (law.name) map.set(law.name.toLowerCase(), law.id);
    }
    for (const [alias, id] of EXTRA_ALIASES) {
      map.set(alias.toLowerCase(), id);
    }
    return map;
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function buildCitationRegex(aliasMap) {
    const aliases = [...aliasMap.keys()].sort((a, b) => b.length - a.length).map(escapeRegex);
    if (!aliases.length) return null;
    const sub = '(?:[-–]\\d+[а-яА-Я]?|(?:,\\s*(?:ал\\.|т\\.|б\\.|изр\\.|предл\\.)\\s*[^,\\n.;:()]{1,35}))*';
    const head = `[Чч]л\\.\\s*\\d+[а-яА-Я]?${sub}`;
    const tail = `(?:(?:,\\s*|\\s+и\\s+)(?:[Чч]л\\.\\s*)?\\d+[а-яА-Я]?${sub})*`;
    return new RegExp(
      `(${head}${tail})\\s+(?:от\\s+)?(${aliases.join('|')})(?![\\p{L}\\d])`,
      'giu'
    );
  }

  function buildStandaloneArtRegex() {
    const sub = '(?:[-–]\\d+[а-яА-Я]?|(?:,\\s*(?:ал\\.|т\\.|б\\.|изр\\.|предл\\.)\\s*[^,\\n.;:()]{1,35}))*';
    return new RegExp(`([Чч]л\\.\\s*\\d+[а-яА-Я]?${sub})(?![\\p{L}\\d])`, 'giu');
  }

  function buildLawMentionRegex(aliasMap) {
    const aliases = [...aliasMap.keys()].sort((a, b) => b.length - a.length).map(escapeRegex);
    if (!aliases.length) return null;
    return new RegExp(`(?<![\\p{L}\\d])(${aliases.join('|')})(?![\\p{L}\\d])`, 'giu');
  }

  function extractParaNum(text) {
    const m = text.match(/ал\.\s*(\d+)/i);
    return m ? m[1] : '';
  }

  function makeRefButton(label, lawId, artNum, paraNum, lawMeta) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'law-ref-link';
    btn.dataset.lawRef = lawId;
    btn.dataset.artRef = artNum;
    if (paraNum) btn.dataset.paraRef = paraNum;
    btn.title = `Отвори ${lawMeta ? lawMeta.abbr : lawId.toUpperCase()}, чл. ${artNum} в страничната лента`;
    btn.textContent = label;
    return btn;
  }

  // Разделя сложни цитирания (напр. "чл. 36, ал. 2 и чл. 42 ЗЗД" или "чл. 60, 61 ЗЗД") на отделни бутони
  function appendCompoundRef(frag, expr, lawSuffix, lawId, lawMeta) {
    const sepRe = /(,\s*|\s+и\s+)(?=(?:[Чч]л\.\s*)?\d+[а-яА-Я]?)/g;
    const parts = [];
    let prev = 0;
    let m;
    while ((m = sepRe.exec(expr)) !== null) {
      const before = expr.slice(prev, m.index);
      const after = expr.slice(m.index + m[0].length);
      const isParaList = /ал\.\s*\d+$/i.test(before.trim()) && !/^[Чч]л\./.test(after);
      if (!isParaList) {
        parts.push({ text: before, sep: m[0] });
        prev = m.index + m[0].length;
      }
    }
    parts.push({ text: expr.slice(prev), sep: '' });

    let count = 0;
    parts.forEach((p, idx) => {
      const artMatch = p.text.match(/^(?:[Чч]л\.\s*)?(\d+[а-яА-Я]?)/);
      const label = idx === parts.length - 1 ? p.text + lawSuffix : p.text;
      if (artMatch) {
        frag.appendChild(makeRefButton(label, lawId, artMatch[1], extractParaNum(p.text), lawMeta));
        count++;
      } else {
        frag.appendChild(document.createTextNode(label));
      }
      if (p.sep) frag.appendChild(document.createTextNode(p.sep));
    });
    return count;
  }

  function linkifyLawReferences(containerEl) {
    if (!containerEl) return 0;
    const aliasMap = buildAliasMap();
    const regex = buildCitationRegex(aliasMap);
    const standaloneRegex = buildStandaloneArtRegex();
    const lawMentionRegex = buildLawMentionRegex(aliasMap);
    if (!regex) return 0;

    const walker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_SKIP;
        const p = node.parentElement;
        if (!p || p.closest('a, code, pre, button')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) textNodes.push(n);

    let count = 0;
    let currentBlock = null;
    let blockLawId = null;

    for (const node of textNodes) {
      const block = node.parentElement.closest('p, li, blockquote, td') || node.parentElement;
      if (block !== currentBlock) {
        currentBlock = block;
        blockLawId = null;
      }

      const text = node.nodeValue;
      // Проверка дали в блока се споменава закон (за контекстуални препратки)
      if (lawMentionRegex) {
        lawMentionRegex.lastIndex = 0;
        let lm;
        while ((lm = lawMentionRegex.exec(text)) !== null) {
          const foundId = aliasMap.get(lm[1].toLowerCase());
          if (foundId) blockLawId = foundId;
        }
      }

      if (!/[Чч]л\./.test(text)) continue;

      // 1) Първо намираме всички изрични препратки (с име на закон)
      const explicitMatches = [];
      regex.lastIndex = 0;
      let match;
      while ((match = regex.exec(text)) !== null) {
        const lawId = aliasMap.get(match[2].toLowerCase());
        if (!lawId) continue;
        blockLawId = lawId;
        explicitMatches.push({
          start: match.index,
          end: regex.lastIndex,
          expr: match[1],
          suffix: match[0].slice(match[1].length),
          lawId
        });
      }

      // 2) След това намираме самостоятелни "чл. X..." извън изричните, ако имаме контекстен закон в блока
      const allOps = explicitMatches.map(em => ({ type: 'explicit', ...em }));
      if (blockLawId) {
        standaloneRegex.lastIndex = 0;
        let sm;
        while ((sm = standaloneRegex.exec(text)) !== null) {
          const s = sm.index;
          const e = standaloneRegex.lastIndex;
          const overlaps = explicitMatches.some(em => s < em.end && e > em.start);
          if (!overlaps) {
            const artMatch = sm[1].match(/(\d+[а-яА-Я]?)/);
            if (artMatch) {
              allOps.push({ type: 'standalone', start: s, end: e, text: sm[1], artNum: artMatch[1], lawId: blockLawId });
            }
          }
        }
      }

      if (!allOps.length) continue;
      allOps.sort((a, b) => a.start - b.start);

      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      for (const op of allOps) {
        if (op.start > lastIdx) frag.appendChild(document.createTextNode(text.slice(lastIdx, op.start)));
        const lawMeta = (window.LEGAL_MANIFEST?.laws || []).find(l => l.id === op.lawId);
        if (op.type === 'explicit') {
          count += appendCompoundRef(frag, op.expr, op.suffix, op.lawId, lawMeta);
        } else {
          frag.appendChild(makeRefButton(op.text, op.lawId, op.artNum, extractParaNum(op.text), lawMeta));
          count++;
        }
        lastIdx = op.end;
      }
      if (lastIdx < text.length) frag.appendChild(document.createTextNode(text.slice(lastIdx)));
      node.parentNode.replaceChild(frag, node);
    }
    return count;
  }

  async function ensureLawLoaded(lawId) {
    const manifest = window.LEGAL_MANIFEST || { laws: [], practice: [] };
    const law = (manifest.laws || []).find(l => l.id === lawId);
    if (!law) throw new Error(`Непознат закон: ${lawId}`);

    const tasks = [];
    if (!window.LAW_REGISTRY[lawId] && law.file) {
      tasks.push(loadScriptOnce(law.file));
    }
    for (const pr of manifest.practice || []) {
      if (pr.lawId === lawId && !window.PRACTICE_REGISTRY[pr.id] && pr.file) {
        tasks.push(loadScriptOnce(pr.file));
      }
    }
    await Promise.all(tasks);
    return law;
  }

  function findArticleInLaw(lawId, artNum) {
    const reg = window.LAW_REGISTRY[lawId];
    if (!reg || !Array.isArray(reg.chapters)) return null;

    const normTarget = String(artNum).trim().toLowerCase();
    const flat = [];
    for (const ch of reg.chapters) {
      for (const art of ch.articles || []) {
        flat.push({ chapterTitle: ch.chapterTitle, art });
      }
    }

    const idx = flat.findIndex(x => {
      const idNorm = String(x.art.id || '').replace(/^art-/i, '').toLowerCase();
      const numNorm = String(x.art.number || '').replace(/^чл\.\s*/i, '').replace(/\.$/, '').trim().toLowerCase();
      return idNorm === normTarget || numNorm === normTarget;
    });

    if (idx < 0) return null;
    return {
      ...flat[idx],
      prevArt: idx > 0 ? flat[idx - 1].art : null,
      nextArt: idx < flat.length - 1 ? flat[idx + 1].art : null
    };
  }

  function findDecisionsForArticle(lawId, articleId) {
    const manifest = window.LEGAL_MANIFEST || { practice: [] };
    const out = [];
    for (const pr of manifest.practice || []) {
      if (pr.lawId !== lawId) continue;
      const reg = window.PRACTICE_REGISTRY[pr.id];
      if (!reg || !Array.isArray(reg.articles)) continue;
      const found = reg.articles.find(a => a.articleId === articleId);
      if (found && Array.isArray(found.decisions)) {
        for (const d of found.decisions) {
          out.push({ ...d, court: d.court || pr.court || '' });
        }
      }
    }
    return out;
  }

  window.LAW_BRIDGE = {
    linkifyLawReferences,
    ensureLawLoaded,
    findArticleInLaw,
    findDecisionsForArticle
  };
})();
