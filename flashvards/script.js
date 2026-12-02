// ---------- Константи ----------
const KEYS = { progress: "lawplus.progress.v1", ui: "lawplus.ui.v1" };
const NEW_PER_SESSION = 15;        // нови карти на сесия
const MINUTE = 60000, DAY = 86400000;
const RELEARN_MS = 10 * MINUTE;    // „Не знам“ -> пак след 10 мин
const REQUEUE_GAP = 4;             // „Не знам“ -> пак в същата сесия след 4 карти
const EASE_START = 2.5, EASE_MIN = 1.3, EASE_MAX = 3;
const LEARNED_DAYS = 21;           // интервал, от който картата е „усвоена“
const DEFAULT_HEADING = ["Знаеш ли отговора?"];


// ---------- Помощни ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const read = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const hash = s => { let h = 5381; for (const ch of String(s)) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return Math.abs(h).toString(36); };
const fmtIn = ms => {
  const m = Math.max(1, Math.round(ms / MINUTE));
  if (m < 60) return m + " мин";
  const h = Math.round(m / 60);
  return h < 48 ? h + " ч" : Math.round(h / 24) + " дни";
};

function normalize(raw) {
  const list = Array.isArray(raw) ? [{ id: "imported", name: "Импортирани", cards: raw }]
    : raw.decks ? raw.decks : raw.cards ? [raw] : [];
  const out = list.map((d, i) => ({
    id: String(d.id || "deck-" + (i + 1)),
    name: d.name || "Тесте " + (i + 1),
    heading: d.heading,
    cards: (d.cards || []).map((c, j) => {
      if (!c.front || !c.front.text || !c.back || !c.back.text) throw new Error(`Тесте „${d.name || i + 1}“, карта ${j + 1}: липсва front.text или back.text`);
      return { ...c, id: String(c.id || hash(c.front.text)) };
    })
  })).filter(d => d.cards.length);
  if (!out.length) throw new Error("Не са намерени карти.");
  return out;
}

// ---------- Състояние ----------
let decks = [];
try { decks = normalize(DECKS_JSON); }
catch (e) { $("#view").innerHTML = `<h1>Грешка в DECKS_JSON<span>${esc(e.message)}</span></h1>`; throw e; }
let progress = read(KEYS.progress, {});
let ui = read(KEYS.ui, {});
let deckId = decks.some(d => d.id === ui.deckId) ? ui.deckId : decks[0].id;
let reverse = !!ui.reverse;
let queue = [], pos = 0, flipped = false, confirmReset = false;

const deck = () => decks.find(d => d.id === deckId) || decks[0];
const key = (d, c) => d.id + (reverse ? "~r" : "") + ":" + c;
function flip() {
  flipped = !flipped;
  const s = $(".scene");
  if (s) s.classList.toggle("is-flipped", flipped);
}
const saveProgress = () => write(KEYS.progress, progress);

function buildQueue() {
  const d = deck(), now = Date.now(), due = [], fresh = [];
  d.cards.forEach(c => {
    const p = progress[key(d, c.id)];
    if (!p) fresh.push(c.id);
    else if (p.due <= now) due.push({ id: c.id, due: p.due });
  });
  due.sort((a, b) => a.due - b.due);
  queue = [...due.map(x => x.id), ...fresh.slice(0, NEW_PER_SESSION)];
  pos = 0; flipped = false;
}

function rate(known) {
  const d = deck(), id = queue[pos], k = key(d, id), now = Date.now();
  const p = progress[k] || { ease: EASE_START, reps: 0, interval: 0, lapses: 0 };
  if (known) {
    p.reps += 1;
    p.interval = p.reps === 1 ? 1 : p.reps === 2 ? 3 : Math.round(p.interval * p.ease);
    p.ease = Math.min(EASE_MAX, p.ease + 0.05);
    p.due = now + p.interval * DAY;
  } else {
    p.reps = 0; p.lapses += 1; p.interval = 0;
    p.ease = Math.max(EASE_MIN, p.ease - 0.2);
    p.due = now + RELEARN_MS;
    queue.splice(Math.min(pos + 1 + REQUEUE_GAP, queue.length), 0, id);
  }
  p.last = now;
  progress[k] = p;
  saveProgress();
  pos += 1; flipped = false;
  render();
}

// ---------- Изглед ----------
function stats() {
  const d = deck(), now = Date.now();
  let fresh = 0, due = 0, learned = 0;
  d.cards.forEach(c => {
    const p = progress[key(d, c.id)];
    if (!p) fresh++; else { if (p.due <= now) due++; if (p.interval >= LEARNED_DAYS) learned++; }
  });
  return `<div class="stats"><span>Нови <b>${fresh}</b></span><span>За повторение <b>${due}</b></span><span>Усвоени <b>${learned}</b></span><span>Общо <b>${d.cards.length}</b></span></div>`;
}

function heading(c) {
  const d = deck();
  const h = (c && c.heading) || d.heading || [d.name + ".", ...DEFAULT_HEADING];
  return `<h1>${esc(h[0])}${h[1] ? `<span>${esc(h[1])}</span>` : ""}</h1>`;
}

function cardHtml() {
  const d = deck();
  if (pos >= queue.length) {
    const now = Date.now();
    const next = d.cards.map(c => progress[key(d, c.id)]).filter(p => p && p.due > now).map(p => p.due).sort((a, b) => a - b)[0];
    return `<div class="card" data-act="restart">
      <div class="top"><span class="pill">Готово</span><span>${queue.length} / ${queue.length}</span></div>
      <div class="mid"><div class="txt">Сесията приключи.</div>
      <div class="note">${next ? "Следващо повторение след " + fmtIn(next - now) + "." : "Няма повече карти в това тесте."}</div></div>
      <div class="actions"><button data-act="restart">Нова сесия</button></div></div>`;
  }
  const c = d.cards.find(x => x.id === queue[pos]);
  const [f, b] = reverse ? [c.back, c.front] : [c.front, c.back];
  const note = (c.back && c.back.note) || "";
  const face = (side, cls, dflt, extra) => `<div class="face ${cls}">
    <div class="top"><span class="pill">${esc(side.tag || c.tag || dflt)}</span><span>${pos + 1} / ${queue.length}</span></div>
    <div class="mid"><div class="txt">${esc(side.text)}</div>${side.sub ? `<div class="sub">${esc(side.sub)}</div>` : ""}${extra}</div>
    <div class="actions"><button data-act="know">Знам</button><span>·</span><button data-act="unknown">Не знам</button></div></div>`;
  return `<div class="scene${flipped ? " is-flipped" : ""}" data-act="flip"><div class="card3d">
    ${face(f, "front", "Лице", "")}${face(b, "back", "Гръб", note ? `<div class="note">${esc(note)}</div>` : "")}
  </div></div>`;
}

function render() {
  const d = deck();
  const c = pos < queue.length ? d.cards.find(x => x.id === queue[pos]) : null;
  const options = decks.map(x => `<option value="${esc(x.id)}"${x.id === d.id ? " selected" : ""}>${esc(x.name)}</option>`).join("");
  $("#view").innerHTML = `
    ${heading(c)}
    <div class="bar">
      <select data-act="deck" aria-label="Тесте">${options}</select>
      <span class="sp"></span>
      <button data-act="reverse">${reverse ? "Бълг → Лат" : "Лат → Бълг"}</button>
      <button data-act="reset">${confirmReset ? "Сигурен ли си?" : "Нулиране"}</button>
    </div>
    ${cardHtml()}
    <div class="hint">Докосни картата, за да я обърнеш · Space – обръщане, ← Не знам, → Знам</div>
    ${stats()}`;
}

// ---------- Действия ----------
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "flip") flip();
  else if (act === "reverse") { reverse = !reverse; ui.reverse = reverse; write(KEYS.ui, { deckId, reverse }); buildQueue(); render(); }
  else if (act === "know") rate(true);
  else if (act === "unknown") rate(false);
  else if (act === "restart") { buildQueue(); render(); }
  else if (act === "reset") {
    if (!confirmReset) { confirmReset = true; render(); setTimeout(() => { confirmReset = false; render(); }, 4000); }
    else { progress = {}; saveProgress(); confirmReset = false; buildQueue(); render(); }
  }
});

document.addEventListener("change", e => {
  if (e.target.dataset.act === "deck") {
    deckId = e.target.value; ui.deckId = deckId; write(KEYS.ui, { deckId, reverse });
    buildQueue(); render();
  }
});

document.addEventListener("keydown", e => {
  if (/^(TEXTAREA|SELECT|INPUT)$/.test(e.target.tagName) || pos >= queue.length) return;
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
  else if (e.key === "ArrowRight") rate(true);
  else if (e.key === "ArrowLeft") rate(false);
});

buildQueue();
render();