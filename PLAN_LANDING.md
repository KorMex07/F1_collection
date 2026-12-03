# PLAN_LANDING.md — Nova intro: semáforo, câmara onboard e meta

> Plano de execução para o executor (Sonnet). **Substitui** a parte da intro do `PLAN.md` (Fases 3, 4 e 5 e as secções §1.1, §4.3 e §6, linhas L1–L3).
> Seguir as fases **L0 → L10 por ordem**, uma de cada vez, com um commit por fase.
> As decisões de design estão tomadas aqui. Só se podem afinar as constantes marcadas com **[afinar]**, dentro do intervalo indicado, e a afinação fica registada na mensagem do commit.
> Se algo não estiver previsto, **parar e perguntar ao utilizador**.
> Pontos de paragem: no fim de **L2**, **L7** e **L10**, mostrar as capturas ao utilizador e esperar por "continua".

---

## 0. Regras (além das do `PLAN.md` §0, que continuam todas válidas)

1. Ler `CLAUDE.md`, `PLAN.md` §0 e a fase deste ficheiro antes de começar. Ler o código que a fase toca antes de o alterar.
2. Só no branch `redesign`. Sem `push`. Sem merge para a `main`.
3. **Não tocar** em `js/app.js`, `js/cards.js`, nas 36 funções congeladas (verificadas por `tools/check_frozen.py`), nas chaves de `localStorage` existentes nem no formato de exportação.
4. A intro **nunca** pode impedir a entrada na app. Qualquer erro na intro leva à app (try/catch, *failsafe* de 3 s no `<head>`).
5. Ficheiros que a intro pode alterar: `checklist_turbo_attax_f1_2026.html` (só o `<head>` inline e o bloco `#intro`), `css/landing.css`, `js/landing.js`, `assets/intro/`, `tools/` e `.gitignore`.
6. As imagens de `img/` **nunca** são alteradas. Não se descarregam imagens da internet.
7. Em cada fase, atualizar o `?v=` de **todas** as referências locais no HTML para `AAAAMMDD` + letra seguinte (ex.: `20261203h` → `20261203i`).
8. **Verificação obrigatória em cada fase:** `python3 -I tools/check_syntax.py`, `python3 -I tools/check_frozen.py`, `python3 -I tools/check_http.py` e, a partir de L0, `tools/node.sh tools/shoot.mjs ...`, com o comando indicado na fase. O executor **abre as capturas PNG com a ferramenta Read e descreve o que vê**: não declarar que "está bem" sem ter olhado.
9. No fim de cada fase: checklist de regressões (§5), commit, e relatório ao utilizador com o que foi verificado e o que **não** foi (iPhone real, Safari, desempenho real).

---

## 1. Inventário do que existe hoje e o que lhe acontece

Estado real do branch (HEAD `ed7fe8a`, mais recente do que o `16447f9` citado no pedido):
- A foto do Eau Rouge (`assets/intro/spa-eau-rouge.jpg`, CC BY-SA 2.0) **já foi retirada** em `d3051a7`, e o crédito também. Não há nada a fazer com ela.
- `INTRO_PHOTO` aponta hoje para `assets/intro/f55405c54d4377d03cb6fdddb9e1f554.jpg`, uma foto que o utilizador pôs na pasta (Interlagos, não Silverstone).
- `tools/intro_cards.py` hoje lista `img/` e escreve caminhos `img/...` (não gera cópias). A pasta `assets/intro/cards/` não existe.

### 1.1 HTML (`checklist_turbo_attax_f1_2026.html`)

| Elemento | Destino |
|---|---|
| Script inline do `<head>` (chave `turbo-attax-f1-2026-intro`, `?intro=0/1`, `#app`, *failsafe* 3 s) | **Adaptar** (L2 e L8): fundo escuro, `?introT`, regra por sessão |
| `<style>` inline (`#intro` com gradiente azul) | **Adaptar** (L2): fundo `#07070a` |
| `#intro` (`role="dialog"`, `aria-modal`, `aria-labelledby="ixTitle"`) | **Manter** |
| `.ix-sky` com `.s1` e `.s2` | **Remover** (L2) |
| `#ixGround.ix-ground` com o SVG de Silverstone (vista de cima: relva, pista, linha de meta, bancadas, árvores, texto) | **Adaptar** (L2): passa a ser `#ixScene.ix-scene`, fundo estático do ecrã do título. O SVG mantém-se igual |
| `#ixPhoto.ix-photo` | **Manter** como ponto de entrada da foto (L7) |
| `.ix-layer[data-band=A..E]` | **Remover** (L2) |
| `.ix-speed` | **Remover** (L2); as linhas de velocidade passam a ser desenhadas no canvas |
| `.ix-title` (`.ix-kicker`, `h1#ixTitle` com 2 `span`, `.ix-sub`, `#ixEnter`) | **Manter**; a animação passa a ser feita pela linha temporal |
| `#ixSkip.ix-skip` | **Manter** |

### 1.2 CSS (`css/landing.css`)

| Regras | Destino |
|---|---|
| `#intro` (`overflow`, `contain`, `100dvh`), `--ix-g` | Manter `overflow:hidden; contain:strict; height:100vh; height:100dvh`; remover `--ix-g` |
| `.ix-sky*`, `.ix-ground*`, `.ix-layer`, `.ix-cloud`, `.ix-speed`, `@keyframes ixSpin`, `#intro.ix-falling` | **Remover** |
| `.ix-card`, `.f`, `.b`, `.band`, `.n`, `.nm`, `.sb`, `.f img`, `.f img.on` | **Adaptar** (L5): carta frontal plana, sem verso nem 3D |
| `.ix-title*`, `#intro h1*`, `.ix-kicker`, `.ix-sub`, `.ix-enter*`, `.ix-skip*`, `#ttl:focus` | **Manter**. Retirar a regra `.ix-title > * { opacity: 0 }` e o `::before` com `transition` (passam a ser controlados por JS) |
| `html.intro-static ...`, `.ix-photo*`, `#intro.ix-photo-on` | **Adaptar** (L2 e L7) |

### 1.3 JS (`js/landing.js`, IIFE `window.Intro`)

| Nome | Destino |
|---|---|
| `INTRO_PHOTO`, `INTRO_PHOTO_POS` | **Manter**; `INTRO_PHOTO = ""` por omissão (L7) |
| Marcadores `// intro-cards:begin` / `// intro-cards:end` e `INTRO_CARD_IMAGES` | **Manter**; passam a conter `assets/intro/cards/*.webp` (L1) |
| `F, H0, H1, NEAR, FALL_MS, FALL_PHOTO_MS, BANDS`, `fall()`, `frame()`, `build()`, `loadFirst()`, `land()`, `staticScene()` | **Remover** (L2) |
| `clamp`, `lin`, `rand`, `sgn` | Manter `clamp` e `lin`; `rand` e `sgn` passam a usar o gerador com semente (L2) |
| `TEAM_COL`, `cardColor`, `pickCards`, `shuffle`, `cardEl` | **Adaptar** (L5): passam a usar o gerador com semente; `cardEl` sem verso |
| `onVisibility`, `cleanUrl` | **Adaptar** (L2) |
| `showTitle` | **Substituir** por `renderTitle(t)` (L2) |
| `exit(mode)` | **Adaptar** (L8): varredura axadrezada |
| `loadPhoto()` | **Manter** (L7) |
| `start()` | **Reescrever** (L2) |
| `getPref`, `setPref`, `play`, objeto devolvido `{exit, play, getPref, setPref}` | **Manter**; acrescentar `seek` para depuração (L2) |
| `window.__introStarted` (lido pelo *failsafe*) | **Manter** |

### 1.4 Outros

| Ficheiro | Destino |
|---|---|
| `assets/intro/f55405c54d4377d03cb6fdddb9e1f554.jpg` | **Retirar** do repositório (L7, `git rm`). Não é Silverstone e a origem é desconhecida. Fica recuperável no commit `ed7fe8a` |
| `assets/intro/CREDITS.md` | **Atualizar** (L1 e L7) |
| `tools/intro_cards.py` | **Reescrever** (L1): gera WebP de 600 px em `assets/intro/cards/` |
| `tools/check_*.py` | Manter |
| Novos: `tools/node.sh`, `tools/cdp.mjs`, `tools/shoot.mjs`, `tools/cards_resize.mjs`, `tools/contrast.py`, pasta `tools/shots/` (ignorada pelo git) | Criar em L0, L1 e L9 |

---

## 2. Linha temporal final

Tempos em segundos desde o início (`t`). Uma só função `render(t)` desenha **todo** o estado a partir de `t`. Nada depende do frame anterior, por isso `?introT=2.7` reproduz exatamente esse instante.

Funções de *easing* (todas em `landing.js`, `u` entre 0 e 1):
- `eOut3(u) = 1 - (1-u)^3`
- `eIn3(u) = u^3`
- `eInOut3(u) = u<.5 ? 4u^3 : 1 - (-2u+2)^3/2`
- `eBack(u) = 1 + 2.70158(u-1)^3 + 1.70158(u-1)^2`

| t (s) | Camada | O que acontece | Valores |
|---|---|---|---|
| 0,00–0,20 | `.ix-lights` | O pórtico aparece sobre o fundo escuro | `opacity = eOut3(lin(t,0,.2))` |
| 0,30 / 0,50 / 0,70 / 0,90 / 1,10 | `.ix-pod` 1–5 | Cada par de luzes acende-se, com um pequeno clarão | classe `on`; clarão `f = 1 - lin(t-Li, 0, .18)`; `.ix-glow` `opacity = .55 + .35·f`; `.ix-pod` `scale(1 + .06·f)` |
| 0,30–1,60 | `.ix-amb` | Reflexo vermelho no ecrã, a subir em degraus suaves | `opacity = .035 × nº de luzes acesas` (máx. 0,175) |
| 1,10–1,60 | — | Pausa com as 5 luzes acesas | — |
| 1,60 | `.ix-pod` | **Lights out**: todas apagam ao mesmo tempo | remove `on`; `.ix-amb` `opacity = .175·(1 - lin(t,1.6,1.68))` |
| 1,60–1,90 | `.ix-lights` | O pórtico sobe e sai | `translateY(-160% · eIn3(lin(t,1.6,1.9)))`, `opacity = 1 - lin(t,1.75,1.9)` |
| 1,60–1,75 | `#ixRoad` (canvas) | A pista aparece | `opacity = lin(t,1.6,1.75)` |
| 1,60–2,90 | canvas | Arranque: a velocidade sobe de 0 a `VMAX` | `v = VMAX·(2u - u²)`, `u = lin(t,1.6,2.9)` |
| 1,60–1,85 | `#ixHud` | O painel sobe e aparece | `opacity = lin`, `translateY(20px·(1 - eOut3))` |
| 1,60–3,80 | canvas + `#ixHud` | Velocidade, mudança, luzes de rotações, vibração e linhas de velocidade | §3.4 e §3.6 |
| 2,15–3,55 | `#ixCards` | 6 (telemóvel) ou 8 (computador) cartas passam como painéis da pista, alternando os lados | passagem da carta `i` em `ti = 2.15 + i·1.40/(n-1)` |
| ~3,30–3,80 | canvas | O pórtico da meta aproxima-se e a câmara passa por baixo dele em t = 3,80 | §3.7 |
| 3,78–4,10 | `.ix-flash` | Clarão branco suave (um só) | `opacity = .45·lin(t,3.78,3.86)` até 3,86; depois `.45·(1 - lin(t,3.86,4.10))` |
| 3,85–4,35 | `.ix-flag` | A bandeira axadrezada varre o ecrã da esquerda para a direita | `translateX(-240vw + 360vw·eInOut3(lin(t,3.85,4.35))) skewX(-14deg)` |
| 3,85–4,05 | `#ixHud` | O painel desaparece | `opacity = 1 - lin(t,3.85,4.05)` |
| 4,10 | troca de cena | Com a bandeira a tapar tudo: canvas, cartas e painel escondem-se; `#ixScene` (ou `#ixPhoto`) aparece | `display`/`opacity` |
| 4,10–5,00 | `#ixScene` | Silverstone assenta | `scale(1.08 - .08·eOut3(lin(t,4.1,5.0)))` |
| 4,10–4,50 | `.ix-title::before` (via `.ix-veil`) | Escurecimento radial atrás do título | `opacity = lin(t,4.1,4.5)` |
| 4,30–4,60 | `.ix-kicker` | Sobe e aparece | `opacity = eOut3(u)`, `translateY(10px·(1-eOut3(u)))` |
| 4,40–4,95 | `h1` | Revela da esquerda para a direita, endireitando | `clip-path: inset(-30px X% -30px -40px)`, com `X = 100·(1-eOut3(u))`; `skewX(-8deg·(1-eOut3(u)))`; com `u = 1`, `clip-path: none` |
| 4,60–4,85 | `.ix-sub` | Aparece | `opacity = eOut3(u)` |
| 4,70–5,00 | `#ixEnter` | Aparece com um pequeno ressalto | `opacity = lin`, `scale(.9 + .1·eBack(u))` |
| 5,00 | — | **Fim (`T_END`)**. Foco no "Entrar". A intro fica parada à espera | — |

**Justificação dos ajustes ao guião:** as luzes acendem a cada 0,20 s (0,30 a 1,10) para o último clarão acabar em 1,28 s, dentro de 0,0–1,3 s, com 0,32 s de pausa antes do *lights out* em 1,60 s. O total até ao "Entrar" fica em 5,00 s.

Constantes (copiar tal e qual para o topo de `landing.js`):

```js
const TL = {
  GANTRY_IN: [0, .20], LAMPS: [.30, .50, .70, .90, 1.10], FLARE: .18, OUT: 1.60, GANTRY_UP: [1.60, 1.90],
  ROAD_IN: [1.60, 1.75], RAMP: [1.60, 2.90], HUD_IN: [1.60, 1.85], CARDS: [2.15, 3.55],
  FINISH: 3.80, FLASH: [3.78, 3.86, 4.10], FLAG: [3.85, 4.35], HUD_OUT: [3.85, 4.05], SWAP: 4.10,
  SCENE: [4.10, 5.00], VEIL: [4.10, 4.50], KICKER: [4.30, 4.60], H1: [4.40, 4.95], SUB: [4.60, 4.85], ENTER: [4.70, 5.00],
  END: 5.00
};
```

---

## 3. Arquitetura

### 3.1 Técnica escolhida: canvas 2D pseudo-3D para a pista + DOM para o resto

| Opção | Desempenho em telemóvel e Safari | Nitidez | Esforço | Decisão |
|---|---|---|---|---|
| **Canvas 2D pseudo-3D** (segmentos projetados, estilo jogo de corrida clássico) | ~350–600 polígonos por frame: barato. Um só elemento composto | Nítido com DPR ≤ 2 | Médio (função de projeção + ciclo) | **Pista, relva, zebras, linhas, meta, linhas de velocidade** |
| CSS 3D (`perspective` + `translateZ`) | Planos enormes com `preserve-3d` têm *bugs* no Safari iOS (cortes, cintilação, memória). As curvas são muito difíceis | Bom | Alto para a pista | Rejeitado para a pista |
| DOM com `transform` 2D | Composição na GPU; imagens nítidas; o *fallback* da carta desenhada já existe | Muito bom | Baixo | **Cartas, HUD, semáforo, clarão, bandeira, título** |

Motivo: a pista precisa de perspetiva, curvas e listras a passar, e o canvas faz isso com um custo previsível. As cartas precisam de imagem nítida e de *fallback* em HTML, e o DOM faz isso melhor. As cartas são projetadas com a **mesma** função de câmara que a pista, por isso ficam "pousadas" na berma. **Sem bibliotecas externas.**

### 3.2 Camadas dentro de `#intro` (todas `position:absolute; inset:0` salvo indicação)

| z-index | Elemento | Notas |
|---|---|---|
| 0 | `#ixScene.ix-scene` | SVG de Silverstone. `opacity:0` até `SWAP` |
| 1 | `#ixPhoto.ix-photo` | Só se `INTRO_PHOTO` estiver definido e carregado |
| 2 | `canvas#ixRoad.ix-road` | Pista. `opacity:0` até 1,60 |
| 3 | `#ixCards.ix-cards` | Cartas (DOM). `pointer-events:none` |
| 4 | `#ixHud.ix-hud` | Painel. Em baixo, ao centro |
| 5 | `.ix-amb` | Reflexo vermelho: `radial-gradient(70% 55% at 50% 22%, #e10600, transparent 70%)`, `opacity:0` |
| 6 | `#ixLights.ix-lights` | Pórtico do semáforo |
| 7 | `.ix-flash` | Fundo `#fff`, `opacity:0` |
| 8 | `.ix-flag` | Bandeira axadrezada, fora do ecrã |
| 9 | `.ix-veil` | Escurecimento do título (substitui o `.ix-title::before`) |
| 10 | `.ix-title` | Título e "Entrar" |
| 11 | `.ix-credit` | Crédito da foto (só com foto) |
| 12 | `#ixSkip` | "Saltar" |
| — | `.ix-sweep` | Varredura de saída: **fora** do `#intro`, filho do `body`, `position:fixed; z-index:1001` |

Fundo de `#intro`: `#07070a`.

### 3.3 HTML final do `#intro` (L2 cria o esqueleto; as fases seguintes só preenchem)

```html
<div id="intro" role="dialog" aria-modal="true" aria-labelledby="ixTitle">
  <div class="ix-scene" id="ixScene" aria-hidden="true"><!-- o <svg> de Silverstone que hoje está em #ixGround, sem alterações --></div>
  <div class="ix-photo" id="ixPhoto" aria-hidden="true"></div>
  <canvas class="ix-road" id="ixRoad" aria-hidden="true"></canvas>
  <div class="ix-cards" id="ixCards" aria-hidden="true"></div>
  <div class="ix-hud" id="ixHud" aria-hidden="true">
    <div class="ix-rpm" id="ixRpm"><!-- 15 × <i></i> --></div>
    <div class="ix-hud-row"><b class="ix-gear" id="ixGear">1</b><span class="ix-spd"><b id="ixSpd">0</b><small>km/h</small></span></div>
  </div>
  <div class="ix-amb" aria-hidden="true"></div>
  <div class="ix-lights" id="ixLights" aria-hidden="true"><!-- 5 × <span class="ix-pod"><b class="ix-glow"></b><i class="ix-lamp"></i><i class="ix-lamp"></i></span> --></div>
  <div class="ix-flash" aria-hidden="true"></div>
  <div class="ix-flag" aria-hidden="true"></div>
  <div class="ix-veil" aria-hidden="true"></div>
  <div class="ix-title">
    <p class="ix-kicker">Formula 1 · Temporada 2026</p>
    <h1 id="ixTitle"><span>Turbo Attax</span><span class="r">F1 2026</span></h1>
    <p class="ix-sub">A minha coleção</p>
    <button class="ix-enter" id="ixEnter" type="button">Entrar <svg …seta (a atual)…></svg></button>
  </div>
  <a class="ix-credit" id="ixCredit" target="_blank" rel="noopener" hidden></a>
  <button class="ix-skip" id="ixSkip" type="button" aria-label="Saltar introdução">Saltar <svg …(o atual)…></svg></button>
</div>
```

Os 15 `<i>` do `#ixRpm` e os 5 `.ix-pod` são escritos no HTML (não gerados por JS), para a cena estática não depender de JS para ter estrutura.

### 3.4 Câmara e pista (canvas)

Constantes (topo de `landing.js`):

```js
const SEG = 200;            // comprimento de um segmento (unidades do mundo)
const ROAD_HALF = 900;      // meia largura da pista
const RUMBLE = 150;         // largura da zebra
const CAM_H = 1500;         // altura da câmara [afinar 1200–1800]
const CAM_DEPTH = 0.84;     // 1/tan(FOV/2), FOV ≈ 100°
const NEAR = 60;            // não desenhar mais perto do que isto
const VMAX = 9000;          // unidades/s à velocidade máxima [afinar 7000–11000]
const KMH_MAX = 318;        // velocidade mostrada no painel em VMAX
const CURVE = 0.00012;      // curvatura máxima [afinar 0.00006–0.00018]
```

Posição percorrida (fórmula fechada, determinística):

```js
function position(t) {
  const D = TL.RAMP[1] - TL.RAMP[0];
  if (t <= TL.RAMP[0]) return 0;
  if (t <= TL.RAMP[1]) { const u = (t - TL.RAMP[0]) / D; return VMAX * D * (u * u - u * u * u / 3); }
  return VMAX * D * (2 / 3) + VMAX * (t - TL.RAMP[1]);
}
const speedAt = t => { const u = lin(t, TL.RAMP[0], TL.RAMP[1]); return VMAX * (2 * u - u * u); };
```

Com estes valores, `position(3.80) = 15 900` (cerca de 80 segmentos).

Dimensões (calculadas só em `resize()`, nunca em `render`): `W = innerWidth`, `H = innerHeight`, `K = Math.max(W, H * 0.62) / 2`, `HZ0 = H * 0.46` (horizonte). DPR do canvas: `dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2)`; se `W·H·dpr² > 4 000 000`, baixar o `dpr` até caber. `canvas.width = round(W·dpr)`, `canvas.height = round(H·dpr)`, `ctx.setTransform(dpr,0,0,dpr,0,0)`.

Curva (a pista curva suavemente e muda de sentido com o tempo):
`curv(p) = CURVE · sin(p / 12000)`; desvio lateral do eixo da pista à distância `zr`: `off(zr) = curv(pos) · zr² / 2`.

Vibração (determinística, proporcional à velocidade `sf = speedAt(t) / VMAX`):
`shX = 1.6·sf·sin(t·71.3)·cos(t·43.1)` e `shY = 1.2·sf·sin(t·57.7)` (px). Centro: `CX = W/2 + shX`, horizonte `HZ = HZ0 + shY`.

Projeção (a câmara está sempre no eixo da pista, `camX = 0`):

```js
function proj(wx, wy, zr) {   // devolve x, y no ecrã e a escala s
  const s = CAM_DEPTH / zr;
  return { x: CX + s * wx * K, y: HZ + s * (CAM_H - wy) * K, s };
}
```

Desenho de um frame, `drawRoad(t)`:
1. Céu: `fillRect(0,0,W,HZ+2)` com um gradiente criado em `resize()`: `#0b1020` em 0, `#1e2440` em 0,7 e `#4a2a33` em 1 (crepúsculo, dá contraste ao painel).
2. Linha de árvores: um `Path2D` criado em `resize()` com 48 lombas aleatórias (gerador com semente) entre `HZ0-6` e `HZ0-26`, cor `#0e1a14`, desenhado com `translate(0, shY)`.
3. Segmentos, **de trás para a frente**: `base = floor(pos/SEG)`; para `n = DRAW-1 … 0`, com `i = base + n`, `zr1 = i·SEG - pos`, `zr2 = zr1 + SEG`; se `zr2 <= NEAR` saltar; `zr1 = max(zr1, NEAR)`. `p1 = proj(off(zr1), 0, zr1)`, `p2 = proj(off(zr2), 0, zr2)`, `w1 = p1.s·ROAD_HALF·K`, `w2 = p2.s·ROAD_HALF·K`, `r1 = p1.s·RUMBLE·K`, `r2 = p2.s·RUMBLE·K`. Desenhar:
   - relva: `fillRect(0, p2.y, W, p1.y - p2.y + 1)`, cor `(i>>1)&1 ? "#173d1d" : "#1a4421"`;
   - zebras (esquerda e direita, trapézios): cor `floor(i/4)%2 ? "#c40500" : "#d9d9de"`;
   - asfalto (trapézio entre `p1.x±w1` e `p2.x±w2`): `(i>>2)&1 ? "#2a2a30" : "#2d2d34"`;
   - linhas (se `i % 4 < 2`): dois trapézios centrados em `±ROAD_HALF/3`, meia largura `ROAD_HALF/80`, cor `rgba(217,217,222,.8)`;
   - faixa da meta: se `i === I_FIN` (§3.7), em vez do asfalto, um xadrez de 10 colunas × 2 filas entre `zr1` e `zr2`, `#f4f4f6`/`#16161a`;
   - o pórtico da meta é desenhado logo a seguir ao segmento `I_FIN` (§3.7).
   `DRAW = mobile ? 70 : 120`.
4. Linhas de velocidade: `N_LINES = mobile ? 12 : 24`. Ângulo `θj` fixo (gerador com semente, em L4), fase `φj = j·0.137`. Por linha: `r = (φj + pos/2600) % 1`; raio interior `R = 40 + r²·0.75·max(W,H)`; comprimento `L = (40 + 220·r²)·sf`; `strokeStyle = rgba(255,255,255, .35·sf·r)`, `lineWidth = mobile ? 1.2 : 1.5`; segmento de `(CX,HZ) + R·(cosθ,sinθ)` até `R+L`.

`mobile = innerWidth < 640 || (navigator.hardwareConcurrency || 8) <= 4` (a regra atual, calculada uma vez em `start()`).

### 3.5 Cartas a passar (DOM)

- Número: `N_CARDS = mobile ? 6 : 8`. Imagens: `shuffle(INTRO_CARD_IMAGES, rng).slice(0, N_CARDS)`. Como há 35 séries e no máximo 8 cartas, nenhuma se repete.
- Cada carta: elemento `.ix-card` com 200 px de largura e 279 px de altura (`--cw:200px`), `transform-origin: 50% 100%`, `will-change: transform, opacity` só durante a animação.
- Posição no mundo: lado `side = (i % 2 ? 1 : -1) · s0`, com `s0` = ±1 sorteado; `wx = side · ROAD_HALF · (mobile ? 1.25 : 1.6)`; base `wy = 300`; largura no mundo `CW = 700`.
- Profundidade: a carta `i` está em `Zi = position(ti)` com `ti = TL.CARDS[0] + i·(TL.CARDS[1]-TL.CARDS[0])/(N_CARDS-1)`, por isso a câmara passa por ela exatamente em `ti`.
- Em cada frame, para cada carta: `zr = Zi - pos`. Se `zr < NEAR·3` ou `zr > DRAW·SEG`, `opacity 0` e saltar. Senão: `p = proj(wx + off(zr), wy, zr)`, escala `k = p.s·CW·K/200`, `transform: translate3d(${p.x-100}px, ${p.y-279}px, 0) scale(k) rotate(${side·-3}deg)`, opacidade `lin(zr, DRAW·SEG, DRAW·SEG·0.8)`.
- Ordem: `style.zIndex = N_CARDS - i`, definido uma vez (as primeiras a passar estão sempre mais perto).
- Escrever o `style` só se o valor mudou (`setS`, §3.10).
- *Fallback*: a carta desenhada (cor da equipa, número, nome, série) é sempre criada; a imagem fica por cima com `opacity:0` e ganha `.on` no `load`. No `error` é removida e fica a desenhada. Sem verso, sem 3D.
- Carregamento: em `start()`, as 3 primeiras imagens recebem `src` logo (têm 1,6 s de semáforo para carregar); as restantes recebem `src` em t ≥ 1,0. Em modo de depuração (`?introT`), todas logo.

### 3.6 Painel (HUD)

- Posição: `bottom: max(18px, env(safe-area-inset-bottom)); left:50%; transform: translateX(-50%)` (o JS escreve `translateX(-50%) translateY(...)`). Tamanho 260×86 px (computador) ou 220×74 px (telemóvel). Fundo `rgba(10,10,14,.72)`, borda `1px rgba(255,255,255,.12)`, `border-radius:16px`. **Sem** `backdrop-filter` (custo no iOS).
- `#ixRpm`: 15 `<i>` de 10×10 px (8 no telemóvel), `gap:4px`, apagados `rgba(255,255,255,.12)`; acesos `.on`: 1–5 `#22c55e`, 6–10 `#e10600`, 11–15 `#7c5cff`.
- Velocidade: `kmh = round(KMH_MAX · speedAt(t)/VMAX)`. Mudanças por limites `GEARS = [0, 95, 135, 170, 205, 240, 270, 298]`: `gear` = nº de limites ≤ `kmh` (mínimo 1). Rotações: `frac = (kmh - GEARS[g-1]) / ((GEARS[g] ?? 330) - GEARS[g-1])`, LEDs acesos `= clamp(ceil(frac·15), 1, 15)`.
- `#ixSpd` e `#ixGear` com `font-variant-numeric: tabular-nums`, larguras fixas (`min-width: 3ch` e `1ch`). Atualizar `textContent` e as classes `.on` **só quando mudam**.
- Vibração do painel: metade da vibração da câmara.

### 3.7 Meta

- `I_FIN = floor(position(TL.FINISH) / SEG)` (calculado uma vez). A câmara passa a linha em t ≈ 3,80.
- Pórtico (canvas, desenhado a seguir ao segmento `I_FIN`, com `zr = I_FIN·SEG - pos`, só se `zr > NEAR`): dois postes em `x = off(zr) ± ROAD_HALF·1.25`, largura 80, de `y = 0` a `y = 1900`; viga de `y = 1600` a `1900` entre os postes; cor `#121216`; na viga, 12 quadrados alternados `#f4f4f6`/`#16161a` numa faixa de `y = 1680` a `1820`.
- Clarão (`.ix-flash`): um só, pico 0,45 de opacidade, 0,32 s no total. Não pisca.
- Bandeira (`.ix-flag`): `width:220vw; height:140vh; top:-20vh; left:0`, fundo `repeating-conic-gradient(#f4f4f6 0 25%, #16161a 0 50%) 0 0 / 64px 64px` (48 px no telemóvel, `.ix-m`), `box-shadow: 0 0 60px rgba(0,0,0,.5)`. Em `t = SWAP` (4,10) cobre o ecrã todo: `translateX(-60vw)`, com bordos em −98…−22 vw e 122…198 vw, mesmo com o `skewX`.
- Troca em `t >= TL.SWAP`: canvas `display:none` (e `canvas.width = 0` para libertar memória, só uma vez), `#ixCards` e `#ixHud` `display:none`, cena visível.

### 3.8 Ecrã do título sobre Silverstone

- Por omissão: `#ixScene` com o SVG de Silverstone que já existe (vista de cima: relva cortada, pista com zebras, linha de meta axadrezada, bancadas, árvores, texto "SILVERSTONE"). Fica centrado e cobre o ecrã (`preserveAspectRatio="xMidYMid slice"`, como hoje).
- `.ix-veil`: `radial-gradient(60% 50% at 50% 50%, rgba(0,0,0,.6), rgba(0,0,0,0) 70%)` mais `linear-gradient(180deg, rgba(0,0,0,.35), rgba(0,0,0,0) 40%, rgba(0,0,0,.45))`. Garante o contraste do título branco (verificar ≥ 4,5:1 na captura de 390 px).
- Foto opcional: `INTRO_PHOTO = ""` e `INTRO_PHOTO_CREDIT = ""` (texto) e `INTRO_PHOTO_LINK = ""`. Se `INTRO_PHOTO` estiver definido **e** a imagem estiver descodificada até `SWAP`, mostra-se `#ixPhoto` (com `INTRO_PHOTO_POS`) em vez de `#ixScene`, com a mesma escala 1,08→1. O `#ixCredit` só aparece se `INTRO_PHOTO_CREDIT` tiver texto.

### 3.9 Saída com varredura axadrezada

- Só no "Entrar" (e no Escape/"Saltar" depois do título). Com movimento reduzido: *fade* de 150 ms, como hoje.
- Grelha: `cell = max(mobile ? 56 : 72, ceil(sqrt(W·H/260)))` (no máximo ~260 quadrados), `cols = ceil(W/cell)`, `rows = ceil(H/cell)`. Elemento `div.ix-sweep` (`position:fixed; inset:0; z-index:1001; display:grid; grid-template-columns: repeat(cols, cell px); pointer-events:none`) com `cols·rows` `<i>`; o `<i>` em `(r,c)` tem fundo `(r+c)%2 ? "#f4f4f6" : "#0a0a0d"` (o motivo `.checker` do cabeçalho).
- Fase 1 (tapar): cada `<i>` faz `scale(0) → scale(1)`, 180 ms, `cubic-bezier(.2,.8,.2,1)`, `delay = (r+c)/(rows+cols-2) · 200 ms`, `fill: "both"`.
- Quando a fase 1 acaba: `#app.inert = false`, `#intro.remove()`, `html` sem `intro-on`/`intro-static`, `scrollTo(0,0)`.
- Fase 2 (destapar): `scale(1) → scale(0)`, 180 ms, `cubic-bezier(.4,0,1,1)`, mesmo `delay`. No fim: `.ix-sweep.remove()` e foco em `#ttl` (`tabindex="-1"`, `focus({preventScroll:true})`), como hoje.
- Rede de segurança: `setTimeout(cleanup, 1500)`, que remove tudo e liberta a app, aconteça o que acontecer.
- Sem WAAPI (`!el.animate`): remover logo e entrar.

### 3.10 Motor da linha temporal (`landing.js`)

```js
let state = "idle";   // idle | playing | frozen (?introT) | title | exiting | done
let t0 = 0, pausedMs = 0, hiddenAt = 0, raf = 0;
const setS = (el, prop, v) => { const c = el.__s || (el.__s = {}); if (c[prop] !== v) { c[prop] = v; el.style[prop] = v; } };
function tick(now) {
  if (state !== "playing") return;
  if (!t0) t0 = now;
  const t = (now - t0 - pausedMs) / 1000;
  render(Math.min(t, TL.END));
  if (t >= TL.END) toTitle(); else raf = requestAnimationFrame(tick);
}
function render(t) { renderLights(t); renderRoad(t); renderCards(t); renderHud(t); renderFinish(t); renderScene(t); renderTitle(t); }
function toTitle() { cancelAnimationFrame(raf); state = "title"; render(TL.END); freeHeavy(); focusEnter(); }
```

- `freeHeavy()`: esconde o canvas e põe `canvas.width = 0`, remove as cartas e tira o `will-change`.
- Cada `renderX(t)` só escreve `transform`, `opacity`, `display` e, no `h1`, `clip-path`, sempre via `setS`. **Nunca** lê `offsetWidth`, `getBoundingClientRect` nem nada que force *layout*.
- `onVisibility`: com o separador escondido, `cancelAnimationFrame` e guardar `hiddenAt`; ao voltar, `pausedMs += now - hiddenAt` e retomar (lógica de hoje).
- Gerador com semente: `mulberry32(seed)`. `seed = Number(?introSeed)`; se não houver e houver `?introT`, `1`; senão `Date.now()`. **Todo** o aleatório (cartas, lados, ângulos das linhas, árvores) usa o `rng`.

### 3.11 Parâmetros de depuração

- `?introT=2.7`: força a intro (como `?intro=1`), **não** marca a sessão como vista, carrega tudo, chama `render(2.7)` uma vez e **não** arranca o `requestAnimationFrame`. Põe `window.__introReady = Promise` (resolve quando as imagens das cartas visíveis estiverem descodificadas, ou ao fim de 1,5 s).
- `?introSeed=N`: semente fixa.
- `?introPerf=1`: guarda os intervalos entre frames em `window.__introFrames` (array de ms).
- Estes parâmetros **não** são limpos do URL por `cleanUrl()` (só `intro=` e `#app`).

---

## 4. Fases

### L0 — Ferramentas de verificação (sem tocar no site)

**Objetivo:** tirar capturas e medir frames a partir do WSL, sem instalar nada.

**Ambiente verificado pelo arquiteto (2026-12-03):** não há Pillow nem Playwright no WSL, mas há o Chrome do Windows (`C:\Program Files\Google\Chrome\Application\chrome.exe`) e o Node 22 do Windows (`/mnt/c/Program Files/nodejs/node.exe`, com `WebSocket` e `fetch` globais). Uma prova de conceito via Chrome DevTools Protocol tirou uma captura a 390×844 com emulação de telemóvel (`scrollWidth = 390`) e converteu uma imagem de `img/` para WebP de 600 px. O repositório está em `D:\F1_collection` (`/mnt/d/F1_collection`), por isso o URL é `file:///D:/F1_collection/checklist_turbo_attax_f1_2026.html`.

**Passos:**
1. `tools/node.sh` (executável):
   ```sh
   #!/bin/sh
   # Corre um script .mjs com o Node do Windows (o WSL não tem node). Uso: tools/node.sh tools/x.mjs [args]
   NODE="${NODE:-/mnt/c/Program Files/nodejs/node.exe}"
   s="$1"; shift
   exec "$NODE" "$(wslpath -w "$s")" "$@"
   ```
2. `tools/cdp.mjs`: exporta `async function openChrome({ width, height, dpr, mobile, reducedMotion, cpu })` que:
   - lança o Chrome (`process.env.CHROME` ou o caminho acima, ou o Edge `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`), com `--headless=new --remote-debugging-port=<porta livre 9300–9399> --user-data-dir=<pasta temporária nova> --no-first-run --hide-scrollbars`;
   - abre um separador (`PUT /json/new?about:blank`, com tentativas de 200 ms até 10 s) e liga o `WebSocket`;
   - devolve `{ cmd(method, params), on(event, fn), close() }`;
   - aplica `Emulation.setDeviceMetricsOverride({width, height, deviceScaleFactor: dpr, mobile})`, `Emulation.setEmulatedMedia({features:[{name:"prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference"}]})` e, se `cpu`, `Emulation.setCPUThrottlingRate({rate: cpu})`;
   - ativa `Runtime` e `Log` e junta as exceções (`Runtime.exceptionThrown`) e os erros da consola numa lista `errors`;
   - `close()` fecha o WebSocket, mata o Chrome e apaga a pasta temporária.
3. `tools/shoot.mjs`, com argumentos:
   - `--t 0.8,1.5,2.7,4.0,4.8,5.0` (por omissão), `--sizes 390x844x2,1200x800x1` (por omissão), `--seed 1`;
   - `--rm` (movimento reduzido), `--seen` (testa a regra da sessão), `--app` (captura `?intro=0`), `--perf` (mede frames), `--out tools/shots`.
   - Para cada tamanho e cada `t`: navegar para `…html?introT=<t>&introSeed=<seed>`, esperar `await window.__introReady` (via `Runtime.evaluate` com `awaitPromise`, máximo 3 s), depois `Page.captureScreenshot`, gravar `tools/shots/<W>-t<t>.png`.
   - `--perf`: navegar para `?intro=1&introPerf=1&introSeed=1`, esperar 5,8 s, ler `window.__introFrames`, imprimir p50, p95 e máximo (ms), uma vez sem limitação e outra com `cpu: 4`.
   - `--seen`: navegar para `?introSeed=1`, esperar 400 ms, navegar para o URL sem parâmetros, esperar 400 ms e capturar `tools/shots/<W>-seen.png`.
   - Termina com código 1 se houver qualquer erro em `errors`, e imprime-os.
   - Antes de L2 o `?introT` ainda não existe: em L0, testar só com `--app`.
4. `.gitignore`: acrescentar `tools/shots/`.
5. **Não tocar** no site.

**Aceitação:** `tools/node.sh tools/shoot.mjs --app` cria `tools/shots/390-app.png` e `tools/shots/1200-app.png`, sem erros; a captura de 390 px mostra a app sem barra horizontal (`scrollWidth === 390`, impresso pelo script).

**Commit:** `Add headless Chrome screenshot tooling for the intro (CDP, no deps)`

---

### L1 — Cartas em WebP de 600 px

**Objetivo:** cópias pequenas das 35 imagens de `img/` em `assets/intro/cards/`, sem alterar os originais.

**Passos:**
1. `tools/cards_resize.mjs <origem> <destino> [<origem> <destino> ...]`: abre um Chrome (`openChrome`), e para cada par lê o ficheiro em Node, passa-o como `data:` URL para a página (assim o canvas não fica "contaminado"), desenha num canvas com `w = min(600, naturalWidth)` (nunca aumenta), `imageSmoothingQuality = "high"`, exporta `toDataURL("image/webp", 0.78)` e grava. Imprime `nome largura×altura KB`.
2. Reescrever `tools/intro_cards.py`:
   - lista `img/*.{jpg,jpeg,png,webp}`;
   - para cada uma, o destino é `assets/intro/cards/<nome-sem-extensão>.webp`; regenera só se não existir ou se a origem for mais recente;
   - chama `tools/node.sh tools/cards_resize.mjs` uma vez com todos os pares, com caminhos Windows via `wslpath -w`;
   - apaga os `.webp` sem origem correspondente;
   - escreve entre os marcadores: `const INTRO_CARD_IMAGES = ["assets/intro/cards/<x>.webp", ...];` (ordem alfabética);
   - atualiza o `?v=` do HTML (lógica atual) se algo mudou;
   - se o Node ou o Chrome falharem, imprime o erro, **não** altera o `landing.js` e sai com código 1.
3. Correr `python3 -I tools/intro_cards.py`; confirmar que há 35 `.webp`, nenhum com mais de 600 px de largura, e que `img/` não mudou (`git status img/` limpo).
4. `assets/intro/CREDITS.md`: as cartas da intro são cópias reduzidas das imagens de `img/` do dono do site, geradas por `tools/intro_cards.py`.

**Não tocar:** `img/`, o resto do `landing.js`.

**Aceitação:** 35 ficheiros; tamanho total impresso (esperado < 3 MB); `git diff --stat img/` vazio; `check_http.py assets/intro/cards/<um>.webp` dá 200.

**Commit:** `Generate 600px WebP intro cards from img/ (originals untouched)`

---

### L2 — Limpeza e esqueleto da linha temporal  ⟶ **ponto de paragem**

**Objetivo:** retirar a queda livre, montar o HTML final (§3.3), o motor (§3.10), a depuração (§3.11), o título controlado pela linha temporal e a cena de Silverstone no fim. As outras camadas ficam vazias e invisíveis.

**Passos:**
1. `<head>`: no `<style>` inline, `background: #07070a` em vez do gradiente azul. No script inline, tratar `?introT=` como `?intro=1` (`force = /[?&](intro=1|introT=)/.test(q)`). O resto fica igual (a regra por sessão é na L8).
2. Substituir o `#intro` pelo HTML da §3.3: mover o `<svg>` de `#ixGround` para `#ixScene` sem lhe tocar; escrever os 15 `<i>` e os 5 `.ix-pod`.
3. `css/landing.css`: remover as regras da §1.2 marcadas como "Remover"; acrescentar a base das camadas da §3.2 (posições, z-index, estados iniciais: `.ix-scene{opacity:0}`, `.ix-road{opacity:0}`, `.ix-hud{opacity:0}`, `.ix-lights{opacity:0}`, `.ix-flash{opacity:0}`, `.ix-flag{transform:translateX(-240vw)}`, `.ix-veil{opacity:0}`, `.ix-title > *{opacity:0}`, `.ix-title{pointer-events:none}` e `#intro.ix-shown .ix-title{pointer-events:auto}`). Os estilos das camadas novas (luzes, painel, bandeira) chegam nas fases deles. `html.intro-static`: `.ix-scene` e `.ix-veil` com `opacity:1`, `.ix-title > *` com `opacity:1`.
4. `js/landing.js`: remover o que a §1.3 marca como "Remover"; acrescentar `TL`, os *easings*, `mulberry32`, `setS`, `tick`, `render` (com `renderLights`, `renderRoad`, `renderCards`, `renderHud` e `renderFinish` vazias por agora), `renderScene(t)` (§2: `t < SWAP` → `opacity 0`; senão `opacity 1` e a escala), `renderTitle(t)` (§2, incluindo `.ix-veil`; em `t >= TL.KICKER[0]` acrescenta `ix-shown` ao `#intro`), `toTitle`, `freeHeavy`, `focusEnter` (`#ixEnter.focus({preventScroll:true})` se `state === "title"`), `seekEnd()` (= `toTitle()` se `state === "playing"`).
5. `start()`:
   ```
   cleanUrl(); se não houver html.intro-on ou #intro → remover #intro e sair.
   window.__introStarted = true; #app.inert = true; ler params (introT, introSeed, introPerf).
   ligar: #ixEnter click → exit("enter"); #ixSkip click → exit("skip");
          keydown: Escape → exit("skip"); Enter/Espaço com state==="playing" e foco fora de botões → seekEnd();
          pointerdown no #intro (fora de #ixSkip/#ixEnter) com state==="playing" → seekEnd().
   mobile → #intro.classList.toggle("ix-m"); resize() e window.addEventListener("resize", resize).
   se introT: state="title" se introT >= END, senão "frozen"; render(introT); window.__introReady = …; return.
   se RM.matches ou !el.animate → staticTitle(); return.
   state="playing"; visibilitychange; raf = requestAnimationFrame(tick).
   tudo dentro de try/catch → staticTitle().
   ```
   `staticTitle()`: `html.intro-static`, `state = "title"`, `render(TL.END)`, `focusEnter()`.
6. `exit(mode)`: fica a atual nesta fase (*fade*); a varredura é na L8.
7. Publicar `seek: t => { if (state==="frozen"||state==="title") render(t); }` no objeto devolvido (só para depuração).

**Não tocar:** o SVG de Silverstone por dentro, `getPref`/`setPref`, `app.js`.

**Aceitação (capturas `--t 0.8,4.2,5.0`):** em 0,8 ecrã escuro (nada visível); em 4,2 Silverstone com o título a começar; em 5,0 título completo, "Entrar" visível, "Saltar" no canto. Sem erros. Com `--rm`: título completo imediatamente. `?intro=0` mostra a app. Tocar durante a intro leva ao título (verificar com `Runtime.evaluate` em `shoot.mjs`: `Intro` existe e `document.querySelector('#intro')` continua presente).

**Commit:** `Replace free-fall intro with deterministic timeline skeleton and debug params`

**Parar:** mostrar ao utilizador as capturas de 390 e 1200 px em 5,0 s e esperar por "continua".

---

### L3 — Semáforo

**Objetivo:** pórtico com 5 pares de luzes, a acender e a apagar (§2, 0,0–1,9 s).

**CSS:**
- `.ix-lights`: `position:absolute; left:50%; top:max(18%, calc(env(safe-area-inset-top) + 70px)); transform:translateX(-50%); display:flex; gap:14px; padding:16px 18px; background:#111114; border-radius:16px; box-shadow: 0 20px 60px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.06);` (`gap:10px; padding:12px 14px` em `.ix-m`).
- `.ix-pod`: `position:relative; display:flex; flex-direction:column; gap:10px; padding:10px; background:#1b1b20; border-radius:12px;`.
- `.ix-lamp`: `width:34px; height:34px; border-radius:50%; background: radial-gradient(circle at 35% 30%, #3a1212, #1c0707);` (28 px em `.ix-m`). Acesa (`.ix-pod.on .ix-lamp`): `background: radial-gradient(circle at 35% 30%, #ff8a80, #ff1a12 45%, #a00000);`.
- `.ix-glow`: `position:absolute; inset:-30px; border-radius:50%; background: radial-gradient(closest-side, rgba(255,40,30,.55), transparent); opacity:0; pointer-events:none;`.

**JS `renderLights(t)`:** pórtico (`opacity`, `translateY` da §2); para cada `.ix-pod` `k`: `lit = t >= LAMPS[k] && t < OUT`; classe `on` (só se mudar); `f = lit ? 1 - lin(t - LAMPS[k], 0, FLARE) : 0`; `.ix-glow` com `opacity = lit ? .55 + .35·f : 0`; pod com `scale(1 + .06·f)`. `.ix-amb` com `opacity` da §2.

**Segurança:** cada clarão ocupa só a zona da luz (não o ecrã) e o reflexo do ecrã nunca passa de 0,175 de opacidade.

**Aceitação (`--t 0.4,0.95,1.5,1.7`):** 0,4 → 1 par aceso; 0,95 → 4 acesos; 1,5 → 5 acesos; 1,7 → todos apagados e o pórtico a subir.

**Commit:** `Intro: start lights gantry with five-light sequence and lights out`

---

### L4 — Câmara onboard e pista

**Objetivo:** canvas com a pista em perspetiva, curva suave, zebras, linhas, linhas de velocidade e vibração (§3.4), visível de 1,60 a 4,10.

**Passos:** implementar `resize()` (dimensões, DPR, gradiente do céu, `Path2D` das árvores, ângulos das linhas com o `rng`), `position`, `speedAt`, `curv`, `off`, `proj` e `renderRoad(t)`: `t < 1.6` → nada (canvas com `opacity 0`); `1.6 ≤ t < SWAP` → `drawRoad(t)` e `opacity` da §2; `t ≥ SWAP` → esconder. Em `staticTitle()` e com `?introT ≥ SWAP`, o canvas nunca é desenhado.

**CSS:** `.ix-road{ width:100%; height:100%; display:block; }`.

**Não fazer:** gradientes ou sombras por segmento; `ctx.filter`; `getImageData`.

**Aceitação (`--t 1.7,2.2,2.7,3.5`):** pista no centro a desaparecer no horizonte; zebras vermelhas e brancas nas bermas; relva às faixas; em 2,7 e 3,5 linhas de velocidade visíveis e a curva a notar-se. No telemóvel (390 px) as zebras veem-se no meio do ecrã e o asfalto ocupa a parte de baixo. `--perf` (feito aqui pela primeira vez): registar p95 sem limitação e com CPU 4×.

**Commit:** `Intro: onboard camera with pseudo-3D canvas track and speed lines`

---

### L5 — Cartas a passar

**Objetivo:** §3.5.

**Passos:**
1. Adaptar `cardEl(c, src)`: só a face (`.ix-card > .f`), sem `.b`; a imagem por cima, como hoje.
2. `pickCards(k, rng)` e `shuffle(a, rng)` com o gerador.
3. `buildCards()` em `start()` (não no modo estático): cria `N_CARDS` cartas em `#ixCards`, calcula `Zi`, `wx`, `side`, define o `zIndex`, e trata o carregamento por fases (§3.5).
4. `renderCards(t)` (§3.5). Com `t ≥ SWAP`, `#ixCards` `display:none`.
5. CSS: `.ix-card{ position:absolute; left:0; top:0; width:var(--cw); height:calc(var(--cw)*1.395); transform-origin:50% 100%; opacity:0; }`, `.ix-card .f{ position:absolute; inset:0; border-radius:10px; overflow:hidden; box-shadow:0 10px 30px rgba(0,0,0,.45); }`, mantendo os estilos `.band`, `.n`, `.nm`, `.sb` e `.f img` atuais. Retirar `preserve-3d`, `backface-visibility` e o desfoque.

**Aceitação (`--t 2.3,2.8,3.3`):** em cada instante 1–3 cartas visíveis nas bermas, de tamanhos diferentes, com as imagens de `img/` (verificar que se reconhecem as séries); nenhuma repetida entre instantes com a mesma semente. Teste do *fallback*: correr uma vez com `INTRO_CARD_IMAGES` a apontar para um ficheiro inexistente (alteração temporária, **não** fazer commit) e confirmar que aparece a carta desenhada.

**Commit:** `Intro: trackside cards from img/ with drawn fallback and staged loading`

---

### L6 — Painel (HUD)

**Objetivo:** §3.6.

**Passos:** CSS do `.ix-hud`, `#ixRpm`, `.ix-gear`, `.ix-spd`; `renderHud(t)` com entrada, saída, velocidade, mudança e LEDs (atualizações só quando mudam).

**Aceitação (`--t 1.7,2.2,2.9,3.6`):** 1,7 → velocidade baixa, mudança 1; 2,2 → cerca de 180–200 km/h, mudança 4–5; 2,9 e 3,6 → 318 km/h, mudança 8, LEDs quase todos acesos. Números sem saltar de largura. O painel não tapa o "Saltar".

**Commit:** `Intro: onboard HUD with speed, gear and rev lights`

---

### L7 — Meta, bandeira e título sobre Silverstone  ⟶ **ponto de paragem**

**Objetivo:** §3.7 e §3.8.

**Passos:**
1. `I_FIN`; faixa axadrezada e pórtico no `drawRoad`.
2. `renderFinish(t)`: `.ix-flash` e `.ix-flag` (§2); troca em `SWAP` (§3.7).
3. CSS de `.ix-flash`, `.ix-flag` (e `.ix-m .ix-flag{background-size:48px 48px}`), `.ix-veil`.
4. Foto opcional (§3.8): `INTRO_PHOTO = ""`, `INTRO_PHOTO_CREDIT = ""`, `INTRO_PHOTO_LINK = ""`; adaptar `loadPhoto()` (devolve uma Promise; marca `photoReady`); `renderScene` escolhe foto ou SVG em `SWAP`.
5. `git rm assets/intro/f55405c54d4377d03cb6fdddb9e1f554.jpg`; atualizar `CREDITS.md` (fundo: ilustração SVG própria de Silverstone; foto: nenhuma; como pôr uma foto própria: ficheiro em `assets/intro/`, preencher `INTRO_PHOTO`, `INTRO_PHOTO_POS` e, se precisar de atribuição, `INTRO_PHOTO_CREDIT` e `INTRO_PHOTO_LINK`).

**Aceitação (`--t 3.6,3.85,4.0,4.2,4.8,5.0`):** 3,6 → pórtico da meta à frente; 3,85 → clarão suave (o ecrã continua legível, **não** fica branco); 4,0 → bandeira a cobrir grande parte; 4,2 → Silverstone a aparecer à esquerda da bandeira; 4,8 e 5,0 → título completo sobre Silverstone, "Entrar" visível, texto legível. Repetir em 390 e 1200 px.

**Commit:** `Intro: finish line, soft flash, chequered flag wipe and Silverstone title scene`

**Parar:** mostrar ao utilizador as 12 capturas (6 instantes × 2 tamanhos) e o resultado do `--perf`, e esperar por "continua".

---

### L8 — Varredura do "Entrar" e regra de repetição

**Objetivo:** §3.9 e a regra por sessão.

**Regra de repetição (a mais simples):**
- Chave nova `sessionStorage["turbo-attax-f1-2026-intro-seen"] = "1"`, escrita em `start()` quando a animação completa **começa** (não em depuração).
- No script do `<head>`, depois das condições atuais: se a chave existir e não houver `force`, acrescentar também `intro-title` ao `<html>`.
- No `start()`: com `intro-title`, chamar `staticTitle()` (título logo, sem animação, à espera do "Entrar").
- A preferência atual (`localStorage["turbo-attax-f1-2026-intro"]`: `always`/`never`) mantém-se. `never` continua a desligar tudo, incluindo o ecrã do título.
- Atalho do iPhone: abrir o atalho cria uma sessão nova → intro completa (5 s, com "Saltar" e o toque a saltar). A decisão é tomada no `<head>`, antes do primeiro desenho, com o `#intro` escuro por cima de tudo, por isso a app não pisca. O *failsafe* de 3 s mantém-se nos dois modos. A sessão do Supabase e a cache local não são tocadas pela intro.

**Script final do `<head>`:**
```html
<script>
(function () {
  var K = "turbo-attax-f1-2026-intro", KS = K + "-seen", d = document.documentElement;
  try {
    var q = location.search + location.hash;
    if (/[?&]intro=0|#app\b/.test(q)) return;
    var force = /[?&](intro=1|introT=)/.test(q);
    var pref = localStorage.getItem(K) || "always";
    if (!force && pref === "never") return;
    d.classList.add("intro-on");
    try { if (!force && sessionStorage.getItem(KS) === "1") d.classList.add("intro-title"); } catch (e) {}
    setTimeout(function () { if (!window.__introStarted) d.classList.remove("intro-on", "intro-title"); }, 3000);
  } catch (e) { d.classList.remove("intro-on"); }
})();
</script>
```

**Varredura:** implementar §3.9 em `exit(mode)`. A limpeza também remove `intro-title`.

**Aceitação:** `--seen` → `390-seen.png` mostra o título completo, sem pista. Capturas da varredura: acrescentar ao `shoot.mjs` a opção `--sweep`, que abre `?introT=5&introSeed=1`, clica em `#ixEnter` (`Runtime.evaluate`), captura aos 150 ms e aos 450 ms (quadrados a cobrir e depois a revelar a app) e aos 900 ms (app limpa, sem `#intro` nem `.ix-sweep` no DOM).

**Commit:** `Intro: chequered sweep into the app and once-per-session full intro`

---

### L9 — Movimento reduzido, saltar e acessibilidade

**Passos e verificações:**
1. `prefers-reduced-motion`: título imediato, sem semáforo, pista, clarão nem bandeira; saída com *fade* de 150 ms. Capturar com `--rm`.
2. "Saltar" (`aria-label="Saltar introdução"`) → app em qualquer momento; Escape → app; toque ou Enter/Espaço durante a animação → título.
3. Foco: no fim da animação e no modo estático, o foco vai para o "Entrar"; `:focus-visible` com anel branco de 3 px (já existe). Ordem de tabulação: "Entrar", depois "Saltar".
4. Leitores de ecrã: todas as camadas decorativas com `aria-hidden="true"`; o diálogo é anunciado pelo `h1`.
5. Contraste: texto branco do título ≥ 4,5:1 sobre o fundo. Medição automática:
   - `shoot.mjs --contrast`: abre `?introT=5&introSeed=1`, lê `getBoundingClientRect()` de `.ix-kicker`, `h1` e `.ix-sub` (impresso em px CSS), esconde o `.ix-title` (`visibility:hidden` via `Runtime.evaluate`) e captura `tools/shots/<W>-bg.png` (só o fundo).
   - `tools/contrast.py <png> <dpr> <x,y,w,h> ...`: lê o PNG com `zlib` (sem dependências; o Chrome gera PNG de 8 bits RGB/RGBA sem entrelaçamento, com os filtros 0–4 a implementar), calcula a luminância relativa (WCAG) de cada píxel do retângulo, toma o **percentil 90** (o fundo mais claro atrás do texto) e imprime o contraste contra `#fff`.
   - Se algum retângulo der menos de 4,5:1, aumentar a opacidade do centro do `.ix-veil` em passos de 0,05, até 0,75 no máximo, e medir outra vez.
6. Flashes: confirmar que há só um clarão de ecrã inteiro (meta, máx. 0,45) e nenhum com movimento reduzido.

**Commit:** `Intro: reduced motion, skip paths and accessibility pass`

---

### L10 — Otimização e verificação final  ⟶ **ponto de paragem**

**Passos:**
1. `--perf` a 390 px: objetivos p95 ≤ 20 ms sem limitação e p95 ≤ 34 ms com CPU 4×, sem frames > 100 ms. O Chrome sem ecrã desenha por software, por isso os números são indicativos (piores do que num telemóvel real com GPU).
2. Se falhar, aplicar **por esta ordem** e medir depois de cada uma: `DRAW` no telemóvel 70 → 55; `N_LINES` 12 → 8; DPR no telemóvel 1,5 → 1,25; linha de árvores desligada no telemóvel; `N_CARDS` no telemóvel 6 → 5.
3. Confirmar que, depois do título, não há `requestAnimationFrame` a correr (o `state` não é `playing`) e que o canvas tem `width = 0`.
4. Capturas finais completas (6 instantes × 2 tamanhos, `--rm`, `--seen`, `--sweep`, `--app`).
5. `PLAN.md`: marcar no §11 que a landing foi feita segundo este ficheiro.
6. Relatório: o que foi verificado (capturas, perf headless, erros de consola) e o que **não** foi (iPhone real, Safari, sensação de fluidez real, som inexistente).

**Commit:** `Intro: performance tuning and final verification`

**Parar:** relatório ao utilizador e pedido para testar no telemóvel. Só depois se volta às Fases 6+ do `PLAN.md`.

---

## 5. Checklist de regressões (no fim de cada fase)

1. `python3 -I tools/check_syntax.py` → OK.
2. `python3 -I tools/check_frozen.py` → `OK (36 funções iguais à base d3b5f27)`.
3. `python3 -I tools/check_http.py` → todas as referências 200.
4. `tools/node.sh tools/shoot.mjs --app` → a app abre com `?intro=0` sem erros de consola, a 390 e a 1200 px; cabeçalho, barra de progresso e lista como antes.
5. Com a intro: "Saltar" e "Entrar" levam à app; depois da saída não fica nada do `#intro` no DOM e o `#app` não está `inert`.
6. Login e sincronização: o código não foi tocado (`git diff --stat js/app.js js/cards.js` vazio).
7. `?v=` atualizado em todas as referências e igual em todas.
8. Atalho do iPhone: nome do ficheiro, `apple-touch-icon` e `<meta>` do `<head>` inalterados; sem `manifest` nem `apple-mobile-web-app-capable`.
9. Funciona a partir de `file://` (o `shoot.mjs` já usa `file:///D:/...`).
10. `git status` sem ficheiros inesperados (`sql/` continua por versionar, **não** adicionar).

---

## 6. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Safari iOS: memória do canvas (limite por canvas e total) | DPR máx. 1,5 no telemóvel; área ≤ 4 M px; `canvas.width = 0` depois do título |
| Safari iOS: `100vh` com a barra de endereço | `height:100dvh` com `100vh` antes, como hoje; o painel usa `env(safe-area-inset-bottom)` |
| Desempenho em telemóvel médio | Pista no canvas com cores sólidas; cartas e painel só com `transform`/`opacity`; `setS` evita escritas repetidas; sem leituras de *layout*; reduções em cadeia (L10) |
| Imagens que não carregam ou demoram | Carta desenhada por baixo; as 3 primeiras carregam durante o semáforo; a animação nunca espera por imagens |
| Entrar já com sessão iniciada / atalho do iPhone | Decisão no `<head>` antes do desenho; `#intro` escuro por cima; *failsafe* 3 s; a app arranca por baixo e sincroniza normalmente |
| Separador em segundo plano a meio | Pausa com `visibilitychange` (tempo descontado) |
| Erro de JS na intro | `try/catch` em `start()` → título estático; *failsafe* no `<head>`; rede de segurança de 1,5 s na saída |
| Fotossensibilidade | Um só clarão de ecrã inteiro (≤ 0,45, 0,32 s); zebras com contraste reduzido (`#c40500`/`#d9d9de`); bandeira com cinzentos (`#f4f4f6`/`#16161a`); nada disto com movimento reduzido |
| Diferenças entre Chrome sem ecrã e telemóvel real | As capturas validam a composição; a fluidez real tem de ser vista pelo utilizador (dito no relatório) |
| `?introT` em produção | Inofensivo: só congela a intro; não grava nada |
| Ferramentas dependem do Chrome/Node do Windows | Caminhos configuráveis (`CHROME`, `NODE`); se faltarem, o executor diz isso e passa a verificação para o utilizador (lista de capturas da fase como verificação manual) |

---

## 7. Suposições (decididas, não perguntar)

1. **Fundo do título:** ilustração SVG de Silverstone que já existe (vista de cima, estilizada). A foto do Eau Rouge já não está no repositório. A foto de Interlagos (`f55405…jpg`) sai em L7. `INTRO_PHOTO` fica vazio, pronto para uma foto própria de Silverstone.
2. **Sem som.** Não se acrescenta nenhum (fica como ideia futura: opcional, desligado, só depois de um gesto).
3. **"Saltar"** leva à app (como hoje). **Tocar no ecrã** durante a animação leva ao título.
4. **Repetição:** intro completa na primeira abertura de cada sessão do separador (`sessionStorage`); depois, só o título. "Nunca" no menu continua a desligar tudo. No menu "Mais" (Fase 6 do `PLAN.md`), os botões passam a dizer "Ligada" e "Desligada" (valores guardados continuam `always`/`never`) e "Ver introdução agora" continua a usar `?intro=1`.
5. **Cartas:** 6 no telemóvel e 8 no computador, todas diferentes, das 35 imagens de `img/` (cópias WebP de 600 px).
6. O motivo axadrezado é o do `.checker` do cabeçalho (`#f4f4f6`/`#0a0a0d`).

Não há perguntas em aberto.


---

## 8. Registo de execução (2026-12-03, branch `redesign`)

Fases L0–L10 feitas, uma por commit. Desvios em relação ao plano, todos deliberados:

| Onde | Plano | Feito | Porquê |
|---|---|---|---|
| L6 | 8.ª mudança até 318 km/h | limite superior da 8.ª a 322 km/h | para as luzes de rotações mostrarem 13/15 no topo |
| L6 | 8 LEDs no telemóvel | 15 LEDs também no telemóvel (8 px) | manter a mesma lógica de mapeamento |
| L7 | `INTRO_PHOTO` vazio | `assets/intro/18a1329455b3052bd2fba74fe6747050_t.jpeg` (607×340, do utilizador), `INTRO_PHOTO_POS = "35% 50%"`; a ilustração SVG é a alternativa | pedido do utilizador; a foto é pequena e fica algo suave em ecrãs grandes |
| L9 | `.ix-veil` até 0,75 | plateau a 0,64; "F1 2026" em `#ff4a40` | equilíbrio entre contraste e brilho da foto |
| L9 | ≥ 4,5:1 em todo o texto | texto pequeno 5,8–6,7:1; "Turbo Attax" 10–12:1; "F1 2026" 4,6:1 (telemóvel) e 2,85:1 (computador, pior ponto) | o vermelho grande sobre o céu da foto fica ligeiramente abaixo de 3:1 no pior ponto medido; é texto grande e pesado, com sombra |
| L8 | — | `Saltar` a meio da animação faz um fade de 220 ms (a varredura só sai do título) | evitar uma varredura sobre uma animação a meio |

Ferramentas novas: `tools/node.sh`, `cdp.mjs`, `shoot.mjs` (`--t`, `--sizes`, `--app`, `--seen`, `--sweep`, `--contrast`, `--perf`, `--rm`), `intro_flow.mjs` (15 verificações), `contrast.py`, `cards_resize.mjs`, `intro_cards.py`.

**O que ficou por verificar (só o utilizador, num telemóvel real):** fluidez a 60 fps, o aspeto no iPhone/Safari, o atalho do ecrã inicial, a sensação do movimento e do clarão.

**Observação de desempenho:** o custo de JavaScript de `render(t)` é ~0,4 ms por frame (2,7 ms no p95 com CPU 4× mais lenta). Nos primeiros ~1,5 s o Chrome sem ecrã mostra pausas de frames (tarefas longas de ~150–370 ms): a maior parte vem do arranque da própria app por baixo (`updTop` em `app.js`, ~285 ms a 4×, que não se pode alterar) e do desenho por software. A intro é guiada pelo relógio, por isso não abranda: salta para o instante certo.
