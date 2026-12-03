// Intro de corrida: semáforo, câmara onboard e meta. Uma só linha temporal determinística: render(t) desenha tudo.
// Nunca deve impedir o uso da app.
window.Intro = (() => {
  const root = document.documentElement, el = document.getElementById("intro");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // Foto de fundo do título (vazio = ilustração SVG de Silverstone). Para pôr uma foto própria: ver assets/intro/CREDITS.md
  const INTRO_PHOTO = "assets/intro/18a1329455b3052bd2fba74fe6747050_t.jpeg", INTRO_PHOTO_POS = "35% 50%", INTRO_PHOTO_CREDIT = "", INTRO_PHOTO_LINK = "";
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
  // ---------- câmara onboard (canvas 2D, pseudo-3D) ----------
  const SEG = 200, ROAD_HALF = 900, RUMBLE = 150, CAM_H = 1500, CAM_DEPTH = 0.84, NEAR = 60;
  const VMAX = 9000, KMH_MAX = 318, CURVE = 0.00012;
  const GRASS = ["#173d1d", "#1a4421"], RUMB = ["#c40500", "#d9d9de"], ASPH = ["#2a2a30", "#2d2d34"];
  function position(t) {   // distância percorrida (fórmula fechada: arranque com aceleração decrescente, depois velocidade constante)
    const D = TL.RAMP[1] - TL.RAMP[0];
    if (t <= TL.RAMP[0]) return 0;
    if (t <= TL.RAMP[1]) { const u = (t - TL.RAMP[0]) / D; return VMAX * D * (u * u - u * u * u / 3); }
    return VMAX * D * (2 / 3) + VMAX * (t - TL.RAMP[1]);
  }
  const I_FIN = Math.floor(position(TL.FINISH) / SEG);   // segmento da linha de meta
  const speedAt = t => { const u = lin(t, TL.RAMP[0], TL.RAMP[1]); return VMAX * (2 * u - u * u); };
  // escreve no estilo só quando o valor muda (evita trabalho repetido por frame)
  const setS = (e, prop, v) => { const c = e.__s || (e.__s = {}); if (c[prop] !== v) { c[prop] = v; e.style[prop] = v; } };

  let state = "idle";   // idle | playing | frozen (?introT) | title | exiting | done
  let t0 = 0, pausedMs = 0, hiddenAt = 0, raf = 0, mobile = false, rng = Math.random, perf = null, cost = [], lastNow = 0;
  const $ = s => el.querySelector(s);
  let flashEl, flagEl, photoEl, creditEl, photoReady = false, hudEl, spdEl, gearEl, ledEls = [], cards = [], cardsEl, roadEl, ctx, W = 0, H = 0, K = 1, HZ0 = 0, dpr = 1, DRAW = 70, N_LINES = 12, skyGrad, treePath, treeData = [], lineAng = [], roadFreed = false;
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
  function initRoad() {
    ctx = roadEl.getContext("2d", { alpha: false });
    if (!ctx) return;
    DRAW = mobile ? 70 : 120; N_LINES = mobile ? 12 : 24;
    treeData = Array.from({ length: 48 }, () => ({ fx: rng(), w: 20 + rng() * 60, h: 6 + rng() * 20 }));
    lineAng = Array.from({ length: N_LINES }, () => rng() * Math.PI * 2);
    resize();
    window.addEventListener("resize", resize);
  }
  function resize() {
    if (!ctx || roadFreed) return;
    W = innerWidth; H = innerHeight;
    K = Math.max(W, H * .62) / 2; HZ0 = H * .46;
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    while (W * H * dpr * dpr > 4e6 && dpr > .75) dpr -= .25;
    roadEl.width = Math.round(W * dpr); roadEl.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    skyGrad = ctx.createLinearGradient(0, 0, 0, HZ0 + 4);
    skyGrad.addColorStop(0, "#0b1020"); skyGrad.addColorStop(.7, "#1e2440"); skyGrad.addColorStop(1, "#4a2a33");
    treePath = new Path2D();   // lombas de árvores no horizonte, em coordenadas relativas ao horizonte
    treeData.forEach(d => { const x = d.fx * W; treePath.moveTo(x - d.w, 2); treePath.quadraticCurveTo(x, -d.h * 2, x + d.w, 2); treePath.closePath(); });
    if (state === "frozen" || state === "title") render(curT);
  }
  function quad(c, ax, ay, bx, by, cx, cy, dx, dy, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(cx, cy); c.lineTo(dx, dy); c.closePath(); c.fill();
  }
  // faixa axadrezada da meta (10 colunas x 2 filas) e pórtico com a viga axadrezada
  function wxy(wx, wy, zr, CX, HZ, curv) { const s = CAM_DEPTH / zr; return [CX + s * (wx + curv * zr * zr / 2) * K, HZ + s * (CAM_H - wy) * K]; }
  function drawFinishStrip(c, pos, z0, CX, HZ, curv) {
    for (let r = 0; r < 2; r++) {
      const za = z0 + r * SEG / 2, zb = za + SEG / 2;
      for (let k = 0; k < 10; k++) {
        const xa = -ROAD_HALF + k * ROAD_HALF / 5, xb = xa + ROAD_HALF / 5;
        const A = wxy(xa, 0, za, CX, HZ, curv), B = wxy(xb, 0, za, CX, HZ, curv), C = wxy(xb, 0, zb, CX, HZ, curv), D = wxy(xa, 0, zb, CX, HZ, curv);
        quad(c, A[0], A[1], B[0], B[1], C[0], C[1], D[0], D[1], (k + r) % 2 ? "#16161a" : "#f4f4f6");
      }
    }
  }
  function drawGantry(c, zr, CX, HZ, curv) {
    const xl = -ROAD_HALF * 1.25, xr = ROAD_HALF * 1.25, pw = 40;
    const P = (wx, wy) => wxy(wx, wy, zr, CX, HZ, curv);
    let a = P(xl - pw, 0), b = P(xl + pw, 0), d = P(xl - pw, 1900), e = P(xl + pw, 1900);
    quad(c, a[0], a[1], b[0], b[1], e[0], e[1], d[0], d[1], "#121216");
    a = P(xr - pw, 0); b = P(xr + pw, 0); d = P(xr - pw, 1900); e = P(xr + pw, 1900);
    quad(c, a[0], a[1], b[0], b[1], e[0], e[1], d[0], d[1], "#121216");
    a = P(xl, 1600); b = P(xr, 1600); d = P(xr, 1900); e = P(xl, 1900);
    quad(c, a[0], a[1], b[0], b[1], d[0], d[1], e[0], e[1], "#121216");
    const span = xr - xl, sq = span / 12;
    for (let k = 0; k < 12; k++) {
      const x0 = xl + k * sq, A = P(x0, 1680), B = P(x0 + sq, 1680), C = P(x0 + sq, 1820), D = P(x0, 1820);
      quad(c, A[0], A[1], B[0], B[1], C[0], C[1], D[0], D[1], k % 2 ? "#16161a" : "#f4f4f6");
    }
  }
  function drawRoad(t) {
    const pos = position(t), sf = speedAt(t) / VMAX;
    const CX = W / 2 + 1.6 * sf * Math.sin(t * 71.3) * Math.cos(t * 43.1), HZ = HZ0 + 1.2 * sf * Math.sin(t * 57.7);
    const curv = CURVE * Math.sin(pos / 12000);
    const c = ctx;
    c.fillStyle = skyGrad; c.fillRect(0, 0, W, HZ + 2);
    c.save(); c.translate(0, HZ); c.fillStyle = "#0e1a14"; c.fill(treePath); c.restore();
    c.fillStyle = GRASS[0]; c.fillRect(0, HZ, W, H - HZ);
    const base = Math.floor(pos / SEG);
    for (let n = DRAW - 1; n >= 0; n--) {
      const i = base + n;
      let zr1 = i * SEG - pos; const zr2 = zr1 + SEG;
      if (zr2 <= NEAR) continue;
      if (zr1 < NEAR) zr1 = NEAR;
      const s1 = CAM_DEPTH / zr1, s2 = CAM_DEPTH / zr2;
      const x1 = CX + s1 * curv * zr1 * zr1 / 2 * K, x2 = CX + s2 * curv * zr2 * zr2 / 2 * K;
      const y1 = HZ + s1 * CAM_H * K, y2 = HZ + s2 * CAM_H * K;
      if (y2 > H || y1 < HZ) continue;
      const w1 = s1 * ROAD_HALF * K, w2 = s2 * ROAD_HALF * K, r1 = s1 * RUMBLE * K, r2 = s2 * RUMBLE * K;
      c.fillStyle = GRASS[(i >> 1) & 1]; c.fillRect(0, y2, W, y1 - y2 + 1);
      const rc = RUMB[Math.floor(i / 4) & 1];
      quad(c, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, rc);
      quad(c, x1 + w1, y1, x1 + w1 + r1, y1, x2 + w2 + r2, y2, x2 + w2, y2, rc);
      quad(c, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, ASPH[(i >> 2) & 1]);
      if (i === I_FIN && i * SEG - pos > NEAR) drawFinishStrip(c, pos, i * SEG - pos, CX, HZ, curv);
      if (i % 4 < 2 && i !== I_FIN) {
        const o1 = s1 * ROAD_HALF / 3 * K, o2 = s2 * ROAD_HALF / 3 * K, l1 = s1 * ROAD_HALF / 80 * K, l2 = s2 * ROAD_HALF / 80 * K;
        quad(c, x1 - o1 - l1, y1, x1 - o1 + l1, y1, x2 - o2 + l2, y2, x2 - o2 - l2, y2, "rgba(217,217,222,.8)");
        quad(c, x1 + o1 - l1, y1, x1 + o1 + l1, y1, x2 + o2 + l2, y2, x2 + o2 - l2, y2, "rgba(217,217,222,.8)");
      }
    }
    // pórtico da meta: fica acima do horizonte e da estrada, por isso desenha-se depois dos segmentos
    if (I_FIN * SEG - pos > NEAR) drawGantry(c, I_FIN * SEG - pos, CX, HZ, curv);
    // linhas de velocidade a sair do ponto de fuga
    if (sf > .02) {
      c.lineWidth = mobile ? 1.2 : 1.5; c.lineCap = "round";
      const big = Math.max(W, H);
      for (let j = 0; j < N_LINES; j++) {
        const r = (j * .137 + pos / 2600) % 1, R = 40 + r * r * .75 * big, L = (40 + 220 * r * r) * sf, a = lineAng[j];
        c.strokeStyle = `rgba(255,255,255,${(.35 * sf * r).toFixed(3)})`;
        c.beginPath(); c.moveTo(CX + R * Math.cos(a), HZ + R * Math.sin(a)); c.lineTo(CX + (R + L) * Math.cos(a), HZ + (R + L) * Math.sin(a)); c.stroke();
      }
    }
  }
  function renderRoad(t) {
    if (!ctx || roadFreed) return;
    if (t < TL.ROAD_IN[0] || t >= TL.SWAP) { setS(roadEl, "opacity", "0"); return; }
    setS(roadEl, "opacity", lin(t, TL.ROAD_IN[0], TL.ROAD_IN[1]).toFixed(3));
    drawRoad(t);
  }
  // ---------- cartas a passar ----------
  // cor da carta desenhada: a da equipa; sem equipa, a da série
  const TEAM_COL = [[/McLaren/, "#ff8000"], [/Mercedes/, "#00d2be"], [/Ferrari/, "#e8002d"], [/Red Bull Racing/, "#3671c6"],
    [/Williams/, "#37bedd"], [/Haas/, "#b6babd"], [/Racing Bulls/, "#6692ff"], [/Aston Martin/, "#229971"],
    [/Audi/, "#c8ccd4"], [/Alpine/, "#2293d1"], [/Cadillac/, "#caa24d"]];
  const cardColor = c => { const m = TEAM_COL.find(([re]) => re.test(c.team || "")); return m ? m[1] : GROUP_COLOR(c.sub); };
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function pickCards(k, r) {   // equipas e séries variadas: 1 por equipa, depois até 2 e 3
    const pool = shuffle(CARDS.filter(c => c.name && c.team), r), out = [], teams = {}, subs = {};
    for (const limit of [1, 2, 3]) {
      for (const c of pool) {
        if (out.length >= k) return out;
        if (out.includes(c) || (teams[c.team] || 0) >= limit || (subs[c.sub] || 0) >= 2) continue;
        out.push(c); teams[c.team] = (teams[c.team] || 0) + 1; subs[c.sub] = (subs[c.sub] || 0) + 1;
      }
    }
    return out;
  }
  // A carta desenhada é sempre criada; a imagem fica por cima e, se falhar, é removida e vê-se a desenhada.
  function cardEl(c, src) {
    const d = document.createElement("div");
    d.className = "ix-card";
    d.innerHTML = `<div class="f" style="--ac:${cardColor(c)}"><i class="band"></i><b class="n">#${esc(c.n)}</b><span class="nm">${esc(titleOf(c))}</span><span class="sb">${esc(cleanSub(c.sub))}</span></div>`;
    d.__src = src;
    if (src) {
      const im = new Image();
      im.alt = ""; im.decoding = "async";
      im.addEventListener("load", () => im.classList.add("on"));
      im.addEventListener("error", () => im.remove());
      d.firstChild.appendChild(im);
      d.__im = im;
    }
    return d;
  }
  const CW = 700;   // largura da carta no mundo
  function buildCards() {
    const n = mobile ? 6 : 8, imgs = shuffle(INTRO_CARD_IMAGES, rng).slice(0, n), picks = pickCards(n, rng), s0 = rng() < .5 ? -1 : 1;
    const frag = document.createDocumentFragment();
    cards = [];
    for (let i = 0; i < n; i++) {
      const node = cardEl(picks[i % picks.length], imgs.length ? imgs[i % imgs.length] : "");
      const side = (i % 2 ? 1 : -1) * s0, ti = TL.CARDS[0] + i * (TL.CARDS[1] - TL.CARDS[0]) / (n - 1);
      node.style.zIndex = n - i;
      cards.push({ el: node, side, wx: side * ROAD_HALF * (mobile ? 1.25 : 1.6), Z: position(ti) });
      frag.appendChild(node);
    }
    cardsEl.appendChild(frag);
  }
  function loadCardImgs(from, to) {   // dá src às imagens [from, to): só se pedem quando fazem falta
    const ps = [];
    for (let i = from; i < Math.min(to, cards.length); i++) {
      const im = cards[i].el.__im;
      if (im && !im.src) { im.src = cards[i].el.__src; ps.push(im.decode ? im.decode().catch(() => {}) : Promise.resolve()); }
    }
    return Promise.all(ps);
  }
  function renderCards(t) {
    if (!cards.length) return;
    if (t >= TL.SWAP) { setS(cardsEl, "display", "none"); return; }
    const pos = position(t), curv = CURVE * Math.sin(pos / 12000), far = DRAW * SEG;
    for (const c of cards) {
      const zr = c.Z - pos;
      if (zr < NEAR * 3 || zr > far) { setS(c.el, "opacity", "0"); continue; }
      const s = CAM_DEPTH / zr, x = W / 2 + s * (c.wx + curv * zr * zr / 2) * K, y = HZ0 + s * (CAM_H - 300) * K, k = s * CW * K / 200;
      setS(c.el, "opacity", lin(zr, far, far * .8).toFixed(3));
      setS(c.el, "transform", `translate3d(${(x - 100).toFixed(1)}px,${(y - 279).toFixed(1)}px,0) scale(${k.toFixed(4)}) rotate(${(-3 * c.side)}deg)`);
    }
  }
  // ---------- painel (HUD) ----------
  const GEARS = [0, 95, 135, 170, 205, 240, 270, 298, 322];   // limites de km/h de cada mudança (o último é o topo da 8.ª)
  let hudKmh = -1, hudGear = 0, hudLeds = -1;
  function renderHud(t) {
    if (t >= TL.SWAP) { setS(hudEl, "display", "none"); return; }
    const a = eOut3(lin(t, TL.HUD_IN[0], TL.HUD_IN[1])), op = a * (1 - lin(t, TL.HUD_OUT[0], TL.HUD_OUT[1]));
    setS(hudEl, "opacity", op.toFixed(3));
    if (op <= 0) return;
    const sf = speedAt(t) / VMAX;   // metade da vibração da câmara
    const sx = .8 * sf * Math.sin(t * 71.3) * Math.cos(t * 43.1), sy = .6 * sf * Math.sin(t * 57.7);
    setS(hudEl, "transform", `translate3d(calc(-50% + ${sx.toFixed(2)}px), ${(20 * (1 - a) + sy).toFixed(2)}px, 0)`);
    const kmh = Math.round(KMH_MAX * speedAt(t) / VMAX);
    if (kmh === hudKmh) return;
    hudKmh = kmh;
    let g = 0; for (const lim of GEARS.slice(0, 8)) if (lim <= kmh) g++;
    g = Math.max(1, g);
    const frac = (kmh - GEARS[g - 1]) / (GEARS[g] - GEARS[g - 1]), leds = clamp(Math.ceil(frac * 15), 1, 15);
    spdEl.textContent = kmh;
    if (g !== hudGear) { hudGear = g; gearEl.textContent = g; }
    if (leds !== hudLeds) {
      for (let i = 0; i < 15; i++) { const on = i < leds; if (ledEls[i].__on !== on) { ledEls[i].__on = on; ledEls[i].classList.toggle("on", on); } }
      hudLeds = leds;
    }
  }
  function renderFinish(t) {
    // um só clarão de ecrã inteiro, suave e curto (pico 0,45 em 3,86 s)
    const f = t < TL.FLASH[0] || t >= TL.FLASH[2] ? 0 : (t < TL.FLASH[1] ? .45 * lin(t, TL.FLASH[0], TL.FLASH[1]) : .45 * (1 - lin(t, TL.FLASH[1], TL.FLASH[2])));
    setS(flashEl, "opacity", f.toFixed(3));
    const on = t >= TL.FLAG[0] && t < TL.FLAG[1];
    setS(flagEl, "display", on ? "block" : "none");
    if (on) setS(flagEl, "transform", `translate3d(${(-240 + 360 * eInOut3(lin(t, TL.FLAG[0], TL.FLAG[1]))).toFixed(2)}vw,0,0) skewX(-14deg)`);
  }
  function renderScene(t) {
    const target = photoReady ? photoEl : sceneEl, other = photoReady ? sceneEl : photoEl;
    setS(other, "opacity", "0");
    if (t < TL.SWAP) { setS(target, "opacity", "0"); return; }
    setS(target, "opacity", "1");
    setS(target, "transform", `scale(${(1.08 - .08 * eOut3(lin(t, TL.SCENE[0], TL.SCENE[1]))).toFixed(4)})`);
    if (photoReady && INTRO_PHOTO_CREDIT) { if (creditEl.hidden && t >= TL.KICKER[0]) creditEl.hidden = false; }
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
  let curT = 0;
  function render(t) {
    curT = t;
    renderLights(t); renderRoad(t); renderCards(t); renderHud(t); renderFinish(t); renderScene(t); renderTitle(t);
  }

  // ---------- motor ----------
  function tick(now) {
    if (state !== "playing") return;
    if (!t0) t0 = now;
    if (perf && lastNow) perf.push(now - lastNow);
    lastNow = now;
    const t = (now - t0 - pausedMs) / 1000;
    const c0 = perf ? performance.now() : 0;
    render(Math.min(t, TL.END));
    if (perf) cost.push(performance.now() - c0);
    if (t >= TL.END) toTitle(); else raf = requestAnimationFrame(tick);
  }
  function freeHeavy() {   // liberta o que só serve durante a animação
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("resize", resize);
    if (cardsEl) { cardsEl.textContent = ""; cards = []; }
    if (ctx && !roadFreed) { roadFreed = true; roadEl.style.display = "none"; roadEl.width = 0; roadEl.height = 0; }
  }
  function focusEnter() { if (state === "title") enterEl.focus({ preventScroll: true }); }
  function toTitle() {
    if (state !== "playing" && state !== "frozen") return;
    cancelAnimationFrame(raf);
    state = "title"; render(TL.END); freeHeavy(); focusEnter();
  }
  // o foco vai depois do mousedown, que de outro modo o tiraria do botão
  const seekEnd = () => { if (state === "playing") { toTitle(); setTimeout(focusEnter, 30); } };
  function staticTitle(photoP) {   // título logo, sem animação (movimento reduzido, intro já vista nesta sessão, ou falha)
    cancelAnimationFrame(raf);
    root.classList.add("intro-static");
    state = "title"; freeHeavy();
    const show = () => {
      if (state !== "title") return;
      render(TL.END);
      if (el.animate) { try { titleEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }); } catch (e) {} }
      focusEnter();
    };
    // espera um instante pela foto (se houver) para o título não aparecer primeiro sobre a ilustração e trocar depois
    if (photoP && !photoReady) Promise.race([photoP, new Promise(r => setTimeout(r, 300))]).then(show); else show();
  }
  function onVisibility() {
    if (state !== "playing") return;
    if (document.hidden) { cancelAnimationFrame(raf); hiddenAt = performance.now(); }
    else { pausedMs += performance.now() - hiddenAt; lastNow = 0; raf = requestAnimationFrame(tick); }
  }

  // ---------- saída ----------
  // Do título, a saída é uma varredura axadrezada (quadrados que crescem e depois desaparecem, como o .checker do cabeçalho).
  // Com movimento reduzido, ou a meio da animação, é um fade curto. Nunca se anima um transform no #app (partiria o sticky/fixed).
  const SWEEP_EASE_IN = "cubic-bezier(.2,.8,.2,1)", SWEEP_EASE_OUT = "cubic-bezier(.4,0,1,1)";
  function exit(mode) {
    if (state === "exiting" || state === "done") return;
    const wasTitle = state === "title";
    state = "exiting";
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("resize", resize);
    let sw = null, cleaned = false;
    const release = () => {   // a app fica livre e a intro sai do DOM (a varredura, se houver, ainda tapa tudo)
      const app = document.getElementById("app");
      if (app) app.inert = false;
      el.remove();
      root.classList.remove("intro-on", "intro-static", "intro-title");
      window.scrollTo(0, 0);
    };
    const finish = () => {
      if (cleaned) return; cleaned = true; state = "done";
      if (sw) sw.remove();
      if (document.getElementById("intro")) release();
      const ttl = document.getElementById("ttl");
      if (ttl) { ttl.setAttribute("tabindex", "-1"); ttl.focus({ preventScroll: true }); }
    };
    setTimeout(finish, 1500);   // rede de segurança (por exemplo, separador em segundo plano)
    if (!el.animate) { finish(); return; }
    if (RM.matches || !wasTitle) {
      const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: RM.matches ? 150 : 220, fill: "forwards" });
      a.onfinish = a.oncancel = () => { release(); finish(); };
      const app = document.getElementById("app");
      if (app) { app.inert = false; if (!RM.matches) app.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: "backwards" }); }
      return;
    }
    try {
      const Wd = innerWidth, Hd = innerHeight, cell = Math.max(mobile ? 56 : 72, Math.ceil(Math.sqrt(Wd * Hd / 260)));
      const cols = Math.ceil(Wd / cell), rows = Math.ceil(Hd / cell), span = Math.max(1, rows + cols - 2);
      sw = document.createElement("div");
      sw.className = "ix-sweep"; sw.setAttribute("aria-hidden", "true");
      sw.style.gridTemplateColumns = `repeat(${cols}, ${cell}px)`; sw.style.gridAutoRows = cell + "px";
      const tiles = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = document.createElement("i"); i.className = (r + c) % 2 ? "a" : "b"; i.__d = (r + c) / span * 200; tiles.push(i); sw.appendChild(i);
      }
      document.body.appendChild(sw);
      const run = (from, to, ease) => Promise.all(tiles.map(i => i.animate([{ transform: `scale(${from})` }, { transform: `scale(${to})` }], { duration: 180, delay: i.__d, easing: ease, fill: "both" }).finished));
      run(0, 1, SWEEP_EASE_IN).then(() => { release(); return run(1, 0, SWEEP_EASE_OUT); }).then(finish).catch(finish);
    } catch (e) { finish(); }
  }

  // foto opcional de fundo do título: só se usa se já estiver descodificada quando a cena aparece
  function loadPhoto() {
    if (!INTRO_PHOTO) return Promise.resolve();
    const im = new Image();
    im.src = INTRO_PHOTO;
    return (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => {
      photoEl.style.backgroundImage = `url("${INTRO_PHOTO}")`; photoEl.style.backgroundPosition = INTRO_PHOTO_POS;
      photoReady = true;
      if (INTRO_PHOTO_CREDIT) { creditEl.textContent = INTRO_PHOTO_CREDIT; if (INTRO_PHOTO_LINK) creditEl.href = INTRO_PHOTO_LINK; }
      if (state === "title" || state === "frozen") render(curT);
    }).catch(() => {});
  }
  function start() {
    cleanUrl();
    if (!root.classList.contains("intro-on") || !el) { if (el) el.remove(); return; }
    window.__introStarted = true;
    const app = document.getElementById("app");
    if (app) app.inert = true;
    sceneEl = $("#ixScene"); titleEl = $(".ix-title"); kickerEl = $(".ix-kicker"); h1El = $("h1"); subEl = $(".ix-sub");
    enterEl = $("#ixEnter"); veilEl = $(".ix-veil");
    flashEl = $(".ix-flash"); flagEl = $(".ix-flag"); photoEl = $("#ixPhoto"); creditEl = $("#ixCredit"); hudEl = $("#ixHud"); spdEl = $("#ixSpd"); gearEl = $("#ixGear"); ledEls = [...el.querySelectorAll("#ixRpm i")]; roadEl = $("#ixRoad"); cardsEl = $("#ixCards"); lightsEl = $("#ixLights"); ambEl = $(".ix-amb"); pods = [...el.querySelectorAll(".ix-pod")]; glows = pods.map(q => q.querySelector(".ix-glow"));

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
      const photoP = loadPhoto();
      const debug = qs.has("introT");
      // título logo, sem animação: movimento reduzido, sem WAAPI, ou intro completa já vista nesta sessão (classe posta pelo <head>)
      if (!debug && (RM.matches || !el.animate || root.classList.contains("intro-title"))) { staticTitle(photoP); return; }
      initRoad();
      buildCards();
      if (debug) {   // depuração: congela a intro nesse instante e não arranca a animação
        const T = clamp(Number(qs.get("introT")) || 0, 0, TL.END);
        state = T >= TL.END ? "title" : "frozen";
        render(T);
        window.__introReady = Promise.race([Promise.all([loadCardImgs(0, 99), photoP]), new Promise(r => setTimeout(r, 1500))]).then(() => render(T));
        if (state === "title") focusEnter();
        return;
      }
      try { sessionStorage.setItem(SEEN_K, "1"); } catch (e) {}   // a partir daqui, nesta sessão só se mostra o título
      if (qs.has("introPerf")) { perf = window.__introFrames = []; cost = window.__introCost = []; }
      state = "playing";
      render(0);
      loadCardImgs(0, 3);                          // as 3 primeiras têm 1,6 s de semáforo para carregar
      setTimeout(() => loadCardImgs(3, 99), 1000); // as restantes só quando já faz falta
      document.addEventListener("visibilitychange", onVisibility);
      raf = requestAnimationFrame(tick);
    } catch (e) { staticTitle(); }
  }
  // preferência: "always" (por omissão) ou "never"; lida também pelo script do <head>
  const PREF_K = "turbo-attax-f1-2026-intro", SEEN_K = PREF_K + "-seen";
  function getPref() { try { return localStorage.getItem(PREF_K) === "never" ? "never" : "always"; } catch (e) { return "always"; } }
  function setPref(v) { try { localStorage.setItem(PREF_K, v === "never" ? "never" : "always"); } catch (e) {} }
  start();
  return {
    exit, play: () => { location.href = location.pathname + "?intro=1"; }, getPref, setPref,
    seek: t => { if (state === "frozen" || state === "title") render(clamp(t, 0, TL.END)); }   // só para depuração
  };
})();
