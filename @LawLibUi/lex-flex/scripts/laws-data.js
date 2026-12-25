function getAllLaws() {
  return BUILTIN_LAWS;
}

function getLawById(lawId) {
  return getAllLaws().find(l => l.id === lawId) || BUILTIN_LAWS[0];
}

function getCategoryMeta(catId) {
  return LAW_CATEGORIES.find(c => c.id === catId) || LAW_CATEGORIES[0];
}

function getActiveLaw() {
  const found = getAllLaws().find(l => l.id === state.activeLawId);
  if (!found) {
    state.activeLawId = BUILTIN_LAWS[0].id;
    localStorage.setItem(KEYS.ACTIVE_LAW, state.activeLawId);
    return BUILTIN_LAWS[0];
  }
  return found;
}

function getChaptersForLaw(lawId) {
  const entry = window.LAW_REGISTRY && window.LAW_REGISTRY[lawId];
  return entry && Array.isArray(entry.chapters) ? entry.chapters : [];
}

function getActiveChapters() {
  return getChaptersForLaw(getActiveLaw().id);
}

// Обединява практиката от всички съдилища (КС, ВКС, ВАС...), закачени към даден закон
function getDecisionsForLaw(lawId) {
  const entries = getPracticeEntriesForLaw(lawId);
  if (entries.length === 0) return emptyDecisionsJson(getLawById(lawId).abbr);

  const mergedByArticle = new Map();
  const courts = [];

  entries.forEach(prMeta => {
    const reg = window.PRACTICE_REGISTRY && window.PRACTICE_REGISTRY[prMeta.id];
    if (!reg || !Array.isArray(reg.articles)) return;
    const court = (reg.meta && reg.meta.court) || prMeta.court || "";
    if (court && !courts.includes(court)) courts.push(court);

    reg.articles.forEach(artObj => {
      if (!mergedByArticle.has(artObj.articleId)) {
        mergedByArticle.set(artObj.articleId, {
          articleId: artObj.articleId,
          article: artObj.article,
          decisions: []
        });
      }
      const bucket = mergedByArticle.get(artObj.articleId);
      (artObj.decisions || []).forEach(d => {
        bucket.decisions.push({
          ...d,
          court: d.court || court,
          practiceId: prMeta.id,
          practiceTitle: (reg.meta && reg.meta.title) || prMeta.title
        });
      });
    });
  });

  return {
    metadata: {
      title: courts.length > 0 ? `Съдебна практика (${courts.join(", ")})` : "Съдебна практика",
      courts
    },
    articles: [...mergedByArticle.values()]
  };
}

function getActiveDecisions() {
  return getDecisionsForLaw(getActiveLaw().id);
}

function hasPracticeForLaw(lawId) {
  return getPracticeEntriesForLaw(lawId).length > 0;
}

function getCourtsForLaw(lawId) {
  const courts = [];
  getPracticeEntriesForLaw(lawId).forEach(pr => {
    if (pr.court && !courts.includes(pr.court)) courts.push(pr.court);
  });
  return courts;
}

function countArticlesInLaw(lawId) {
  if (isLawInMemory(lawId)) {
    return getChaptersForLaw(lawId).reduce((acc, ch) => acc + (ch.articles ? ch.articles.length : 0), 0);
  }
  const law = getLawById(lawId);
  return law.articleCount || 0;
}

function countDecisionsInLaw(lawId) {
  return getPracticeEntriesForLaw(lawId).reduce((sum, pr) => {
    const reg = window.PRACTICE_REGISTRY && window.PRACTICE_REGISTRY[pr.id];
    if (reg && Array.isArray(reg.articles)) {
      return sum + reg.articles.reduce((a, art) => a + (art.decisions ? art.decisions.length : 0), 0);
    }
    return sum + (pr.decisionCount || 0);
  }, 0);
}

// Бележки за конкретен закон (съвместими със стария krb_pro_notes_v1)
function getNotesMapForLaw(lawId) {
  if (lawId === "krb") return state.notes || {};
  return state.notesByLaw[lawId] || {};
}

function getNoteForArticle(articleId, lawId = getActiveLaw().id) {
  return getNotesMapForLaw(lawId)[articleId] || "";
}

function setNoteForArticle(articleId, text, lawId = getActiveLaw().id) {
  if (lawId === "krb") {
    state.notes[articleId] = text;
    localStorage.setItem(KEYS.NOTES, JSON.stringify(state.notes));
  } else {
    if (!state.notesByLaw[lawId]) state.notesByLaw[lawId] = {};
    state.notesByLaw[lawId][articleId] = text;
    localStorage.setItem(KEYS.NOTES_BY_LAW, JSON.stringify(state.notesByLaw));
  }
}

// Любими членове — изолирани строго за конкретен закон
function getFavoritesForLaw(lawId) {
  const list = state.favoritesByLaw[lawId];
  return Array.isArray(list) ? list : [];
}

function isFavorite(articleId, lawId = getActiveLaw().id) {
  return getFavoritesForLaw(lawId).includes(articleId);
}

function getActiveFavoritesCount() {
  const activeLaw = getActiveLaw();
  const favIds = getFavoritesForLaw(activeLaw.id);
  if (favIds.length === 0) return 0;
  if (!isLawInMemory(activeLaw.id)) return favIds.length;
  const existingIds = new Set();
  getChaptersForLaw(activeLaw.id).forEach(ch => ch.articles.forEach(a => existingIds.add(a.id)));
  return favIds.filter(id => existingIds.has(id)).length;
}

const CYR_MAP = { "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ж": "zh", "з": "z", "и": "i" };
function normalizeArticleId(numStr) {
  const cleaned = String(numStr).trim().toLowerCase().replace(/^чл\.\s*/i, "").replace(/\.$/, "");
  return "art-" + cleaned.replace(/[а-я]/g, ch => CYR_MAP[ch] || ch);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightSearchText(text, query) {
  const str = String(text || "");
  const q = (query || "").trim();
  if (q.length < 2) return escapeHtml(str);
  const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedQ})`, "gi");
  return str.split(regex).map((part, idx) =>
    idx % 2 === 1
      ? `<mark class="search-highlight">${escapeHtml(part)}</mark>`
      : escapeHtml(part)
  ).join("");
}

function matchesParagraph(decParagraph, paraNum) {
  if (!decParagraph || paraNum === null) return false;
  if (/^ал\./i.test(decParagraph.trim())) {
    const beforePoint = decParagraph.split(/т\.|изр\./i)[0];
    const allAlNums = (beforePoint.match(/\d+/g) || []).map(Number);
    return allAlNums.includes(paraNum);
  }
  const m = decParagraph.match(/ал\.\s*(\d+)/i);
  return m ? Number(m[1]) === paraNum : false;
}

function getDecisionsEntryForArticle(articleId) {
  return (getActiveDecisions().articles || []).find(a => a.articleId === articleId) || null;
}

function getAllLinkedArticlesForDecision(decisionText, caseNumber, court) {
  const list = [];
  (getActiveDecisions().articles || []).forEach(artObj => {
    artObj.decisions.forEach((d, idx) => {
      if (d.decision === decisionText && d.caseNumber === caseNumber && (!court || d.court === court)) {
        list.push({ articleId: artObj.articleId, article: artObj.article, paragraph: d.paragraph, index: idx });
      }
    });
  });
  return list;
}

function getFilteredDeck() {
  const rawQ = state.searchQuery.trim();
  const q = rawQ.length >= 2 ? rawQ.toLowerCase() : "";
  const activeLaw = getActiveLaw();
  const favSet = new Set(getFavoritesForLaw(activeLaw.id));
  const deck = [];

  getActiveChapters().forEach(chapter => {
    if (state.chapterFilter !== "all" && state.chapterFilter !== chapter.chapterId) return;

    chapter.articles.forEach(article => {
      if (state.onlyFavorites && !favSet.has(article.id)) return;

      const decEntry = getDecisionsEntryForArticle(article.id);
      const hasDec = decEntry && decEntry.decisions.length > 0;
      if (state.onlyWithDecisions && !hasDec) return;

      if (q) {
        const artText = (article.number + " " + article.paragraphs.map(p => p.text).join(" ")).toLowerCase();
        const matchArt = artText.includes(q);
        const matchDec = decEntry ? decEntry.decisions.some(d =>
          (d.decision + " " + d.caseNumber + " " + d.ruling + " " + (d.paragraph || "") + " " + (d.court || "")).toLowerCase().includes(q)
        ) : false;
        if (!matchArt && !matchDec) return;
      }

      deck.push({
        chapterId: chapter.chapterId,
        chapterTitle: chapter.chapterTitle,
        article
      });
    });
  });

  return deck;
}

// Нормализиране на стар activeLawId
if (!getAllLaws().some(l => l.id === state.activeLawId)) {
  state.activeLawId = BUILTIN_LAWS[0].id;
  localStorage.setItem(KEYS.ACTIVE_LAW, state.activeLawId);
}
state.drawerLawCategory = getActiveLaw().category;
