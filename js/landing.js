// Intro: cena da queda e entrada na app. Nunca deve impedir o uso da app.
window.Intro = (() => {
  const root = document.documentElement, el = document.getElementById("intro");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // Foto de fundo do título (vazio = circuito desenhado em SVG) e fotos das cartas (vazio = cartas desenhadas).
  // A lista de cartas é escrita por tools/intro_cards.py a partir da pasta assets/intro/cards/.
  const INTRO_PHOTO = "assets/intro/spa-eau-rouge.jpg", INTRO_PHOTO_POS = "40% 50%";
  // intro-cards:begin
  const INTRO_CARD_IMAGES = [];
  // intro-cards:end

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
  let ground, s1, s2, speed, photoEl, photoReady = false, photoDecided = false, usePhoto = false;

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
  // cor da carta desenhada: a da equipa (mais variedade); sem equipa, a da série
  const TEAM_COL = [[/McLaren/, "#ff8000"], [/Mercedes/, "#00d2be"], [/Ferrari/, "#e8002d"], [/Red Bull Racing/, "#3671c6"],
    [/Williams/, "#37bedd"], [/Haas/, "#b6babd"], [/Racing Bulls/, "#6692ff"], [/Aston Martin/, "#229971"],
    [/Audi/, "#c8ccd4"], [/Alpine/, "#2293d1"], [/Cadillac/, "#caa24d"]];
  const cardColor = c => { const m = TEAM_COL.find(([re]) => re.test(c.team || "")); return m ? m[1] : GROUP_COLOR(c.sub); };
  function pickCards(k) {   // equipas e séries variadas: 1 por equipa, depois até 2 e 3
    const pool = CARDS.filter(c => c.name && c.team).sort(() => Math.random() - .5);
    const out = [], teams = {}, subs = {};
    for (const limit of [1, 2, 3]) {
      for (const c of pool) {
        if (out.length >= k) return out;
        if (out.includes(c) || (teams[c.team] || 0) >= limit || (subs[c.sub] || 0) >= 2) continue;
        out.push(c); teams[c.team] = (teams[c.team] || 0) + 1; subs[c.sub] = (subs[c.sub] || 0) + 1;
      }
    }
    return out;
  }
  function cardEl(c, img) {
    const d = document.createElement("div");
    d.className = "ix-card";
    const back = `<div class="b"><span>TA·26</span></div>`;
    d.innerHTML = img
      ? `<div class="f"><img src="${esc(img)}" alt=""></div>${back}`
      : `<div class="f" style="--ac:${cardColor(c)}"><i class="band"></i><b class="n">#${esc(c.n)}</b><span class="nm">${esc(titleOf(c))}</span><span class="sb">${esc(cleanSub(c.sub))}</span></div>${back}`;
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
    if (!photoDecided && p >= .3) {   // a foto só entra se já estiver carregada e descodificada; senão fica o circuito SVG
      photoDecided = true; usePhoto = photoReady;
      if (usePhoto) el.classList.add("ix-photo-on");
    }
    ground.style.opacity = (lin(p, .12, .45) * (usePhoto ? 1 - lin(p, .3, .5) : 1)).toFixed(3);
    if (usePhoto) {
      photoEl.style.opacity = lin(p, .3, .62).toFixed(3);
      photoEl.style.transform = `scale(${(1 + .18 * (1 - lin(p, .3, 1)) ** 3).toFixed(4)})`;
    }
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
    ground.style.willChange = "auto"; photoEl.style.willChange = "auto";
    (usePhoto ? photoEl : ground).animate([{ transform: "scale(1)" }, { transform: "scale(1.015)" }, { transform: "scale(1)" }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
    showTitle(false);
  }
  // cena final sem queda: movimento reduzido ou se algo falhar
  function staticScene() {
    landed = true;
    cancelAnimationFrame(raf);
    objs.forEach(o => o.el.remove()); objs = [];
    root.classList.add("intro-static");
    if (photoReady) el.classList.add("ix-photo-on");
    if (el.animate) showTitle(true); else { el.classList.remove("ix-falling"); el.classList.add("ix-shown"); document.getElementById("ixEnter").focus({ preventScroll: true }); }
  }

  // carrega e descodifica a foto antes de a mostrar (descodificar 2400 px durante a queda faria saltar frames)
  function loadPhoto() {
    if (!INTRO_PHOTO) return;
    const im = new Image();
    im.src = INTRO_PHOTO;
    (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => {
      photoEl.style.backgroundImage = `url("${INTRO_PHOTO}")`;
      photoEl.style.backgroundPosition = INTRO_PHOTO_POS;
      photoReady = true;
      if (!done && landed && root.classList.contains("intro-static")) el.classList.add("ix-photo-on");   // cena estática: a foto chegou depois
    }).catch(() => {});
  }
  function start() {
    cleanUrl();
    if (!root.classList.contains("intro-on") || !el) { if (el) el.remove(); return; }
    window.__introStarted = true;
    const app = document.getElementById("app");
    if (app) app.inert = true;
    document.getElementById("ixEnter").addEventListener("click", () => exit("enter"));
    document.getElementById("ixSkip").addEventListener("click", () => exit("skip"));
    document.addEventListener("keydown", e => { if (!done && e.key === "Escape") exit("skip"); });

    ground = document.getElementById("ixGround"); photoEl = document.getElementById("ixPhoto");
    loadPhoto();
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
