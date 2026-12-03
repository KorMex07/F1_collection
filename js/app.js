const SUPABASE_URL = "https://gbqaptblssvsqlgsfply.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdicWFwdGJsc3N2c3FsZ3NmcGx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1MTAyMjAsImV4cCI6MjEwODA4NjIyMH0.MrDKFP7O5aeABlh_Hwfw5Pg66Vi3QKWVmf_QUPDPAjs";
const SUPABASE_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
const TESS_LIB = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
const KEY = "turbo-attax-f1-2026-v1";
const DIRTY_KEY = "turbo-attax-f1-2026-dirty";
const SYNCED_KEY = "turbo-attax-f1-2026-synced";

const EXTRA_INFO = {
  "GUARDIANS OF THE GRID": "Mega Tin",
  "SUNSHINE STATE": "Mega Tin",
  "GREATS OF THE GRID": "Super Tin",
  "LIMITED EDITIONS": "Hero Packs",
  "BLACK GOLD LIMITED EDITION* only available via Topps.com": "Só Topps.com",
  "MANUFACTURED RELICS": "Relic",
  "RACEDAY RELICS": "Relic"
};
const $ = id => document.getElementById(id);
const isBase = c => /^\d+$/.test(c.n);
function norm(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch])); }
function cleanSub(s) { return s.replace("* only available via Topps.com", "").trim(); }
const compact = s => String(s).toLowerCase().replace(/[\s\-]/g, "");
const BYID = {}; for (const c of CARDS) BYID[compact(c.n)] = c;
const titleOf = c => c.name || c.team || cleanSub(c.sub);

function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

// ---------- Coleção: nº da carta -> quantidade ----------
class Collection {
  constructor(src) {
    this.onchange = null;
    this.m = {};
    if (Array.isArray(src)) src.forEach(n => this.m[n] = 1);
    else if (src && typeof src === "object") for (const n in src) { const v = parseInt(src[n], 10); if (v > 0) this.m[n] = Math.min(v, 99); }
  }
  get(n) { return this.m[n] || 0; }
  has(n) { return this.get(n) > 0; }
  _ch(n, old) { if (this.onchange) this.onchange(n, old); }
  add(n) { if (!this.has(n)) { this.m[n] = 1; this._ch(n, 0); } }
  delete(n) { if (this.has(n)) { const o = this.m[n]; delete this.m[n]; this._ch(n, o); } }
  set(n, v) {
    const old = this.get(n);
    v = Math.max(0, Math.min(v, 99));
    if (v > 0) this.m[n] = v; else delete this.m[n];
    if (old !== v) this._ch(n, old);
  }
  get size() { return Object.keys(this.m).length; }
}
let have, dirty, viewing = null, mine = null, mineStamps = null; const tradeSel = new Set(), rawIds = {};   // viewing: amigo cuja coleção está a ser vista (só leitura)
try { have = new Collection(JSON.parse(lsGet(KEY) || "{}")); } catch (e) { have = new Collection(); }
try { dirty = new Set(JSON.parse(lsGet(DIRTY_KEY) || "[]")); } catch (e) { dirty = new Set(); }
if (!lsSet(KEY, JSON.stringify(have.m))) {
  // sem armazenamento local: continua a funcionar, mas só na memória
}
function save() { if (viewing) return; lsSet(KEY, JSON.stringify(have.m)); }
function saveDirty() { if (viewing) return; lsSet(DIRTY_KEY, JSON.stringify([...dirty])); }
// datas de aquisição: n -> milissegundos de quando a carta passou de "não tenho" a "tenho"
const STAMPS_KEY = "turbo-attax-f1-2026-stamps";
let stamps = {}, placed = {}, suppressStamp = false; const stampSent = new Set();
// stamps = quando cada carta foi adicionada (histórico, só se apaga se deixares de ter a carta)
// placed = quando marcaste a carta como já posta na caderneta. Azul = tem data mas ainda não tem "placed".
const PLACED_KEY = "turbo-attax-f1-2026-placed";
try { stamps = JSON.parse(lsGet(STAMPS_KEY) || "{}") || {}; } catch (e) { stamps = {}; }
try { placed = JSON.parse(lsGet(PLACED_KEY) || "{}") || {}; } catch (e) { placed = {}; }
function saveStamps() { if (viewing) return; lsSet(STAMPS_KEY, JSON.stringify(stamps)); lsSet(PLACED_KEY, JSON.stringify(placed)); }
function pruneStamps() { for (const n in stamps) if (!have.has(n)) delete stamps[n]; for (const n in placed) if (!have.has(n)) delete placed[n]; saveStamps(); }
function stampChange(n, old) {
  if (suppressStamp) return;
  if (!have.has(n)) { delete stamps[n]; delete placed[n]; }
  else if (!old) { stamps[n] = Date.now(); delete placed[n]; }   // só conta quando a carta é nova; mais uma cópia não muda a data
  saveStamps();
}
function attach(c) { have = c; have.onchange = markDirty; }
attach(have);

// ---------- Sincronização (Supabase) ----------
let sb = null, session = null, syncState = "local", flushing = false, flushTimer = null, hasAddedAt = true, hasPlacedAt = true;
const CHIP_ICON = { local: "device", login: "login", syncing: "sync", ok: "cloud", error: "alert" };
const CHIP_TXT = { local: "Só neste dispositivo", login: "Entrar para sincronizar", syncing: "A sincronizar…", ok: "Sincronizado", error: "Falhou — tentar de novo" };
function setState(s, msg) {
  syncState = s;
  const ch = $("chip");
  ch.dataset.s = s;
  ch.innerHTML = icon(CHIP_ICON[s]) + "<span>" + CHIP_TXT[s] + "</span>";
  ch.setAttribute("aria-label", CHIP_TXT[s]);
  ch.title = msg || CHIP_TXT[s];
}
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = () => rej(new Error("Não foi possível carregar " + src));
    document.head.appendChild(s);
  });
}
function markDirty(n, old) { stampChange(n, old); dirty.add(n); saveDirty(); scheduleFlush(); }
function scheduleFlush() { clearTimeout(flushTimer); flushTimer = setTimeout(() => flush(false), 700); }

async function flush(throwErr) {
  if (viewing) return;
  if (!sb || !session || flushing || !dirty.size) return;
  flushing = true;
  setState("syncing");
  const pushed = {};
  const ups = [], del = [];
  for (const n of dirty) {
    const q = have.get(n); pushed[n] = q;
    if (q > 0) ups.push([n, q]); else del.push(n);
  }
  const iso = ms => new Date(ms).toISOString();
  try {
    for (let tries = 0; ups.length && tries < 3; tries++) {
      const rows = ups.map(([n, q]) => {
        const r = { user_id: session.user.id, card_id: n, qty: q };
        if (hasAddedAt) { r.added_at = stamps[n] ? iso(stamps[n]) : null; if (hasPlacedAt) r.placed_at = placed[n] ? iso(placed[n]) : null; }
        return r;
      });
      const { error } = await sb.from("collection").upsert(rows, { onConflict: "user_id,card_id" });
      if (!error) break;
      const msg = error.message || "";
      if (hasPlacedAt && /placed_at/i.test(msg)) { hasPlacedAt = false; continue; }          // coluna ainda não existe: "na caderneta" fica só neste aparelho
      if (hasAddedAt && /added_at/i.test(msg)) { hasAddedAt = false; hasPlacedAt = false; continue; }   // sem datas na nuvem
      throw error;
    }
    if (del.length) { const { error } = await sb.from("collection").delete().in("card_id", del); if (error) throw error; }
    for (const n in pushed) if (have.get(n) === pushed[n]) dirty.delete(n);   // se mudou entretanto, fica para a próxima
    saveDirty();
    if (dirty.size) scheduleFlush(); else setState("ok");
  } catch (e) {
    setState("error", e.message || String(e));
    if (throwErr) { flushing = false; throw e; }
  }
  flushing = false;
}

async function syncNow() {
  if (viewing) return;
  if (!sb || !session) return;
  setState("syncing");
  try {
    if (!lsGet(SYNCED_KEY)) { Object.keys(have.m).forEach(n => dirty.add(n)); saveDirty(); }   // 1.ª vez: envia o que já tens
    await flush(true);
    const cols = () => "card_id,qty" + (hasAddedAt ? ",added_at" : "") + (hasAddedAt && hasPlacedAt ? ",placed_at" : "");
    let res = await sb.from("collection").select(cols()).range(0, 999);
    for (let k = 0; res.error && k < 2; k++) {
      const msg = res.error.message || "";
      if (hasPlacedAt && /placed_at/i.test(msg)) hasPlacedAt = false;
      else if (hasAddedAt && /added_at/i.test(msg)) { hasAddedAt = false; hasPlacedAt = false; }
      else break;
      res = await sb.from("collection").select(cols()).range(0, 999);
    }
    const { data, error } = res;
    if (error) throw error;
    const remote = {}, rst = {}, rpl = {};
    for (const r of data) if (BYID[compact(r.card_id)] && r.qty > 0) { remote[r.card_id] = r.qty; if (r.added_at) rst[r.card_id] = Date.parse(r.added_at) || 0; if (r.placed_at) rpl[r.card_id] = Date.parse(r.placed_at) || 0; }
    for (const n of dirty) { const q = have.get(n); if (q > 0) remote[n] = q; else delete remote[n]; }   // edições feitas durante a sincronização
    // datas: a da nuvem manda; as locais que a nuvem ainda não tem sobem na próxima sincronização
    const merged = {}, mergedP = {};
    for (const n in remote) {
      const ts = dirty.has(n) ? (stamps[n] || rst[n]) : (rst[n] || stamps[n]);
      if (ts) merged[n] = ts;
      const pl = dirty.has(n) ? placed[n] : (rpl[n] || placed[n]);
      if (pl) mergedP[n] = pl;
      if (hasAddedAt && !dirty.has(n) && !stampSent.has(n) && ((stamps[n] && !rst[n]) || (hasPlacedAt && placed[n] && !rpl[n]))) { dirty.add(n); stampSent.add(n); }   // sobe uma vez o que a nuvem ainda não tem
    }
    stamps = merged; placed = mergedP; saveStamps(); saveDirty();
    have.m = remote;
    save(); lsSet(SYNCED_KEY, "1");
    render();
    setState(dirty.size ? "syncing" : "ok");
    if (dirty.size) scheduleFlush();
    if (typeof refreshFriendBadge === "function") refreshFriendBadge();
  } catch (e) { setState("error", e.message || String(e)); }
}

async function login(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  session = data.session;
  await syncNow();
}
async function logout() { try { await sb.auth.signOut(); } catch (e) {} session = null; setState("login"); }

async function initSync() {
  try {
    if (!window.supabase) await loadScript(SUPABASE_LIB);
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await sb.auth.getSession();
    session = data && data.session;
    sb.auth.onAuthStateChange((ev, s) => { session = s; });
    if (session) await syncNow(); else setState("login");
  } catch (e) { sb = null; setState("local", e.message || String(e)); }
}
$("chip").addEventListener("click", () => {
  if (!sb) { setState("syncing"); initSync(); return; }
  if (!session) openLogin();
  else if (syncState === "error") syncNow();
  else askBox("Terminar sessão?", "As cartas continuam guardadas na nuvem e neste aparelho.", "Terminar sessão", false, logout);
});
window.addEventListener("online", () => { if (session) syncNow(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && session && syncState !== "syncing") syncNow(); });

// ---------- Janelas e avisos ----------
function modal(inner) {
  const prev = document.activeElement;
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true" tabindex="-1">${inner}<button class="mx" type="button" aria-label="Fechar">${icon("x")}</button></div>`;
  const box = m.querySelector(".box");
  const h = box.querySelector("h2"); if (h) { h.id = "mt" + Date.now(); box.setAttribute("aria-labelledby", h.id); }
  let closing = false;
  function close() {
    if (closing) return; closing = true; m.classList.add("closing");
    document.removeEventListener("keydown", onKey);
    const done = () => { m.remove(); if (prev && prev.focus && document.contains(prev)) prev.focus({ preventScroll: true }); };
    if (RM_UI.matches || !box.animate) { done(); return; }
    box.animate(isSheet() ? [{ transform: "none" }, { transform: "translateY(100%)" }] : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.97)" }], { duration: 160, easing: "cubic-bezier(.4,0,1,1)" }).onfinish = done;
    m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
  }
  function onKey(e) { if (e.key === "Escape" && topModal() === m) close(); }
  m.addEventListener("click", e => { if (e.target === m) close(); });
  box.querySelector(".mx").addEventListener("click", close);
  document.addEventListener("keydown", onKey);
  document.body.appendChild(m);
  if (!RM_UI.matches && box.animate) {
    box.animate(isSheet() ? [{ transform: "translateY(100%)" }, { transform: "none" }] : [{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { duration: isSheet() ? 280 : 180, easing: "cubic-bezier(.2,.8,.2,1)" });
    m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  }
  (box.querySelector("input:not([type=hidden]),textarea,select,button.primary,button:not(.mx)") || box).focus({ preventScroll: true });
  m.close = close;
  return m;
}
const RM_UI = matchMedia("(prefers-reduced-motion: reduce)");
const isSheet = () => innerWidth < 600;
const topModal = () => { const all = document.querySelectorAll(".modal:not(.closing)"); return all[all.length - 1] || null; };
let toastTimer = null;
function toast(msg, ic, action) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
  t.innerHTML = (ic ? icon(ic) : "") + "<span>" + esc(msg) + "</span>" + (action ? `<button type="button" class="toast-act">${esc(action.label)}</button>` : "");
  if (action) t.querySelector(".toast-act").addEventListener("click", () => { clearTimeout(toastTimer); t.remove(); action.fn(); });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), action ? 5000 : 2800);
}
function openLogin() {
  const m = modal(`<h2>Entrar</h2>
    <p class="hint">Usa o email e a palavra-passe do utilizador que criaste no Supabase. Fica a sessão guardada neste dispositivo.</p>
    <form id="lf"><input type="email" id="le" autocomplete="username" placeholder="Email" required>
    <input type="password" id="lp" autocomplete="current-password" placeholder="Palavra-passe" required>
    <p class="bad" id="lerr"></p>
    <div class="row"><button class="btn primary" type="submit">Entrar</button><button class="btn" type="button" id="lc">Agora não</button></div></form>`);
  m.querySelector("#lc").onclick = m.close;
  m.querySelector("#lf").addEventListener("submit", async e => {
    e.preventDefault();
    const err = m.querySelector("#lerr"); err.textContent = "";
    try { await login(m.querySelector("#le").value.trim(), m.querySelector("#lp").value); m.close(); toast("Sessão iniciada", "login"); }
    catch (ex) { err.textContent = "Não foi possível entrar: " + (ex.message || ex); }
  });
}

// ---------- Adicionar cartas ----------
function addCard(n, q) {
  const was = have.get(n);
  have.set(n, was + (q || 1));
  save(); render();
  if (!was && window.BinderFX) BinderFX.checkComplete([n]);
}

function parseBulk(text) {
  const found = {}, bad = [];
  // cada item: número (4) ou código com letras (GU 1, SUN 2, MR-NOR), com quantidade opcional (x2)
  const re = /(?:([A-Za-z]{2,4})[\s\-]*(\d{1,2}|[A-Za-z]{2,4})|(\d+))(?:\s*[x×]\s*(\d{1,2}))?/gi;
  const rest = text.replace(re, (m, p, c, num, q) => {
    const card = BYID[compact(num || (p + c))];
    if (card) found[card.n] = (found[card.n] || 0) + (q ? parseInt(q, 10) : 1);
    else bad.push(m.trim());
    return " ";
  });
  rest.split(/[\s,;]+/).filter(Boolean).forEach(x => bad.push(x));
  return { list: Object.keys(found).map(n => ({ card: BYID[compact(n)], q: found[n] })), bad };
}

function candRow(c, q, best) {
  const owned = have.get(c.n);
  return `<div class="cand${best ? " best" : ""}"><div><div class="t">#${esc(c.n)} · ${esc(titleOf(c))}${q > 1 ? ` ×${q}` : ""}</div>
    <div class="s">${esc(cleanSub(c.sub))}${c.name && c.team ? " · " + esc(c.team) : ""}${owned ? ` · já tens ×${owned}` : ""}</div></div>
    <button class="btn primary" data-add="${esc(c.n)}" data-q="${q || 1}">Adicionar</button></div>`;
}

function openBulk() {
  const m = modal(`<h2>Adicionar por números</h2>
    <p class="hint">Escreve os números das cartas separados por espaços ou vírgulas. Para várias iguais usa x: <b>4x2</b>. Cartas especiais com o código, por exemplo <b>GU 1</b>.</p>
    <textarea id="bt" rows="4" placeholder="ex.: 4 4 7 22 108 GU 1, 250x3"></textarea>
    <div id="bp"></div>
    <div class="row"><button class="btn primary" id="bgo" disabled>Adicionar tudo</button><button class="btn" id="bx">Fechar</button></div>`);
  let cur = { list: [], bad: [] };
  const upd = () => {
    cur = parseBulk(m.querySelector("#bt").value);
    m.querySelector("#bp").innerHTML =
      cur.list.map(({ card, q }) => candRow(card, q, false).replace(/<button[^>]*>.*?<\/button>/, "")).join("") +
      (cur.bad.length ? `<p class="bad">Não reconhecidas: ${cur.bad.map(esc).join(", ")}</p>` : "");
    m.querySelector("#bgo").disabled = !cur.list.length;
  };
  m.querySelector("#bt").addEventListener("input", upd);
  m.querySelector("#bx").onclick = m.close;
  m.querySelector("#bgo").onclick = () => {
    const total = cur.list.reduce((a, x) => a + x.q, 0);
    const fresh = cur.list.filter(x => !have.has(x.card.n)).map(x => x.card.n);
    for (const { card, q } of cur.list) have.set(card.n, have.get(card.n) + q);
    save(); render(); if (window.BinderFX) BinderFX.checkComplete(fresh); m.close(); toast(`${total} carta${total > 1 ? "s" : ""} adicionada${total > 1 ? "s" : ""}`, "check");
  };
}

// ---------- Scanner (OCR no próprio telemóvel) ----------
const STOP = new Set(["team", "most", "successful", "only", "available", "via", "limited", "editions"]);
const SCORING = CARDS.map(c => ({
  c,
  parts: (c.name || "").split(/[&\s]+/).map(norm).filter(p => p.length >= 4 && !/[®™]/.test(p)),
  idre: isBase(c) ? null : new RegExp("(^|[^a-z0-9])" + c.n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s\-]+/g, "[\\s-]*") + "($|[^a-z0-9])"),
  kw: norm(cleanSub(c.sub)).replace(/[®™]/g, "").split(/[^a-z]+/).filter(w => w.length >= 4 && !STOP.has(w)),
  team: (norm(c.team || "").split(/[^a-z]+/)[0] || "")
}));
function candidates(text) {
  const t = norm(text);
  const nums = new Set((t.match(/\d{1,3}/g) || []).map(x => String(parseInt(x, 10))));
  const out = [];
  for (const s of SCORING) {
    let sc = 0;
    if (s.idre) { if (s.idre.test(t)) sc += 4; }
    else if (nums.has(s.c.n)) sc += 2;
    if (s.parts.some(p => t.includes(p))) sc += 3;
    if (s.kw.length) { const hit = s.kw.filter(w => t.includes(w)).length; if (hit / s.kw.length >= 0.5) sc += 2; }
    if (s.team.length >= 4 && t.includes(s.team)) sc += 1;
    if (sc >= 3 || (sc >= 2 && !s.c.name && !s.kw.length)) out.push({ c: s.c, sc });
  }
  out.sort((a, b) => b.sc - a.sc || (isBase(b.c) - isBase(a.c)));
  return out.slice(0, 10);
}
async function prep(file) {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc);
  const x = cv.getContext("2d");
  x.drawImage(bmp, 0, 0, cv.width, cv.height);
  const im = x.getImageData(0, 0, cv.width, cv.height), d = im.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) { const g = (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) | 0; d[i] = d[i + 1] = d[i + 2] = g; if (g < lo) lo = g; if (g > hi) hi = g; }
  const k = hi > lo ? 255 / (hi - lo) : 1;
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = (d[i] - lo) * k;
  x.putImageData(im, 0, 0);
  return cv;
}
function invertCanvas(c) {
  const o = document.createElement("canvas");
  o.width = c.width; o.height = c.height;
  const x = o.getContext("2d");
  x.drawImage(c, 0, 0);
  const im = x.getImageData(0, 0, o.width, o.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
  x.putImageData(im, 0, 0);
  return o;
}
let ocrWorker = null, ocrProg = null;
async function getWorker() {
  if (!window.Tesseract) await loadScript(TESS_LIB);
  const T = window.Tesseract;
  if (!T.createWorker) return null;
  if (!ocrWorker) {
    // modo 11 = texto disperso: apanha números soltos em qualquer canto da carta
    ocrWorker = T.createWorker("eng", 1, { logger: m => ocrProg && ocrProg(m) })
      .then(async w => { await w.setParameters({ tessedit_pageseg_mode: "11" }); return w; })
      .catch(e => { ocrWorker = null; throw e; });
  }
  return ocrWorker;
}
async function ocrImage(file, onProg) {
  ocrProg = onProg;
  const w = await getWorker();
  let gray = null;
  try { gray = await prep(file); } catch (e) { gray = null; }
  // duas leituras: normal e com as cores invertidas (cartas escuras/foil têm letras claras)
  const srcs = gray ? [gray, invertCanvas(gray)] : [file];
  let text = "";
  for (const s of srcs) {
    const r = w ? await w.recognize(s) : await window.Tesseract.recognize(s, "eng", { logger: m => onProg && onProg(m) });
    text += "\n" + ((r && r.data && r.data.text) || "");
  }
  return text;
}
function searchCards(q) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return CARDS.filter(c => { const hay = norm([c.n, c.name, c.team, c.sub].join(" ")); return words.every(w => hay.includes(w)); })
    .slice(0, 12).map(c => ({ c }));
}
function openScan() {
  const m = modal(`<h2>Ler carta</h2>
    <p class="hint">Fotografa a carta com boa luz e sem reflexos, de modo a ver o número e o nome. Depois confirmas qual é a carta certa.</p>
    <div class="row"><label class="btn primary">${icon("camera")} Fotografar<input type="file" id="sh1" accept="image/*" capture="environment" hidden></label>
    <label class="btn">${icon("image")} Galeria<input type="file" id="sh2" accept="image/*" hidden></label></div>
    <p class="hint" id="sst"></p><div id="sres"></div>
    <details id="sraw" hidden><summary>Texto lido (para diagnóstico)</summary><pre id="stxt" style="white-space:pre-wrap;font-size:12px"></pre></details>
    <p class="hint" style="margin-top:14px">Se não encontrar a carta, escreve o número ou o nome do piloto:</p>
    <form id="smf" class="row" style="margin-top:0"><input type="text" id="smi" placeholder="ex.: 4, GU 1 ou norris hero" style="flex:1;width:auto"><button class="btn" type="submit">Procurar</button></form>
    <div class="row"><button class="btn" id="sx">Fechar</button></div>`);
  const st = s => m.querySelector("#sst").textContent = s;
  const show = (list, emptyMsg) => {
    m.querySelector("#sres").innerHTML = list.length
      ? list.map((x, i) => candRow(x.c, 1, i === 0)).join("")
      : `<p class="bad">${esc(emptyMsg)}</p>`;
  };
  const onFile = async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    m.querySelector("#sres").innerHTML = "";
    st("A ler a imagem… na primeira vez demora mais, porque descarrega o leitor.");
    try {
      const text = await ocrImage(f, p => { if (p && p.status) st(`${p.status} ${Math.round((p.progress || 0) * 100)}%`); });
      m.querySelector("#stxt").textContent = text; m.querySelector("#sraw").hidden = false;
      st("");
      show(candidates(text), "Não reconheci nenhuma carta. Tenta outra foto, com mais luz e mais perto, ou escreve o número em baixo.");
    } catch (err) { st("Não consegui ler a imagem (" + (err.message || err) + "). Podes escrever o número em baixo."); }
  };
  m.querySelector("#sh1").addEventListener("change", onFile);
  m.querySelector("#sh2").addEventListener("change", onFile);
  m.querySelector("#smf").addEventListener("submit", e => {
    e.preventDefault();
    const val = m.querySelector("#smi").value;
    const r = parseBulk(val);
    if (r.list.length && !r.bad.length) show(r.list.map(x => ({ c: x.card })), "");
    else show(searchCards(val), "Nada encontrado. Tenta só o apelido do piloto, por exemplo norris.");
  });
  m.querySelector("#sres").addEventListener("click", e => {
    const b = e.target.closest("[data-add]"); if (!b) return;
    const c = BYID[compact(b.dataset.add)];
    addCard(c.n, 1);
    toast(`#${c.n} ${titleOf(c)} (×${have.get(c.n)})`, "check");
    m.querySelector("#sres").innerHTML = "";
    m.querySelector("#smi").value = "";
    st("Adicionada. Fotografa a seguinte.");
  });
  m.querySelector("#sx").onclick = m.close;
}

// ---------- Lista ----------
const state = { f: "all", q: "", g: "all" };
const closed = new Set();
function visible(c) {
  if (state.g === "base" && !isBase(c)) return false;
  if (state.g === "extra" && isBase(c)) return false;
  const h = have.has(c.n);
  if (state.f === "have" && !h) return false;
  if (state.f === "miss" && h) return false;
  if (state.f === "dup" && have.get(c.n) < 2) return false;
  if (viewing && /^c_/.test(state.f) && ("c_" + cmpState(c.n)) !== state.f) return false;   // comparação
  if (state.f === "get" && !(have.get(c.n) > 1 && !mine.has(c.n))) return false;     // vista de amigo: ele repete e eu não tenho
  if (state.f === "give" && !(mine.get(c.n) > 1 && !have.has(c.n))) return false;    // vista de amigo: eu repito e ele não tem
  if (state.q) {
    const hay = norm([c.n, c.name, c.team, c.sub].join(" "));
    return state.q.split(/\s+/).every(w => hay.includes(w));
  }
  return true;
}
// ---------- Confirmação ao adicionar / remover ----------
const CONFIRM_KEY = "turbo-attax-f1-2026-confirm";
let confirmOn = lsGet(CONFIRM_KEY) !== "0";
$("cfm").checked = confirmOn;
$("cfm").addEventListener("change", e => { confirmOn = e.target.checked; lsSet(CONFIRM_KEY, confirmOn ? "1" : "0"); });
function alertBox(title, msg) { const m = modal(`<h2>${esc(title)}</h2><p class="hint">${esc(msg)}</p><div class="row"><button class="btn primary" id="aok">OK</button></div>`); m.querySelector("#aok").onclick = m.close; }
function askBox(title, detail, okLabel, isAdd, onOk) {
  const m = modal(`<h2>${esc(title)}</h2><p style="margin:6px 0 4px">${detail}</p>
    <div class="row"><button class="btn ${isAdd ? "ok" : "primary"}" id="ay">${esc(okLabel)}</button><button class="btn" id="an">Cancelar</button></div>`);
  m.querySelector("#an").onclick = m.close;
  m.querySelector("#ay").onclick = () => { m.close(); onOk(); };
  m.querySelector("#ay").focus();
}
function changeQty(n, next) {
  next = Math.max(0, Math.min(99, next));
  const cur = have.get(n);
  if (next === cur) return;
  const apply = () => { have.set(n, next); save(); render(); if (window.BinderFX) BinderFX.qty(n, cur || 0, next); };
  if (!confirmOn) {
    apply();
    toast(next > cur ? `#${n} adicionada` : `#${n} removida`, next > cur ? "plus" : "minus", { label: "Desfazer", fn: () => { have.set(n, cur); save(); render(); } });
    return;
  }
  const c = BYID[compact(n)];
  const what = `<b>#${esc(c.n)} · ${esc(titleOf(c))}</b><br><span class="hint">${esc(cleanSub(c.sub))}</span>`;
  if (cur === 0) askBox("Adicionar carta?", what, "Adicionar", true, apply);
  else if (next > cur) askBox("Adicionar mais uma?", `${what}<br>×${cur} → ×${next}`, "Adicionar", true, apply);
  else if (next === 0) askBox("Remover carta?", what, "Remover", false, apply);
  else askBox("Remover uma cópia?", `${what}<br>×${cur} → ×${next}`, "Remover", false, apply);
}

// ---------- Imagens das séries (pasta img/ ao lado deste ficheiro) ----------
const IMG_EXTS = ["jpg", "png", "webp"];
const thumbCache = {};   // slug -> url | null (não existe) | "pending"
const slugOf = sub => norm(cleanSub(sub)).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
function findThumb(slug, cb) {
  if (slug in thumbCache) return;
  thumbCache[slug] = "pending";
  let i = 0;
  const img = new Image();
  const next = () => {
    if (i >= IMG_EXTS.length) { thumbCache[slug] = null; return; }
    const url = `img/${slug}.${IMG_EXTS[i++]}`;
    img.onload = () => { thumbCache[slug] = url; cb(url); };
    img.onerror = next;
    img.src = url;
  };
  next();
}
function hydrateThumbs() {
  document.querySelectorAll(".thumb[data-slug]").forEach(el => {
    const slug = el.dataset.slug;
    if (slug in thumbCache) return;
    findThumb(slug, url => {
      document.querySelectorAll(`.thumb[data-slug="${slug}"]`).forEach(x => {
        if (x.tagName === "IMG") return;
        const im = document.createElement("img");
        im.className = "thumb"; im.dataset.slug = slug; im.src = url; im.alt = x.dataset.alt || "";
        x.replaceWith(im);
      });
    });
  });
}
function openImg(src, title) {
  const m = modal(`<h2>${esc(title)}</h2><img src="${esc(src)}" alt="" style="width:100%;border-radius:10px;margin-top:8px"><div class="row"><button class="btn" id="ix">Fechar</button></div>`);
  m.querySelector("#ix").onclick = m.close;
}
// ---------- Probabilidades (dados do verso de um pack Turbo Attax F1 2026) ----------
const ODDS = [
  { t: "Base", n: 128, per: "8 por pack" },
  { t: "Foil e Holographic", n: 160, per: "4 por pack" },
  { t: "100 Club", n: 9, one: 12 },
  { t: "Black Edge Edition", n: 9, one: 16 },
  { t: "Turbo Chrome", n: 25, one: 24, note: "inclui as paralelas numeradas: Green /99, Gold /50, Orange /25, Red /5 e Superfractor 1 de 1" },
  { t: "Diamond Infinity", n: 9, one: 32 },
  { t: "The Winning Formula", n: 1, one: 250 },
  { t: "F1 Gold", n: 11, one: 384 },
  { t: "Limited Edition", n: 16, hero: true, note: "2 por Hero Pack. Os Hero Packs (1 em 24 packs) só existem dentro de caixas de expositor, por isso não saem em latas" }
];
function fmtPct(x) {
  const v = x * 100;
  if (v > 99.9) return "> 99,9%";
  return v.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
}
function oddsRows(p) {
  return ODDS.map(o => {
    let cells;
    if (o.per) cells = `<td>${o.per}</td><td>garantidas</td>`;
    else if (o.one) cells = `<td>1 em ${o.one} packs</td><td><b>${fmtPct(1 - Math.pow(1 - 1 / o.one, p))}</b></td>`;
    else cells = `<td>só Hero Packs</td><td>—</td>`;
    return `<tr><td><b>${esc(o.t)}</b>${o.note ? `<br><span class="hint">${esc(o.note)}</span>` : ""}</td><td>${o.n}</td>${cells}</tr>`;
  }).join("");
}
function openOdds() {
  const m = modal(`<h2>Probabilidades</h2>
    <p class="hint">Chance de sair <b>pelo menos uma</b> carta de cada tipo, conforme o número de packs de 12 cartas que abrires. Os números são os impressos no verso de um pack Turbo Attax F1 2026.</p>
    <div class="row" style="margin-top:0">
      <label>Packs: <input type="number" id="opk" min="1" max="999" value="4" style="width:80px"></label>
      <button class="btn" data-p="1">1</button><button class="btn" data-p="4">Mega Tin</button><button class="btn" data-p="6">Super Tin</button><button class="btn" data-p="8">Bundle</button><button class="btn" data-p="24">Caixa</button>
    </div>
    <table><thead><tr><td></td><td><b>Cartas</b></td><td><b>Por pack</b></td><td><b>Chance</b></td></tr></thead><tbody id="obody">${oddsRows(4)}</tbody></table>
    <p class="hint" style="margin-top:12px">Packs por embalagem: uma Mega Tin tem 48 cartas (4 packs de 12), uma Super Tin tem 72 (6 packs) e o Bundle são 2 Mega Tins (8 packs). Os 4 e 6 packs vêm dos títulos de listagens de lojas, a Topps não o diz diretamente. Cada pack é tratado como independente.</p>
    <p class="hint"><b>Fora destas probabilidades:</b> cada Mega Tin traz 4 cartas exclusivas da própria lata (Guardians of the Grid ou Sunshine State) e a Super Tin traz 8 Greats of the Grid. As latas têm ainda a hipótese de um Relic (Manufactured Relic nas Mega Tins; Manufactured ou Raceday Relic na Super Tin), sem probabilidade publicada.</p>
    <p class="hint"><b>Autógrafos:</b> existem como variantes 1 de 1 de algumas cartas Limited Edition. Nenhuma das fontes que li diz que saem em latas, e o verso do pack indica que as Limited Edition vêm em Hero Packs, só disponíveis em caixas de expositor. Não consegui confirmar nem excluir de vez, mas não contes com isso nas latas.</p>
    <p class="hint">A Topps avisa que o conteúdo real e as probabilidades podem variar.</p>
    <div class="row"><button class="btn" id="ox">Fechar</button></div>`);
  const inp = m.querySelector("#opk");
  const upd = () => { const p = Math.max(1, Math.min(999, parseInt(inp.value, 10) || 1)); m.querySelector("#obody").innerHTML = oddsRows(p); };
  inp.addEventListener("input", upd);
  m.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => { inp.value = b.dataset.p; upd(); }));
  m.querySelector("#ox").onclick = m.close;
}
const GROUP_COLOR = sub =>
  /GUARDIANS|SUNSHINE|GREATS|LIMITED|BLACK GOLD/.test(sub) ? "#a66bff" :
  /RELIC/.test(sub) ? "#ff9f1a" :
  /CHROME|DIAMOND|GOLD|100 CLUB|BLACK EDGE|WINNING|SIGNATURE|STRATEGY/.test(sub) ? "#f5c518" : "#e10600";

// ---------- Caderneta (páginas de 3x3) ----------
const VIEW_KEY = "turbo-attax-f1-2026-view", BPAGE_KEY = "turbo-attax-f1-2026-bpage";
let view = lsGet(VIEW_KEY) === "binder" ? "binder" : "list";
let bpage = parseInt(lsGet(BPAGE_KEY) || "0", 10) || 0;
const mq = (window.matchMedia && window.matchMedia("(min-width: 900px)")) || { matches: true };
let BPAGES = null, BJUMPS = null;
function buildBinder() {
  const base = CARDS.filter(isBase), extras = CARDS.filter(c => !isBase(c));
  const pages = [], jumps = [{ label: "Início · cartas 1–99 (equipas e pilotos)", page: 0 }];
  const push = (arr, name) => {
    for (let i = 0; i < arr.length; i += 9) {
      const cs = arr.slice(i, i + 9);
      pages.push({ cards: cs, title: name ? `${name} ${cs[0].n}–${cs[cs.length - 1].n}` : `#${cs[0].n}–#${cs[cs.length - 1].n}` });
    }
  };
  push(base);   // a ordem do set base é a ordem numérica da checklist
  let prev = null;
  base.forEach((c, i) => { if (i >= 99 && c.sub !== prev) jumps.push({ label: `${cleanSub(c.sub)} (#${c.n})`, page: Math.floor(i / 9) }); prev = c.sub; });
  const groups = [], gi = {};
  for (const c of extras) { if (!(c.sub in gi)) { gi[c.sub] = groups.length; groups.push([]); } groups[gi[c.sub]].push(c); }
  for (const g of groups) {   // cada série especial começa numa página nova
    jumps.push({ label: `${cleanSub(g[0].sub)} (extra)`, page: pages.length });
    push(g, cleanSub(g[0].sub));
  }
  BPAGES = pages; BJUMPS = jumps;
}
const perView = () => (mq.matches ? 2 : 1);
const isNew = n => !viewing && have.has(n) && !!stamps[n] && !placed[n];   // azul = adicionada e ainda por pôr na caderneta
function ago(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return "agora mesmo"; if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60); if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24); return `há ${d} dia${d > 1 ? "s" : ""}`;
}
function whenStr(ts) { const d = new Date(ts), p = x => String(x).padStart(2, "0"); return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function markPlaced() {
  const ids = Object.keys(stamps).filter(isNew); if (!ids.length) return;
  const k = ids.length;
  askBox("Já estão na caderneta?", `${k} carta${k > 1 ? "s" : ""} azul${k > 1 ? "is passam" : " passa"} à cor normal. Faz isto só depois de ${k > 1 ? "as" : "a"} pores na caderneta física.`, "Sim, já estão", true, () => {
    suppressStamp = true; ids.forEach(n => { placed[n] = Date.now(); markDirty(n); }); suppressStamp = false;
    saveStamps(); renderBinder(); if (window.BinderFX) BinderFX.placed(ids); toast(`${k} carta${k > 1 ? "s marcadas" : " marcada"} como já na caderneta`);
  });
}
function openHistory() {
  const items = Object.keys(stamps).filter(n => have.has(n) && BYID[compact(n)]).sort((a, b) => stamps[b] - stamps[a]);
  const undated = CARDS.filter(c => have.has(c.n) && !stamps[c.n]).length;
  const pend = items.filter(isNew).length;
  const m = modal(`<h2>Histórico da caderneta</h2>
    <p class="hint">Todas as cartas pela data em que as adicionaste. Só conta a primeira vez que a carta entra; repetidas não mudam a data.${hasAddedAt ? "" : " <b>Aviso:</b> a coluna added_at ainda não existe no Supabase, por isso as datas só ficam neste aparelho."}${hasAddedAt && !hasPlacedAt ? " <b>Aviso:</b> falta a coluna placed_at no Supabase (ver caderneta.sql): o “já na caderneta” só fica neste aparelho." : ""}</p>
    <div class="seg" id="hflt" style="width:100%;display:flex"><button data-h="all" class="on" style="flex:1">Todas (${items.length})</button><button data-h="new" style="flex:1">Por pôr (${pend})</button><button data-h="done" style="flex:1">Na caderneta (${items.length - pend})</button></div>
    <div id="hbody" style="margin-top:10px"></div>
    ${undated ? `<p class="hint">+ ${undated} carta${undated > 1 ? "s" : ""} sem data (já as tinhas antes de existir o histórico).</p>` : ""}
    <div class="row"><button class="btn" id="hx">Fechar</button></div>`);
  const draw = mode => {
    const list = items.filter(n => mode === "all" || (mode === "new") === isNew(n)).slice(0, 400);
    if (!list.length) { m.querySelector("#hbody").innerHTML = `<p class="hint">${mode === "new" ? "Não há cartas por pôr na caderneta." : "Nada para mostrar."}</p>`; return; }
    let out = "", day = "";
    for (const n of list) {
      const c = BYID[compact(n)], d = new Date(stamps[n]), lbl = d.toLocaleDateString("pt-PT", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
      if (lbl !== day) { day = lbl; out += `<div class="hday">${esc(lbl)}</div>`; }
      const pad = x => String(x).padStart(2, "0");
      out += `<div class="hrow"><span class="ht">${pad(d.getHours())}:${pad(d.getMinutes())}</span><span class="hc"><b>#${esc(c.n)}</b> ${esc(titleOf(c))}<br><span class="hint">${esc(cleanSub(c.sub))}</span></span><span class="hs ${isNew(n) ? "pend" : "done"}">${isNew(n) ? "por pôr" : `${icon("check")} na caderneta`}</span></div>`;
    }
    m.querySelector("#hbody").innerHTML = out;
  };
  draw("all");
  m.querySelector("#hflt").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; m.querySelectorAll("#hflt button").forEach(x => x.classList.toggle("on", x === b)); draw(b.dataset.h); });
  m.querySelector("#hx").onclick = m.close;
}
function cmpState(n) { const a = have.has(n), m = mine && mine.has(n); return a && m ? "both" : a ? "his" : m ? "mine" : "none"; }
function cmpTag(n, s) {
  const mq = mine.get(n);
  return `<span class="cmpt">${{ both: "Ambos", his: "Só ele", mine: "Só eu", none: "Nenhum" }[s]}${mq > 1 ? ` · eu ×${mq}` : ""}</span>`;
}
const FOIL_RE = /CHROME|DIAMOND|100 CLUB|BLACK EDGE|WINNING|SIGNATURE|STRATEGY/;
const SPECIAL_RE = /GUARDIANS|SUNSHINE|GREATS|LIMITED|BLACK GOLD/;
const foilKind = sub => /RELIC/.test(sub) ? "relic" : /F1® GOLD|BLACK GOLD/.test(sub) ? "gold" : SPECIAL_RE.test(sub) ? "special" : FOIL_RE.test(sub) ? "chrome" : "";
const TEAM_COL = [[/McLaren/, "#ff8000"], [/Mercedes/, "#00b8a6"], [/Ferrari/, "#e8002d"], [/Red Bull/, "#3671c6"], [/Williams/, "#2fa8d0"], [/Haas/, "#8a8f96"],
  [/Racing Bulls/, "#5a82f0"], [/Aston Martin/, "#1f8a68"], [/Audi/, "#b5372b"], [/Alpine/, "#2293d1"], [/Cadillac/, "#b8913c"], [/Sauber/, "#2fbf4a"]];
const cardColor = c => { const s = c.team || titleOf(c), m = TEAM_COL.find(([re]) => re.test(s)); return m ? m[1] : GROUP_COLOR(c.sub); };
function tcardHtml(c, q, i) {
  const fk = foilKind(c.sub);
  return `<div class="tcard${fk ? " foil foil-" + fk : ""}" style="--ac:${cardColor(c)}${i != null ? ";--i:" + i : ""}" data-k="${esc(c.n)}">
    <i class="tc-band"></i><b class="tc-num">#${esc(c.n)}</b>
    <span class="tc-name">${esc(titleOf(c))}</span>
    ${c.name && c.team ? `<span class="tc-team">${esc(c.team.replace(/ Formula 1® Team| F1® Team|®/g, ""))}</span>` : ""}
    <span class="tc-sub">${esc(cleanSub(c.sub))}</span>
    ${fk ? `<i class="tc-foil"></i>` : ""}${q > 1 ? `<b class="pq">×${q}</b>` : ""}</div>`;
}
function pocketHtml(c, i) {
  const q = have.get(c.n), nw = isNew(c.n);
  const cs = viewing && state.cmp ? cmpState(c.n) : "";
  return `<div class="pk${q ? " have" : ""}${nw ? " new" : ""}${cs ? " cmp-" + cs : ""}" data-n="${esc(c.n)}" style="--ac:${GROUP_COLOR(c.sub)}" title="#${esc(c.n)} · ${esc(titleOf(c))}" tabindex="0" role="button" aria-pressed="${q ? "true" : "false"}">
    ${q ? tcardHtml(c, q, i % 9) : `<span class="pk-ph"><b>#${esc(c.n)}</b><span>${esc(titleOf(c))}</span></span>`}
    ${nw ? `<b class="pnew">NOVA</b>` : ""}<i class="pk-sleeve"></i></div>`;
}
// bpage = índice (0 = página 1) da página da esquerda; no computador pode ser -1: a página 1 fica sozinha à direita
function normPage(p, per, P) {
  p = Math.max(0, Math.min(p, P - 1));
  if (per === 2) { const v = p + 1; return v - (v % 2) - 1; }
  return p;
}
function renderBinder() {
  if (!BPAGES) buildBinder();
  const per = perView(), P = BPAGES.length;
  bpage = normPage(bpage, per, P);
  const idxs = []; for (let k = 0; k < per; k++) idxs.push(bpage + k);
  const coreAll = CARDS.filter(c => !isExtra(c)), pctCore = Math.round(coreAll.filter(c => have.has(c.n)).length / coreAll.length * 100);
  const owner = viewing ? viewing.email.split("@")[0] : "A minha coleção";
  const pages = idxs.filter(i => i < P).map(i => {
    if (i < 0) return `<div class="bp inner"><img src="${esc(document.querySelector(".logo").getAttribute("src"))}" alt=""><div class="bi-l">Caderneta${viewing ? " de" : ""}</div><div class="bi-n">${esc(owner)}</div><div class="bi-p">${pctCore}<small>%</small></div><div class="bi-s">do set completo</div></div>`;
    const pg = BPAGES[i];
    const got = pg.cards.filter(c => have.has(c.n)).length, full = got === pg.cards.length;
    let cells = pg.cards.map(pocketHtml).join("");
    for (let k = pg.cards.length; k < 9; k++) cells += `<div class="pk blank"></div>`;
    const ring = full ? icon("trophy") : `<svg class="pring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" class="trk"/><circle cx="10" cy="10" r="8" class="val" stroke-dasharray="${(50.27 * got / pg.cards.length).toFixed(2)} 50.27"/></svg>`;
    return `<div class="bp${full ? " full" : ""}"><div class="bph">${ring}<span>Página ${i + 1} · ${esc(pg.title)}</span><b>${got}/${pg.cards.length}</b></div><div class="bg">${cells}</div></div>`;
  });
  const rings = `<div class="rings" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;
  const spread = per === 1 ? rings + pages.join("") : pages.length === 2 ? pages[0] + rings + pages[1] : pages[0] + rings;
  const firstReal = Math.max(bpage, 0), lastReal = Math.min(bpage + per - 1, P - 1);
  let cur = 0; BJUMPS.forEach((j, i) => { if (j.page <= firstReal) cur = i; });
  $("binder").innerHTML = `<div class="bnav">
      <button class="ibtn" data-b="prev" aria-label="Página anterior"${firstReal === 0 ? " disabled" : ""}>${icon("chev-left")}</button>
      <span class="info">Página${lastReal > firstReal ? "s" : ""} ${firstReal + 1}${lastReal > firstReal ? "–" + (lastReal + 1) : ""} de ${P}</span>
      <button class="ibtn" data-b="next" aria-label="Página seguinte"${lastReal >= P - 1 ? " disabled" : ""}>${icon("chev-right")}</button>
      <select id="bj" title="Ir para…">${BJUMPS.map((j, i) => `<option value="${j.page}"${i === cur ? " selected" : ""}>${esc(j.label)}</option>`).join("")}</select>
      ${viewing ? "" : `<button class="ibtn" id="hist" aria-label="Histórico" title="Histórico">${icon("history")}</button>`}
    </div>
    <div class="album-stage"><div class="binder${per === 1 ? " one" : ""}">${spread}</div></div>
    <p class="hint" style="text-align:center;margin-top:14px">Cartas pela ordem da checklist; cada série especial começa numa página nova. ${viewing ? "Vista só de leitura." : "Toca num bolso para marcar ou desmarcar a carta."}</p>`;
  const nn = Object.keys(stamps).filter(isNew).length;
  if (!viewing) $("binder").insertAdjacentHTML("afterbegin", `<div class="legend"><span><i class="sw"></i> Por pôr na caderneta${nn ? ` · <b>${nn}</b>` : ""}</span>${nn ? `<button class="btn" id="placed">${icon("check")} Já as pus na caderneta</button>` : ""}</div>`);
}
function applyView() {
  document.body.classList.toggle("bv", view === "binder");
  $("vw").dataset.on = view;
  document.querySelectorAll("#vw button").forEach(b => b.classList.toggle("on", b.dataset.v === view));
  if (view === "binder") renderBinder();
  if (view === "binder" && window.BinderFX) BinderFX.enter();
}
function goPage(p) { const from = bpage; bpage = p; if (window.BinderFX) BinderFX.turn(from, renderBinder); else renderBinder(); lsSet(BPAGE_KEY, String(bpage)); }
$("vw").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  view = b.dataset.v; lsSet(VIEW_KEY, view); applyView(); window.scrollTo(0, 0);
});
$("binder").addEventListener("click", e => {
  if (e.target.closest("#hist")) { openHistory(); return; }
  if (e.target.closest("#placed")) { markPlaced(); return; }
  const pk = e.target.closest(".pk[data-n]");
  if (pk) { const n = pk.dataset.n; changeQty(n, have.has(n) ? 0 : 1); return; }
  const nb = e.target.closest("[data-b]");
  if (nb) goPage(bpage + (nb.dataset.b === "next" ? 1 : -1) * perView());
});
$("binder").addEventListener("change", e => { if (e.target.id === "bj") goPage(parseInt(e.target.value, 10)); });
let tx = null, ty = null;
$("binder").addEventListener("touchstart", e => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
$("binder").addEventListener("touchend", e => {
  if (tx === null) return;
  const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
  if (Math.abs(dx) > 60 && Math.abs(dy) < 40) goPage(bpage + (dx < 0 ? 1 : -1) * perView());
}, { passive: true });
document.addEventListener("keydown", e => {
  if (view !== "binder" || topModal()) return;
  if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) return;
  if (e.key === "ArrowRight") goPage(bpage + perView());
  else if (e.key === "ArrowLeft") goPage(bpage - perView());
});
if (mq.addEventListener) mq.addEventListener("change", () => { if (view === "binder") renderBinder(); });

// ---------- Lista ----------
function render() {
  const groups = [], idx = {};
  for (const c of CARDS) {
    if (!(c.sub in idx)) { idx[c.sub] = groups.length; groups.push({ sub: c.sub, all: [], shown: [] }); }
    const g = groups[idx[c.sub]];
    g.all.push(c);
    if (visible(c)) g.shown.push(c);
  }
  let html = "";
  for (const g of groups) {
    if (!g.shown.length) continue;
    const got = g.all.filter(c => have.has(c.n)).length;
    const info = EXTRA_INFO[g.sub];
    const first = g.all[0].n, last = g.all[g.all.length - 1].n;
    const slug = slugOf(g.sub), tu = thumbCache[slug], title = cleanSub(g.sub);
    const thumb = tu && tu !== "pending"
      ? `<img class="thumb" data-slug="${slug}" src="${esc(tu)}" alt="${esc(title)}">`
      : `<span class="thumb ph" data-slug="${slug}" data-alt="${esc(title)}"></span>`;
    html += `<details data-s="${esc(g.sub)}" style="--ac:${GROUP_COLOR(g.sub)}"${closed.has(g.sub) ? "" : " open"}><summary>
      ${thumb}
      <span class="st"><span class="stn">${esc(title)}</span><small class="rng">${esc(first)}–${esc(last)}</small>
        <span class="mp"><i style="width:${(got / g.all.length * 100).toFixed(1)}%"></i></span></span>
      ${info ? `<span class="tag">${esc(info)}</span>` : ""}
      <span class="cnt${got === g.all.length ? " done" : ""}">${got === g.all.length ? icon("check") : ""}${got}/${g.all.length}</span>
      <span class="sacts"><button class="mini" data-act="all" data-s="${esc(g.sub)}" aria-label="Marcar todas" title="Marcar todas">${icon("check-all")}</button><button class="mini" data-act="none" data-s="${esc(g.sub)}" aria-label="Limpar série" title="Limpar série">${icon("eraser")}</button></span>
      <span class="chev" aria-hidden="true">${icon("chev-down")}</span>
    </summary><div class="grid">`;
    for (const c of g.shown) {
      const q = have.get(c.n);
      const cs = viewing && state.cmp ? cmpState(c.n) : "";
      const ts = viewing && state.f === "get" ? (tradeSel.has(c.n) ? " tsel sel" : " tsel") : "";
      html += `<div class="c${q ? " have" : ""}${cs ? " cmp-" + cs : ""}${ts}" data-n="${esc(c.n)}" tabindex="0" role="button" aria-pressed="${q ? "true" : "false"}">${cs ? cmpTag(c.n, cs) : ""}
        <span class="n">#${esc(c.n)}${q > 1 ? ` <b class="dupb">×${q}</b>` : ""}</span><span class="nm">${esc(titleOf(c))}</span>${c.name && c.team ? `<span class="tm">${esc(c.team)}</span>` : ""}
        ${q ? `<span class="qs"><button class="qb" data-d="-1" aria-label="Menos uma" title="Menos uma">${icon("minus")}</button><b>${q}</b><button class="qb" data-d="1" aria-label="Mais uma" title="Mais uma">${icon("plus")}</button></span>` : ""}</div>`;
    }
    html += `</div></details>`;
  }
  $("main").innerHTML = html || `<div class="empty">${icon("search")}<p>Nenhuma carta encontrada.</p></div>`;
  updateTotal();
  hydrateThumbs();
  if (view === "binder") renderBinder();
}
// Os 100% são a caderneta: set base (1–353) + as exclusivas das latas (Guardians, Sunshine State, Greats of the Grid).
// Limited Editions, Black Gold e Relics ficam numa barra extra à parte e não entram nos 100%.
const EXTRA_RE = /^(LIMITED EDITIONS|BLACK GOLD|MANUFACTURED RELICS|RACEDAY RELICS)/;
const isExtra = c => EXTRA_RE.test(c.sub);
function updateTotal() {
  const core = CARDS.filter(c => !isExtra(c)), xtra = CARDS.filter(isExtra);
  const n = core.filter(c => have.has(c.n)).length, nx = xtra.filter(c => have.has(c.n)).length;
  const pct = n / core.length * 100, pctx = xtra.length ? nx / xtra.length * 100 : 0;
  let spare = 0, all = 0;
  for (const c of CARDS) { const q = have.get(c.n); all += q; if (q > 1) spare += q - 1; }
  $("total").textContent = `${n} / ${core.length} (${pct.toFixed(1)}%)` + (spare ? ` · ${spare} repetidas` : "");
  $("total").title = `Caderneta: set base + exclusivas das latas. ${all} cartas no total, contando repetidas e extras.`;
  $("barfill").style.width = pct + "%";
  $("total2").textContent = `Extras ${nx} / ${xtra.length}`;
  $("total2").title = "Limited Editions, Black Gold e Relics: não contam para os 100% da caderneta.";
  $("barfill2").style.width = pctx + "%";
  $("sHave").textContent = n; $("sMiss").textContent = core.length - n; $("sDup").textContent = spare;
}



// ---------- Amigos (ver a coleção do outro, só leitura, e trocas) ----------
const FR_ERR = e => /function|schema cache|does not exist|relation/i.test((e && e.message) || "") ? "Falta correr o SQL de amigos no Supabase (ficheiro amigos.sql)." : ((e && e.message) || String(e));
const SEEN_TR = "turbo-attax-f1-2026-seentrades";
async function trList() { const { data, error } = await sb.rpc("my_trades"); if (error) throw error; return data || []; }
const TR_ERR = { not_friends: "Já não estão ligados.", bad_request: "Pedido inválido.", too_many_pending: "Já tens 5 pedidos pendentes a este amigo.", nothing_available: "Essas cartas já não estão disponíveis (ele deixou de as repetir ou já as tens).", not_logged_in: "Inicia sessão." };
async function frList() { const { data, error } = await sb.rpc("my_friends"); if (error) throw error; return data || []; }
async function refreshFriendBadge() {
  const b = $("frd"); if (!b) return;
  let n = 0, inc = [];
  try {
    if (sb && session) {
      n = (await frList()).filter(f => f.status === "pending" && f.incoming).length;
      try {
        const tr = await trList();
        inc = tr.filter(t => t.status === "pending" && t.incoming); n += inc.length;
        // pedidos meus que o amigo aceitou entretanto: atualiza a minha coleção e avisa
        let seen = []; try { seen = JSON.parse(lsGet(SEEN_TR) || "[]"); } catch (e) {}
        const fresh = tr.filter(t => t.status === "accepted" && !t.incoming && !seen.includes(t.id));
        if (fresh.length) {
          lsSet(SEEN_TR, JSON.stringify(seen.concat(fresh.map(t => t.id)).slice(-200)));
          const k = fresh.reduce((a, t) => a + (t.moved || []).length, 0);
          toast(k ? `${fresh[0].email.split("@")[0]} aceitou o pedido: ${k} carta${k > 1 ? "s" : ""} nova${k > 1 ? "s" : ""} na tua coleção` : "Pedido aceite");
          if (!viewing) syncNow();
        }
      } catch (e) {}
    }
  } catch (e) {}
  renderTNote(inc);
  b.innerHTML = `${icon("users")}${n ? `<b class="bdg">${n}</b>` : ""}`;
}
const FV_OPTS = [["all", "Todas as cartas dele"], ["c_both", "Ambos têm"], ["c_his", "Só ele tem"], ["c_mine", "Só eu tenho"], ["c_none", "Nenhum tem"], ["get", "Repetidas dele que me faltam"], ["give", "Minhas repetidas que lhe faltam"]];
function fvPanelHtml(cnt) {
  const row = k => `<button class="opt" data-sel="${k}"><span>${FV_OPTS.find(o => o[0] === k)[1]}</span><b>${cnt[k] == null ? "" : cnt[k]}</b></button>`;
  return `<label class="sw"><input type="checkbox" id="fcmpchk"> Mostrar etiquetas de comparação nas cartas</label>
    <div class="plbl">Mostrar</div>${row("all")}${["c_both", "c_his", "c_mine", "c_none"].map(row).join("")}
    <div class="plbl">Trocas</div>${row("get")}${row("give")}`;
}
async function enterFriend(f) {
  toast("A carregar a coleção…");
  let rows;
  try { const { data, error } = await sb.rpc("friend_collection", { p_friend: f.other_id }); if (error) throw error; rows = data || []; }
  catch (e) { toast(FR_ERR(e)); return; }
  if (!viewing) { mine = have; mineStamps = stamps; }
  const m = {}, st = {};
  for (const r of rows) { const c = BYID[compact(r.card_id)]; if (c && r.qty > 0) { m[c.n] = r.qty; rawIds[c.n] = r.card_id; if (r.added_at) st[c.n] = Date.parse(r.added_at) || 0; } }
  tradeSel.clear();
  viewing = f;
  have = new Collection(m); have.onchange = null; stamps = st;
  state.f = "all"; state.cmp = false;
  document.querySelectorAll("#flt button").forEach(x => x.classList.toggle("on", x.dataset.f === "all")); updFilterBtn();
  $("fbn").textContent = f.email;
  $("ttl").textContent = "Coleção de " + f.email.split("@")[0];
  const cnt = { all: null, c_both: 0, c_his: 0, c_mine: 0, c_none: 0, get: 0, give: 0 };
  for (const c of CARDS) { cnt["c_" + cmpState(c.n)]++; if (have.get(c.n) > 1 && !mine.has(c.n)) cnt.get++; if (mine.get(c.n) > 1 && !have.has(c.n)) cnt.give++; }
  $("fvpanel").innerHTML = fvPanelHtml(cnt);
  setFvPanel(false);
  $("fbanner").hidden = false; document.body.classList.add("fv");
  refreshFv(); window.scrollTo(0, 0);
}
function leaveFriend() {
  if (!viewing) return;
  have = mine; stamps = mineStamps; viewing = null; mine = null; mineStamps = null; tradeSel.clear();
  state.f = "all"; state.cmp = false; setFvPanel(false);
  document.querySelectorAll("#flt button").forEach(x => x.classList.toggle("on", x.dataset.f === "all")); updFilterBtn();
  $("ttl").textContent = "A minha coleção"; $("fbanner").hidden = true; document.body.classList.remove("fv");
  refreshFv(); window.scrollTo(0, 0);
}
function setFvPanel(open) { $("fvpanel").hidden = !open; $("fvb").setAttribute("aria-expanded", open); }
function refreshFv() {
  render(); if (view === "binder") renderBinder();
  const cur = FV_OPTS.find(o => o[0] === state.f);
  document.querySelectorAll("#fvpanel [data-sel]").forEach(b => b.classList.toggle("on", b.dataset.sel === state.f));
  const chk = $("fcmpchk"); if (chk) chk.checked = !!state.cmp;
  $("fvcur").textContent = state.f !== "all" && cur ? cur[1] : (state.cmp ? "etiquetas" : "");
  $("fvb").classList.toggle("active", state.f !== "all" || !!state.cmp);
  updTbar();
}
// ---- pedir cartas: selecionar repetidas dele que me faltam e enviar pedido ----
function updTbar() {
  let bar = $("tbar");
  if (!bar) { bar = document.createElement("div"); bar.id = "tbar"; bar.hidden = true; document.body.appendChild(bar);
    bar.addEventListener("click", e => {
      const b = e.target.closest("[data-t]"); if (!b) return;
      if (b.dataset.t === "all") CARDS.forEach(c => { if (have.get(c.n) > 1 && !mine.has(c.n)) tradeSel.add(c.n); });
      if (b.dataset.t === "none") tradeSel.clear();
      if (b.dataset.t === "send") { sendTrade(); return; }
      render(); updTbar();
    }); }
  const on = viewing && state.f === "get";
  bar.hidden = !on; document.body.classList.toggle("tb-on", !!on);
  if (!on) return;
  const n = tradeSel.size;
  bar.innerHTML = `<span class="tb-t">${n ? `<b>${n}</b> carta${n > 1 ? "s" : ""} escolhida${n > 1 ? "s" : ""}` : "Toca nas cartas que queres pedir"}</span>
    <span class="tb-b"><button class="btn" data-t="all">Todas</button><button class="btn" data-t="none"${n ? "" : " disabled"}>Limpar</button><button class="btn primary" data-t="send"${n ? "" : " disabled"}>Pedir ${n || ""}</button></span>`;
}
function sendTrade() {
  const ids = [...tradeSel]; if (!ids.length || !viewing) return;
  const f = viewing;
  const m = modal(`<h2>Pedir ${ids.length} carta${ids.length > 1 ? "s" : ""}?</h2>
    <p class="hint">Vai ser enviado um pedido a <b>${esc(f.email)}</b>. Se ele aceitar, é-lhe retirada <b>1 cópia de cada</b> e passa para a tua coleção. Se não aceitar, nada muda.</p>
    <div>${ids.map(n => { const c = BYID[compact(n)]; return `<span class="tchip" style="--ac:${GROUP_COLOR(c.sub)}"><b>#${esc(c.n)}</b> ${esc(titleOf(c))}</span>`; }).join("")}</div>
    <div class="row"><button class="btn primary" id="tsend">Enviar pedido</button><button class="btn" id="tcancel">Cancelar</button></div>`);
  m.querySelector("#tcancel").onclick = m.close;
  m.querySelector("#tsend").onclick = async () => {
    m.querySelector("#tsend").disabled = true;
    const { data, error } = await sb.rpc("request_trade", { p_friend: f.other_id, p_cards: ids.map(n => rawIds[n] || n) });
    m.close();
    if (error) { toast(FR_ERR(error).replace("Falta correr o SQL de amigos no Supabase (ficheiro amigos.sql).", "Falta correr o SQL das trocas no Supabase (ficheiro trocas.sql).")); return; }
    if (data === "sent") { toast("Pedido enviado. Fica pendente até ele aceitar."); tradeSel.clear(); render(); updTbar(); }
    else toast(TR_ERR[data] || String(data));
  };
}
$("fvb").addEventListener("click", e => { e.stopPropagation(); setFvPanel($("fvpanel").hidden); });
document.addEventListener("click", e => { if (!$("fvpanel").hidden && !e.target.closest("#fvwrap")) setFvPanel(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setFvPanel(false); });
$("fvpanel").addEventListener("click", e => {
  const o = e.target.closest("[data-sel]"); if (!o) return;
  const sel = o.dataset.sel;
  state.f = sel;
  if (sel.startsWith("c_")) state.cmp = true;
  if (sel === "get" || sel === "give" || sel.startsWith("c_")) switchToList();
  document.querySelectorAll("#flt button").forEach(x => x.classList.toggle("on", x.dataset.f === state.f)); updFilterBtn();
  refreshFv(); setFvPanel(false);
});
$("fvpanel").addEventListener("change", e => {
  if (e.target.id !== "fcmpchk") return;
  state.cmp = e.target.checked; if (!state.cmp && state.f.startsWith("c_")) state.f = "all";
  document.querySelectorAll("#flt button").forEach(x => x.classList.toggle("on", x.dataset.f === state.f)); updFilterBtn(); refreshFv();
});
$("fbanner").addEventListener("click", e => { if (e.target.closest("[data-fb=back]")) leaveFriend(); });
function switchToList() { if (view !== "list") { view = "list"; lsSet(VIEW_KEY, view); applyView(); } }
// só leitura a sério: nada de alterar cartas enquanto se vê a coleção de outro
$("main").addEventListener("click", e => {
  if (!viewing) return;
  const c = e.target.closest(".c");
  if (c && state.f === "get" && !e.target.closest(".mini,.qb,img.thumb")) {   // modo pedir: a carta alterna entre escolhida/não
    const n = c.dataset.n; if (tradeSel.has(n)) tradeSel.delete(n); else tradeSel.add(n);
    c.classList.toggle("sel", tradeSel.has(n)); updTbar(); e.stopImmediatePropagation(); e.preventDefault(); return;
  }
  if (e.target.closest(".mini,.qb,.c")) { e.stopImmediatePropagation(); e.preventDefault(); }
}, true);
$("binder").addEventListener("click", e => { if (viewing && e.target.closest(".pk")) e.stopImmediatePropagation(); }, true);
$("main").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("c")) { e.preventDefault(); e.target.click(); } });
$("binder").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("pk")) { e.preventDefault(); e.target.click(); } });
async function openFriends() {
  if (!sb || !session) { toast("Inicia sessão (botão no topo) para usar os amigos"); return; }
  const m = modal(`<h2>Amigos</h2><p class="hint">A carregar…</p>`);
  let tab = null, cache = null;
  async function draw(msg, noFetch) {
    let list, trades;
    if (noFetch && cache) ({ list, trades } = cache);
    else {
      try { list = await frList(); } catch (e) { m.querySelector(".box").innerHTML = `<h2>Amigos</h2><p class="hint">${esc(FR_ERR(e))}</p><div class="row"><button class="btn" id="fx">Fechar</button></div>`; m.querySelector("#fx").onclick = m.close; return; }
      trades = []; try { trades = await trList(); } catch (e) { trades = []; }
      cache = { list, trades };
    }
    const tIn = trades.filter(t => t.status === "pending" && t.incoming), tOut = trades.filter(t => t.status === "pending" && !t.incoming), tDone = trades.filter(t => t.status !== "pending").slice(0, 5);
    const tRow = (t, btns) => `<div class="cand"><span class="av" aria-hidden="true">${esc(t.email[0].toUpperCase())}</span><div class="cgrow"><div class="t">${esc(t.email.split("@")[0])}</div><div class="s">${t.cards.length} carta${t.cards.length > 1 ? "s" : ""}</div></div><div class="row" style="margin:0">${btns}</div></div>`;
    const stTxt = { accepted: "aceite", declined: "recusado", cancelled: "cancelado" };
    const inc = list.filter(f => f.status === "pending" && f.incoming), out = list.filter(f => f.status === "pending" && !f.incoming), ok = list.filter(f => f.status === "accepted");
    const row = (f, btns) => `<div class="cand"><span class="av" aria-hidden="true">${esc(f.email[0].toUpperCase())}</span><div class="cgrow"><div class="t">${esc(f.email)}</div></div><div class="row" style="margin:0">${btns}</div></div>`;
    if (!tab) tab = tIn.length ? "trades" : "friends";
    const note = txt => `<p class="hint fnote">${txt}</p>`;
    const panes = {
      friends: `${inc.length ? `<h3>Pedidos de ligação</h3>${inc.map(f => row(f, `<button class="btn ok" data-a="acc" data-id="${f.id}">Aceitar</button><button class="btn" data-a="del" data-id="${f.id}">Recusar</button>`)).join("")}` : ""}
        <h3>Os teus amigos</h3>${ok.length ? ok.map(f => row(f, `<button class="btn primary" data-a="view" data-id="${f.id}">Ver coleção</button><button class="btn" data-a="del" data-id="${f.id}" data-rm="1">Remover</button>`)).join("") : note("Ainda não tens nenhum amigo ligado. Usa o separador <b>Adicionar</b> para enviar um pedido.")}
        ${out.length ? `<h3>À espera de resposta</h3>${out.map(f => row(f, `<span class="hint">à espera…</span><button class="btn" data-a="del" data-id="${f.id}">Cancelar</button>`)).join("")}` : ""}`,
      add: `<h3>Adicionar um amigo</h3>${note("Escreve o email com que o teu amigo se registou. Só depois de ele aceitar é que passam a ver a coleção um do outro (sempre só leitura).")}
        <div class="row" style="margin-top:0"><input type="email" id="fem" placeholder="email do amigo" style="flex:1;min-width:180px"><button class="btn primary" id="fadd">Enviar pedido</button></div>`,
      trades: `${tIn.length ? `<h3>Recebidos</h3>${tIn.map(t => tRow(t, `<button class="btn primary" data-tv="${t.id}">Ver pedido</button>`)).join("")}` : ""}
        ${tOut.length ? `<h3>Enviados</h3>${tOut.map(t => tRow(t, `<span class="hint">à espera…</span><button class="btn" data-ta="can" data-id="${t.id}">Cancelar</button>`)).join("")}` : ""}
        ${tDone.length ? `<h3>Recentes</h3>${tDone.map(t => `<p class="hint" style="margin:2px 0">${t.incoming ? "De" : "Para"} ${esc(t.email.split("@")[0])}: ${t.cards.length} carta${t.cards.length > 1 ? "s" : ""} — <b>${stTxt[t.status] || t.status}</b>${t.status === "accepted" ? ` (${(t.moved || []).length} passaram)` : ""}</p>`).join("")}` : ""}
        ${tIn.length || tOut.length || tDone.length ? "" : note("Ainda não há pedidos de cartas. Na coleção de um amigo, usa <b>Pedir cartas</b> para escolher repetidas dele.")}`
    };
    const tabBtn = (k, label, n) => `<button data-tab="${k}" class="${tab === k ? "on" : ""}">${label}${n ? `<b class="tbdg">${n}</b>` : ""}</button>`;
    m.querySelector(".box").innerHTML = `<h2>Amigos</h2>
      <div class="seg ftabs">${tabBtn("friends", "Amigos", inc.length)}${tabBtn("add", "Adicionar", 0)}${tabBtn("trades", "Pedidos de cartas", tIn.length)}</div>
      ${msg ? `<p class="hint"><b>${esc(msg)}</b></p>` : ""}
      <div class="fpane">${panes[tab]}</div>
      <div class="row"><button class="btn" id="fx">Fechar</button></div>`;
    const box = m.querySelector(".box");
    box.querySelector("#fx").onclick = m.close;
    box.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(null, true); });
    if (box.querySelector("#fadd")) box.querySelector("#fadd").onclick = async () => {
      const em = box.querySelector("#fem").value.trim(); if (!em) return;
      const { data, error } = await sb.rpc("request_friend", { p_email: em });
      if (error) { draw(FR_ERR(error)); return; }
      draw({ sent: "Pedido enviado. Falta o outro aceitar.", accepted: "Ele já tinha pedido: ligação feita!", not_found: "Não existe nenhum utilizador com esse email.", self: "Esse é o teu próprio email.", already_friends: "Já estão ligados.", already_sent: "Já enviaste um pedido a este utilizador." }[data] || String(data));
    };
    box.querySelectorAll("[data-tv]").forEach(b => b.onclick = () => { const t = tIn.find(x => String(x.id) === b.dataset.tv); if (t) openTradeView(t); });
    box.querySelectorAll("[data-ta]").forEach(b => b.onclick = async () => {
      const id = Number(b.dataset.id), a = b.dataset.ta;
      b.disabled = true;
      try {
        if (a === "acc") {
          if (viewing) leaveFriend();
          await flush(true);   // envia primeiro as minhas alterações pendentes, para o servidor ter o estado certo
          const { data, error } = await sb.rpc("accept_trade", { p_id: id });
          if (error) throw error; if (data && data.error) throw new Error(data.error === "not_friends" ? "Já não estão ligados." : "Este pedido já não é válido.");
          await syncNow(); refreshFriendBadge();
          const mv = (data.moved || []).length, sk = (data.skipped || []).length;
          draw(`${mv} carta${mv === 1 ? "" : "s"} passou${mv === 1 ? "" : "ram"} para o teu amigo.${sk ? ` ${sk} já não estava${sk > 1 ? "m" : ""} disponível${sk > 1 ? "is" : ""} e ficou${sk > 1 ? "aram" : ""} de fora.` : ""}`);
        } else {
          const r = await sb.rpc(a === "dec" ? "decline_trade" : "cancel_trade", { p_id: id }); if (r.error) throw r.error;
          refreshFriendBadge(); draw("Feito.");
        }
      } catch (e) { draw(FR_ERR(e)); }
    });
    box.querySelectorAll("[data-a]").forEach(b => b.onclick = async () => {
      const id = Number(b.dataset.id), f = list.find(x => x.id === id), a = b.dataset.a;
      if (a === "view") { m.close(); enterFriend(f); return; }
      const run = async () => {
        const r = a === "acc" ? await sb.rpc("accept_friend", { p_id: id }) : await sb.from("friendships").delete().eq("id", id);
        if (r.error) { draw(FR_ERR(r.error)); return; }
        refreshFriendBadge(); draw(a === "acc" ? "Ligação aceite." : "Feito.");
      };
      if (a === "del" && b.dataset.rm) { askBox("Remover amigo?", `Remover a ligação com <b>${esc(f.email)}</b>? Deixam de ver a coleção um do outro.`, "Remover", false, run); return; }
      run();
    });
  }
  draw();
}

// ---------- pedidos de cartas recebidos: notificação + página do pedido ----------
function renderTNote(list) {
  const el = $("tnote"); if (!el) return;
  if (!list.length) { el.hidden = true; el.innerHTML = ""; return; }
  el.innerHTML = `<div class="wrap tn-in">` + list.slice(0, 3).map(t =>
    `<div class="tn-row"><span class="tn-i">${icon("bell")}</span><span><b>${esc(t.email.split("@")[0])}</b> pediu-te <b>${t.cards.length} carta${t.cards.length > 1 ? "s" : ""}</b></span><button class="btn primary" data-tvn="${t.id}">Ver pedido</button></div>`).join("") +
    (list.length > 3 ? `<div class="hint" style="margin:0">+ ${list.length - 3} pedidos (em Amigos)</div>` : "") + `</div>`;
  el.hidden = false; el._list = list;
}
$("tnote").addEventListener("click", e => {
  const b = e.target.closest("[data-tvn]"); if (!b) return;
  const t = ($("tnote")._list || []).find(x => String(x.id) === b.dataset.tvn); if (t) openTradeView(t);
});
function openTradeView(t) {
  if (viewing) leaveFriend();
  document.querySelectorAll(".modal").forEach(x => x.close && x.close());
  const groups = [], idx = {};
  for (const c of CARDS) { if (!t.cards.some(id => compact(id) === compact(c.n))) continue; if (!(c.sub in idx)) { idx[c.sub] = groups.length; groups.push({ sub: c.sub, cs: [] }); } groups[idx[c.sub]].cs.push(c); }
  const name = t.email.split("@")[0], n = t.cards.length;
  $("tradeview").innerHTML = `<div class="tv-bar">
      <div><div class="tv-t">Pedido de ${esc(name)}</div><div class="hint" style="margin:2px 0 0">Quer <b>${n} carta${n > 1 ? "s" : ""}</b> das tuas repetidas. Se aceitares, passas <b>1 cópia de cada</b>.</div></div>
      <div class="tv-act"><button class="btn" data-tva="back">${icon("arrow-left")} Voltar</button><button class="btn" data-tva="dec">Recusar</button><button class="btn ok" data-tva="acc">Aceitar</button></div>
    </div>
    ${groups.map(g => `<section class="tv-g" style="--ac:${GROUP_COLOR(g.sub)}"><h3>${esc(cleanSub(g.sub))} <small>${g.cs.length}</small></h3><div class="tv-grid">${g.cs.map(c => { const q = have.get(c.n);
      return `<div class="tv-c${q > 1 ? "" : " gone"}"><span class="n">#${esc(c.n)}</span><span class="nm">${esc(titleOf(c))}</span>${c.name && c.team ? `<span class="tm">${esc(c.team)}</span>` : ""}<span class="tq">${q > 1 ? `tens ×${q}` : "já não é repetida · fica de fora"}</span></div>`; }).join("")}</div></section>`).join("")}`;
  $("tradeview").dataset.id = t.id; $("tradeview").hidden = false; document.body.classList.add("tv"); window.scrollTo(0, 0);
}
function closeTradeView() { $("tradeview").hidden = true; document.body.classList.remove("tv"); }
$("tradeview").addEventListener("click", async e => {
  const b = e.target.closest("[data-tva]"); if (!b) return;
  const a = b.dataset.tva, id = Number($("tradeview").dataset.id);
  if (a === "back") { closeTradeView(); return; }
  document.querySelectorAll("#tradeview [data-tva]").forEach(x => x.disabled = true);
  try {
    if (a === "acc") {
      await flush(true);
      const { data, error } = await sb.rpc("accept_trade", { p_id: id });
      if (error) throw error; if (data && data.error) throw new Error(data.error === "not_friends" ? "Já não estão ligados." : "Este pedido já não é válido.");
      await syncNow();
      const mv = (data.moved || []).length, sk = (data.skipped || []).length;
      toast(`${mv} carta${mv === 1 ? "" : "s"} passou${mv === 1 ? "" : "ram"} para o teu amigo.${sk ? ` ${sk} ficou${sk > 1 ? "aram" : ""} de fora (já não ${sk > 1 ? "estavam disponíveis" : "estava disponível"}).` : ""}`);
    } else {
      const r = await sb.rpc("decline_trade", { p_id: id }); if (r.error) throw r.error;
      toast("Pedido recusado.");
    }
    closeTradeView(); refreshFriendBadge();
  } catch (err) { document.querySelectorAll("#tradeview [data-tva]").forEach(x => x.disabled = false); toast(FR_ERR(err)); }
});

$("frd").addEventListener("click", openFriends);
$("main").addEventListener("click", e => {
  const th = e.target.closest("img.thumb");
  if (th) { e.preventDefault(); openImg(th.src, th.alt || ""); return; }
  const mini = e.target.closest(".mini");
  if (mini) {
    e.preventDefault();
    const s = mini.dataset.s;
    const apply = () => {
      for (const c of CARDS) if (c.sub === s) { if (mini.dataset.act === "all") have.add(c.n); else have.delete(c.n); }
      save(); render();
    };
    if (mini.dataset.act === "none") {
      const k = CARDS.filter(c => c.sub === s && have.has(c.n)).length;
      if (k && confirmOn) { askBox("Limpar série?", `Vais remover ${k} carta${k > 1 ? "s" : ""} de «${cleanSub(s)}».`, "Limpar", false, apply); return; }
    } else {
      const k = CARDS.filter(c => c.sub === s && !have.has(c.n)).length;
      if (k && confirmOn) { askBox("Marcar todas?", `Vais adicionar ${k} carta${k > 1 ? "s" : ""} que ainda não tens de «${cleanSub(s)}». As que já tens ficam como estão.`, "Marcar todas", true, apply); return; }
    }
    apply(); return;
  }
  const qb = e.target.closest(".qb");
  if (qb) {
    const n = qb.closest(".c").dataset.n;
    changeQty(n, have.get(n) + parseInt(qb.dataset.d, 10)); return;
  }
  const card = e.target.closest(".c");
  if (card) {
    const n = card.dataset.n;
    changeQty(n, have.has(n) ? 0 : 1);
  }
});
$("main").addEventListener("toggle", e => {
  const d = e.target; if (!d.dataset || !d.dataset.s) return;
  if (d.open) closed.delete(d.dataset.s); else closed.add(d.dataset.s);
}, true);

$("q").addEventListener("input", e => { state.q = norm(e.target.value.trim()); render(); });
$("grp").addEventListener("change", e => { state.g = e.target.value; render(); });
$("flt").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  state.f = b.dataset.f;
  document.querySelectorAll("#flt button").forEach(x => x.classList.toggle("on", x === b));
  render();
});
$("scan").addEventListener("click", openScan);
$("bulk").addEventListener("click", openBulk);
$("odds").addEventListener("click", openOdds);

function updFilterBtn() {
  const f = document.querySelector("#flt .on"), g = $("grp"), parts = [];
  if (f && f.dataset.f !== "all") parts.push(f.textContent);
  if (g.value !== "all") parts.push(g.options[g.selectedIndex].textContent.replace(/ \(.*\)/, ""));
  $("fcur").textContent = parts.join(" · ");
  $("fbtn").classList.toggle("active", parts.length > 0);
}
function setMore(open) { $("mpanel").hidden = !open; $("more").setAttribute("aria-expanded", open); if (open) updIntroPref(); }
$("more").addEventListener("click", e => { e.stopPropagation(); setMore($("mpanel").hidden); });
document.addEventListener("click", e => { if (!$("mpanel").hidden && !e.target.closest("#mwrap")) setMore(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setMore(false); });
$("mpanel").addEventListener("click", e => { if (e.target.closest("#odds,#exp,#imp,#introNow,#cpMiss,#cpDup")) setMore(false); });
// window.Intro só existe depois de o landing.js carregar: consulta-se apenas dentro dos handlers
function updIntroPref() { const p = window.Intro ? Intro.getPref() : "always"; document.querySelectorAll("#introPref button").forEach(b => b.classList.toggle("on", b.dataset.intro === p)); }
$("introPref").addEventListener("click", e => { const b = e.target.closest("[data-intro]"); if (!b || !window.Intro) return; Intro.setPref(b.dataset.intro); updIntroPref(); });
$("introNow").addEventListener("click", () => { if (window.Intro) Intro.play(); else location.href = location.pathname + "?intro=1"; });
function setPanel(open) { $("fpanel").hidden = !open; $("fbtn").setAttribute("aria-expanded", open); }
$("fbtn").addEventListener("click", e => { e.stopPropagation(); setPanel($("fpanel").hidden); });
document.addEventListener("click", e => { if (!$("fpanel").hidden && !e.target.closest(".pop")) setPanel(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setPanel(false); });
$("flt").addEventListener("click", () => setTimeout(updFilterBtn, 0));
$("grp").addEventListener("change", updFilterBtn);
updFilterBtn();
const srch = $("srch"), qi = $("q"), sbtn = $("sbtn");
function closeSearch() { if (!qi.value) srch.classList.remove("open"); }
sbtn.addEventListener("click", () => {
  if (srch.classList.contains("open")) { if (qi.value) { qi.value = ""; qi.dispatchEvent(new Event("input")); } srch.classList.remove("open"); qi.blur(); }
  else { srch.classList.add("open"); qi.focus(); }
});
qi.addEventListener("blur", () => setTimeout(closeSearch, 150));
qi.addEventListener("keydown", e => { if (e.key === "Escape") { qi.value = ""; qi.dispatchEvent(new Event("input")); srch.classList.remove("open"); qi.blur(); } });
qi.addEventListener("input", () => sbtn.classList.toggle("active", !!qi.value));
const tt = $("totop"), updTop = () => tt.classList.toggle("show", window.scrollY > 500);
window.addEventListener("scroll", updTop, { passive: true });
tt.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
updTop();
function setSo() { document.querySelector(".controls").classList.toggle("so", srch.classList.contains("open")); }
new MutationObserver(setSo).observe(srch, { attributes: true, attributeFilter: ["class"] });


function copyText(txt, okMsg) {
  const done = () => toast(okMsg, "check");
  const fallback = () => { const ta = document.createElement("textarea"); ta.value = txt; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove(); ok ? done() : toast("Não foi possível copiar", "x"); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
}
$("cpMiss").addEventListener("click", () => {
  const l = CARDS.filter(c => !have.has(c.n)).map(c => c.n);
  copyText(l.length ? `Faltam (${l.length}): ${l.join(", ")}` : "Não me falta nenhuma carta", "Copiado");
});
$("cpDup").addEventListener("click", () => {
  const l = CARDS.filter(c => have.get(c.n) > 1);
  copyText(l.length ? `Repetidas (${l.length}): ${l.map(c => c.n + (have.get(c.n) > 2 ? " x" + (have.get(c.n) - 1) : "")).join(", ")}` : "Não tenho repetidas", "Copiado");
});
// atalhos: "/" pesquisa; L lista; C caderneta (fora de campos e sem janelas)
document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || topModal()) return;
  if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) return;
  if (!$("intro") || !document.documentElement.classList.contains("intro-on")) {
    if (e.key === "/") { e.preventDefault(); srch.classList.add("open"); qi.focus(); }
    else if (e.key === "l" || e.key === "L") document.querySelector("#vw [data-v=list]").click();
    else if (e.key === "c" || e.key === "C") document.querySelector("#vw [data-v=binder]").click();
  }
});
$("exp").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ v: 2, qty: have.m }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "turbo-attax-f1-2026-colecao.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("imp").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      const imported = new Collection(Array.isArray(d) ? d : (d.qty || d.have));
      for (const n of Object.keys(imported.m)) if (!BYID[compact(n)]) delete imported.m[n];
      askBox("Importar cópia?", `Importar ${imported.size} cartas diferentes? Isto substitui as marcações atuais.`, "Importar", false, () => {
        const touched = new Set([...Object.keys(have.m), ...Object.keys(imported.m)]);
        attach(imported);
        suppressStamp = true; touched.forEach(n => markDirty(n)); suppressStamp = false;
        pruneStamps(); save(); render();
      });
    } catch (err) { alertBox("Ficheiro inválido", "Escolhe um ficheiro .json exportado por esta página."); }
  };
  r.readAsText(f);
  e.target.value = "";
});

applyView();
render();
setState("local");
initSync();
