// =========================================================================
// 5. РЕНДЕРИРАНЕ НА ХЕДЪРА, ЛЕНТАТА И КАРТИТЕ
// =========================================================================
function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  const toggleBtn = document.getElementById("themeToggle");
  if (toggleBtn) toggleBtn.textContent = state.theme === "dark" ? "☀️" : "🌙";
  if (typeof window.syncAppTheme === "function") window.syncAppTheme(state.theme, false);
}

function updateHeaderAndToolbar() {
  const activeLaw = getActiveLaw();
  const catMeta = getCategoryMeta(activeLaw.category);
  const courts = getCourtsForLaw(activeLaw.id);
  const hasPractice = hasPracticeForLaw(activeLaw.id);

  const headerTitle = activeLaw.headerTitle || activeLaw.name;
  document.getElementById("brandTitle").textContent = headerTitle;
  document.getElementById("brandSubtitle").textContent = `${catMeta.fullLabel} • Професионален правен справочник`;
  document.title = `${activeLaw.abbr} — Картов изглед`;

  const onlyDecWrap = document.getElementById("onlyWithDecisionsWrap");
  onlyDecWrap.style.display = hasPractice ? "" : "none";
  if (courts.length > 0) {
    document.getElementById("onlyWithDecisionsLabel").textContent = `Само с практика на ${courts.join(", ")}`;
  } else {
    document.getElementById("onlyWithDecisionsLabel").textContent = "Само с практика";
  }

  document.getElementById("activeLawPill").textContent = activeLaw.abbr;

  // Любими за текущия закон
  const favBtn = document.getElementById("favFilterBtn");
  const favCount = getActiveFavoritesCount();
  document.getElementById("favCountBadge").textContent = String(favCount);
  favBtn.classList.toggle("active", state.onlyFavorites);
  favBtn.setAttribute("aria-pressed", String(state.onlyFavorites));

  const casesBadge = document.getElementById("casesCountBadge");
  if (casesBadge) casesBadge.textContent = String(state.cases.length);

  const clearSearchBtn = document.getElementById("clearSearchBtn");
  if (clearSearchBtn) clearSearchBtn.style.display = state.searchQuery.length > 0 ? "" : "none";

  updateChaptersButton();
}

function updateChaptersButton() {
  const btn = document.getElementById("chaptersDrawerBtn");
  const label = document.getElementById("chaptersBtnLabel");
  if (state.chapterFilter === "all") {
    btn.classList.remove("filtered");
    label.textContent = "Глави";
  } else {
    const ch = getActiveChapters().find(c => c.chapterId === state.chapterFilter);
    btn.classList.add("filtered");
    label.textContent = ch ? ch.chapterTitle.split(".")[0] : "Глава";
  }
}

function shortDecisionLabel(dec) {
  const m = (dec.decision || "").match(/Решение\s*№\s*(\d+).*?(\d{4})\s*г/i);
  const base = m ? `ТР № ${m[1]}/${m[2]}` : (dec.decision || "").slice(0, 22);
  const court = dec.court && dec.court !== "КС" ? `${dec.court} • ` : "";
  return `${court}${base}`;
}

function renderBadgeButton(articleId, dec, idx) {
  const st = (dec.status || "").toLowerCase();
  let cls = "ks-badge";
  if (st.includes("изоставено")) cls += " superseded";
  else if (st.includes("отклонено")) cls += " dismissed";

  const prefix = st.includes("изоставено") ? "⚠️" : st.includes("отклонено") ? "ℹ️" : "⚖️";
  const suffix = st.includes("изоставено") ? " (изост.)" : "";
  return `
    <button class="${cls}" onclick="openDecisionDrawer('${articleId}', ${idx})" title="${escapeHtml(dec.decision)} (${escapeHtml(dec.caseNumber)})">
      ${prefix} ${escapeHtml(shortDecisionLabel(dec))}${suffix}
    </button>
  `;
}

function buildStarSvg() {
  return `
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>
  `;
}

function buildArticleCardHtml(article, chapterTitle, isSingleMode) {
  const activeLaw = getActiveLaw();
  const decEntry = getDecisionsEntryForArticle(article.id);
  const decList = decEntry ? decEntry.decisions : [];
  const noteVal = getNoteForArticle(article.id, activeLaw.id);
  const hasNote = noteVal.trim().length > 0;
  const isHighlighted = state.highlightedArticleId === article.id;
  const isFav = isFavorite(article.id, activeLaw.id);

  const usedIndices = new Set();
  article.paragraphs.forEach(p => {
    decList.forEach((d, idx) => {
      if (matchesParagraph(d.paragraph, p.num)) usedIndices.add(idx);
    });
  });

  const headerDecisions = decList.map((d, idx) => ({ d, idx })).filter(item => !usedIndices.has(item.idx));

  const paragraphsHtml = article.paragraphs.map(para => {
    const paraDecs = decList.map((d, idx) => ({ d, idx })).filter(item => matchesParagraph(item.d.paragraph, para.num));
    const paraLabel = para.num !== null ? `<span class="para-num">(${para.num})</span>` : "";
    const badgesHtml = paraDecs.length > 0
      ? `<span class="decision-badges">${paraDecs.map(item => renderBadgeButton(article.id, item.d, item.idx)).join("")}</span>`
      : "";
    return `<p class="paragraph-row">${paraLabel}${highlightSearchText(para.text, state.searchQuery)}${badgesHtml}</p>`;
  }).join("");

  const animClass = isSingleMode
    ? (state.animDir === "next" ? "anim-next" : state.animDir === "prev" ? "anim-prev" : "anim-fade")
    : "";

  const favTitle = isFav
    ? `Премахни от любими за ${activeLaw.abbr}`
    : `Добави в любими за ${activeLaw.abbr}`;

  const attachBtnHtml = state.casePicker
    ? `<button class="attach-case-btn" onclick="attachArticleToCase('${article.id}')" title="Присъедини ${escapeHtml(article.number)} (${escapeHtml(activeLaw.abbr)}) към казуса">${flatIcon("plus", 14)}<span>Присъедини към казуса</span></button>`
    : "";

  return `
    <article class="article-card ${isSingleMode ? "single-mode" : ""} ${isHighlighted ? "highlighted" : ""} ${animClass}" id="card-${article.id}">
      <div>
        ${isSingleMode ? `<div class="card-chapter-tag">${escapeHtml(chapterTitle)}</div>` : ""}
        <div class="article-top">
          <div class="article-title-wrap">
            <span class="article-title">${highlightSearchText(article.number, state.searchQuery)}</span>
            ${headerDecisions.length > 0 ? `<span class="decision-badges">${headerDecisions.map(h => renderBadgeButton(article.id, h.d, h.idx)).join("")}</span>` : ""}
          </div>
          <div class="article-actions">
            ${attachBtnHtml}
            <button
              class="fav-btn ${isFav ? "active" : ""}"
              onclick="toggleFavorite('${article.id}', this)"
              title="${escapeHtml(favTitle)}"
              aria-label="${escapeHtml(favTitle)}"
              aria-pressed="${isFav}"
            >${buildStarSvg()}</button>
          </div>
        </div>
        ${paragraphsHtml}
      </div>

      <div class="note-area ${hasNote ? "open" : ""}" id="note-box-${article.id}">
        <textarea
          placeholder="Работни бележки и препратки към практика (ВКС, ВАС, СЕС, ЕСПЧ)..."
          oninput="saveNote('${article.id}', this.value)"
        >${escapeHtml(noteVal)}</textarea>
      </div>
    </article>
  `;
}

function renderStage() {
  const stage = document.getElementById("cardsStage");
  const prevArrow = document.getElementById("navArrowPrev");
  const nextArrow = document.getElementById("navArrowNext");
  const lawsGrid = document.getElementById("lawsStageGrid");
  const caseDash = document.getElementById("caseDashboard");
  const pickerBanner = document.getElementById("casePickerBanner");
  const activeLaw = getActiveLaw();

  document.getElementById("btnViewSingle").classList.toggle("active", state.viewMode === "single");
  document.getElementById("btnViewList").classList.toggle("active", state.viewMode === "list");
  updateHeaderAndToolbar();

  if (state.appView === "case") {
    lawsGrid.style.display = "none";
    pickerBanner.style.display = "none";
    caseDash.style.display = "";
    renderCaseDashboard();
    return;
  }

  lawsGrid.style.display = "";
  caseDash.style.display = "none";

  if (state.casePicker) {
    const targetCase = getCaseById(state.casePicker.caseId);
    if (targetCase) {
      pickerBanner.style.display = "";
      pickerBanner.innerHTML = `
        <div class="case-picker-banner-info">
          <span class="case-picker-pill">${flatIcon("scale", 14)}<span>В контекст на казус</span></span>
          <strong>${escapeHtml(targetCase.title)}</strong>
          <span class="case-picker-hint">Избери закон и член, след което натисни „Присъедини към казуса“</span>
        </div>
        <button class="action-btn" onclick="cancelArticlePicker()">${flatIcon("close", 14)}<span>Отказ (към казуса)</span></button>
      `;
    } else {
      state.casePicker = null;
      pickerBanner.style.display = "none";
    }
  } else {
    pickerBanner.style.display = "none";
  }

  if (state.loadingLawId === activeLaw.id) {
    prevArrow.style.visibility = "hidden";
    nextArrow.style.visibility = "hidden";
    stage.innerHTML = `
      <div class="loading-state anim-fade">
        <div class="loading-spinner"></div>
        <p>Зареждане на <strong>${escapeHtml(activeLaw.name)}</strong>...</p>
      </div>
    `;
    return;
  }

  if (state.loadError) {
    prevArrow.style.visibility = "hidden";
    nextArrow.style.visibility = "hidden";
    stage.innerHTML = `
      <div class="empty-state anim-fade">
        <h2>Грешка при зареждане</h2>
        <p>${escapeHtml(state.loadError)}</p>
        <button class="action-btn primary" onclick="selectLaw('${activeLaw.id}')">Опитай отново</button>
      </div>
    `;
    return;
  }

  const deck = getFilteredDeck();

  if (deck.length === 0) {
    prevArrow.style.visibility = "hidden";
    nextArrow.style.visibility = "hidden";

    if (state.onlyFavorites && !state.searchQuery.trim() && state.chapterFilter === "all" && !state.onlyWithDecisions) {
      stage.innerHTML = `
        <div class="empty-state anim-fade">
          <h2>Няма любими членове в ${escapeHtml(activeLaw.abbr)}</h2>
          <p>Кликни върху звездата (☆) в горния десен ъгъл на карта, за да добавиш често използван член към любимите за този закон.</p>
          <button class="action-btn primary" onclick="resetFilters()">Покажи всички членове</button>
        </div>
      `;
    } else {
      stage.innerHTML = `
        <div class="empty-state anim-fade">
          <h2>Няма намерени членове</h2>
          <p>Опитай с друга ключова дума или изчисти активните филтри.</p>
          <button class="action-btn primary" onclick="resetFilters()">Покажи всички членове</button>
        </div>
      `;
    }
    return;
  }

  if (state.currentIndex >= deck.length) state.currentIndex = deck.length - 1;
  if (state.currentIndex < 0) state.currentIndex = 0;

  if (state.viewMode === "single") {
    const current = deck[state.currentIndex];
    const remaining = deck.length - 1 - state.currentIndex;

    prevArrow.style.visibility = "visible";
    nextArrow.style.visibility = "visible";
    prevArrow.disabled = state.currentIndex === 0;
    nextArrow.disabled = state.currentIndex === deck.length - 1;

    const prevDisabled = state.currentIndex === 0 ? "disabled" : "";
    const nextDisabled = state.currentIndex === deck.length - 1 ? "disabled" : "";

    const stackLayer2 = remaining >= 2 ? `<div class="stack-layer stack-layer-2"></div>` : "";
    const stackLayer1 = remaining >= 1 ? `<div class="stack-layer stack-layer-1"></div>` : "";
    const stackAnimClass = state.animDir !== "fade" ? "anim-stack" : "";
    const practiceHint = hasPracticeForLaw(activeLaw.id) ? " • Кликни значка <strong>⚖️</strong> за диспозитива" : "";

    stage.innerHTML = `
      <div class="card-slot">
        <div class="card-stack ${stackAnimClass}">
          ${stackLayer2}
          ${stackLayer1}
          ${buildArticleCardHtml(current.article, current.chapterTitle, true)}
        </div>
      </div>

      <div class="mobile-carousel-nav">
        <button class="mobile-nav-btn" onclick="prevCard()" ${prevDisabled}>← Предишен</button>
        <button class="mobile-nav-btn" onclick="nextCard()" ${nextDisabled}>Следващ →</button>
      </div>

      <div class="keyboard-hint">Навигация: стрелките <strong>←</strong> / <strong>→</strong> • <strong>☆</strong> за любими в ${escapeHtml(activeLaw.abbr)}${practiceHint}</div>
    `;
  } else {
    prevArrow.style.visibility = "hidden";
    nextArrow.style.visibility = "hidden";

    let html = `<div class="list-view anim-fade">`;
    let lastChapterId = null;

    deck.forEach(item => {
      if (item.chapterId !== lastChapterId) {
        html += `<h2 class="chapter-divider">${escapeHtml(item.chapterTitle)}</h2>`;
        lastChapterId = item.chapterId;
      }
      html += buildArticleCardHtml(item.article, item.chapterTitle, false);
    });

    html += `</div>`;
    stage.innerHTML = html;
  }

  state.animDir = "fade";
}

// =========================================================================
// 6. НАВИГАЦИЯ, ЛЮБИМИ И СМЯНА НА ЗАКОН
// =========================================================================
window.setViewMode = function (mode) {
  if (state.viewMode === mode) return;
  state.viewMode = mode;
  state.animDir = "fade";
  localStorage.setItem(KEYS.VIEW, mode);
  renderStage();
};

window.prevCard = function () {
  if (state.currentIndex > 0) {
    state.currentIndex--;
    state.animDir = "prev";
    renderStage();
  }
};

window.nextCard = function () {
  const deck = getFilteredDeck();
  if (state.currentIndex < deck.length - 1) {
    state.currentIndex++;
    state.animDir = "next";
    renderStage();
  }
};

window.resetFilters = function () {
  state.chapterFilter = "all";
  state.searchQuery = "";
  state.onlyWithDecisions = false;
  state.onlyFavorites = false;
  document.getElementById("searchInput").value = "";
  document.getElementById("onlyWithDecisions").checked = false;
  state.currentIndex = 0;
  renderStage();
};

window.toggleFavorite = function (articleId, btnEl) {
  const activeLaw = getActiveLaw();
  const lawId = activeLaw.id;
  const list = [...getFavoritesForLaw(lawId)];
  const existingIdx = list.indexOf(articleId);
  let nowFav;

  if (existingIdx >= 0) {
    list.splice(existingIdx, 1);
    nowFav = false;
  } else {
    list.push(articleId);
    nowFav = true;
  }

  state.favoritesByLaw[lawId] = list;
  localStorage.setItem(KEYS.FAVORITES, JSON.stringify(state.favoritesByLaw));

  if (state.onlyFavorites) {
    renderStage();
    return;
  }

  if (btnEl) {
    const title = nowFav
      ? `Премахни от любими за ${activeLaw.abbr}`
      : `Добави в любими за ${activeLaw.abbr}`;
    btnEl.classList.toggle("active", nowFav);
    btnEl.classList.remove("pop");
    void btnEl.offsetWidth;
    if (nowFav) btnEl.classList.add("pop");
    btnEl.title = title;
    btnEl.setAttribute("aria-label", title);
    btnEl.setAttribute("aria-pressed", String(nowFav));
  }

  updateHeaderAndToolbar();
};

window.toggleOnlyFavorites = function () {
  state.onlyFavorites = !state.onlyFavorites;
  state.currentIndex = 0;
  state.animDir = "fade";
  renderStage();
};

window.showFavoritesFromDrawer = function () {
  state.chapterFilter = "all";
  state.onlyFavorites = true;
  state.currentIndex = 0;
  state.animDir = "fade";
  closeSideDrawer();
  renderStage();
};

window.selectChapter = function (chapterId) {
  state.chapterFilter = chapterId;
  state.onlyFavorites = false;
  state.currentIndex = 0;
  state.animDir = "fade";
  closeSideDrawer();
  renderStage();
};

window.jumpToArticle = function (articleId) {
  let deck = getFilteredDeck();
  let idx = deck.findIndex(item => item.article.id === articleId);

  if (idx === -1) {
    resetFilters();
    deck = getFilteredDeck();
    idx = deck.findIndex(item => item.article.id === articleId);
  }

  if (idx === -1) return;

  state.highlightedArticleId = articleId;

  if (state.viewMode === "single") {
    state.animDir = idx > state.currentIndex ? "next" : idx < state.currentIndex ? "prev" : "fade";
    state.currentIndex = idx;
    renderStage();
  } else {
    renderStage();
    const card = document.getElementById(`card-${articleId}`);
    if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  setTimeout(() => {
    state.highlightedArticleId = null;
    const card = document.getElementById(`card-${articleId}`);
    if (card) card.classList.remove("highlighted");
  }, 1800);
};
