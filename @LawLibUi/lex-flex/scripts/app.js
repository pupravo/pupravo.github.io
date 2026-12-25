// Deep link и първоначално зареждане
async function initApp() {
  applyTheme();

  const hash = window.location.hash.replace(/^#/, "");
  const params = hash ? new URLSearchParams(hash) : new URLSearchParams();
  const hashLaw = params.get("law");
  const hashArt = params.get("art");
  const hashDec = params.get("dec");

  const initialLawId = (hashLaw && getAllLaws().some(l => l.id === hashLaw))
    ? hashLaw
    : state.activeLawId;

  await selectLaw(initialLawId);

  if (hashArt) {
    jumpToArticle(hashArt);
    if (hashDec !== null) openDecisionDrawer(hashArt, Number(hashDec));
  }
}

if (!window.LEX_BASE_PATH && "serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

initApp();
