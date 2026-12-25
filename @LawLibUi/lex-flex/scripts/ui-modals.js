// =========================================================================
// МОДАЛИ, КЛАВИАТУРНА НАВИГАЦИЯ И КОНТРОЛИ
// =========================================================================
window.closeModal = function (id) {
  if (id === "appDialogModal" && typeof closeAppDialog === "function") {
    closeAppDialog(activeDialogMode === "confirm" ? false : null);
    return;
  }
  document.getElementById(id).classList.remove("open");
};

window.handleBackdropClick = function (e, id) {
  if (e.target.id === id) closeModal(id);
};

// Клавиатурна навигация
document.addEventListener("keydown", e => {
  const drawerOpen = document.getElementById("sideDrawer").classList.contains("open");
  if (e.key === "Escape") {
    if (drawerOpen) closeSideDrawer();
    if (document.getElementById("appDialogModal")?.classList.contains("open")) {
      closeAppDialog(activeDialogMode === "confirm" ? false : null);
    }
    document.querySelectorAll(".modal-overlay.open").forEach(m => m.classList.remove("open"));
    return;
  }
  if (drawerOpen || document.querySelector(".modal-overlay.open")) return;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;

  if (state.viewMode === "single") {
    if (e.key === "ArrowLeft") prevCard();
    if (e.key === "ArrowRight") nextCard();
  }
});

// Контроли за търсене, бърз скок и тема
document.getElementById("quickJumpInput").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    const val = e.target.value.trim();
    if (val) {
      state.appView = "laws";
      jumpToArticle(normalizeArticleId(val));
    }
  }
});

let searchDebounceTimer = null;

function applySearchQuery(value) {
  state.appView = "laws";
  state.searchQuery = value;
  state.currentIndex = 0;
  renderStage();
}

document.getElementById("searchInput").addEventListener("input", e => {
  const val = e.target.value;
  const clearBtn = document.getElementById("clearSearchBtn");
  if (clearBtn) clearBtn.style.display = val.length > 0 ? "" : "none";

  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    applySearchQuery(val);
  }, 1000);
});

document.getElementById("searchInput").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    clearTimeout(searchDebounceTimer);
    applySearchQuery(e.target.value);
  }
});

document.getElementById("clearSearchBtn").addEventListener("click", () => {
  clearTimeout(searchDebounceTimer);
  const input = document.getElementById("searchInput");
  input.value = "";
  document.getElementById("clearSearchBtn").style.display = "none";
  applySearchQuery("");
  input.focus();
});

document.getElementById("onlyWithDecisions").addEventListener("change", e => {
  state.onlyWithDecisions = e.target.checked;
  state.currentIndex = 0;
  renderStage();
});

const themeToggleEl = document.getElementById("themeToggle");
if (themeToggleEl) {
  themeToggleEl.addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    localStorage.setItem(KEYS.THEME, state.theme);
    applyTheme();
  });
}
