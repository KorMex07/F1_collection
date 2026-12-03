// Efeitos visuais da caderneta. Não altera dados: só anima o que renderBinder() desenhou.
if (window.CSS && CSS.registerProperty) try { CSS.registerProperty({ name: "--sh", syntax: "<number>", inherits: false, initialValue: "0" }); } catch (e) {}
window.BinderFX = (() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const EASE_TURN = "cubic-bezier(.45,.05,.2,1)";
  let cur = [];                                   // animações em curso
  const finishAll = () => { cur.forEach(a => { try { a.finish(); } catch (e) {} }); cur = []; };
  const pagesEls = () => [...document.querySelectorAll("#binder .binder > .bp")];
  const side = (el, s) => { el.classList.remove("sp-l", "sp-r"); el.classList.add(s === "l" ? "sp-l" : "sp-r"); return el; };   // a sombra da lombada deixa de depender de :first/:last-child
  function rectIn(el, stage) { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { left: r.left - s.left, top: r.top - s.top, width: r.width, height: r.height }; }
  function place(el, r) { Object.assign(el.style, { position: "absolute", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", margin: "0" }); }
  function turn(fromRaw, doRender) {
    finishAll();
    const per = perView(), P = BPAGES ? BPAGES.length : 0;
    const from = normPage(fromRaw, per, P);
    const oldEls = pagesEls().map(el => el.cloneNode(true));
    doRender();
    const to = bpage;
    if (to === from || !oldEls.length || document.hidden) return;
    if (RM.matches) return fade(120);
    if (Math.abs(to - from) > per) return fade(200);
    const dir = to > from ? 1 : -1;
    return per === 1 ? turnSingle(oldEls[0], dir) : turnSpread(oldEls, dir);
  }
  function fade(ms) {
    const b = document.querySelector("#binder .binder"); if (!b) return;
    cur.push(b.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: ms, easing: "ease-out" }));
  }
  function turnSpread(oldEls, dir) {
    const stage = document.querySelector("#binder .binder"), now = pagesEls();
    if (!stage || now.length < 2 || oldEls.length < 2) return;
    side(now[0], "l"); side(now[1], "r");
    // seguinte: a folha é a página direita antiga e vira para a esquerda; por baixo, à esquerda, mantém-se a esquerda antiga
    const [slotUnder, slotLeaf] = dir > 0 ? [now[0], now[1]] : [now[1], now[0]];
    const under = side(dir > 0 ? oldEls[0] : oldEls[1], dir > 0 ? "l" : "r");
    const front = side(dir > 0 ? oldEls[1] : oldEls[0], dir > 0 ? "r" : "l");
    const back = side((dir > 0 ? now[0] : now[1]).cloneNode(true), dir > 0 ? "l" : "r");
    place(under, rectIn(slotUnder, stage)); under.classList.add("fx-under");
    const leaf = document.createElement("div"); leaf.className = "fx-leaf";
    place(leaf, rectIn(slotLeaf, stage));
    leaf.style.transformOrigin = dir > 0 ? "left center" : "right center";
    front.classList.add("fx-face", "fx-front"); back.classList.add("fx-face", "fx-back");
    front.style.cssText = back.style.cssText = "";
    leaf.append(front, back); stage.append(under, leaf);
    const deg = dir > 0 ? -180 : 180, D = 650;
    const a1 = leaf.animate([{ transform: "rotateY(0deg)" }, { transform: `rotateY(${deg}deg)` }], { duration: D, easing: EASE_TURN });
    const shF = front.animate([{ "--sh": 0 }, { "--sh": .45, offset: .5 }, { "--sh": .45 }], { duration: D, easing: EASE_TURN });
    const shB = back.animate([{ "--sh": .45 }, { "--sh": .45, offset: .5 }, { "--sh": 0 }], { duration: D, easing: EASE_TURN });
    cur.push(a1, shF, shB);
    a1.onfinish = a1.oncancel = () => { leaf.remove(); under.remove(); };
  }
  function turnSingle(old, dir) {
    const stage = document.querySelector("#binder .binder"), now = pagesEls()[0];
    if (!stage || !now) return;
    side(now, "r"); side(old, "r");
    const r = rectIn(now, stage);
    if (dir > 0) {      // a página antiga vira para a esquerda e revela a nova
      place(old, r); old.classList.add("fx-face"); old.style.transformOrigin = "left center"; stage.append(old);
      const a = old.animate([{ transform: "rotateY(0deg)", opacity: 1 }, { transform: "rotateY(-100deg)", opacity: 1, offset: .75 }, { transform: "rotateY(-115deg)", opacity: 0 }], { duration: 480, easing: EASE_TURN });
      cur.push(a); a.onfinish = a.oncancel = () => old.remove();
    } else {            // a nova entra a rodar por cima da antiga
      place(old, r); old.classList.add("fx-under"); stage.append(old);
      const nw = side(now.cloneNode(true), "r"); place(nw, r); nw.classList.add("fx-face"); nw.style.transformOrigin = "left center"; stage.append(nw);
      const a = nw.animate([{ transform: "rotateY(-115deg)", opacity: 0 }, { transform: "rotateY(-100deg)", opacity: 1, offset: .25 }, { transform: "rotateY(0deg)", opacity: 1 }], { duration: 480, easing: EASE_TURN });
      cur.push(a); a.onfinish = a.oncancel = () => { nw.remove(); old.remove(); };
    }
  }
  // ---- A2: capa que abre (só na primeira vez que se abre a caderneta numa sessão) ----
  const COVER_KEY = "turbo-attax-f1-2026-cover";
  function enter() {
    if (viewing || document.documentElement.classList.contains("intro-on")) return;
    const binder = document.querySelector("#binder .binder"); if (!binder) return;
    let seen = false; try { seen = !!sessionStorage.getItem(COVER_KEY); } catch (e) {}
    if (seen) return;
    try { sessionStorage.setItem(COVER_KEY, "1"); } catch (e) {}
    if (RM.matches || !binder.animate) return;
    const logo = document.querySelector(".logo"), src = logo ? logo.getAttribute("src") : "assets/logo.webp";
    const cover = document.createElement("div");
    cover.className = "album-cover"; cover.setAttribute("role", "button"); cover.setAttribute("aria-label", "Abrir caderneta");
    cover.innerHTML = `<div class="ac-in"><img src="${src}" alt=""><b>Turbo Attax · F1 2026</b><span>A minha caderneta</span></div>`;
    binder.append(cover);
    const pks = [...binder.querySelectorAll(".pk")];
    pks.forEach((pk, i) => cur.push(pk.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 450 + Math.floor(i / 3) * 40, easing: "ease-out", fill: "backwards" })));
    const a = cover.animate([{ transform: "rotateY(0)", opacity: 1 }, { transform: "rotateY(-120deg)", opacity: 1, offset: .7 }, { transform: "rotateY(-160deg)", opacity: 0 }], { duration: 900, delay: 250, easing: "cubic-bezier(.6,.05,.25,1)", fill: "both" });
    let done = false;
    const finish = () => { if (done) return; done = true; document.removeEventListener("keydown", onKey); try { a.cancel(); } catch (e) {} cover.remove(); };
    const onKey = e => { if (e.key === "Escape") finish(); };
    a.onfinish = finish; cover.addEventListener("click", finish); document.addEventListener("keydown", onKey);
  }
  // ---- A3: a carta entra ou sai do bolso ----
  function qty(n, from, to) {
    if (viewing || RM.matches || from === to) return;
    const q = CSS.escape(String(n));
    if (view === "binder") {
      const pk = document.querySelector(`#binder .pk[data-n="${q}"]`);
      if (pk) {
        if (from === 0 && to > 0) {
          const tc = pk.querySelector(".tcard");
          if (tc) tc.animate([{ transform: "translateY(-60%) rotate(-4deg) scale(1.04)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: "translateY(3%) rotate(0) scale(1)", offset: .8 }, { transform: "none", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.2,.8,.2,1)" });
          const g = document.createElement("i"); g.className = "pk-gleam"; pk.append(g);
          g.animate([{ transform: "translateX(-120%)" }, { transform: "translateX(120%)" }], { duration: 420, delay: 300, easing: "ease-in-out", fill: "backwards" }).onfinish = () => g.remove();
        } else if (from > 0 && to === 0) {
          const c = BYID[compact(String(n))];
          if (c) {
            const ghost = document.createElement("div"); ghost.innerHTML = tcardHtml(c, 0); const gt = ghost.firstElementChild; pk.append(gt);
            gt.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-65%) rotate(3deg)", opacity: 0 }], { duration: 260, easing: "cubic-bezier(.4,0,1,1)" }).onfinish = () => gt.remove();
          }
        } else {
          const pq = pk.querySelector(".pq");
          if (pq) pq.animate([{ transform: "scale(1.6)" }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(.34,1.56,.64,1)" });
        }
      }
    } else {
      const c = document.querySelector(`#main .c[data-n="${q}"]`);
      if (c) c.animate([{ transform: "scale(.96)" }, { transform: "scale(1.03)", offset: .6 }, { transform: "none" }], { duration: 260 });
    }
    if (from === 0 && to > 0 && typeof checkComplete === "function") checkComplete([n]);
  }
  // ---- A6: "Já as pus": as cartas saltam em sequência ----
  function placed(ids) {
    if (RM.matches) return;
    const set = new Set(ids.map(String)); let i = 0;
    document.querySelectorAll("#binder .pk[data-n]").forEach(pk => {
      if (!set.has(pk.dataset.n)) return;
      const tc = pk.querySelector(".tcard"); if (!tc) return;
      tc.animate([{ transform: "translateY(-6px) scale(1.03)", filter: "brightness(1.25)" }, { transform: "none", filter: "none" }], { duration: 380, delay: (i++) * 45, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "backwards" });
    });
  }
  // ---- A4: holográfico com o rato ----
  const FINE = matchMedia("(hover: hover) and (pointer: fine)");
  let hoverPk = null, hoverRect = null, hoverRaf = 0, lastEv = null;
  const clearHover = () => { if (hoverPk) { const tc = hoverPk.querySelector(".tcard"); if (tc) ["--mx", "--my", "--rx", "--ry"].forEach(p => tc.style.removeProperty(p)); } hoverPk = null; hoverRect = null; };
  function holoMove(e) {
    if (!FINE.matches || RM.matches) return;
    const pk = e.target.closest && e.target.closest(".pk.have");
    if (!pk || !pk.querySelector(".tcard.foil")) { if (hoverPk) clearHover(); return; }
    if (pk !== hoverPk) { clearHover(); hoverPk = pk; hoverRect = pk.getBoundingClientRect(); }   // o rect só se lê quando muda de carta
    lastEv = e;
    if (!hoverRaf) hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0; if (!hoverPk || !lastEv) return;
      const r = hoverRect, x = Math.min(1, Math.max(0, (lastEv.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (lastEv.clientY - r.top) / r.height));
      const tc = hoverPk.querySelector(".tcard");
      tc.style.setProperty("--mx", x * 100 + "%"); tc.style.setProperty("--my", y * 100 + "%");
      tc.style.setProperty("--rx", (0.5 - y) * 12 + "deg"); tc.style.setProperty("--ry", (x - 0.5) * 12 + "deg");
    });
  }
  const binderEl = document.getElementById("binder");
  if (binderEl) { binderEl.addEventListener("pointermove", holoMove); binderEl.addEventListener("pointerleave", clearHover); }

  // ---- giroscópio (opcional, desligado por omissão) ----
  const GYRO_KEY = "turbo-attax-f1-2026-gyro";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let gyroOn = false, gyroAsked = false, gyroListening = false, gyroRaf = 0, gyroVal = null;
  const gyroCanShow = () => "DeviceOrientationEvent" in window && !matchMedia("(hover: hover)").matches;
  function onOrient(e) {
    if (e.gamma == null) return;
    gyroVal = e;
    if (!gyroRaf) gyroRaf = requestAnimationFrame(() => {
      gyroRaf = 0; const b = document.getElementById("binder"); if (!b || !gyroVal) return;
      const gx = clamp(gyroVal.gamma, -25, 25) / 25, gy = clamp(gyroVal.beta - 45, -25, 25) / 25;
      b.style.setProperty("--mx", 50 + gx * 40 + "%"); b.style.setProperty("--my", 50 + gy * 40 + "%");
    });
  }
  function gyroSync() {   // só ouve enquanto a caderneta está à vista
    const want = gyroOn && view === "binder" && !document.hidden;
    if (want && !gyroListening) { window.addEventListener("deviceorientation", onOrient); gyroListening = true; }
    else if (!want && gyroListening) { window.removeEventListener("deviceorientation", onOrient); gyroListening = false; }
  }
  async function askGyro() {
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      try { return (await DeviceOrientationEvent.requestPermission()) === "granted"; } catch (e) { return false; }
    }
    return true;
  }
  function initGyro() {
    const lbl = document.getElementById("gyrolbl"), cb = document.getElementById("gyro");
    if (!lbl || !cb || !gyroCanShow()) return;
    lbl.hidden = false;
    try { gyroOn = localStorage.getItem(GYRO_KEY) === "1"; } catch (e) {}
    cb.checked = gyroOn;
    cb.addEventListener("change", async () => {
      if (cb.checked) {
        if (!(await askGyro())) { cb.checked = false; toast("Sem acesso ao movimento"); return; }
        gyroAsked = true; gyroOn = true;
      } else gyroOn = false;
      try { localStorage.setItem(GYRO_KEY, gyroOn ? "1" : "0"); } catch (e) {}
      gyroSync();
    });
    document.addEventListener("visibilitychange", gyroSync);
    // o iOS volta a pedir autorização em cada abertura: no primeiro toque na caderneta
    if (binderEl) binderEl.addEventListener("pointerdown", async () => { if (gyroOn && !gyroAsked) { gyroAsked = true; if (!(await askGyro())) { gyroOn = false; cb.checked = false; gyroSync(); } } }, { passive: true });
  }
  initGyro();

  // ---- confettis ----
  function confetti({ x, y, colors, count, spread = 70, power = 900 }) {
    if (RM.matches) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    let cv = document.querySelector(".fx-confetti"), fresh = false;
    if (!cv) { cv = document.createElement("canvas"); cv.className = "fx-confetti"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); fresh = true; }
    if (fresh) { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv._ps = []; }
    const ps = cv._ps, rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < count; i++) {
      const ang = (-90 + rnd(-spread / 2, spread / 2)) * Math.PI / 180, v = power * rnd(.5, 1);
      ps.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, r: rnd(0, 6.28), vr: rnd(-8, 8), c: colors[i % colors.length], age: 0 });
    }
    if (cv._raf) return;
    const g = cv.getContext("2d"); let last = performance.now();
    const step = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(dpr, dpr);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i]; p.age += dt * 1000;
        if (p.age > 1400) { ps.splice(i, 1); continue; }
        p.vy += 1400 * dt; const fr = Math.pow(.985, dt * 60); p.vx *= fr; p.vy *= fr;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        g.globalAlpha = p.age > 1000 ? 1 - (p.age - 1000) / 400 : 1;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-3, -5, 6, 10); g.restore();
      }
      if (ps.length) cv._raf = requestAnimationFrame(step); else { cv._raf = 0; cv.remove(); }
    };
    cv._raf = requestAnimationFrame(step);
  }
  const mobile = () => innerWidth < 640;
  const palette = sub => ["#e10600", "#ffffff", "#f5c518", "#00d4ff", GROUP_COLOR(sub)];

  // ---- celebrações: só a maior (100 % > série > página) ----
  function checkComplete(ids) {
    if (viewing || RM.matches || !ids || !ids.length) return;
    let best = null;
    const rank = { page: 1, series: 2, all: 3 };
    for (const n of ids) {
      const c = BYID[compact(String(n))]; if (!c || !have.has(c.n)) continue;
      if (CARDS.filter(x => !isExtra(x)).every(x => have.has(x.n)) && !isExtra(c)) { best = { kind: "all", c }; break; }
      if (CARDS.filter(x => x.sub === c.sub).every(x => have.has(x.n))) { if (!best || rank.series > rank[best.kind]) best = { kind: "series", c }; continue; }
      const pk = view === "binder" && document.querySelector(`#binder .pk[data-n="${CSS.escape(c.n)}"]`);
      const pi = BPAGES ? BPAGES.findIndex(pg => pg.cards.some(x => x.n === c.n)) : -1;
      if (pk && pi >= 0 && BPAGES[pi].cards.every(x => have.has(x.n)) && !best) best = { kind: "page", c, pk };
    }
    if (!best) return;
    const m = mobile(), cx = innerWidth / 2, cy = innerHeight * .55, colors = palette(best.c.sub);
    if (best.kind === "page") {
      const bp = best.pk.closest(".bp"); if (!bp) return;
      const r = bp.getBoundingClientRect();
      const tro = bp.querySelector(".bph .ic");
      if (tro) tro.animate([{ transform: "scale(.6)" }, { transform: "scale(1.15)", offset: .6 }, { transform: "scale(1)" }], { duration: 500, easing: "cubic-bezier(.34,1.56,.64,1)" });
      const sw = document.createElement("i"); sw.className = "pg-sweep"; bp.append(sw);
      sw.animate([{ backgroundPosition: "100% 0" }, { backgroundPosition: "0 0" }], { duration: 900, easing: "ease-in-out" }).onfinish = () => sw.remove();
      confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, colors, count: m ? 40 : 70 });
    } else if (best.kind === "series") {
      confetti({ x: cx, y: cy, colors, count: m ? 70 : 120 });
      toast("Série completa · " + cleanSub(best.c.sub), "trophy");
    } else {
      [0, 250, 500].forEach(d => setTimeout(() => confetti({ x: cx, y: cy, colors, count: m ? 110 : 200, spread: 100, power: 1100 }), d));
      alertBox("Caderneta completa!", "Tens as 383 cartas do set base e das latas.");
    }
  }
  const _enter = enter;
  function enterWrap() { gyroSync(); return _enter(); }
  return { turn, enter: enterWrap, qty, placed, checkComplete, gyroSync };
})();
