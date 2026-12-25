// =========================================================================
// 9. РЕШАВАНЕ НА КАЗУСИ (FLAT SVG, ВГРАДЕНИ ДИАЛОЗИ, ПАПКИ, DASHBOARD)
// =========================================================================
const FLAT_ICONS = {
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>',
  folderPlus: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>',
  edit: '<path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>',
  trash: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>',
  close: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
  check: '<polyline points="20 6 9 17 4 12"></polyline>',
  article: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="13" y2="17"></line>',
  comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>',
  arrowUp: '<line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline>',
  arrowDown: '<line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline>',
  externalLink: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>',
  scale: '<path d="M12 3v18"></path><path d="M5 7h14"></path><path d="M3 14l2-7 2 7a2 2 0 0 1-4 0z"></path><path d="M17 14l2-7 2 7a2 2 0 0 1-4 0z"></path><path d="M8 21h8"></path>',
  list: '<line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>'
};

function flatIcon(name, size = 15) {
  const body = FLAT_ICONS[name] || "";
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById("appToast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("open");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("open"), 2800);
}

let activeDialogResolver = null;
let activeDialogMode = "confirm";

window.closeAppDialog = function (result) {
  const modal = document.getElementById("appDialogModal");
  modal.classList.remove("open");
  const resolver = activeDialogResolver;
  activeDialogResolver = null;
  if (resolver) resolver(result);
};

function openAppConfirm({ title, message, confirmLabel = "Потвърди", danger = false }) {
  return new Promise(resolve => {
    activeDialogMode = "confirm";
    activeDialogResolver = resolve;
    document.getElementById("appDialogTitle").textContent = title;
    document.getElementById("appDialogMessage").textContent = message;
    document.getElementById("appDialogInputWrap").style.display = "none";
    document.getElementById("appDialogError").style.display = "none";

    const confirmBtn = document.getElementById("appDialogConfirmBtn");
    confirmBtn.textContent = confirmLabel;
    confirmBtn.className = danger ? "action-btn danger-fill" : "action-btn primary";

    document.getElementById("appDialogModal").classList.add("open");
    setTimeout(() => confirmBtn.focus(), 40);
  });
}

function openAppPrompt({ title, message = "", label = "Име", placeholder = "", initialValue = "", confirmLabel = "Запази" }) {
  return new Promise(resolve => {
    activeDialogMode = "prompt";
    activeDialogResolver = resolve;
    document.getElementById("appDialogTitle").textContent = title;
    document.getElementById("appDialogMessage").textContent = message;
    document.getElementById("appDialogMessage").style.display = message ? "" : "none";
    document.getElementById("appDialogInputWrap").style.display = "";
    document.getElementById("appDialogInputLabel").textContent = label;
    document.getElementById("appDialogError").style.display = "none";

    const input = document.getElementById("appDialogInput");
    input.value = initialValue;
    input.placeholder = placeholder;

    const confirmBtn = document.getElementById("appDialogConfirmBtn");
    confirmBtn.textContent = confirmLabel;
    confirmBtn.className = "action-btn primary";

    document.getElementById("appDialogModal").classList.add("open");
    setTimeout(() => { input.focus(); input.select(); }, 40);
  });
}

function submitAppDialog() {
  if (activeDialogMode === "confirm") {
    closeAppDialog(true);
    return;
  }
  const input = document.getElementById("appDialogInput");
  const val = input.value.trim();
  const errEl = document.getElementById("appDialogError");
  if (!val) {
    errEl.textContent = "Полето не може да бъде празно.";
    errEl.style.display = "";
    input.focus();
    return;
  }
  closeAppDialog(val);
}

document.getElementById("appDialogCancelBtn").addEventListener("click", () => {
  closeAppDialog(activeDialogMode === "confirm" ? false : null);
});
document.getElementById("appDialogConfirmBtn").addEventListener("click", submitAppDialog);
document.getElementById("appDialogInput").addEventListener("keydown", (e) => {
  document.getElementById("appDialogError").style.display = "none";
  if (e.key === "Enter") {
    e.preventDefault();
    submitAppDialog();
  }
});

function saveCasesState() {
  localStorage.setItem(KEYS.CASES, JSON.stringify(state.cases));
  localStorage.setItem(KEYS.CASE_FOLDERS, JSON.stringify(state.caseFolders));
  if (state.activeCaseId) {
    localStorage.setItem(KEYS.ACTIVE_CASE, state.activeCaseId);
  } else {
    localStorage.removeItem(KEYS.ACTIVE_CASE);
  }
}

function getCaseById(caseId) {
  return state.cases.find(c => c.id === caseId) || null;
}

function getFolderById(folderId) {
  if (!folderId) return null;
  return state.caseFolders.find(f => f.id === folderId) || null;
}

function createFolder(name) {
  const clean = (name || "").trim();
  if (!clean) return null;
  const existing = state.caseFolders.find(f => f.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  const folder = {
    id: "folder-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
    name: clean,
    createdAt: new Date().toISOString()
  };
  state.caseFolders.push(folder);
  saveCasesState();
  return folder;
}

window.promptNewFolder = async function () {
  const name = await openAppPrompt({
    title: "Нова папка",
    label: "Име на папката",
    placeholder: "напр. Облигационно право",
    confirmLabel: "Създай"
  });
  if (!name) return;
  createFolder(name);
  refreshCasesDrawerIfOpen();
  showToast(`Папка „${name}“ е създадена.`);
};

window.renameCaseFolder = async function (folderId, event) {
  if (event) event.stopPropagation();
  const folder = getFolderById(folderId);
  if (!folder) return;
  const next = await openAppPrompt({
    title: "Преименуване на папка",
    label: "Ново име",
    initialValue: folder.name,
    confirmLabel: "Запази"
  });
  if (!next) return;
  folder.name = next;
  saveCasesState();
  refreshCasesDrawerIfOpen();
  if (state.appView === "case") renderStage();
  showToast("Папката е преименувана.");
};

window.deleteCaseFolder = async function (folderId, event) {
  if (event) event.stopPropagation();
  const folder = getFolderById(folderId);
  if (!folder) return;
  const ok = await openAppConfirm({
    title: "Изтриване на папка",
    message: `Сигурен ли си, че искаш да изтриеш папка „${folder.name}“? Казусите в нея ще останат в „Без папка“.`,
    confirmLabel: "Изтрий",
    danger: true
  });
  if (!ok) return;
  state.cases.forEach(c => {
    if (c.folderId === folderId) c.folderId = null;
  });
  state.caseFolders = state.caseFolders.filter(f => f.id !== folderId);
  saveCasesState();
  refreshCasesDrawerIfOpen();
  if (state.appView === "case") renderStage();
  showToast("Папката е изтрита.");
};

function refreshCasesDrawerIfOpen() {
  const drawer = document.getElementById("sideDrawer");
  if (drawer.classList.contains("open")) {
    drawer.innerHTML = renderCasesDrawerContent();
  }
  updateHeaderAndToolbar();
}

function populateCaseFolderSelect(selectedFolderId) {
  const select = document.getElementById("caseFolderSelect");
  let html = `<option value="">Без папка</option>`;
  state.caseFolders.forEach(f => {
    const sel = f.id === selectedFolderId ? "selected" : "";
    html += `<option value="${escapeHtml(f.id)}" ${sel}>${escapeHtml(f.name)}</option>`;
  });
  html += `<option value="__new__">+ Създай нова папка...</option>`;
  select.innerHTML = html;
  document.getElementById("caseNewFolderWrap").style.display = "none";
  document.getElementById("caseNewFolderInput").value = "";
}

function setCaseModalError(msg) {
  const errEl = document.getElementById("caseModalError");
  if (!msg) {
    errEl.style.display = "none";
    errEl.textContent = "";
  } else {
    errEl.textContent = msg;
    errEl.style.display = "";
  }
}

document.getElementById("caseTitleInput").addEventListener("input", () => setCaseModalError(""));
document.getElementById("caseDescInput").addEventListener("input", () => setCaseModalError(""));
document.getElementById("caseNewFolderInput").addEventListener("input", () => setCaseModalError(""));

document.getElementById("caseFolderSelect").addEventListener("change", (e) => {
  setCaseModalError("");
  const wrap = document.getElementById("caseNewFolderWrap");
  if (e.target.value === "__new__") {
    wrap.style.display = "";
    setTimeout(() => document.getElementById("caseNewFolderInput").focus(), 40);
  } else {
    wrap.style.display = "none";
  }
});

window.openCaseModal = function (caseId = null, preselectedFolderId = null) {
  closeSideDrawer();
  const existing = caseId ? getCaseById(caseId) : null;
  state.editingCaseId = existing ? existing.id : null;

  setCaseModalError("");
  document.getElementById("caseModalTitle").textContent = existing ? "Редактирай казус" : "Нов казус";
  document.getElementById("caseModalDesc").textContent = existing
    ? "Промени името, описанието или папката на казуса."
    : "Въведи име и описание на казуса. След създаване ще можеш да добавяш членове от законите и коментари в последователност.";
  document.getElementById("saveCaseBtn").textContent = existing ? "Запази промените" : "Запази и отвори казуса";

  document.getElementById("caseTitleInput").value = existing ? existing.title : "";
  document.getElementById("caseDescInput").value = existing ? existing.description : "";
  populateCaseFolderSelect(existing ? (existing.folderId || "") : (preselectedFolderId || ""));

  document.getElementById("caseModal").classList.add("open");
  setTimeout(() => document.getElementById("caseTitleInput").focus(), 60);
};

document.getElementById("saveCaseBtn").addEventListener("click", () => {
  const title = document.getElementById("caseTitleInput").value.trim();
  const description = document.getElementById("caseDescInput").value.trim();
  const folderSel = document.getElementById("caseFolderSelect").value;
  const newFolderName = document.getElementById("caseNewFolderInput").value.trim();

  if (!title) {
    setCaseModalError("Моля, въведи име на казуса.");
    document.getElementById("caseTitleInput").focus();
    return;
  }
  if (!description) {
    setCaseModalError("Моля, въведи описание на казуса.");
    document.getElementById("caseDescInput").focus();
    return;
  }

  let folderId = folderSel || null;
  if (folderSel === "__new__") {
    if (!newFolderName) {
      setCaseModalError("Моля, въведи име на новата папка.");
      document.getElementById("caseNewFolderInput").focus();
      return;
    }
    const created = createFolder(newFolderName);
    folderId = created ? created.id : null;
  }

  const now = new Date().toISOString();
  if (state.editingCaseId) {
    const target = getCaseById(state.editingCaseId);
    if (target) {
      target.title = title;
      target.description = description;
      target.folderId = folderId;
      target.updatedAt = now;
      saveCasesState();
      closeModal("caseModal");
      openCase(target.id);
      showToast("Казусът е обновен.");
      return;
    }
  }

  const newCase = {
    id: "case-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
    title,
    description,
    folderId,
    createdAt: now,
    updatedAt: now,
    steps: []
  };
  state.cases.unshift(newCase);
  saveCasesState();
  closeModal("caseModal");
  openCase(newCase.id);
});

window.openCase = function (caseId) {
  const c = getCaseById(caseId);
  if (!c) return;
  state.activeCaseId = c.id;
  state.appView = "case";
  state.casePicker = null;
  state.caseComposer = null;
  state.editingCommentStepId = null;
  saveCasesState();
  closeSideDrawer();
  renderStage();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.exitCaseDashboard = function () {
  state.appView = "laws";
  state.caseComposer = null;
  state.editingCommentStepId = null;
  renderStage();
};

window.deleteCase = async function (caseId, event) {
  if (event) event.stopPropagation();
  const c = getCaseById(caseId);
  if (!c) return;
  const ok = await openAppConfirm({
    title: "Изтриване на казус",
    message: `Сигурен ли си, че искаш да изтриеш казус „${c.title}“?`,
    confirmLabel: "Изтрий",
    danger: true
  });
  if (!ok) return;
  state.cases = state.cases.filter(item => item.id !== caseId);
  if (state.activeCaseId === caseId) {
    state.activeCaseId = state.cases[0]?.id || null;
    if (state.appView === "case") state.appView = "laws";
  }
  if (state.casePicker && state.casePicker.caseId === caseId) {
    state.casePicker = null;
  }
  saveCasesState();
  if (document.getElementById("sideDrawer").classList.contains("open")) {
    refreshCasesDrawerIfOpen();
  }
  renderStage();
  showToast("Казусът е изтрит.");
};

window.moveCaseToFolder = function (caseId, folderId, event) {
  if (event) event.stopPropagation();
  const c = getCaseById(caseId);
  if (!c) return;
  c.folderId = folderId || null;
  c.updatedAt = new Date().toISOString();
  saveCasesState();
  refreshCasesDrawerIfOpen();
  if (state.appView === "case") renderStage();
};

function renderCaseDrawerItem(c) {
  const isActive = state.activeCaseId === c.id && state.appView === "case";
  const stepsCount = c.steps.length;
  const folderOptions = [
    `<option value="" ${!c.folderId ? "selected" : ""}>Без папка</option>`,
    ...state.caseFolders.map(f => `<option value="${escapeHtml(f.id)}" ${c.folderId === f.id ? "selected" : ""}>${escapeHtml(f.name)}</option>`)
  ].join("");

  return `
    <div class="case-drawer-item ${isActive ? "active" : ""}" onclick="openCase('${c.id}')">
      <div class="case-drawer-item-top">
        <div class="case-drawer-title">${escapeHtml(c.title)}</div>
        <span class="case-step-pill">${stepsCount} ${stepsCount === 1 ? "стъпка" : "стъпки"}</span>
      </div>
      <div class="case-drawer-desc">${escapeHtml(c.description)}</div>
      <div class="case-drawer-actions" onclick="event.stopPropagation()">
        <select class="case-folder-mini-select" title="Премести в папка" onchange="moveCaseToFolder('${c.id}', this.value, event)">
          ${folderOptions}
        </select>
        <button class="case-mini-btn" onclick="openCaseModal('${c.id}')" title="Редактирай казус">${flatIcon("edit", 13)}</button>
        <button class="case-mini-btn danger" onclick="deleteCase('${c.id}', event)" title="Изтрий казус">${flatIcon("trash", 13)}</button>
      </div>
    </div>
  `;
}

function renderCasesDrawerContent() {
  const unfoldered = state.cases.filter(c => !c.folderId || !getFolderById(c.folderId));

  const foldersHtml = state.caseFolders.map(folder => {
    const folderCases = state.cases.filter(c => c.folderId === folder.id);
    return `
      <div class="case-folder-group">
        <div class="case-folder-header">
          <div class="case-folder-name">
            ${flatIcon("folder", 15)}
            <strong>${escapeHtml(folder.name)}</strong>
            <span class="case-folder-count">(${folderCases.length})</span>
          </div>
          <div class="case-folder-btns">
            <button class="case-mini-btn" onclick="openCaseModal(null, '${folder.id}')" title="Нов казус в тази папка">${flatIcon("plus", 13)}</button>
            <button class="case-mini-btn" onclick="renameCaseFolder('${folder.id}', event)" title="Преименувай папка">${flatIcon("edit", 13)}</button>
            <button class="case-mini-btn danger" onclick="deleteCaseFolder('${folder.id}', event)" title="Изтрий папка">${flatIcon("trash", 13)}</button>
          </div>
        </div>
        <div class="case-folder-list">
          ${folderCases.length > 0
        ? folderCases.map(renderCaseDrawerItem).join("")
        : `<div class="case-folder-empty">Няма казуси в тази папка.</div>`}
        </div>
      </div>
    `;
  }).join("");

  const unfolderedHtml = unfoldered.length > 0
    ? `
      <div class="case-folder-group">
        <div class="case-folder-header">
          <div class="case-folder-name">
            ${flatIcon("list", 15)}
            <strong>Без папка</strong>
            <span class="case-folder-count">(${unfoldered.length})</span>
          </div>
        </div>
        <div class="case-folder-list">
          ${unfoldered.map(renderCaseDrawerItem).join("")}
        </div>
      </div>
    `
    : "";

  const emptyAllHtml = state.cases.length === 0 && state.caseFolders.length === 0
    ? `
      <div class="case-drawer-empty">
        <p>Все още нямаш създадени казуси.</p>
        <p style="font-size:0.84rem; color:var(--text-muted); margin-top:6px;">Създай първия си казус, за да подреждаш приложимите членове и правни коментари.</p>
      </div>
    `
    : "";

  return `
    <div class="drawer-header">
      <div>
        <div class="decision-meta">Работно пространство</div>
        <h2 style="font-size:1.22rem;">Казуси (${state.cases.length})</h2>
      </div>
      <button class="drawer-close-btn" onclick="closeSideDrawer()" title="Затвори (Esc)">${flatIcon("close", 16)}</button>
    </div>

    <div class="cases-drawer-toolbar">
      <button class="action-btn primary" onclick="openCaseModal()">${flatIcon("plus", 14)}<span>Нов казус</span></button>
      <button class="action-btn" onclick="promptNewFolder()">${flatIcon("folderPlus", 14)}<span>Нова папка</span></button>
    </div>

    <div class="cases-drawer-body">
      ${emptyAllHtml}
      ${foldersHtml}
      ${unfolderedHtml}
    </div>
  `;
}

window.openCasesDrawer = function () {
  showSideDrawer(renderCasesDrawerContent(), "left");
};

// --- Казус Dashboard и линейна последователност от кутийки ---
window.toggleCaseConnector = function (caseId, insertAfterIndex) {
  if (state.caseComposer && state.caseComposer.caseId === caseId && state.caseComposer.insertAfterIndex === insertAfterIndex) {
    state.caseComposer = null;
  } else {
    state.caseComposer = { caseId, insertAfterIndex, mode: "choice" };
  }
  renderCaseDashboard();
};

window.openCommentComposer = function (caseId, insertAfterIndex) {
  state.caseComposer = { caseId, insertAfterIndex, mode: "comment" };
  renderCaseDashboard();
  setTimeout(() => {
    const ta = document.getElementById("newCaseCommentInput");
    if (ta) ta.focus();
  }, 30);
};

window.cancelCaseComposer = function () {
  state.caseComposer = null;
  renderCaseDashboard();
};

window.saveNewCaseComment = function (caseId, insertAfterIndex) {
  const ta = document.getElementById("newCaseCommentInput");
  const errEl = document.getElementById("newCaseCommentError");
  const text = ta ? ta.value.trim() : "";
  if (!text) {
    if (errEl) {
      errEl.textContent = "Моля, напиши текст на коментара.";
      errEl.style.display = "";
    }
    if (ta) ta.focus();
    return;
  }
  const c = getCaseById(caseId);
  if (!c) return;
  c.steps.splice(insertAfterIndex + 1, 0, {
    id: "step-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
    type: "comment",
    text
  });
  c.updatedAt = new Date().toISOString();
  state.caseComposer = null;
  saveCasesState();
  renderCaseDashboard();
};

window.startEditCaseComment = function (stepId) {
  state.editingCommentStepId = stepId;
  renderCaseDashboard();
  setTimeout(() => {
    const ta = document.getElementById(`edit-comment-${stepId}`);
    if (ta) ta.focus();
  }, 30);
};

window.cancelEditCaseComment = function () {
  state.editingCommentStepId = null;
  renderCaseDashboard();
};

window.saveEditCaseComment = function (caseId, stepId) {
  const ta = document.getElementById(`edit-comment-${stepId}`);
  const errEl = document.getElementById(`edit-comment-error-${stepId}`);
  const text = ta ? ta.value.trim() : "";
  if (!text) {
    if (errEl) {
      errEl.textContent = "Коментарът не може да бъде празен.";
      errEl.style.display = "";
    }
    if (ta) ta.focus();
    return;
  }
  const c = getCaseById(caseId);
  if (!c) return;
  const step = c.steps.find(s => s.id === stepId);
  if (step) {
    step.text = text;
    c.updatedAt = new Date().toISOString();
    saveCasesState();
  }
  state.editingCommentStepId = null;
  renderCaseDashboard();
};

window.moveCaseStep = function (caseId, index, delta) {
  const c = getCaseById(caseId);
  if (!c) return;
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= c.steps.length) return;
  const [moved] = c.steps.splice(index, 1);
  c.steps.splice(nextIndex, 0, moved);
  c.updatedAt = new Date().toISOString();
  saveCasesState();
  renderCaseDashboard();
};

window.removeCaseStep = function (caseId, index) {
  const c = getCaseById(caseId);
  if (!c) return;
  c.steps.splice(index, 1);
  c.updatedAt = new Date().toISOString();
  saveCasesState();
  renderCaseDashboard();
};

window.openCaseArticleInLaw = async function (lawId, articleId) {
  state.appView = "laws";
  state.casePicker = null;
  await selectLaw(lawId);
  jumpToArticle(articleId);
};

window.exportCaseTxt = function (caseId) {
  const c = getCaseById(caseId);
  if (!c) return;
  const folder = getFolderById(c.folderId);
  const lines = [
    `КАЗУС: ${c.title}`,
    `ПАПКА: ${folder ? folder.name : "Без папка"}`,
    `ОПИСАНИЕ:\n${c.description}`,
    "",
    "ПОСЛЕДОВАТЕЛНОСТ:",
    "========================================"
  ];
  c.steps.forEach((step, idx) => {
    lines.push("");
    if (step.type === "article") {
      lines.push(`[${idx + 1}] ЧЛЕН: ${step.articleNumber} (${step.lawAbbr} — ${step.lawName})`);
      (step.paragraphs || []).forEach(p => {
        lines.push((p.num !== null ? `(${p.num}) ` : "") + p.text);
      });
    } else {
      lines.push(`[${idx + 1}] КОМЕНТАР:`);
      lines.push(step.text);
    }
    lines.push("----------------------------------------");
  });

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kazus-${c.id}.txt`;
  a.click();
  URL.revokeObjectURL(url);
};

// --- Контекстен избор на член от нормативната база ---
window.startArticlePicker = function (caseId, insertAfterIndex) {
  state.casePicker = { caseId, insertAfterIndex };
  state.caseComposer = null;
  state.appView = "laws";
  renderStage();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.cancelArticlePicker = function () {
  const targetCaseId = state.casePicker ? state.casePicker.caseId : state.activeCaseId;
  state.casePicker = null;
  if (targetCaseId && getCaseById(targetCaseId)) {
    state.activeCaseId = targetCaseId;
    state.appView = "case";
  }
  renderStage();
};

window.attachArticleToCase = function (articleId) {
  if (!state.casePicker) return;
  const c = getCaseById(state.casePicker.caseId);
  if (!c) {
    state.casePicker = null;
    renderStage();
    return;
  }

  const activeLaw = getActiveLaw();
  const chapters = getActiveChapters();
  let foundArticle = null;
  let foundChapterTitle = "";

  for (const ch of chapters) {
    const art = ch.articles.find(a => a.id === articleId);
    if (art) {
      foundArticle = art;
      foundChapterTitle = ch.chapterTitle || "";
      break;
    }
  }

  if (!foundArticle) return;

  const step = {
    id: "step-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
    type: "article",
    lawId: activeLaw.id,
    lawAbbr: activeLaw.abbr,
    lawName: activeLaw.name,
    articleId: foundArticle.id,
    articleNumber: foundArticle.number,
    chapterTitle: foundChapterTitle,
    paragraphs: foundArticle.paragraphs || []
  };

  const insertIdx = Math.min(Math.max(state.casePicker.insertAfterIndex + 1, 0), c.steps.length);
  c.steps.splice(insertIdx, 0, step);
  c.updatedAt = new Date().toISOString();

  state.activeCaseId = c.id;
  state.casePicker = null;
  state.appView = "case";
  saveCasesState();
  renderStage();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

function renderCaseConnector(caseId, insertAfterIndex) {
  const isExpanded = state.caseComposer
    && state.caseComposer.caseId === caseId
    && state.caseComposer.insertAfterIndex === insertAfterIndex;

  let popoverHtml = "";
  if (isExpanded) {
    if (state.caseComposer.mode === "choice") {
      popoverHtml = `
        <div class="case-connector-choice anim-fade">
          <button class="case-choice-btn law" onclick="startArticlePicker('${caseId}', ${insertAfterIndex})">
            ${flatIcon("article", 15)}
            <span>Избери Член от закон</span>
          </button>
          <button class="case-choice-btn comment" onclick="openCommentComposer('${caseId}', ${insertAfterIndex})">
            ${flatIcon("comment", 15)}
            <span>Напиши Коментар</span>
          </button>
          <button class="case-mini-btn" onclick="cancelCaseComposer()" title="Затвори">${flatIcon("close", 14)}</button>
        </div>
      `;
    } else if (state.caseComposer.mode === "comment") {
      popoverHtml = `
        <div class="case-comment-composer anim-fade">
          <div class="case-box-badge comment">${flatIcon("comment", 13)}<span>Нов коментар</span></div>
          <textarea id="newCaseCommentInput" class="case-comment-textarea" placeholder="Напиши правен анализ, извод или бележка към казуса..." oninput="document.getElementById('newCaseCommentError').style.display='none'"></textarea>
          <div class="form-error" id="newCaseCommentError" style="display:none;"></div>
          <div class="case-composer-actions">
            <button class="action-btn" onclick="cancelCaseComposer()">Отказ</button>
            <button class="action-btn primary" onclick="saveNewCaseComment('${caseId}', ${insertAfterIndex})">${flatIcon("check", 14)}<span>Запази коментара</span></button>
          </div>
        </div>
      `;
    }
  }

  return `
    <div class="case-connector">
      <div class="case-connector-line"></div>
      <div class="case-connector-arrow">▼</div>
      <button
        class="case-plus-btn ${isExpanded ? "active" : ""}"
        onclick="toggleCaseConnector('${caseId}', ${insertAfterIndex})"
        title="Добави Член или Коментар тук"
        aria-label="Добави Член или Коментар"
      >${flatIcon("plus", 16)}</button>
      ${popoverHtml}
    </div>
  `;
}

function renderCaseDashboard() {
  const container = document.getElementById("caseDashboard");
  const c = getCaseById(state.activeCaseId);

  if (!c) {
    container.innerHTML = `
      <div class="empty-state anim-fade">
        <h2>Няма избран казус</h2>
        <p>Създай нов казус или избери съществуващ от лентата с казуси.</p>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
          <button class="action-btn primary" onclick="openCaseModal()">${flatIcon("plus", 14)}<span>Нов казус</span></button>
          <button class="action-btn" onclick="openCasesDrawer()">${flatIcon("folder", 14)}<span>Всички казуси</span></button>
          <button class="action-btn" onclick="exitCaseDashboard()">${flatIcon("arrowLeft", 14)}<span>Към законите</span></button>
        </div>
      </div>
    `;
    return;
  }

  const folder = getFolderById(c.folderId);
  const folderIcon = folder ? flatIcon("folder", 13) : flatIcon("list", 13);
  const folderLabel = folder ? folder.name : "Без папка";

  const stepsHtml = c.steps.length === 0
    ? `
      <div class="case-empty-flow anim-fade">
        <p>Казусът е празен. Натисни бутона <strong>+</strong> отдолу, за да добавиш първия <strong>Член</strong> или <strong>Коментар</strong>.</p>
      </div>
      ${renderCaseConnector(c.id, -1)}
    `
    : c.steps.map((step, idx) => {
      const moveUpBtn = idx > 0
        ? `<button class="case-mini-btn" onclick="moveCaseStep('${c.id}', ${idx}, -1)" title="Премести нагоре">${flatIcon("arrowUp", 13)}</button>`
        : "";
      const moveDownBtn = idx < c.steps.length - 1
        ? `<button class="case-mini-btn" onclick="moveCaseStep('${c.id}', ${idx}, 1)" title="Премести надолу">${flatIcon("arrowDown", 13)}</button>`
        : "";

      let boxHtml = "";
      if (step.type === "article") {
        const parasHtml = (step.paragraphs || []).map(p => {
          const pNum = p.num !== null ? `<span class="para-num">(${p.num})</span>` : "";
          return `<p class="paragraph-row">${pNum}${escapeHtml(p.text)}</p>`;
        }).join("");

        boxHtml = `
            <div class="case-box case-box-article anim-fade">
              <div class="case-box-header">
                <div class="case-box-title-group">
                  <span class="case-box-badge article">${flatIcon("article", 13)}<span>ЧЛЕН</span></span>
                  <span class="law-short-badge">${escapeHtml(step.lawAbbr)}</span>
                  <strong class="case-box-art-num">${escapeHtml(step.articleNumber)}</strong>
                </div>
                <div class="case-box-controls">
                  <button class="case-mini-btn" onclick="openCaseArticleInLaw('${step.lawId}', '${step.articleId}')" title="Отвори члена в закона">${flatIcon("externalLink", 13)}<span>В закона</span></button>
                  ${moveUpBtn}
                  ${moveDownBtn}
                  <button class="case-mini-btn danger" onclick="removeCaseStep('${c.id}', ${idx})" title="Премахни от казуса">${flatIcon("close", 13)}</button>
                </div>
              </div>
              ${step.chapterTitle ? `<div class="case-box-chapter">${escapeHtml(step.chapterTitle)}</div>` : ""}
              <div class="case-box-body">${parasHtml}</div>
            </div>
          `;
      } else {
        const isEditing = state.editingCommentStepId === step.id;
        const bodyHtml = isEditing
          ? `
              <textarea id="edit-comment-${step.id}" class="case-comment-textarea" oninput="document.getElementById('edit-comment-error-${step.id}').style.display='none'">${escapeHtml(step.text)}</textarea>
              <div class="form-error" id="edit-comment-error-${step.id}" style="display:none; margin-top:6px;"></div>
              <div class="case-composer-actions">
                <button class="action-btn" onclick="cancelEditCaseComment()">Отказ</button>
                <button class="action-btn primary" onclick="saveEditCaseComment('${c.id}', '${step.id}')">${flatIcon("check", 14)}<span>Запази</span></button>
              </div>
            `
          : `<div class="case-comment-text">${escapeHtml(step.text)}</div>`;

        boxHtml = `
            <div class="case-box case-box-comment anim-fade">
              <div class="case-box-header">
                <div class="case-box-title-group">
                  <span class="case-box-badge comment">${flatIcon("comment", 13)}<span>КОМЕНТАР</span></span>
                </div>
                <div class="case-box-controls">
                  ${!isEditing ? `<button class="case-mini-btn" onclick="startEditCaseComment('${step.id}')" title="Редактирай коментар">${flatIcon("edit", 13)}</button>` : ""}
                  ${moveUpBtn}
                  ${moveDownBtn}
                  <button class="case-mini-btn danger" onclick="removeCaseStep('${c.id}', ${idx})" title="Премахни от казуса">${flatIcon("close", 13)}</button>
                </div>
              </div>
              <div class="case-box-body">${bodyHtml}</div>
            </div>
          `;
      }

      return boxHtml + renderCaseConnector(c.id, idx);
    }).join("");

  container.innerHTML = `
    <div class="case-dash-topbar">
      <div class="case-dash-topbar-left">
        <button class="action-btn" onclick="exitCaseDashboard()">${flatIcon("arrowLeft", 14)}<span>Към законите</span></button>
        <button class="action-btn" onclick="openCasesDrawer()">${flatIcon("folder", 14)}<span>Всички казуси</span></button>
      </div>
      <div class="case-dash-topbar-right">
        <button class="action-btn" onclick="openCaseModal('${c.id}')">${flatIcon("edit", 14)}<span>Редактирай</span></button>
        <button class="action-btn" onclick="exportCaseTxt('${c.id}')" title="Експортирай казуса като текстови файл">${flatIcon("download", 14)}<span>Експорт</span></button>
        <button class="action-btn case-delete-btn" onclick="deleteCase('${c.id}')">${flatIcon("trash", 14)}<span>Изтрий</span></button>
      </div>
    </div>

    <div class="case-header-card anim-fade">
      <div class="case-header-meta">
        <span class="case-folder-pill">${folderIcon}<span>${escapeHtml(folderLabel)}</span></span>
        <span class="case-step-pill">${c.steps.length} ${c.steps.length === 1 ? "стъпка" : "стъпки"}</span>
      </div>
      <h2 class="case-title">${escapeHtml(c.title)}</h2>
      <p class="case-description">${escapeHtml(c.description)}</p>
    </div>

    <div class="case-flow">
      ${stepsHtml}
    </div>
  `;
}
