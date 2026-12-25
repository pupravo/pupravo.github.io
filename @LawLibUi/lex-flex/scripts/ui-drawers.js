// =========================================================================
// 7. СТРАНИЧНА ЛЕНТА (ЛЯВА ЗА ЗАКОНИ, ДЯСНА ЗА ГЛАВИ И РЕШЕНИЯ)
// =========================================================================
function showSideDrawer(innerHtml, side = "right") {
  const drawer = document.getElementById("sideDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const wantLeft = side === "left";
  const isCurrentlyLeft = drawer.classList.contains("left");

  if (!drawer.classList.contains("open") && wantLeft !== isCurrentlyLeft) {
    drawer.style.transition = "none";
    drawer.classList.toggle("left", wantLeft);
    void drawer.offsetWidth;
    drawer.style.transition = "";
  } else {
    drawer.classList.toggle("left", wantLeft);
  }

  drawer.innerHTML = innerHtml;
  drawer.scrollTop = 0;
  drawer.setAttribute("aria-hidden", "false");
  backdrop.classList.add("open");
  drawer.classList.add("open");
  document.body.style.overflow = "hidden";
}

window.closeSideDrawer = function () {
  const drawer = document.getElementById("sideDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  drawer.classList.remove("open");
  backdrop.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
};

function renderLawsDrawerContent() {
  const activeLaw = getActiveLaw();
  const catMeta = getCategoryMeta(state.drawerLawCategory);
  const allLaws = getAllLaws();

  const tabsHtml = LAW_CATEGORIES.map(cat => {
    const count = allLaws.filter(l => l.category === cat.id).length;
    const isActive = state.drawerLawCategory === cat.id;
    return `
      <button class="category-tab ${isActive ? "active" : ""}" onclick="switchLawCategory('${cat.id}')" role="tab" aria-selected="${isActive}">
        <span>${escapeHtml(cat.label)}</span>
        <span class="category-tab-count">${count} закона</span>
      </button>
    `;
  }).join("");

  const categoryLaws = allLaws.filter(l => l.category === state.drawerLawCategory);
  const lawsHtml = categoryLaws.map(law => {
    const inMemory = isLawInMemory(law.id);
    const isActive = law.id === activeLaw.id;
    const artCount = countArticlesInLaw(law.id);
    const decCount = countDecisionsInLaw(law.id);
    const courts = getCourtsForLaw(law.id);
    const favCount = getFavoritesForLaw(law.id).length;

    const metaParts = [];
    if (artCount > 0) metaParts.push(`${artCount} чл.`);
    if (decCount > 0) {
      metaParts.push(`${decCount} реш.${courts.length > 0 ? ` (${courts.join(", ")})` : ""}`);
    }
    if (favCount > 0) metaParts.push(`★ ${favCount} любими`);

    const badgeLabel = isActive ? "Активен" : "Отвори";

    return `
      <div class="law-item-row">
        <button class="law-item ${isActive ? "active" : ""}" onclick="selectLaw('${law.id}')">
          <div class="law-item-main">
            <span class="law-short-badge">${escapeHtml(law.abbr)}</span>
            <div class="law-item-info">
              <div class="law-item-title">${escapeHtml(law.name)}</div>
              <div class="law-item-meta">${escapeHtml(metaParts.join(" • "))}</div>
            </div>
          </div>
          <span class="law-status-badge">${badgeLabel}</span>
        </button>
      </div>
    `;
  }).join("");

  return `
    <div class="drawer-header">
      <div>
        <div class="decision-meta">Законодателна уредба</div>
        <h2 style="font-size:1.22rem;">Избор на нормативен акт</h2>
      </div>
      <button class="drawer-close-btn" onclick="closeSideDrawer()" title="Затвори (Esc)">✕</button>
    </div>

    <div class="category-tabs" role="tablist" aria-label="Правни отрасли">
      ${tabsHtml}
    </div>

    <p class="drawer-section-note">${escapeHtml(catMeta.description)}</p>

    <div class="laws-list">
      ${lawsHtml}
    </div>
  `;
}

window.openLawsDrawer = function (initialCategory) {
  state.drawerLawCategory = initialCategory || getActiveLaw().category;
  showSideDrawer(renderLawsDrawerContent(), "left");
};

window.switchLawCategory = function (catId) {
  if (state.drawerLawCategory === catId) return;
  state.drawerLawCategory = catId;
  const drawer = document.getElementById("sideDrawer");
  drawer.innerHTML = renderLawsDrawerContent();
  drawer.scrollTop = 0;
};

window.selectLaw = function (lawId) {
  const law = getLawById(lawId);
  const switching = state.activeLawId !== law.id;

  state.appView = "laws";
  state.activeLawId = law.id;
  localStorage.setItem(KEYS.ACTIVE_LAW, law.id);
  state.drawerLawCategory = law.category;
  state.loadError = null;

  if (switching) {
    state.chapterFilter = "all";
    state.searchQuery = "";
    state.onlyWithDecisions = false;
    state.onlyFavorites = false;
    state.currentIndex = 0;
    state.animDir = "fade";
    document.getElementById("searchInput").value = "";
    document.getElementById("onlyWithDecisions").checked = false;
    history.replaceState(null, "", `#law=${encodeURIComponent(law.id)}`);
  }

  closeSideDrawer();

  if (isLawInMemory(law.id)) {
    // Увери се, че и практиката е заредена, ако има такава в манифеста
    const pendingPractice = getPracticeEntriesForLaw(law.id).some(p => !window.PRACTICE_REGISTRY[p.id]);
    if (!pendingPractice) {
      state.loadingLawId = null;
      renderStage();
      return Promise.resolve();
    }
  }

  state.loadingLawId = law.id;
  renderStage();

  return ensureLawLoaded(law.id)
    .then(() => {
      if (state.activeLawId === law.id) {
        state.loadingLawId = null;
        state.loadError = null;
        renderStage();
      }
    })
    .catch(err => {
      if (state.activeLawId === law.id) {
        state.loadingLawId = null;
        state.loadError = err.message || "Неуспешно зареждане на нормативния акт.";
        renderStage();
      }
    });
};

// Дясна странична лента: Глави от текущия закон
window.openChaptersDrawer = function () {
  const activeLaw = getActiveLaw();
  const chapters = getActiveChapters();
  const totalArticles = chapters.reduce((acc, ch) => acc + ch.articles.length, 0);
  const favSet = new Set(getFavoritesForLaw(activeLaw.id));
  const totalFavs = getActiveFavoritesCount();
  const hasPractice = hasPracticeForLaw(activeLaw.id);

  const favShortcutHtml = `
    <button class="chapter-item fav-shortcut ${state.onlyFavorites ? "active" : ""}" onclick="showFavoritesFromDrawer()">
      <div>
        <div class="chapter-item-title">★ Любими членове (${escapeHtml(activeLaw.abbr)})</div>
        <div class="chapter-item-meta">Често използвани разпоредби само за този закон</div>
      </div>
      <span class="chapter-item-badge">${totalFavs} чл.</span>
    </button>
  `;

  const chaptersHtml = chapters.map(ch => {
    const count = ch.articles.length;
    const firstArt = count > 0 ? ch.articles[0].number.replace(/\.$/, "") : "";
    const lastArt = count > 1 ? ch.articles[count - 1].number.replace(/\.$/, "") : "";
    const rangeStr = lastArt ? `${firstArt} – ${lastArt}` : firstArt;

    const metaParts = [rangeStr];
    if (hasPractice) {
      const decCount = ch.articles.reduce((sum, a) => {
        const entry = getDecisionsEntryForArticle(a.id);
        return sum + (entry ? entry.decisions.length : 0);
      }, 0);
      if (decCount > 0) metaParts.push(`${decCount} решения`);
    }

    const chFavCount = ch.articles.reduce((sum, a) => sum + (favSet.has(a.id) ? 1 : 0), 0);
    const favMeta = chFavCount > 0 ? ` • <span class="chapter-fav-inline">★ ${chFavCount}</span>` : "";

    const isActive = !state.onlyFavorites && state.chapterFilter === ch.chapterId;

    return `
      <button class="chapter-item ${isActive ? "active" : ""}" onclick="selectChapter('${ch.chapterId}')">
        <div>
          <div class="chapter-item-title">${escapeHtml(ch.chapterTitle)}</div>
          <div class="chapter-item-meta">${escapeHtml(metaParts.join(" • "))}${favMeta}</div>
        </div>
        <span class="chapter-item-badge">${count} чл.</span>
      </button>
    `;
  }).join("");

  showSideDrawer(`
    <div class="drawer-header">
      <div>
        <div class="decision-meta">${escapeHtml(activeLaw.name)}</div>
        <h2 style="font-size:1.22rem;">Глави от нормативната уредба</h2>
      </div>
      <button class="drawer-close-btn" onclick="closeSideDrawer()" title="Затвори (Esc)">✕</button>
    </div>

    <div class="chapters-list">
      ${favShortcutHtml}
      <button class="chapter-item ${!state.onlyFavorites && state.chapterFilter === "all" ? "active" : ""}" onclick="selectChapter('all')">
        <div>
          <div class="chapter-item-title">Всички глави</div>
          <div class="chapter-item-meta">Пълен списък на разпоредбите</div>
        </div>
        <span class="chapter-item-badge">${totalArticles} чл.</span>
      </button>
      ${chaptersHtml}
    </div>
  `, "right");

  requestAnimationFrame(() => {
    const activeEl = document.querySelector("#sideDrawer .chapter-item.active");
    if (activeEl) {
      activeEl.scrollIntoView({ block: "center", behavior: "instant" });
    }
  });
};

// Дясна странична лента: Съдебна практика / Тълкувателно решение
window.openDecisionDrawer = function (articleId, decisionIndex) {
  const activeLaw = getActiveLaw();
  const artEntry = getDecisionsEntryForArticle(articleId);
  const dec = artEntry ? artEntry.decisions[decisionIndex] : null;
  if (!dec) return;

  history.replaceState(null, "", `#law=${encodeURIComponent(activeLaw.id)}&art=${encodeURIComponent(articleId)}&dec=${decisionIndex}`);

  const linked = getAllLinkedArticlesForDecision(dec.decision, dec.caseNumber, dec.court);
  const st = (dec.status || "действащо").toLowerCase();
  const statusCls = st.includes("изоставено") ? "status-pill superseded"
    : st.includes("отклонено") ? "status-pill dismissed" : "status-pill";
  const paraLabel = dec.paragraph ? `, ${dec.paragraph}` : "";
  const courtTag = dec.court ? ` • ${dec.court}` : "";
  const metaLabel = dec.practiceTitle
    ? `${dec.practiceTitle}${courtTag}`
    : `Съдебна практика (${activeLaw.abbr})${courtTag}`;

  showSideDrawer(`
    <div class="drawer-header">
      <div>
        <div class="decision-meta">${escapeHtml(metaLabel)}</div>
        <h2 style="font-size:1.22rem; line-height:1.3;">${escapeHtml(dec.decision)}</h2>
        <div class="case-sub">
          <span><strong>Дело:</strong> ${escapeHtml(dec.caseNumber)}</span>
          <span>•</span>
          <span><strong>Норма:</strong> ${escapeHtml(artEntry.article)}${escapeHtml(paraLabel)}</span>
          <span class="${statusCls}">${escapeHtml(dec.status || "действащо")}</span>
        </div>
      </div>
      <button class="drawer-close-btn" onclick="closeSideDrawer()" title="Затвори (Esc)">✕</button>
    </div>

    <div class="section-box">
      <h3>Диспозитив / Основно тълкуване (${escapeHtml(artEntry.article)}${escapeHtml(paraLabel)})</h3>
      <div class="ruling-box">${escapeHtml(dec.ruling)}</div>
    </div>

    <div class="section-box" style="margin-bottom:0;">
      <h3>Всички засегнати разпоредби от това решение</h3>
      <div class="related-chips">
        ${linked.map(item => {
    const pStr = item.paragraph ? `, ${item.paragraph}` : "";
    return `
            <button class="article-chip" onclick="closeSideDrawer(); jumpToArticle('${item.articleId}');">
              ${escapeHtml(item.article)}${escapeHtml(pStr)}
            </button>
          `;
  }).join("")}
      </div>
    </div>
  `, "right");
};

function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
  }
  return fallbackCopyText(text);
}

function fallbackCopyText(text) {
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error("Копирането не успя."));
    } catch (err) {
      reject(err);
    }
  });
}

function flashButtonLabel(btn, tempText, duration = 2000) {
  if (!btn) return;
  const orig = btn.dataset.origLabel || btn.textContent;
  btn.dataset.origLabel = orig;
  btn.textContent = tempText;
  clearTimeout(btn._flashTimer);
  btn._flashTimer = setTimeout(() => { btn.textContent = orig; }, duration);
}

window.copyCitation = function (articleId, decisionIndex) {
  const activeLaw = getActiveLaw();
  const artEntry = getDecisionsEntryForArticle(articleId);
  const dec = artEntry?.decisions[decisionIndex];
  if (!dec) return;
  const pStr = dec.paragraph ? `, ${dec.paragraph}` : "";
  const courtLabel = dec.court === "КС"
    ? " на Конституционния съд на РБ"
    : dec.court ? ` (${dec.court})` : "";
  const text = `${dec.decision} по ${dec.caseNumber}${courtLabel} (относно ${artEntry.article}${pStr} ${activeLaw.abbr})`;
  copyTextToClipboard(text).then(() => {
    flashButtonLabel(document.getElementById("copyCitationBtn"), "✓ Копирано", 1800);
  });
};

window.copyDeepLink = function () {
  copyTextToClipboard(window.location.href).then(() => {
    flashButtonLabel(document.getElementById("copyLinkBtn"), "✓ Копиран линк", 1800);
  });
};

window.toggleNote = function (articleId) {
  const box = document.getElementById(`note-box-${articleId}`);
  if (box) {
    box.classList.toggle("open");
    if (box.classList.contains("open")) box.querySelector("textarea").focus();
  }
};

window.saveNote = function (articleId, text) {
  setNoteForArticle(articleId, text);
};
