const MANIFEST = window.LEGAL_MANIFEST || { categories: [], laws: [], practice: [] };
const LAW_CATEGORIES = MANIFEST.categories || [];
const BUILTIN_LAWS = MANIFEST.laws || [];
const MANIFEST_PRACTICE = MANIFEST.practice || [];

// =========================================================================
// СЪСТОЯНИЕ И ЛОКАЛНО СЪХРАНЕНИЕ
// =========================================================================
const KEYS = {
  NOTES: "krb_pro_notes_v1",
  THEME: "krb_pro_theme_v1",
  VIEW: "krb_pro_view_mode_v1",
  ACTIVE_LAW: "krb_pro_active_law_v1",
  NOTES_BY_LAW: "krb_pro_notes_by_law_v1",
  FAVORITES: "krb_pro_favorites_by_law_v1",
  CASES: "krb_pro_cases_v1",
  CASE_FOLDERS: "krb_pro_case_folders_v1",
  ACTIVE_CASE: "krb_pro_active_case_v1"
};

function loadStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function emptyDecisionsJson(lawName) {
  return {
    metadata: { title: lawName ? `Решения — ${lawName}` : "Съдебна практика" },
    articles: []
  };
}

let state = {
  // Локални потребителски данни (обратно съвместими със старите krb_pro_* ключове)
  notes: loadStoredJson(KEYS.NOTES, {}),
  notesByLaw: loadStoredJson(KEYS.NOTES_BY_LAW, {}),
  favoritesByLaw: loadStoredJson(KEYS.FAVORITES, {}), // { [lawId]: [articleId, ...] }

  // Динамично заредени закони и съдебна практика (кеш в паметта)
  scriptPromises: {},
  loadingLawId: null,
  loadError: null,

  activeLawId: localStorage.getItem(KEYS.ACTIVE_LAW) || "krb",
  drawerLawCategory: "pp",

  theme: localStorage.getItem("theme") || localStorage.getItem(KEYS.THEME) || "dark",
  viewMode: localStorage.getItem(KEYS.VIEW) || "single", // "single" | "list"
  currentIndex: 0,
  animDir: "fade", // "next" | "prev" | "fade"
  searchQuery: "",
  chapterFilter: "all",
  onlyWithDecisions: false,
  onlyFavorites: false,
  highlightedArticleId: null,

  // Казуси и папки
  caseFolders: loadStoredJson(KEYS.CASE_FOLDERS, []),
  cases: loadStoredJson(KEYS.CASES, []),
  activeCaseId: localStorage.getItem(KEYS.ACTIVE_CASE) || null,
  appView: "laws", // "laws" | "case"
  casePicker: null, // null | { caseId, insertAfterIndex }
  caseComposer: null, // null | { caseId, insertAfterIndex, mode: "choice" | "comment" }
  editingCommentStepId: null,
  editingCaseId: null
};

// =========================================================================
// 3. ДИНАМИЧНО ЗАРЕЖДАНЕ (LAZY LOADING) НА ЗАКОНИ И ПРАКТИКА
// Работи без CORS грешки както през file://, така и през http:// / https://
// =========================================================================
function loadScriptOnce(src) {
  const base = window.LEX_BASE_PATH || "";
  const resolvedSrc = /^(https?:)?\//.test(src) ? src : base + src;
  if (state.scriptPromises[resolvedSrc]) return state.scriptPromises[resolvedSrc];

  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = resolvedSrc;
    script.async = true;
    script.onload = () => resolve(resolvedSrc);
    script.onerror = () => {
      delete state.scriptPromises[resolvedSrc];
      reject(new Error(`Неуспешно зареждане на файл: ${resolvedSrc}`));
    };
    document.head.appendChild(script);
  });

  state.scriptPromises[resolvedSrc] = promise;
  return promise;
}

function getPracticeEntriesForLaw(lawId) {
  return MANIFEST_PRACTICE.filter(p => p.lawId === lawId);
}

function isLawInMemory(lawId) {
  const entry = window.LAW_REGISTRY && window.LAW_REGISTRY[lawId];
  return Boolean(entry && Array.isArray(entry.chapters));
}

function ensureLawLoaded(lawId) {
  const law = getLawById(lawId);
  const tasks = [];

  if (!isLawInMemory(law.id) && law.file) {
    tasks.push(loadScriptOnce(law.file));
  }

  const practiceEntries = getPracticeEntriesForLaw(law.id);
  practiceEntries.forEach(pr => {
    if (!window.PRACTICE_REGISTRY || !window.PRACTICE_REGISTRY[pr.id]) {
      tasks.push(loadScriptOnce(pr.file));
    }
  });

  if (tasks.length === 0) return Promise.resolve();
  return Promise.all(tasks);
}
