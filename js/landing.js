// Intro: cena da queda e entrada na app. Nunca deve impedir o uso da app.
window.Intro = (() => {
  const root = document.documentElement, el = document.getElementById("intro");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // Pontos de entrada para fotos do utilizador (vazio = cenas e cartas desenhadas por nós)
  const INTRO_GROUND_PHOTO = "";
  const INTRO_CARD_IMAGES = [];   // ex.: ["assets/intro/c1.jpg", ...]

  // Modelo da queda: a câmara desce de H0 para H1; um objeto à altitude a tem escala F / (H - a)
  const F = 120, H0 = 1500, H1 = 120, NEAR = 30, FALL_MS = 4600;
  const BANDS = [   // altitudes e número de objetos [computador, telemóvel]
    { id: "A", cloud: true,  a: [250, 450],   n: [4, 3] },
    { id: "B", cloud: false, a: [450, 700],   n: [6, 4] },
    { id: "C", cloud: true,  a: [700, 900],   n: [5, 3] },
    { id: "D", cloud: false, a: [900, 1150],  n: [6, 4] },
    { id: "E", cloud: true,  a: [1150, 1400], n: [5, 3] }
  ];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lin = (v, a, b) => clamp((v - a) / (b - a));
  const rand = (a, b) => a + Math.random() * (b - a);
  const sgn = () => (Math.random() < .5 ? -1 : 1);
  function fall(p) {   // acelera (queda) e abranda nos últimos 20% ("paraquedas")
    return p < .8 ? .85 * (p / .8) ** 2 : .85 + .15 * (1 - (1 - (p - .8) / .2) ** 3);
  }

  let done = false, landed = false, objs = [], raf = 0, t0 = 0, pausedMs = 0, hiddenAt = 0;
  let ground, s1, s2, speed;

  function cleanUrl() {
    if (/[?&]intro=|#app/.test(location.search + location.hash)) history.replaceState(null, "", location.pathname);
  }
  // Sai da intro: a intro desvanece e cresce ligeiramente e a app aparece por baixo.
  // No #app anima-se SÓ a opacidade: um transform no #app partiria o position: sticky/fixed.
  function exit(mode) {
    if (done) return;
    const wasFalling = !landed;
    done = true; landed = true;
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisibility);
    const app = document.getElementById("app");
    if (app) app.inert = false;
    if (wasFalling && el.getAnimations) { try { el.getAnimations({ subtree: true }).forEach(a => a.cancel()); } catch (e) {} }
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return; cleaned = true;
      el.remove();
      root.classList.remove("intro-on", "intro-static");
      window.scrollTo(0, 0);
      const ttl = document.getElementById("ttl");
      if (ttl) { ttl.setAttribute("tabindex", "-1"); ttl.focus({ preventScroll: true }); }
    };
    if (!el.animate) { cleanup(); return; }
    let a;
    if (RM.matches) {
      a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" });
    } else {
      const E = "cubic-bezier(.4,0,.2,1)";
      a = el.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.06)" }], { duration: 520, easing: E, fill: "forwards" });
      el.querySelector(".ix-title").animate([{ transform: "none" }, { transform: "translateY(-24px)" }], { duration: 520, easing: E, fill: "forwards" });
      if (app) {
        app.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: 80, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
        const hero = app.querySelector(".hero");
        if (hero) hero.animate([{ transform: "translateY(12px)" }, { transform: "none" }], { duration: 520, delay: 80, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
      }
    }
    a.onfinish = cleanup; a.oncancel = cleanup;
    setTimeout(cleanup, 1000);   // rede de segurança (por exemplo, separador em segundo plano)
  }

  // ---------- construção da cena ----------
  function pickCards(k) {
    const pool = CARDS.filter(c => c.name).sort(() => Math.random() - .5);
    const per = {}, out = [];
    for (const c of pool) {
      per[c.sub] = (per[c.sub] || 0) + 1;
      if (per[c.sub] > 2) continue;      // no máximo 2 por série
      out.push(c);
      if (out.length >= k) break;
    }
    return out;
  }
  function cardEl(c, img) {
    const d = document.createElement("div");
    d.className = "ix-card";
    const back = `<div class="b"><span>TA·26</span></div>`;
    d.innerHTML = img
      ? `<div class="f"><img src="${esc(img)}" alt=""></div>${back}`
      : `<div class="f" style="--ac:${GROUP_COLOR(c.sub)}"><i class="band"></i><b class="n">#${esc(c.n)}</b><span class="nm">${esc(titleOf(c))}</span><span class="sb">${esc(cleanSub(c.sub))}</span></div>${back}`;
    return d;
  }
  function build(mobile) {
    const halfW = innerWidth / 2, halfH = innerHeight / 2, base = Math.max(halfW, halfH * .55);
    const mi = mobile ? 1 : 0;
    const ncards = BANDS.filter(b => !b.cloud).reduce((s, b) => s + b.n[mi], 0);
    const cards = INTRO_CARD_IMAGES.length ? [] : pickCards(ncards);
    let ci = 0;
    const frag = {};
    for (const band of BANDS) {
      frag[band.id] = document.createDocumentFragment();
      for (let i = 0; i < band.n[mi]; i++) {
        const card = !band.cloud;
        let node;
        if (card) {
          node = INTRO_CARD_IMAGES.length ? cardEl(null, INTRO_CARD_IMAGES[ci % INTRO_CARD_IMAGES.length]) : cardEl(cards[ci % cards.length]);
          ci++;
        } else {
          node = document.createElement("div");
          node.className = "ix-cloud";
        }
        const th = rand(0, Math.PI * 2), r = base * (card ? rand(.25, .9) : rand(.1, .8));
        objs.push({
          el: node, card, gone: false, alpha: card ? 1 : .9,
          a: rand(band.a[0], band.a[1]),
          X: Math.cos(th) * r, Y: Math.sin(th) * r * .8, vx: card ? rand(-20, 20) : 0,
          r0: card ? rand(-40, 40) : rand(-8, 8), vr: card ? sgn() * rand(20, 70) : 0,
          rx0: rand(-30, 30), vrx: sgn() * rand(30, 90),
          ry0: rand(0, 360), vry: sgn() * rand(60, 160)
        });
        frag[band.id].appendChild(node);
      }
      el.querySelector(`.ix-layer[data-band="${band.id}"]`).appendChild(frag[band.id]);
    }
  }

  // ---------- animação ----------
  function frame(now) {
    if (landed) return;
    if (!t0) t0 = now;
    const ms = now - t0 - pausedMs, p = clamp(ms / FALL_MS), t = ms / 1000;
    const H = H1 + (H0 - H1) * (1 - fall(p));
    ground.style.transform = `scale(${(F / H).toFixed(4)})`;
    ground.style.opacity = lin(p, .12, .45).toFixed(3);
    s1.style.opacity = (1 - lin(p, .35, .7)).toFixed(3);
    s2.style.opacity = (lin(p, .35, .6) * (1 - lin(p, .7, .9))).toFixed(3);
    speed.style.opacity = (lin(p, .25, .55) * (1 - lin(p, .82, .94)) * .55).toFixed(3);
    for (const o of objs) {
      if (o.gone) continue;
      const d = H - o.a;
      if (d <= NEAR) { o.el.style.opacity = "0"; o.gone = true; continue; }
      const s = F / d, x = (o.X + o.vx * t) * s, y = o.Y * s;
      o.el.style.opacity = (Math.min(lin(s, .05, .15), lin(d, NEAR, NEAR + 60)) * o.alpha).toFixed(3);
      o.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)}) rotate(${(o.r0 + o.vr * t).toFixed(1)}deg)` +
        (o.card ? ` rotateX(${(o.rx0 + o.vrx * t).toFixed(1)}deg) rotateY(${(o.ry0 + o.vry * t).toFixed(1)}deg)` : "");
    }
    if (p < 1) raf = requestAnimationFrame(frame); else land();
  }
  function onVisibility() {
    if (done || landed) return;
    if (document.hidden) { cancelAnimationFrame(raf); hiddenAt = performance.now(); }
    else { pausedMs += performance.now() - hiddenAt; raf = requestAnimationFrame(frame); }
  }

  const EASE = "cubic-bezier(.2,.8,.2,1)";
  function showTitle(simple) {
    const q = s => el.querySelector(s), enter = q("#ixEnter");
    el.classList.remove("ix-falling");
    el.classList.add("ix-shown");
    let last;
    if (simple) {
      last = q(".ix-title").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: "both", easing: "ease-out" });
    } else {
      q(".ix-kicker").animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: 100, fill: "both", easing: EASE });
      q("h1").animate([{ clipPath: "inset(-30px 100% -30px -40px)", transform: "skewX(-8deg)" }, { clipPath: "inset(-30px -40px -30px -40px)", transform: "skewX(0deg)" }], { duration: 550, delay: 200, fill: "both", easing: EASE });
      q(".ix-sub").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 500, fill: "both", easing: EASE });
      last = enter.animate([{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "scale(1)" }], { duration: 420, delay: 650, fill: "both", easing: "cubic-bezier(.34,1.56,.64,1)" });
    }
    last.finished.then(() => { if (!done) enter.focus({ preventScroll: true }); }).catch(() => {});
  }
  function land() {
    if (landed) return;
    landed = true;
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisibility);
    objs.forEach(o => o.el.remove()); objs = [];
    ground.style.willChange = "auto";
    ground.animate([{ transform: "scale(1)" }, { transform: "scale(1.015)" }, { transform: "scale(1)" }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
    showTitle(false);
  }
  // cena final sem queda: movimento reduzido ou se algo falhar
  function staticScene() {
    landed = true;
    cancelAnimationFrame(raf);
    objs.forEach(o => o.el.remove()); objs = [];
    root.classList.add("intro-static");
    if (el.animate) showTitle(true); else { el.classList.remove("ix-falling"); el.classList.add("ix-shown"); document.getElementById("ixEnter").focus({ preventScroll: true }); }
  }

  function start() {
    cleanUrl();
    if (!root.classList.contains("intro-on") || !el) { if (el) el.remove(); return; }
    window.__introStarted = true;
    const app = document.getElementById("app");
    if (app) app.inert = true;
    if (INTRO_GROUND_PHOTO) {
      document.getElementById("ixGround").innerHTML = `<img src="${INTRO_GROUND_PHOTO}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    }
    document.getElementById("ixEnter").addEventListener("click", () => exit("enter"));
    document.getElementById("ixSkip").addEventListener("click", () => exit("skip"));
    document.addEventListener("keydown", e => { if (!done && e.key === "Escape") exit("skip"); });

    ground = document.getElementById("ixGround");
    s1 = el.querySelector(".ix-sky .s1"); s2 = el.querySelector(".ix-sky .s2"); speed = el.querySelector(".ix-speed");
    el.classList.add("ix-falling");
    if (RM.matches || !el.animate) { staticScene(); return; }
    try {
      const mobile = innerWidth < 640 || (navigator.hardwareConcurrency || 8) <= 4;
      el.classList.toggle("ix-m", mobile);
      build(mobile);
      document.addEventListener("visibilitychange", onVisibility);
      raf = requestAnimationFrame(frame);
    } catch (e) { staticScene(); }
  }
  // preferência: "always" (por omissão) ou "never"; lida também pelo script do <head>
  const PREF_K = "turbo-attax-f1-2026-intro";
  function getPref() { try { return localStorage.getItem(PREF_K) === "never" ? "never" : "always"; } catch (e) { return "always"; } }
  function setPref(v) { try { localStorage.setItem(PREF_K, v === "never" ? "never" : "always"); } catch (e) {} }
  start();
  return { exit, play: () => { location.href = location.pathname + "?intro=1"; }, getPref, setPref };
})();
