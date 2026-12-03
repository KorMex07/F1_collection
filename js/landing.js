// Intro de corrida: semáforo, câmara onboard e meta. Uma só linha temporal determinística: render(t) desenha tudo.
// Nunca deve impedir o uso da app.
window.Intro = (() => {
  const root = document.documentElement, el = document.getElementById("intro");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // Foto de fundo do título (vazio = ilustração SVG de Silverstone). Para pôr uma foto própria: ver assets/intro/CREDITS.md
  const INTRO_PHOTO = "", INTRO_PHOTO_POS = "50% 50%";
  // A lista de cartas é escrita por tools/intro_cards.py a partir de img/ (cópias WebP em assets/intro/cards/).
  // intro-cards:begin
  const INTRO_CARD_IMAGES = ["assets/intro/cards/10-years-of-f2-most-successful.webp", "assets/intro/cards/100-club-legend.webp", "assets/intro/cards/100-club.webp", "assets/intro/cards/2025-f1-sprint-superstars.webp", "assets/intro/cards/2026-f1-car.webp", "assets/intro/cards/2026-f1-dynamic-duos.webp", "assets/intro/cards/2026-f1-hero.webp", "assets/intro/cards/2026-f1-team-principals.webp", "assets/intro/cards/black-edge.webp", "assets/intro/cards/black-gold-limited-edition.webp", "assets/intro/cards/champions.webp", "assets/intro/cards/diamond-infinity.webp", "assets/intro/cards/drivercore.webp", "assets/intro/cards/epic-moments.webp", "assets/intro/cards/f1-gold.webp", "assets/intro/cards/f1-team-logos.webp", "assets/intro/cards/f1-turbo-attax-legacy.webp", "assets/intro/cards/f2-one-to-watch.webp", "assets/intro/cards/greats-of-the-grid.webp", "assets/intro/cards/guardians-of-the-grid.webp", "assets/intro/cards/la-monumental.webp", "assets/intro/cards/legends-of-the-grid.webp", "assets/intro/cards/lightning-lids.webp", "assets/intro/cards/limited-editions.webp", "assets/intro/cards/manufactured-relics.webp", "assets/intro/cards/night-shift.webp", "assets/intro/cards/power-in-numbers.webp", "assets/intro/cards/raceday-relics.webp", "assets/intro/cards/signature-style.webp", "assets/intro/cards/speed-silhouettes.webp", "assets/intro/cards/strategy-card.webp", "assets/intro/cards/sunshine-state.webp", "assets/intro/cards/technical-drawing.webp", "assets/intro/cards/the-winning-formula.webp", "assets/intro/cards/turbo-chrome.webp"];
  // intro-cards:end

  // Linha temporal (segundos desde o início). Ver PLAN_LANDING.md §2.
  const TL = {
    GANTRY_IN: [0, .20], LAMPS: [.30, .50, .70, .90, 1.10], FLARE: .18, OUT: 1.60, GANTRY_UP: [1.60, 1.90],
    ROAD_IN: [1.60, 1.75], RAMP: [1.60, 2.90], HUD_IN: [1.60, 1.85], CARDS: [2.15, 3.55],
    FINISH: 3.80, FLASH: [3.78, 3.86, 4.10], FLAG: [3.85, 4.35], HUD_OUT: [3.85, 4.05], SWAP: 4.10,
    SCENE: [4.10, 5.00], VEIL: [4.10, 4.50], KICKER: [4.30, 4.60], H1: [4.40, 4.95], SUB: [4.60, 4.85], ENTER: [4.70, 5.00],
    END: 5.00
  };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lin = (v, a, b) => clamp((v - a) / (b - a));
  const eOut3 = u => 1 - (1 - u) ** 3;
  const eIn3 = u => u ** 3;
  const eInOut3 = u => (u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
  const eBack = u => 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2;
  function mulberry32(a) {   // gerador com semente: todo o aleatório da intro passa por aqui
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // escreve no estilo só quando o valor muda (evita trabalho repetido por frame)
  const setS = (e, prop, v) => { const c = e.__s || (e.__s = {}); if (c[prop] !== v) { c[prop] = v; e.style[prop] = v; } };

  let state = "idle";   // idle | playing | frozen (?introT) | title | exiting | done
  let t0 = 0, pausedMs = 0, hiddenAt = 0, raf = 0, mobile = false, rng = Math.random, perf = null, lastNow = 0;
  const $ = s => el.querySelector(s);
  let sceneEl, titleEl, kickerEl, h1El, subEl, enterEl, veilEl, lightsEl, ambEl, pods = [], glows = [];

  function cleanUrl() {   // limpa ?intro= e #app; os parâmetros de depuração (introT, introSeed, introPerf) ficam
    const q = location.search;
    if (/[?&]introT=|[?&]introSeed=|[?&]introPerf=/.test(q)) return;
    if (/[?&]intro=|#app/.test(q + location.hash)) history.replaceState(null, "", location.pathname);
  }

  // ---------- desenho do instante t ----------
  function renderLights(t) {
    setS(lightsEl, "opacity", (eOut3(lin(t, TL.GANTRY_IN[0], TL.GANTRY_IN[1])) * (1 - lin(t, 1.75, 1.9))).toFixed(3));
    setS(lightsEl, "transform", `translate(-50%, ${(-160 * eIn3(lin(t, TL.GANTRY_UP[0], TL.GANTRY_UP[1]))).toFixed(2)}%)`);
    let n = 0;
    pods.forEach((pod, k) => {
      const lit = t >= TL.LAMPS[k] && t < TL.OUT, f = lit ? 1 - lin(t - TL.LAMPS[k], 0, TL.FLARE) : 0;
      if (lit) n++;
      if (pod.__on !== lit) { pod.__on = lit; pod.classList.toggle("on", lit); }
      setS(glows[k], "opacity", lit ? (.55 + .35 * f).toFixed(3) : "0");
      setS(pod, "transform", `scale(${(1 + .06 * f).toFixed(4)})`);
    });
    // reflexo vermelho no ecrã: sobe em degraus suaves (máx. 0,175) e apaga-se no lights out
    setS(ambEl, "opacity", (t < TL.OUT ? .035 * n : .175 * (1 - lin(t, TL.OUT, TL.OUT + .08))).toFixed(3));
  }
  function renderRoad(t) {}
  function renderCards(t) {}
  function renderHud(t) {}
  function renderFinish(t) {}
  function renderScene(t) {
    if (t < TL.SWAP) { setS(sceneEl, "opacity", "0"); return; }
    setS(sceneEl, "opacity", "1");
    setS(sceneEl, "transform", `scale(${(1.08 - .08 * eOut3(lin(t, TL.SCENE[0], TL.SCENE[1]))).toFixed(4)})`);
  }
  function renderTitle(t) {
    setS(veilEl, "opacity", lin(t, TL.VEIL[0], TL.VEIL[1]).toFixed(3));
    const k = eOut3(lin(t, TL.KICKER[0], TL.KICKER[1]));
    setS(kickerEl, "opacity", k.toFixed(3)); setS(kickerEl, "transform", `translateY(${(10 * (1 - k)).toFixed(1)}px)`);
    const u = lin(t, TL.H1[0], TL.H1[1]), e = eOut3(u);
    setS(h1El, "opacity", u > 0 ? "1" : "0");
    setS(h1El, "clipPath", u >= 1 ? "none" : `inset(-30px ${(100 * (1 - e)).toFixed(2)}% -30px -40px)`);
    setS(h1El, "transform", u >= 1 ? "none" : `skewX(${(-8 * (1 - e)).toFixed(2)}deg)`);
    setS(subEl, "opacity", eOut3(lin(t, TL.SUB[0], TL.SUB[1])).toFixed(3));
    const v = lin(t, TL.ENTER[0], TL.ENTER[1]);
    setS(enterEl, "opacity", v.toFixed(3)); setS(enterEl, "transform", `scale(${(.9 + .1 * eBack(v)).toFixed(4)})`);
    el.classList.toggle("ix-shown", t >= TL.KICKER[0]);
  }
  function render(t) {
    renderLights(t); renderRoad(t); renderCards(t); renderHud(t); renderFinish(t); renderScene(t); renderTitle(t);
  }

  // ---------- motor ----------
  function tick(now) {
    if (state !== "playing") return;
    if (!t0) t0 = now;
    if (perf && lastNow) perf.push(now - lastNow);
    lastNow = now;
    const t = (now - t0 - pausedMs) / 1000;
    render(Math.min(t, TL.END));
    if (t >= TL.END) toTitle(); else raf = requestAnimationFrame(tick);
  }
  function freeHeavy() {   // liberta o que só serve durante a animação (as fases seguintes acrescentam aqui)
    document.removeEventListener("visibilitychange", onVisibility);
  }
  function focusEnter() { if (state === "title") enterEl.focus({ preventScroll: true }); }
  function toTitle() {
    if (state !== "playing" && state !== "frozen") return;
    cancelAnimationFrame(raf);
    state = "title"; render(TL.END); freeHeavy(); focusEnter();
  }
  // o foco vai depois do mousedown, que de outro modo o tiraria do botão
  const seekEnd = () => { if (state === "playing") { toTitle(); setTimeout(focusEnter, 30); } };
  function staticTitle() {   // título logo, sem animação (movimento reduzido ou falha)
    cancelAnimationFrame(raf);
    root.classList.add("intro-static");
    state = "title"; render(TL.END); freeHeavy();
    if (el.animate) { try { titleEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }); } catch (e) {} }
    focusEnter();
  }
  function onVisibility() {
    if (state !== "playing") return;
    if (document.hidden) { cancelAnimationFrame(raf); hiddenAt = performance.now(); }
    else { pausedMs += performance.now() - hiddenAt; lastNow = 0; raf = requestAnimationFrame(tick); }
  }

  // ---------- saída ----------
  // A intro desvanece e cresce ligeiramente e a app aparece por baixo.
  // No #app anima-se SÓ a opacidade: um transform no #app partiria o position: sticky/fixed.
  function exit(mode) {
    if (state === "exiting" || state === "done") return;
    state = "exiting";
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisibility);
    const app = document.getElementById("app");
    if (app) app.inert = false;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return; cleaned = true; state = "done";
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
      titleEl.animate([{ transform: "none" }, { transform: "translateY(-24px)" }], { duration: 520, easing: E, fill: "forwards" });
      if (app) {
        app.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: 80, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
        const hero = app.querySelector(".hero");
        if (hero) hero.animate([{ transform: "translateY(12px)" }, { transform: "none" }], { duration: 520, delay: 80, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
      }
    }
    a.onfinish = cleanup; a.oncancel = cleanup;
    setTimeout(cleanup, 1000);   // rede de segurança (por exemplo, separador em segundo plano)
  }

  function start() {
    cleanUrl();
    if (!root.classList.contains("intro-on") || !el) { if (el) el.remove(); return; }
    window.__introStarted = true;
    const app = document.getElementById("app");
    if (app) app.inert = true;
    sceneEl = $("#ixScene"); titleEl = $(".ix-title"); kickerEl = $(".ix-kicker"); h1El = $("h1"); subEl = $(".ix-sub");
    enterEl = $("#ixEnter"); veilEl = $(".ix-veil");
    lightsEl = $("#ixLights"); ambEl = $(".ix-amb"); pods = [...el.querySelectorAll(".ix-pod")]; glows = pods.map(q => q.querySelector(".ix-glow"));

    enterEl.addEventListener("click", () => exit("enter"));
    $("#ixSkip").addEventListener("click", () => exit("skip"));
    document.addEventListener("keydown", e => {
      if (state === "done" || state === "exiting") return;
      if (e.key === "Escape") exit("skip");
      else if ((e.key === "Enter" || e.key === " ") && state === "playing" && !/^(BUTTON|A)$/.test(document.activeElement && document.activeElement.tagName)) { e.preventDefault(); seekEnd(); }
    });
    el.addEventListener("pointerdown", e => { if (state === "playing" && !e.target.closest("#ixSkip,#ixEnter")) seekEnd(); });

    const qs = new URLSearchParams(location.search);
    const seed = qs.has("introSeed") ? Number(qs.get("introSeed")) : (qs.has("introT") ? 1 : Date.now());
    rng = mulberry32(seed >>> 0);
    mobile = innerWidth < 640 || (navigator.hardwareConcurrency || 8) <= 4;
    el.classList.toggle("ix-m", mobile);
    try {
      if (qs.has("introT")) {   // depuração: congela a intro nesse instante e não arranca a animação
        const T = clamp(Number(qs.get("introT")) || 0, 0, TL.END);
        state = T >= TL.END ? "title" : "frozen";
        render(T);
        window.__introReady = Promise.resolve();
        if (state === "title") focusEnter();
        return;
      }
      if (RM.matches || !el.animate) { staticTitle(); return; }
      if (qs.has("introPerf")) perf = window.__introFrames = [];
      state = "playing";
      render(0);
      document.addEventListener("visibilitychange", onVisibility);
      raf = requestAnimationFrame(tick);
    } catch (e) { staticTitle(); }
  }
  // preferência: "always" (por omissão) ou "never"; lida também pelo script do <head>
  const PREF_K = "turbo-attax-f1-2026-intro";
  function getPref() { try { return localStorage.getItem(PREF_K) === "never" ? "never" : "always"; } catch (e) { return "always"; } }
  function setPref(v) { try { localStorage.setItem(PREF_K, v === "never" ? "never" : "always"); } catch (e) {} }
  start();
  return {
    exit, play: () => { location.href = location.pathname + "?intro=1"; }, getPref, setPref,
    seek: t => { if (state === "frozen" || state === "title") render(clamp(t, 0, TL.END)); }   // só para depuração
  };
})();
