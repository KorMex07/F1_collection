# PLAN.md — Redesign da Coleção Turbo Attax F1 2026

> Plano de execução para um modelo executor (Sonnet). Cada fase é uma sessão de trabalho.
> Seguir as fases **por ordem**, sem saltar, e sem tomar decisões de design que não estejam aqui.
> Quando algo não estiver previsto, **parar e perguntar ao utilizador**: não inventar.
>
> **Intro (landing): substituída em 2026-12-03 por [`PLAN_LANDING.md`](PLAN_LANDING.md)** (semáforo, câmara onboard e meta). As Fases 3, 4 e 5, o §1.1, o §4.3 e as linhas L1–L3 do §6 deste ficheiro ficam como histórico do que foi feito e **não** se seguem. Executar as fases L0–L10 do `PLAN_LANDING.md` antes de continuar na Fase 6.

---

## 0. Regras para quem executa (ler antes de cada fase)

1. Ler `CLAUDE.md` e a secção da fase. Ler o código que a fase toca **antes** de o alterar.
2. Trabalhar **só no branch `redesign`**. Nunca fazer commit na `main`. Nunca fazer `push` sem o utilizador pedir. Nunca fazer `merge` para a `main` sem aprovação explícita.
3. **Não mexer na lógica de dados nem na sincronização.** Estas funções só podem ser **movidas sem alterações** (Fase 1), e não podem ser editadas: `Collection`, `save`, `saveDirty`, `saveStamps`, `pruneStamps`, `stampChange`, `attach`, `markDirty`, `scheduleFlush`, `flush`, `syncNow`, `login`, `logout`, `initSync`, `parseBulk`, `candidates`, `prep`, `invertCanvas`, `getWorker`, `ocrImage`, `enterFriend` (parte de dados), `sendTrade` (chamada RPC), os handlers RPC de amigos e trocas, e o `change` de `#file` (só o `confirm`/`alert` muda, na Fase 9).
   As exceções permitidas estão marcadas em cada fase com **[EXCEÇÃO UI]**: só texto, ícones ou uma linha de *hook* de animação.
4. **Chaves de localStorage e formato de exportação congelados** (ver §2.4). Podem criar-se chaves **novas**, e só as que estão listadas neste plano.
5. **IDs, `data-*` e classes usadas pelo JS** (ver §2.3) não mudam de nome. Podem mudar de sítio no DOM se a fase o disser.
6. O ficheiro principal continua a chamar-se `checklist_turbo_attax_f1_2026.html`. **Não criar `index.html`.**
7. **Não adicionar** `<meta name="apple-mobile-web-app-capable">` nem um `manifest`. Isso mudaria o atalho do iPhone para modo *standalone*, que no iOS tem armazenamento separado: o utilizador perderia a cache local e a sessão no iPhone.
8. Sem passo de build, sem ES modules (`type="module"` não funciona em `file://`), sem bibliotecas novas. Só `<script src>` clássicos.
9. As variáveis globais com `let`/`const` de um script clássico são visíveis noutros scripts **pelo nome** (`BPAGES`, `bpage`, `have`, `view`, `viewing`...), mas **não** como `window.X`. Objetos que outros ficheiros precisem de testar com `if (...)` são publicados explicitamente como `window.Nome = ...`.
10. No fim de cada fase: correr a **checklist de regressões (§8)**, fazer o commit sugerido e dizer ao utilizador o que foi e o que **não** foi verificado (por exemplo: "não testei no iPhone").
11. Escrever em português de Portugal (interface e mensagens). Comentários no código em português, curtos, só onde explicam o porquê.

### Referências de linhas
- `orig:NNN` é a linha no ficheiro original `checklist_turbo_attax_f1_2026.html` (commit `93a8ec8`).
- Depois da Fase 1: linha em `js/app.js` = `orig − 462`; linha em `css/app.css` = `orig − 11`.
- As linhas mudam com cada edição. **Procurar sempre pelo nome da função ou do seletor**; a linha é só uma pista.

---

## 1. Suposições (decididas, não perguntar)

- S1. O título da landing é: kicker "Formula 1 · Temporada 2026", título "Turbo Attax" e "F1 2026" (em vermelho, segunda linha), subtítulo "A minha coleção".
- S2. **Decidido pelo utilizador:** a intro aparece **sempre que se abre o site** (cada carregamento da página). No menu "Mais" há a opção "Nunca" para a desligar. Detalhes em §4.3.
- S3. Sem tipo de letra externo: usa-se a pilha do sistema (SF Pro no iPhone). Funciona offline, sem carregamento visível nem pedidos extra.
- S4. O tema continua a seguir `prefers-color-scheme`. O tema manual é opcional (O4).
- S5. **Decidido pelo utilizador:** o iPhone não é prioritário. Durante as fases testa-se só no browser do computador (emulação a 390 px). Os testes no iPhone real fazem-se **depois do merge** (§Merge, passo 4). Mesmo assim, todas as regras para iOS deste plano continuam obrigatórias.
- S6. `sql/` não entra nos commits deste trabalho, a não ser que o utilizador peça.
- S7. As imagens de `img/` não são modificadas. Fotos da intro: ver §1.1 (foto do Eau Rouge com licença aberta; cartas do utilizador via `tools/intro_cards.py`).


### 1.1 Imagens da intro (decisão revista em 2026-12-03) — **substituído:** ver `PLAN_LANDING.md` §1 e §7

O utilizador pediu fotos reais: as cartas da loja da Topps e uma foto real de uma pista (ao nível do chão, não aérea). Resultado:
- **Foto de fundo:** foto do Eau Rouge (Spa-Francorchamps), do Wikimedia Commons, licença CC BY-SA 2.0, autor United Autosports (`assets/intro/spa-eau-rouge.jpg`, créditos em `assets/intro/CREDITS.md` e no canto da intro). O circuito SVG fica como alternativa se a foto não carregar. Não se encontrou foto limpa de Silverstone ao nível do chão com licença aberta; para trocar, alterar `INTRO_PHOTO` em `js/landing.js`.
- **Fotos das cartas:** não foi possível obtê-las: a loja da Topps bloqueia pedidos automáticos (403) e não se contorna. O utilizador guarda as imagens em `assets/intro/cards/` e corre `python3 tools/intro_cards.py`, que escreve a lista em `js/landing.js` e atualiza o `?v=`. Sem imagens, usam-se cartas desenhadas por nós, nas cores das equipas.
- Quem executa o plano **não** descarrega imagens de lojas ou sites com bloqueio; só ficheiros que o utilizador ponha na pasta ou de fontes com licença aberta.

---

## 2. Inventário do estado atual (commit `93a8ec8`)

### 2.1 Estrutura do HTML

| Zona | orig | Notas |
|---|---|---|
| `<head>` (meta, ícones, `<style>`) | 1–382 | `<style>` 11–381 |
| `header.hero` (logótipo base64 na 386, `#ttl`, stats `#sHave #sMiss #sDup`, `#frd`, `#chip`, barras `#barfill #total #barfill2 #total2`, `.checker`) | 384–404 | linha 386 com ~50 KB |
| `#fbanner` (amigo: `#fbn`, `#fvwrap`, `#fvb`, `#fvcur`, `#fvpanel`, `[data-fb=back]`) | 405–414 | usa 👁, ⇄ e ← |
| `#tnote` | 415 | notificação de pedidos |
| `nav.tools > .controls` (`#srch #sbtn #q`, `.pop #fbtn #fcur #fpanel #flt [data-f] #grp`, `#vw [data-v]`, `#bulk`, `#scan`) | 416–446 | |
| `#main` (lista), `#binder` (caderneta), `#tradeview` | 447–449 | |
| `footer` (`#odds`, `#exp`, `#imp`, `#file`, `#cfm`, `label.chk`, texto) | 450–458 | 🎲 |
| `#totop` | 459 | |
| `<script>` | 461–1604 | `CARDS` na 462 (~40 KB numa linha) |

### 2.2 Funções do script (orig)

| Bloco | Linhas | Funções e constantes |
|---|---|---|
| Config | 462–480 | `CARDS`, `SUPABASE_URL/KEY/LIB`, `TESS_LIB`, `KEY`, `DIRTY_KEY`, `SYNCED_KEY`, `EXTRA_INFO` |
| Utilitários | 481–490 | `$`, `isBase`, `norm`, `esc`, `cleanSub`, `compact`, `BYID`, `titleOf`, `lsGet`, `lsSet` |
| Dados | 492–538 | `class Collection`, `have`, `dirty`, `viewing`, `mine`, `save`, `saveDirty`, `stamps`, `placed`, `saveStamps`, `pruneStamps`, `stampChange`, `attach` |
| Sincronização | 540–662 | `setState`, `CHIP_TXT` (542), `loadScript`, `markDirty`, `scheduleFlush`, `flush`, `syncNow`, `login`, `logout`, `initSync`, `#chip` click (655, **`confirm` na 659**) |
| Janelas | 664–699 | `modal` (665), `toast` (678), `openLogin` (685) |
| Adicionar | 701–749 | `addCard`, `parseBulk`, `candRow`, `openBulk` (toast com ✓ na 747) |
| OCR | 751–881 | `SCORING`, `candidates`, `prep`, `invertCanvas`, `getWorker`, `ocrImage`, `searchCards`, `openScan` (📷 na 837, ✓ na 875) |
| Lista e estado | 883–901 | `state`, `closed`, `visible` |
| Confirmação | 902–926 | `CONFIRM_KEY`, `confirmOn`, `askBox` (907), `changeQty` (914) |
| Miniaturas | 928–962 | `IMG_EXTS`, `thumbCache`, `slugOf`, `findThumb`, `hydrateThumbs`, `openImg` |
| Probabilidades | 964–1008 | `ODDS`, `fmtPct`, `oddsRows`, `openOdds` |
| Cor por série | 1009–1012 | `GROUP_COLOR` |
| Caderneta | 1014–1159 | `VIEW_KEY`, `BPAGE_KEY`, `view`, `bpage`, `mq`, `BPAGES`, `BJUMPS`, `buildBinder`, `perView`, `isNew`, `ago`, `whenStr`, `markPlaced` (1049), `openHistory` (1057; ✓ na 1075), `cmpState`, `cmpTag`, `pocketHtml` (1088), `normPage` (1095), `renderBinder` (1100; ‹ › 🕘 ✓ nas 1116–1125), `applyView` (1127), `goPage` (1132), handlers de `#vw`, `#binder`, *swipe*, teclado e `mq` |
| Lista | 1161–1223 | `render` (1162), `EXTRA_RE`, `isExtra`, `updateTotal` (1208) |
| Amigos | 1225–1441 | `FR_ERR`, `SEEN_TR`, `trList`, `TR_ERR`, `frList`, `refreshFriendBadge` (1231; SVG de amigos na 1253), `FV_OPTS`, `fvPanelHtml`, `enterFriend`, `leaveFriend`, `setFvPanel`, `refreshFv`, `updTbar`, `sendTrade`, `switchToList`, `openFriends` (1367; **`confirm` na 1434**) |
| Pedidos | 1443–1490 | `renderTNote` (🔔 1448, 👥 1449), `openTradeView` (← 1464), `closeTradeView`, handler de `#tradeview` |
| Eventos da lista | 1492–1570 | clique em `#main` (miniatura, `.mini`, `.qb`, `.c`), `toggle`, pesquisa, filtros, `updFilterBtn`, `setPanel`, pesquisa expansível, `#totop`, `setSo` |
| Exportar e importar | 1572–1598 | `#exp`, `#imp`, `#file` (**`confirm` na 1589, `alert` na 1594**) |
| Arranque | 1600–1603 | `applyView(); render(); setState("local"); initSync();` |

### 2.3 Nomes que o JS usa e que não podem mudar

- **IDs estáticos:** `ttl sHave sMiss sDup frd chip barfill total barfill2 total2 fbanner fbn fvwrap fvb fvcur fvpanel tnote srch sbtn q fbtn fcur fpanel flt grp vw bulk scan main binder tradeview odds exp imp file cfm totop`.
- **IDs criados pelo JS:** `tbar hist placed bj bt bp bgo bx lf le lp lerr lc sh1 sh2 sst sres sraw stxt smf smi sx opk obody ox hflt hbody hx fcmpchk fem fadd fx tsend tcancel ay an ix`.
- **Atributos `data-`:** `f v b act s n d add q p h sel fb t tab tv ta a id rm tvn tva slug alt`.
- **Classes usadas em seletores ou `classList`:**
  - `.modal`, `.box`, `.toast`, `.c`, `.pk`, `.mini`, `.qb`, `.thumb`, `img.thumb`, `.pop`, `.controls` (+`.so`), `.srch` (+`.open`)
  - `.have`, `.new`, `.tsel`, `.sel`, `.active`, `.on`, `.show`, `details[data-s]`
  - classes do `body`: `bv`, `fv`, `tv`, `tb-on`
  - `.cmp-both|his|mine|none`, `.binder`, `.one`, `.bp`

### 2.4 Dados congelados

- **Chaves de localStorage:**
  - `turbo-attax-f1-2026-v1`, `-dirty`, `-synced`, `-stamps`, `-placed`, `-confirm`, `-view`, `-bpage`, `-seentrades`
  - a chave da sessão Supabase `sb-gbqaptblssvsqlgsfply-auth-token` (gerida pela biblioteca)
- **Formato de exportação:** `{"v":2,"qty":{...}}`, ficheiro `turbo-attax-f1-2026-colecao.json`. A importação aceita um array, `qty` ou `have`.
- **Chaves novas permitidas** (só estas):
  - `turbo-attax-f1-2026-intro` (`always|never`; sem valor = `always`)
  - `turbo-attax-f1-2026-gyro` (`1|0`)
  - `turbo-attax-f1-2026-theme` (O4: `auto|dark|light`)
  - em **sessionStorage**: `turbo-attax-f1-2026-cover`

### 2.5 Emojis e diálogos nativos a substituir

- **Emojis:**

  | Emoji | Linha (orig) | Onde |
  |---|---|---|
  | 👁 | 406 | banner do amigo |
  | ⇄ | 409 | botão "Comparar e trocas" |
  | ← | 412 | botão de voltar do banner |
  | 🎲 | 451 | botão Probabilidades |
  | 📷 | 837 | janela Ler carta |
  | ‹ › | 1116, 1118 | navegação da caderneta |
  | 🕘 | 1119 | botão Histórico |
  | 🔔 | 1448 | notificação de pedidos |
  | 👥 | 1449 | texto da notificação |
  | ← | 1464 | página do pedido |
  | ✓ | 542, 747, 875, 1075, 1125 | texto em JS |
  | ✓ | CSS orig 87 e 277 | `content: "✓"` |

  O "×" das quantidades é tipografia e **fica**.
- **Diálogos nativos:** `confirm` nas linhas 659, 1434 e 1589; `alert` na 1594.

### 2.6 Problemas encontrados (resolvidos nas fases indicadas)

- O CSS tem regras repetidas e sobrepostas (`.tools`, `.controls`, `.progress`, `.fbanner` definidos 2–4 vezes) e um `.c { }` vazio (orig 248). → Fases 6–11.
- `modal()`: com duas janelas abertas (por exemplo, a confirmação por cima de Amigos), o Escape fecha **as duas**. → Fase 9.
- As janelas não têm `role="dialog"`, foco inicial nem devolução de foco. → Fase 9.

---

## 3. Direção visual

**Tom:** "pit wall" premium. Fundo carbono escuro, vermelho F1 como única cor de ação, tipografia em itálico pesado nos títulos e números tabulares. Muito espaço, pouca moldura e uma textura subtil. A informação secundária aparece ao tocar (menus, painéis), não está sempre visível.

### 3.1 Tokens (pôr no topo de `css/app.css`, Fase 2)

```css
:root {
  /* superfícies */
  --bg: #0b0b0e; --surface-1: #141419; --surface-2: #1b1b22; --surface-3: #23232c;
  --line: #2a2a34; --line-strong: #3a3a46;
  /* texto */
  --text: #f4f4f6; --text-2: #a3a3b2; --text-3: #70707e;
  /* cores */
  --accent: #e10600; --accent-hi: #ff3b2f; --accent-soft: rgba(225,6,0,.14);
  --have: #35d07f; --have-soft: rgba(53,208,127,.12); --on-have: #04140b;
  --new: #00d4ff; --new-soft: rgba(0,212,255,.16); --on-new: #00141a;
  --gold: #f5c518; --special: #a66bff; --relic: #ff9f1a; --danger: #ff5a4f;
  /* tipografia */
  --font: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --fs-xs: 11px; --fs-sm: 13px; --fs-md: 15px; --fs-lg: 18px; --fs-xl: 24px; --fs-2xl: 32px;
  --fw-display: 800;
  /* espaços (múltiplos de 4) */
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 20px; --s-6: 24px; --s-7: 32px; --s-8: 48px;
  /* raios */
  --r-sm: 8px; --r-md: 12px; --r-lg: 16px; --r-xl: 22px; --r-pill: 999px;
  /* sombras */
  --sh-1: 0 1px 2px rgba(0,0,0,.4);
  --sh-2: 0 6px 18px rgba(0,0,0,.35);
  --sh-3: 0 18px 48px rgba(0,0,0,.45);
  --glow-accent: 0 6px 18px rgba(225,6,0,.35);
  /* movimento */
  --ease-out: cubic-bezier(.2,.7,.2,1);
  --ease-in-out: cubic-bezier(.65,0,.35,1);
  --ease-spring: cubic-bezier(.34,1.56,.64,1);
  --dur-1: 120ms; --dur-2: 200ms; --dur-3: 320ms; --dur-4: 500ms;
  /* camadas */
  --z-sticky: 10; --z-banner: 25; --z-pop: 30; --z-float: 40; --z-modal: 50; --z-toast: 60; --z-fx: 70; --z-intro: 1000;
  /* aliases para o CSS antigo (remover na Fase 16) */
  --panel: var(--surface-1); --panel2: var(--surface-2); --muted: var(--text-2); --card: var(--surface-2);
}
@media (prefers-color-scheme: light) {
  :root {
    --bg: #eeeef2; --surface-1: #ffffff; --surface-2: #f6f6f9; --surface-3: #ececf1;
    --line: #dcdce3; --line-strong: #c4c4ce;
    --text: #17171b; --text-2: #5e5e69; --text-3: #8a8a95;
    --have: #14925a; --have-soft: rgba(20,146,90,.10); --on-have: #ffffff;
    --new: #0094b8; --new-soft: rgba(0,148,184,.12); --on-new: #ffffff;
    --sh-2: 0 6px 18px rgba(20,20,40,.10); --sh-3: 0 18px 48px rgba(20,20,40,.16);
  }
}
```

### 3.2 Tipografia

- Corpo: `font: var(--fs-md)/1.45 var(--font)`.
- Títulos "display" (h1, nomes de série, título da intro): `font-weight: 800; font-style: italic; text-transform: uppercase; letter-spacing: -0.01em`.
- Todos os números: `font-variant-numeric: tabular-nums`.
- Rótulos pequenos: `--fs-xs`, maiúsculas, `letter-spacing: .08em`, cor `--text-2`.

### 3.3 Ícones

- Linha 24×24, `stroke-width: 1.8`, `stroke-linecap: round`, `stroke-linejoin: round`, `fill: none`, sempre `currentColor`.
- Botões só com ícone: 42×42 px (34×34 no cabeçalho), com `aria-label` e `title`.

### 3.4 Componentes base

- **Botão** `.btn`: altura 40, raio `--r-md`, borda `--line`, fundo `--surface-1`.
  - `:hover` → borda `--line-strong`.
  - `.primary` → fundo `--accent` e `--glow-accent`.
  - `.ok` → fundo `--have`, texto `--on-have`.
- **Foco:** `:focus-visible { outline: 2px solid var(--accent-hi); outline-offset: 2px; }` em botões, inputs, `summary` e `.c`/`.pk` (estas últimas recebem `tabindex="0"`, Fase 8 e Fase 11).
- **Painel ou menu** `.panel`: fundo `--surface-1`, raio `--r-lg`, sombra `--sh-3`. Entra com `opacity 0→1` e `translateY(-4px)→0` em `--dur-2 --ease-out`.

---

## 4. Arquitetura final

### 4.1 Decisão: separar em ficheiros CSS/JS ao lado do HTML

**Escolha:** o HTML fica como esqueleto e o CSS e o JS passam para ficheiros próprios, carregados com `<link>` e `<script src>` **clássicos**.

**Porquê:**
1. O ficheiro único tem duas linhas de 40–50 KB (logótipo e `CARDS`) e vai crescer para mais de 3000 linhas com a landing e as animações. Isto torna difícil editar com segurança e ler por partes.
2. A landing e as animações ficam isoladas: se falharem, a app continua a funcionar.
3. Continua sem build, abre em `file://` (scripts clássicos e CSS funcionam) e o URL do site não muda: só o nome do HTML conta.

**Custo:** é preciso evitar que o HTML novo carregue CSS/JS antigos da cache (o GitHub Pages guarda em cache 10 min). **Mitigação:** todos os `href`/`src` locais levam `?v=AAAAMMDDx`, que é atualizado em todos os commits que mudem CSS ou JS (Fase 1, passo 6).

```
checklist_turbo_attax_f1_2026.html   (esqueleto, script inline mínimo no <head>)
css/app.css        (tokens + base + app; reorganizado por zonas nas Fases 6–11)
css/landing.css    (intro)
css/binder.css     (caderneta: álbum, bolsos, carta, animações)
js/cards.js        (const CARDS = [...];   movido sem alterações)
js/icons.js        (ICONS + icon())
js/app.js          (todo o JS atual, movido sem alterações; depois editado por zonas)
js/binder-fx.js    (window.BinderFX: virar página, capa, bolso, holográfico, confettis)
js/landing.js      (window.Intro: cena, queda, saída)
assets/logo.webp   (logótipo extraído do base64, os mesmos bytes)
img/               (do utilizador, não mexer)
```

**Ordem no fim do `<body>`** (sem `defer`, a mesma semântica de hoje):

```html
<script src="js/cards.js?v=V"></script>
<script src="js/icons.js?v=V"></script>
<script src="js/app.js?v=V"></script>
<script src="js/binder-fx.js?v=V"></script>
<script src="js/landing.js?v=V"></script>
```

**`<head>`:**

```html
<script>/* decisão da intro (§4.3) */</script>
<link rel="stylesheet" href="css/app.css?v=V">
<link rel="stylesheet" href="css/binder.css?v=V">
<link rel="stylesheet" href="css/landing.css?v=V">
```

### 4.2 Ligação entre a landing e a app

- Mesma página, mesmo URL. A landing é uma camada `#intro` (fixa, `z-index: var(--z-intro)`) por cima da app.
- A app fica dentro de `<div id="app">`, que embrulha **tudo** o que hoje está no `<body>` exceto `#intro`.
- A app arranca normalmente por baixo (render, sincronização), por isso, ao entrar, já está pronta.
- Durante a intro: `#app.inert = true` e `html.intro-on` (sem scroll).
- Ao sair: transição (§Fase 5), `#intro.remove()`, `#app.inert = false`.

### 4.3 Quando mostrar a intro e como se guarda — **substituído:** ver `PLAN_LANDING.md` fase L8 (intro completa uma vez por sessão, depois só o título)

- **Regra (decidida pelo utilizador):** a intro aparece **em cada carregamento da página**, incluindo ao recarregar e ao abrir pelo atalho do iPhone.
- **Preferência** em `localStorage["turbo-attax-f1-2026-intro"]`: `always` (por omissão, também quando não há valor) ou `never`.
- Como a intro aparece sempre, o "Saltar" tem de ser rápido de encontrar e de tocar (canto superior direito, 38 px de altura) e o Escape salta logo. Quem só quer marcar uma carta perde no máximo um toque.
- **Parâmetros de URL:** `?intro=1` força a intro e `?intro=0` (ou `#app`) desliga-a. Depois de usados, `history.replaceState` limpa o URL.
- **Decisão antes do primeiro desenho do ecrã:** um script inline no `<head>` acrescenta `intro-on` ao `<html>`. Assim a app nunca aparece antes da intro.
- **Nunca ficar preso:**
  - "Saltar" está visível desde o início.
  - Escape também salta.
  - Se o `landing.js` não arrancar em 3 s (sem rede, ficheiro em falta, erro), o script do `<head>` tira o `intro-on` e a app aparece.
- **Definições:** no menu "Mais" (Fase 6) há "Introdução: Sempre / Nunca" e o botão "Ver introdução agora".

**Script inline do `<head>`** (texto exato, a colocar na Fase 3):

```html
<script>
(function () {
  var K = "turbo-attax-f1-2026-intro", d = document.documentElement;
  try {
    var q = location.search + location.hash;
    if (/[?&]intro=0|#app\b/.test(q)) return;
    var force = /[?&]intro=1/.test(q);
    var pref = localStorage.getItem(K) || "always";
    if (!force && pref === "never") return;
    d.classList.add("intro-on");
    setTimeout(function () { if (!window.__introStarted) d.classList.remove("intro-on"); }, 3000);
  } catch (e) { d.classList.remove("intro-on"); }
})();
</script>
<style>
  #intro { display: none; }
  html.intro-on #intro { display: block; position: fixed; inset: 0; z-index: 1000; background: linear-gradient(#5fb3ff, #cfe9ff); }
  html.intro-on, html.intro-on body { overflow: hidden; }
</style>
```

---

## 5. Melhorias: obrigatórias e opcionais

| ID | Melhoria | Fase | Esforço | Risco |
|---|---|---|---|---|
| **M1** | Emojis → ícones SVG de linha (`js/icons.js`) | 2, 6–10 | M | Baixo |
| **M2** | `confirm`/`alert` → janelas próprias (`askBox`, `alertBox`) | 9 | P | Baixo |
| **M3** | Tokens e CSS consolidado por zonas (sem regras repetidas) | 2, 6–11 | G | Médio (regressões visuais) |
| **M4** | Cabeçalho e progresso redesenhados | 6 | M | Baixo |
| **M5** | Menu "Mais" (Probabilidades, Exportar, Importar, Confirmações, Introdução), rodapé limpo | 6 | M | Médio (IDs mudam de sítio) |
| **M6** | Barra de ferramentas e painel de filtros | 7 | M | Médio (layout em telemóvel) |
| **M7** | Lista: séries e cartas | 8 | M | Médio |
| **M8** | Janelas acessíveis (sheet no telemóvel, foco, Escape só fecha a de cima), toasts com ícone | 9 | M | Médio |
| **M9** | Amigos, comparar, pedidos e página do pedido redesenhados | 10 | M | Médio |
| **M10** | Foco visível, `aria-label`, contraste AA, `prefers-reduced-motion` | 2, 16 | P | Baixo |
| **M11** | Landing animada e transição | 3–5 | G | Médio (iOS) |
| **M12** | Caderneta visual (álbum) e animações A1–A7 | 11–14 | G | Médio/Alto (3D no iOS) |
| O1 | "Desfazer" no toast após adicionar ou remover | 15 | P | Baixo |
| O2 | Copiar lista de faltas ou repetidas (texto para partilhar) | 15 | P | Baixo |
| O3 | Janela "Estatísticas" (progresso por série, totais) | 15 | M | Baixo |
| O4 | Tema manual Auto/Escuro/Claro | 15 | M | Baixo |
| O5 | Barra de navegação inferior no telemóvel | 15 | M | Médio |
| O6 | Tecla "/" para pesquisar, "L"/"C" para Lista/Caderneta | 15 | P | Baixo |
| O7 | Carro a dar a volta à pista na intro (SVG `animateMotion`) | 15 | P | Baixo |

P = pequeno (<1 h), M = médio, G = grande.
**Fora deste plano** (§10): virar a página a arrastar com o dedo, PWA/service worker, notificações em tempo real.

---

## 6. Animações: técnica, custo e alternativa

| ID | Animação | Técnica | Custo | Alternativa com `reduced-motion` ou sem suporte |
|---|---|---|---|---|
| L1 | ~~Queda livre da intro~~ — **substituído** pelo `PLAN_LANDING.md` §3 (canvas 2D pseudo-3D + DOM) | Um ciclo `requestAnimationFrame`; projeção simples por profundidade; só `transform` e `opacity` em ~26 elementos (17 no telemóvel) | Médio, composição na GPU | Cena final estática e *fade* de 200 ms |
| L2 | Revelar o título e o botão | WAAPI (`clip-path` uma vez, `opacity`, `transform`) | Baixo | *Fade* de 150 ms |
| L3 | Saída da intro para a app | WAAPI `opacity`/`transform` em `#intro`; só `opacity` em `#app` | Baixo | *Fade* de 150 ms |
| A1 | Virar página em 3D | WAAPI `rotateY` numa "folha" clonada, `backface-visibility`, `perspective: 2200px` | Médio (2 camadas 3D durante 650 ms) | *Crossfade* de 120 ms |
| A2 | Capa a abrir | WAAPI `rotateY(0→-160deg)` e `opacity` | Baixo, 1 vez por sessão | Sem capa |
| A3 | Carta a entrar no bolso / sair | WAAPI `transform`/`opacity` no `.tcard`, recortado pelo `overflow: hidden` do bolso | Baixo | Sem animação |
| A4 | Brilho holográfico | CSS: gradiente na camada `.tc-foil`; variáveis `--mx --my --rx --ry` mudadas por `pointermove` (rato) ou `deviceorientation` (giroscópio, opcional), com `rAF` | Baixo/médio (repinta só a carta debaixo do rato) | Brilho estático; sem animação inativa |
| A5 | Destaque das cartas por pôr | CSS: pseudo-elemento com `conic-gradient` a rodar (`transform: rotate`) | Baixo (≤18 cartas visíveis) | Borda ciano fixa |
| A6 | "Já as pus" | WAAPI escalonado 45 ms por carta | Baixo | Sem animação |
| A7 | Celebração (página, série, 100 %) | `<canvas>` fixo de confettis (rAF, 40–120 partículas, 1,4 s, depois sai do DOM), selo com troféu (WAAPI) | Médio durante 1,4 s | Só o selo, sem confettis |

**Regras gerais:**
- Usar só `transform` e `opacity`, exceto onde a tabela diz outra coisa.
- `will-change` só enquanto a animação corre (pôr antes, tirar no `finish`).
- Pausar quando `document.hidden` e quando a vista não é a caderneta.
- Sem `filter: blur()` animado. Desfoque estático só no computador.
- `const RM = matchMedia("(prefers-reduced-motion: reduce)")` em todos os ficheiros de animação, consultado **a cada** animação.

---

## 7. Fases

> Formato de cada fase: **Objetivo · Toca em · Passos · Não tocar · Aceitação · Testar · Commit**.
> "Testar" significa sempre: servidor local (Fase 0) + browser a **390×844** (DevTools, iPhone 12/13/14) e a **1200×800**, consola aberta, sem erros. Se houver uma ferramenta de browser automatizado, tirar capturas nas duas larguras. Se não houver, dizê-lo e pedir ao utilizador para confirmar visualmente.

---

### Fase 0 — Preparação (sem código)

**Objetivo:** ter um branch isolado, um ponto de regresso e uma forma de testar.

**Passos:**
1. `git status`: só pode haver `PLAN.md` e `sql/` por versionar. Se houver mais, parar e perguntar.
2. `git tag pre-redesign main` (ponto de regresso local).
3. `git switch -c redesign`.
4. `git add PLAN.md && git commit -m "Add redesign plan"`.
5. Servidor local para testes, a partir da raiz do repo:
   - WSL: `python3 -m http.server 8080` e abrir `http://localhost:8080/checklist_turbo_attax_f1_2026.html`.
   - iPhone: **não é preciso agora** (S5). Se mais tarde o utilizador quiser testar antes do merge: correr no Windows, na pasta `D:\F1_collection`, `py -m http.server 8080 --bind 0.0.0.0`, aceitar o aviso da firewall e abrir no iPhone `http://<IP-do-PC>:8080/checklist_turbo_attax_f1_2026.html`.
6. Guardar capturas de referência do estado atual (lista, caderneta, janela Amigos), se houver ferramenta para isso.
7. **Aviso sobre dados reais:** o servidor local tem um localStorage próprio. Se o utilizador iniciar sessão lá, as alterações de teste vão para a nuvem a sério. Por isso:
   - Na maior parte das fases, testar **sem sessão**.
   - Quando for preciso testar com sessão (R13–R15), anotar as cartas alteradas e repô-las no fim.

**Não tocar:** nenhum ficheiro do site.

**Aceitação:** `git branch --show-current` mostra `redesign`; `git tag` mostra `pre-redesign`.

**Commit:** "Add redesign plan" (passo 4).

---

### Fase 1 — Separar ficheiros (mecânico, sem alterar comportamento)

**Objetivo:** passar o CSS, o JS, as cartas e o logótipo para ficheiros próprios **com os bytes iguais**. O site tem de ficar exatamente igual.

**Toca em:** `checklist_turbo_attax_f1_2026.html` e os ficheiros novos `css/app.css`, `js/cards.js`, `js/app.js`, `assets/logo.webp` e `tools/split.py`.

**Passos:**
1. Criar `tools/split.py` com este conteúdo e corrê-lo **uma vez** (`python3 tools/split.py`):

```python
# Separa o ficheiro único em css/js/assets sem alterar conteúdo. Correr uma vez.
import base64, pathlib, re
V = "20261203a"
root = pathlib.Path(__file__).resolve().parent.parent
html_p = root / "checklist_turbo_attax_f1_2026.html"
src = html_p.read_text(encoding="utf-8")

m_css = re.search(r"<style>\n(.*?)</style>\n", src, re.S)
m_js = re.search(r"<script>\n(.*?)</script>\n", src, re.S)
m_logo = re.search(r'src="data:image/webp;base64,([A-Za-z0-9+/=]+)"', src)
assert m_css and m_js and m_logo
css, js = m_css.group(1), m_js.group(1)
cards_line, rest = js.split("\n", 1)
assert cards_line.startswith("const CARDS = [") and cards_line.endswith(";")
assert src.count(m_css.group(0)) == 1 and src.count(m_js.group(0)) == 1

for d in ("css", "js", "assets"):
    (root / d).mkdir(exist_ok=True)
(root / "css/app.css").write_text(css, encoding="utf-8")
(root / "js/cards.js").write_text(cards_line + "\n", encoding="utf-8")
(root / "js/app.js").write_text(rest, encoding="utf-8")
(root / "assets/logo.webp").write_bytes(base64.b64decode(m_logo.group(1)))

out = src.replace(m_css.group(0), f'<link rel="stylesheet" href="css/app.css?v={V}">\n')
out = out.replace(m_js.group(0),
    f'<script src="js/cards.js?v={V}"></script>\n<script src="js/app.js?v={V}"></script>\n')
out = out.replace(m_logo.group(0), f'src="assets/logo.webp?v={V}"')
html_p.write_text(out, encoding="utf-8")

# verificação: juntar as peças tem de dar exatamente o original
rebuilt_js = (root / "js/cards.js").read_text(encoding="utf-8") + (root / "js/app.js").read_text(encoding="utf-8")
assert rebuilt_js == js, "JS diferente"
assert (root / "css/app.css").read_text(encoding="utf-8") == css, "CSS diferente"
assert base64.b64encode((root / "assets/logo.webp").read_bytes()).decode() == m_logo.group(1), "logo diferente"
print("OK", len(out.splitlines()), "linhas no HTML")
```

2. Confirmar que o HTML ficou com cerca de 80 linhas e sem linhas com mais de 1000 caracteres (`awk 'length>1000' checklist_turbo_attax_f1_2026.html` não pode devolver nada).
3. Envolver a app: logo a seguir a `<body>` pôr `<div id="app">` e, imediatamente antes do primeiro `<script src=`, pôr `</div>`. O `#app` não pode ter `overflow`, `transform`, `filter` nem `contain` (isso partiria o `position: sticky` e o `fixed`).
4. Acrescentar `<script src="js/icons.js?v=V"></script>` entre `cards.js` e `app.js`, com um `js/icons.js` vazio por agora: `// ícones: Fase 2`.
5. `tools/split.py` fica no repositório só como registo. Não voltar a corrê-lo: o ficheiro já está separado e o `assert` falharia.
6. **Regra de versão (a partir daqui):** sempre que um commit mude ficheiros em `css/` ou `js/`, atualizar `V` em **todos** os `?v=` do HTML para a data do dia mais uma letra (`20261204a`, `20261204b`...):

   `sed -i -E 's/\?v=[0-9]{8}[a-z]/?v=NOVO/g' checklist_turbo_attax_f1_2026.html`

**Não tocar:** o conteúdo de `css/app.css` e `js/app.js` (só mover).

**Aceitação:**
- O script imprime "OK".
- A página tem exatamente o mesmo aspeto e comportamento (comparar com as capturas da Fase 0).
- Abre também por `file://` (duplo clique no HTML), com a lista e as miniaturas visíveis.

**Testar:** checklist completa R1–R20.

**Commit:** "Split single page into css/js/assets files (no behaviour change)".

---

### Fase 2 — Tokens, base, ícones e acessibilidade global

**Objetivo:** criar as bases de que as fases seguintes precisam, quase sem mudar o aspeto.

**Toca em:** `css/app.css` (topo: `:root`, linhas `orig 12–21`), `js/icons.js`, `<head>` do HTML.

**Passos:**

1. Substituir os dois blocos `:root` (orig 12–18) pelos tokens da §3.1. Os aliases `--panel`, `--panel2`, `--muted` e `--card` mantêm o CSS antigo a funcionar.

2. Atualizar `body`: `font: var(--fs-md)/1.45 var(--font); -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent;`.

3. Acrescentar ao fim da secção base:

```css
:where(button, a, input, select, textarea, summary, [tabindex]):focus-visible { outline: 2px solid var(--accent-hi); outline-offset: 2px; }
.ic { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; vertical-align: -4px; }
.ic .f { fill: currentColor; stroke: none; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

4. Meta viewport: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. É o único meta a mudar. **Não** acrescentar `apple-mobile-web-app-capable` nem `manifest` (§0, regra 7).

5. Escrever `js/icons.js` com este conteúdo exato:

```js
// Ícones de linha 24x24. icon(nome) devolve o SVG como texto, para usar em templates.
const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
  filter: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9M4 12h3M13 12h7"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/><circle cx="10" cy="12" r="2.2"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  book: '<path d="M5 4.5h10.5A2.5 2.5 0 0118 7v12.5H7.5A2.5 2.5 0 015 17z"/><path d="M5 17a2.5 2.5 0 012.5-2.5H18"/>',
  bulk: '<path d="M4 6h10M4 12h6M4 18h6M17 13v7M13.5 16.5h7"/>',
  camera: '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3V19H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 5.2a3.2 3.2 0 010 6.2M18 14.3c2 .6 3.5 2.4 3.5 5.2"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  swap: '<path d="M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4"/>',
  "arrow-left": '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  "arrow-right": '<path d="M5 12h14M13 6l6 6-6 6"/>',
  "arrow-up": '<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',
  "chev-left": '<path d="M15 6l-6 6 6 6"/>',
  "chev-right": '<path d="M9 6l6 6-6 6"/>',
  "chev-down": '<path d="M6 9l6 6 6-6"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle class="f" cx="9" cy="9" r="1.2"/><circle class="f" cx="15" cy="9" r="1.2"/><circle class="f" cx="9" cy="15" r="1.2"/><circle class="f" cx="15" cy="15" r="1.2"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  "check-all": '<path d="M2.5 12.5L6 16l6.5-6.5M11 16l1.5 1.5L21 9"/>',
  eraser: '<path d="M8 20h12"/><path d="M5.6 14.4l8-8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18H8.9a2 2 0 0 1-1.4-.6l-1.9-1.9a1.5 1.5 0 0 1 0-2.1z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  more: '<circle class="f" cx="5" cy="12" r="1.6"/><circle class="f" cx="12" cy="12" r="1.6"/><circle class="f" cx="19" cy="12" r="1.6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  login: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 16l4-4-4-4M18 12H8"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10"/>',
  device: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 21v-5h-5"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>',
  alert: '<path d="M12 3.5l9 16h-18z"/><path d="M12 10v4M12 17v.01"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  skip: '<path d="M6 6l7 6-7 6z"/><path d="M17 6v12"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M3 20h18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  motion: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 9c-1 2-1 4 0 6M21 9c1 2 1 4 0 6"/>'
};
function icon(name, cls) {
  return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
}
// para máscaras CSS (marca de verificação em ::after)
const ICON_CHECK_URL = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E\")";
```

6. Em `css/app.css`, base: `:root { --ic-check: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E"); }`.

7. Nos SVG inline do HTML estático: acrescentar `aria-hidden="true" focusable="false"` a todos os `<svg>` (os botões já têm `aria-label`).

**Não tocar:** layout e cores visíveis, para além do ligeiro ajuste de tokens; JS de `app.js`.

**Aceitação:** o aspeto fica praticamente igual; `icon("check")` na consola devolve um SVG; o foco por Tab é visível em todos os botões.

**Testar:** R1–R20, com atenção a R17 (tema claro) e R19 (foco).

**Commit:** "Add design tokens, icon set and global focus/reduced-motion rules".

---

### Fase 3 — Landing: estrutura e cena final estática — **feita; substituída pelo `PLAN_LANDING.md`**

**Objetivo:** a intro existe, mostra a cena final (pista de Silverstone, título, "Entrar") sem animação de queda, decide quando aparece e nunca bloqueia.

**Toca em:** `<head>` (script e `<style>` inline da §4.3, antes dos `<link>`), o início do `<body>`, os ficheiros novos `css/landing.css` e `js/landing.js`, e a tag `<script>` do `landing.js` (última).

**Passos:**

1. Colocar o script e o estilo inline da §4.3 no `<head>`, logo a seguir aos `<meta>`.

2. Logo a seguir a `<body>` (antes de `#app`):

```html
<div id="intro" role="dialog" aria-modal="true" aria-labelledby="ixTitle">
  <div class="ix-sky"><i class="s1"></i><i class="s2"></i></div>
  <div class="ix-ground" id="ixGround"><!-- SVG da pista (passo 4) --></div>
  <div class="ix-layer" data-band="A" style="z-index:2"></div>
  <div class="ix-layer" data-band="B" style="z-index:3"></div>
  <div class="ix-layer" data-band="C" style="z-index:4"></div>
  <div class="ix-layer" data-band="D" style="z-index:5"></div>
  <div class="ix-layer" data-band="E" style="z-index:6"></div>
  <div class="ix-speed" style="z-index:7"></div>
  <div class="ix-title" style="z-index:8">
    <p class="ix-kicker">Formula 1 · Temporada 2026</p>
    <h1 id="ixTitle"><span>Turbo Attax</span><span class="r">F1 2026</span></h1>
    <p class="ix-sub">A minha coleção</p>
    <button class="ix-enter" id="ixEnter" type="button">Entrar <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
  </div>
  <button class="ix-skip" id="ixSkip" type="button" aria-label="Saltar introdução">Saltar <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l7 6-7 6z"/><path d="M17 6v12"/></svg></button>
</div>
```

3. `css/landing.css` (valores exatos):
   - **`#intro`:** `overflow: hidden; color: #fff; font-family: var(--font); contain: strict;`. A altura usa `height: 100vh; height: 100dvh;`.
   - **`.ix-sky`, `.ix-layer`, `.ix-speed`:** `position: absolute; inset: 0; pointer-events: none;`.
   - **Camadas do céu** (`.ix-sky i { position: absolute; inset: 0; }`):
     - `.s1`: `background: radial-gradient(120% 80% at 50% 0%, #e9f6ff 0%, #9fd3ff 45%, #5aa9ec 100%);` (opacidade inicial 1).
     - `.s2`: `background: linear-gradient(#8fbfd9, #6f9a7d);` (neblina sobre o chão; opacidade inicial 0).
   - **`.ix-ground`:**
     - `position: absolute; left: 50%; top: 50%; width: 140vmax; height: 140vmax; margin: -70vmax 0 0 -70vmax; transform-origin: 50% 50%; will-change: transform, opacity;`.
     - Estado estático: `transform: scale(.72)` no telemóvel em retrato e `scale(1)` no computador. A pista tem de ficar inteira no ecrã de 390 px.
   - **`.ix-title`:**
     - `position: absolute; inset: 0; display: grid; place-content: center; text-align: center; padding: 24px; padding-bottom: max(24px, env(safe-area-inset-bottom));`.
     - `::before`: vinheta `radial-gradient(60% 50% at 50% 50%, rgba(0,0,0,.55), rgba(0,0,0,0) 70%)` em `inset: 0; z-index: -1`, para contraste AA sobre a pista.
   - **Tipografia do título:**
     - `.ix-kicker`: `--fs-xs`, `letter-spacing: .22em`, maiúsculas, `#ffb3ad`.
     - `h1`: `margin: 6px 0 0; font: 900 italic clamp(44px, 11vw, 120px)/.92 var(--font); text-transform: uppercase; letter-spacing: -0.02em; text-shadow: 0 6px 30px rgba(0,0,0,.55);`.
     - `h1 span { display: block; } h1 .r { color: var(--accent); -webkit-text-stroke: 1px rgba(255,255,255,.25); }`.
     - `.ix-sub`: `--fs-lg`, `opacity: .9`, `margin: 10px 0 26px`.
   - **`.ix-enter`:**
     - `justify-self: center; display: inline-flex; gap: 10px; align-items: center; height: 56px; padding: 0 30px; border: 0; border-radius: var(--r-pill); background: var(--accent); color: #fff; font: 700 17px var(--font); box-shadow: 0 10px 30px rgba(225,6,0,.5); cursor: pointer;`.
     - `:hover { background: var(--accent-hi); }`, `:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }`.
   - **`.ix-skip`:**
     - `position: absolute; z-index: 10; top: max(14px, env(safe-area-inset-top)); right: max(14px, env(safe-area-inset-right)); height: 38px; padding: 0 14px; display: inline-flex; gap: 6px; align-items: center; border: 1px solid rgba(255,255,255,.35); border-radius: var(--r-pill); background: rgba(0,0,0,.28); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: #fff; font: 600 14px var(--font);`.
   - **`html.intro-static`** (sem animação): `.s1 { opacity: 0 } .s2 { opacity: 0 }` e o chão visível.

4. **SVG da pista** (dentro de `#ixGround`, desenho próprio e estilizado; não é uma cópia de mapa nem de fotografia):

```html
<svg viewBox="0 0 1600 1600" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
  <defs>
    <pattern id="mow" width="80" height="80" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
      <rect width="80" height="80" fill="#2f7a35"/><rect width="40" height="80" fill="#33843a"/>
    </pattern>
    <pattern id="chk" width="12" height="12" patternUnits="userSpaceOnUse">
      <rect width="12" height="12" fill="#fff"/><rect width="6" height="6" fill="#111"/><rect x="6" y="6" width="6" height="6" fill="#111"/>
    </pattern>
    <path id="trk" d="M520 1060 L1000 1080 C1080 1084 1140 1060 1180 1015 C1220 970 1200 920 1250 890 C1300 860 1340 900 1390 870 C1440 840 1420 780 1470 750 L1530 630 C1560 570 1520 520 1460 530 L1080 600 C1000 615 960 580 920 550 C860 505 790 530 760 580 L660 730 C630 775 570 780 530 755 L400 680 C340 645 280 680 285 745 L300 940 C305 1015 400 1055 520 1060 Z"/>
  </defs>
  <rect width="1600" height="1600" fill="url(#mow)"/>
  <!-- zonas de escapatória -->
  <use href="#trk" fill="none" stroke="#c9b98f" stroke-width="120" stroke-linejoin="round" opacity=".55"/>
  <!-- corretores: base branca + traços vermelhos -->
  <use href="#trk" fill="none" stroke="#f2f2f2" stroke-width="62" stroke-linejoin="round"/>
  <use href="#trk" fill="none" stroke="#e10600" stroke-width="62" stroke-linejoin="round" stroke-dasharray="16 16"/>
  <!-- asfalto -->
  <use href="#trk" fill="none" stroke="#3a3a40" stroke-width="50" stroke-linejoin="round"/>
  <use href="#trk" fill="none" stroke="#45454c" stroke-width="2" stroke-dasharray="30 26" opacity=".7"/>
  <!-- reta da meta: linha xadrez -->
  <rect x="742" y="1043" width="18" height="52" fill="url(#chk)" transform="rotate(2 751 1069)"/>
  <!-- boxes e bancadas -->
  <rect x="560" y="1120" width="420" height="46" rx="6" fill="#e9ecf0"/>
  <rect x="560" y="1120" width="420" height="10" rx="4" fill="#e10600"/>
  <g fill="#aeb6c2"><rect x="560" y="975" width="160" height="40" rx="4"/><rect x="740" y="985" width="160" height="40" rx="4"/></g>
  <g fill="#d8dde4" opacity=".9"><rect x="560" y="975" width="160" height="8"/><rect x="740" y="985" width="160" height="8"/></g>
  <g fill="#aeb6c2"><rect x="1250" y="520" width="190" height="36" rx="4" transform="rotate(-12 1345 538)"/></g>
  <!-- árvores -->
  <g fill="#1f5a26"><circle cx="300" cy="400" r="46"/><circle cx="350" cy="430" r="38"/><circle cx="1300" cy="1250" r="52"/><circle cx="1360" cy="1220" r="40"/><circle cx="200" cy="1200" r="44"/><circle cx="1480" cy="360" r="40"/></g>
  <!-- texto pintado na relva -->
  <text x="800" y="1290" text-anchor="middle" font-family="system-ui, sans-serif" font-size="64" font-weight="900" font-style="italic" fill="#ffffff" opacity=".22" letter-spacing="10">SILVERSTONE</text>
</svg>
```

   **Ponto de entrada para foto:** em `js/landing.js`, `const INTRO_GROUND_PHOTO = "";`. Se tiver um caminho (por exemplo `"assets/intro/silverstone.jpg"`), substitui o SVG por `<img src=… alt="" style="width:100%;height:100%;object-fit:cover">`. O ideal é uma foto aérea vista de cima.

5. `js/landing.js`, primeira versão:

```js
// Intro: cena da queda e entrada na app. Nunca deve impedir o uso da app.
window.Intro = (() => {
  const root = document.documentElement, el = document.getElementById("intro");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const INTRO_GROUND_PHOTO = "";
  const INTRO_CARD_IMAGES = [];   // ex.: ["assets/intro/c1.jpg", ...]; vazio = cartas desenhadas
  let done = false;
  function cleanUrl() { if (/[?&]intro=|#app/.test(location.search + location.hash)) history.replaceState(null, "", location.pathname); }
  function exit() { /* Fase 5 */ if (done) return; done = true; el.remove(); root.classList.remove("intro-on"); const app = document.getElementById("app"); if (app) app.inert = false; }
  function start() {
    if (!root.classList.contains("intro-on") || !el) { if (el) el.remove(); return; }
    window.__introStarted = true;
    cleanUrl();
    const app = document.getElementById("app"); if (app) app.inert = true;
    if (INTRO_GROUND_PHOTO) document.getElementById("ixGround").innerHTML = `<img src="${INTRO_GROUND_PHOTO}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    root.classList.add("intro-static");            // Fase 4: só quando RM.matches
    document.getElementById("ixEnter").addEventListener("click", () => exit("enter"));
    document.getElementById("ixSkip").addEventListener("click", () => exit("skip"));
    document.addEventListener("keydown", e => { if (!done && e.key === "Escape") exit("skip"); });
    document.getElementById("ixEnter").focus({ preventScroll: true });
  }
  start();
  return { exit, play: () => { location.href = location.pathname + "?intro=1"; } };
})();
```

6. Acrescentar ao HTML `<link rel="stylesheet" href="css/landing.css?v=V">` e `<script src="js/landing.js?v=V"></script>` (este é o último script).

**Não tocar:** `js/app.js`, `css/app.css`.

**Aceitação:**
- Abrir `?intro=1` mostra a cena estática (pista, título, Entrar, Saltar). Entrar ou Saltar mostram a app. O URL fica limpo.
- Abrir sem parâmetros e recarregar: a intro aparece **sempre**.
- `?intro=0`: não há intro.
- `localStorage.setItem("turbo-attax-f1-2026-intro", "never")` e recarregar: não há intro; `?intro=1` força-a na mesma.
- Bloquear `js/landing.js` (DevTools → Network → Block request URL): a app aparece sozinha ao fim de 3 s.
- Com a intro ativa, a app não aparece em nenhum momento do carregamento: gravar no separador Performance e ver as capturas de ecrã.
- A 390 px a pista está inteira e o botão não fica tapado pela barra do Safari.

**Testar:** os cenários acima + R1, R11 e R18.

**Commit:** "Add landing intro skeleton with static Silverstone scene".

---

### Fase 4 — Landing: queda livre animada — **feita; removida e substituída pelo `PLAN_LANDING.md`**

**Objetivo:** céu com nuvens, depois a queda, cartas a voar e a pista a aproximar-se, e no fim o título. Total de **4,6 s de queda + 1,2 s de título**.

**Toca em:** `js/landing.js` e `css/landing.css`.

**Modelo (projeção de câmara a descer):**
- Altitude da câmara `H` desce de `H0 = 1500` para `H1 = 120`. Distância focal `F = 120`.
- Um objeto à altitude `a` (com `a < H`) tem escala `s = F / (H − a)` e é desenhado em `(cx + X·s, cy + Y·s)`, onde `X, Y` são o desvio em "px a escala 1".
- O chão está em `a = 0`, por isso a sua escala é `F/H`: vai de 0,08 a 1.
- Um objeto desaparece quando `H − a < NEAR = 30`.

```js
const F = 120, H0 = 1500, H1 = 120, NEAR = 30, FALL_MS = 4600;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lin = (v, a, b) => clamp((v - a) / (b - a));
function fall(p) { // acelera (queda) e abranda nos últimos 20% ("paraquedas")
  return p < .8 ? .85 * (p / .8) ** 2 : .85 + .15 * (1 - (1 - (p - .8) / .2) ** 3);
}
```

**Faixas de altitude** (ordem fixa de camadas: o que está mais alto fica sempre por cima, sem ordenar por profundidade):

| Camada | `data-band` | z-index | Conteúdo | Altitude `a` | Computador | Telemóvel (<640 px ou `hardwareConcurrency ≤ 4`) |
|---|---|---|---|---|---|---|
| Chão | — | 1 | `#ixGround` | 0 | 1 | 1 |
| A | A | 2 | nuvens baixas | 250–450 | 4 | 3 |
| B | B | 3 | cartas | 450–700 | 6 | 4 |
| C | C | 4 | nuvens médias | 700–900 | 5 | 3 |
| D | D | 5 | cartas | 900–1150 | 6 | 4 |
| E | E | 6 | nuvens altas (começa "dentro" delas) | 1150–1400 | 5 | 3 |

**Posição lateral:** ângulo `θ` aleatório e raio `R = halfW · rand(0.25, 0.9)` para cartas e `rand(0.1, 0.8)` para nuvens; `X = R·cosθ`, `Y = R·sinθ·0.8`. Assim, os objetos começam perto do centro e saem pelos lados ao passar pela câmara.

**Passos:**

1. **Nuvens.** `div.ix-cloud` com `position: absolute; left: 50%; top: 50%; width: 900px; height: 420px; margin: -210px 0 0 -450px; will-change: transform, opacity;` (telemóvel: 600×280) e este fundo estático:

   ```css
   background:
     radial-gradient(closest-side at 30% 58%, rgba(255,255,255,.95), rgba(255,255,255,0)),
     radial-gradient(closest-side at 55% 42%, rgba(255,255,255,.92), rgba(255,255,255,0)),
     radial-gradient(closest-side at 76% 60%, rgba(255,255,255,.88), rgba(255,255,255,0)),
     radial-gradient(closest-side at 50% 82%, rgba(205,225,242,.55), rgba(205,225,242,0));
   ```

   Rotação fixa aleatória entre −8° e 8°. Opacidade base 0,9.

2. **Cartas desenhadas** (`.tcard`; o componente é partilhado com a caderneta e o CSS fica em `css/binder.css` na Fase 11; por agora definir em `landing.css` com o prefixo `.ix-card`):
   - Estrutura: `div.ix-card` (`width: 200px; aspect-ratio: 63/88; margin: -140px 0 0 -100px; position: absolute; left: 50%; top: 50%; transform-style: preserve-3d;`, no telemóvel 150 px de largura), com duas faces `.f` (frente) e `.b` (verso, `transform: rotateY(180deg)`), ambas com `backface-visibility: hidden; -webkit-backface-visibility: hidden; position: absolute; inset: 0; border-radius: 10px; overflow: hidden;`.
   - Frente: `background: linear-gradient(160deg, rgba(255,255,255,.22), rgba(255,255,255,0) 35%, rgba(0,0,0,.65)), var(--ac);` e o conteúdo:
     - `<b class="n">#4</b>`: pílula preta, canto superior esquerdo, 13 px/800.
     - `<span class="nm">LANDO NORRIS</span>`: em baixo, 17 px/900, itálico, maiúsculas, `line-height: 1`.
     - `<span class="sb">2026 F1 HERO</span>`: 9 px, maiúsculas, `opacity: .8`.
     - `<i class="band">`: faixa diagonal branca a 18 % de opacidade, `clip-path: polygon(0 18%, 100% 4%, 100% 12%, 0 26%)`.
   - Verso: `background: repeating-linear-gradient(135deg, #b80500 0 14px, #e10600 14px 28px);` com o monograma central "TA·26" (900 itálico, 34 px, branco a 85 %) numa pílula preta.
   - Escolha: `INTRO_CARD_IMAGES` não vazio → a frente é `<img src>` com `object-fit: cover`. Vazio → 16 cartas aleatórias de `CARDS`, de séries diferentes (no máximo 2 por série), com `name` não vazio, `--ac = GROUP_COLOR(c.sub)`, nome `titleOf(c)` e série `cleanSub(c.sub)`. Usar `esc()` em todo o texto.
   - Rotação inicial aleatória: Z de −40° a 40°, X de −30° a 30°, Y de 0° a 360°. Velocidades: `vr` (Z) ±20–70 °/s, `vrx` ±30–90 °/s, `vry` ±60–160 °/s. Deriva lateral `vx` ±20 px/s (a escala 1).
   - **Desfoque:** só no computador e só na faixa B, `filter: blur(1.2px)` fixo (posto uma vez, nunca animado). No telemóvel, nenhum.

3. **Ciclo `frame(now)`** (um só `requestAnimationFrame`):

```js
const p = clamp((now - t0 - pausedMs) / FALL_MS);
const H = H1 + (H0 - H1) * (1 - fall(p)), t = (now - t0 - pausedMs) / 1000;
ground.style.transform = `scale(${F / H})`;
ground.style.opacity = lin(p, .12, .45);
s1.style.opacity = 1 - lin(p, .35, .7);
s2.style.opacity = lin(p, .35, .6) * (1 - lin(p, .7, .9));
speed.style.opacity = (lin(p, .25, .55) * (1 - lin(p, .82, .94)) * .55).toFixed(3);
for (const o of objs) {
  const d = H - o.a;
  if (d <= NEAR) { if (!o.gone) { o.el.style.opacity = "0"; o.gone = true; } continue; }
  const s = F / d, x = (o.X + o.vx * t) * s, y = o.Y * s;
  o.el.style.opacity = (Math.min(lin(s, .05, .15), lin(d, NEAR, NEAR + 60)) * o.alpha).toFixed(3);
  o.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)}) rotate(${(o.r0 + o.vr * t).toFixed(1)}deg)` +
    (o.card ? ` rotateX(${(o.rx0 + o.vrx * t).toFixed(1)}deg) rotateY(${(o.ry0 + o.vry * t).toFixed(1)}deg)` : "");
}
if (p < 1) raf = requestAnimationFrame(frame); else land();
```

   - Camada da carta com `perspective: 900px` em `.ix-layer[data-band=B], [data-band=D]`.
   - Pausa: `visibilitychange` → se `document.hidden`, `cancelAnimationFrame` e guardar a hora; ao voltar, somar o tempo parado a `pausedMs` e retomar.
   - `.ix-speed`: `background: repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.07) 0 1.2deg, rgba(255,255,255,0) 1.2deg 9deg); -webkit-mask: radial-gradient(circle at 50% 50%, transparent 22%, #000 70%); mask: radial-gradient(circle at 50% 50%, transparent 22%, #000 70%);` e animação CSS `rotate(0→8deg)` de 4,6 s (linear).

4. **`land()`**, no fim da queda:
   - Remover todos os `objs` do DOM e o `will-change` do chão.
   - "Toque" no chão: WAAPI `[{transform:"scale(1)"},{transform:"scale(1.015)"},{transform:"scale(1)"}]`, 320 ms, `var(--ease-out)`.
   - Título (`fill: "both"`, todos com `easing: "cubic-bezier(.2,.8,.2,1)"`):
     - `.ix-kicker`: `opacity 0→1`, `translateY(10px)→0`, 300 ms, `delay` 100.
     - `h1`: `clip-path: inset(0 100% 0 0)→inset(0 0 0 0)` e `transform: skewX(-8deg)→skewX(0)`, 550 ms, `delay` 200.
     - `.ix-sub`: `opacity 0→1`, 300 ms, `delay` 500.
     - `.ix-enter`: `opacity 0→1`, `scale(.9)→1`, 420 ms, `easing: var(--ease-spring)` (escrever o valor: `cubic-bezier(.34,1.56,.64,1)`), `delay` 650.
   - Antes do `land()`, o título começa escondido (`opacity: 0` via a classe `ix-falling` no `#intro`, retirada no `land()`).
   - Dar foco ao `#ixEnter` no fim da animação dele.

5. **`reduced-motion`:** se `RM.matches`, não criar objetos; pôr `intro-static`; o título aparece com `opacity 0→1` em 200 ms.

6. **Desempenho:** criar todos os elementos num `DocumentFragment` antes do primeiro frame. Nenhuma leitura de layout (`getBoundingClientRect`) dentro do `frame`: ler `innerWidth/innerHeight` uma vez (e no `resize`).

**Não tocar:** `js/app.js` (só ler `CARDS`, `GROUP_COLOR`, `titleOf`, `cleanSub` e `esc`, que já existem como globais).

**Aceitação:**
- A queda dura cerca de 4,6 s e o título fica completo por volta dos 5,8 s.
- Começa com nuvens grandes à volta, a pista aparece pequena e cresce, as cartas passam a rodar e saem pelos lados, as últimas nuvens passam antes de "aterrar" e o título entra.
- O Saltar funciona em qualquer momento.
- No DevTools (Performance, CPU 4× mais lento, 390 px): sem frames longos >50 ms durante a queda e a média ≥55 fps.
- Com `reduced-motion` emulado: só a cena estática.

**Testar:** como acima + R18. O iPhone real fica para depois do merge (S5).

**Commit:** "Animate landing free-fall with clouds, flying cards and track reveal".

---

### Fase 5 — Transição para a app e preferências da intro — **feita; a saída é refeita em `PLAN_LANDING.md` L8 (varredura axadrezada); `getPref`/`setPref` mantêm-se**

**Objetivo:** sair da intro para a app de forma suave, e criar a API para as definições.

**Toca em:** `js/landing.js` (`exit`, nova `pref`) e `css/landing.css`.

**Passos:**

1. **`exit(mode)`:**
   - Se `done`, sair. `done = true`. Cancelar o `rAF` e as animações (`el.getAnimations({subtree:true}).forEach(a => a.cancel())` **só** se `mode === "skip"` durante a queda).
   - `const app = document.getElementById("app"); app.inert = false;`.
   - Sem `reduced-motion`:
     - `#intro`: `[{opacity:1, transform:"scale(1)"},{opacity:0, transform:"scale(1.06)"}]`, 520 ms, `cubic-bezier(.4,0,.2,1)`, `fill: "forwards"`.
     - `.ix-title`: `[{transform:"none"},{transform:"translateY(-24px)"}]`, 520 ms.
     - `#app`: **só `opacity`** `[{opacity:0},{opacity:1}]`, 520 ms, `delay` 80, `easing` `cubic-bezier(.2,.7,.2,1)`. **Proibido** usar `transform` no `#app`: partiria o `sticky`/`fixed` (`.tools`, `#totop`).
     - `.hero` (dentro da app): `[{transform:"translateY(12px)"},{transform:"none"}]`, 520 ms, `delay` 80.
   - Com `reduced-motion`: `#intro` `opacity 1→0` em 150 ms.
   - No `finish` da animação do `#intro`: `el.remove()`, `root.classList.remove("intro-on", "intro-static")`, `window.scrollTo(0, 0)`, e foco em `#ttl` (com `tabindex="-1"` posto antes; `focus({preventScroll:true})`).

2. **API de preferências:**

```js
const PREF_K = "turbo-attax-f1-2026-intro";
function getPref() { try { return localStorage.getItem(PREF_K) === "never" ? "never" : "always"; } catch (e) { return "always"; } }
function setPref(v) { try { localStorage.setItem(PREF_K, v); } catch (e) {} }
return { exit, play, getPref, setPref };
```

   `play()`: `location.href = location.pathname + "?intro=1"`.

**Não tocar:** `js/app.js`.

**Aceitação:**
- Entrar → a intro desvanece e cresce ligeiramente, a app aparece sem salto nem flash e a barra de ferramentas *sticky* continua a funcionar logo a seguir.
- Depois de sair, `document.getElementById("intro")` é `null`.
- `Intro.setPref("never")` e recarregar → sem intro; `?intro=1` → força; `Intro.setPref("always")` e recarregar → intro outra vez.

**Testar:** R1, R11, R16, R18 e R19 (o foco vai para o título).

**Commit:** "Add intro exit transition and intro preferences API".

---

### Fase 6 — Cabeçalho, progresso e menu "Mais" (M1 parcial, M4, M5)

**Objetivo:** cabeçalho compacto e premium; ações do rodapé passam para um menu; chip de sincronização com ícone.

**Toca em:**
- HTML: `header.hero`, `footer`.
- `css/app.css`: remover as regras do cabeçalho (seletores: `.hero`, `.hero::before`, `.hero-in`, `.logo`, `.hero-txt`, `.kicker`, `h1`, `.stats`, `.stat b`, `.stat span`, `.chip*`, `.progress*`, `.bar*`, `.checker`, `.hero-acts`, `.hero .ibtn*`, `.pgs*`, `footer`, `footer .btn` e as linhas do cabeçalho dentro de `@media (max-width: 640px)` em orig 119–132) e escrever uma secção nova `/* ===== Cabeçalho ===== */`.
- `js/app.js` **[EXCEÇÃO UI]**: `CHIP_TXT` e `setState` (só a forma de mostrar), o SVG em `refreshFriendBadge` e o código novo do menu.

**Passos:**

1. **Estrutura do `header.hero`** (manter os IDs):

```html
<header class="hero">
  <div class="wrap hero-in">
    <img class="logo" alt="Turbo Attax – Official Formula 1 Trading Card Game" src="assets/logo.webp?v=V">
    <div class="hero-txt">
      <div class="kicker">Formula 1 · Temporada 2026</div>
      <h1 id="ttl" tabindex="-1">A minha coleção</h1>
    </div>
    <div class="hero-acts">
      <button class="chip" id="chip" data-s="local">A iniciar…</button>
      <button class="ibtn" id="frd" title="Amigos" aria-label="Amigos">[icon users]</button>
      <span class="pop" id="mwrap">
        <button class="ibtn" id="more" title="Mais opções" aria-label="Mais opções" aria-haspopup="true" aria-expanded="false">[icon more]</button>
        <div class="panel menu" id="mpanel" hidden>
          <button class="mi" id="odds" type="button">[icon dice]<span>Probabilidades</span></button>
          <button class="mi" id="exp" type="button">[icon download]<span>Exportar cópia</span></button>
          <button class="mi" id="imp" type="button">[icon upload]<span>Importar cópia</span></button>
          <input type="file" id="file" accept=".json" hidden>
          <div class="msep"></div>
          <label class="mi chk"><input type="checkbox" id="cfm"><span>Confirmar ao adicionar ou remover</span></label>
          <div class="plbl">Introdução</div>
          <div class="seg" id="introPref"><button type="button" data-intro="always">Ligada</button><button type="button" data-intro="never">Desligada</button></div>
          <button class="mi" id="introNow" type="button">[icon play]<span>Ver introdução agora</span></button>
        </div>
      </span>
    </div>
  </div>
  <div class="wrap hero-stats">
    <div class="stat"><b id="sHave">0</b><span>diferentes</span></div>
    <div class="stat"><b id="sMiss">0</b><span>faltam</span></div>
    <div class="stat"><b id="sDup">0</b><span>repetidas</span></div>
  </div>
  <div class="wrap pgs">
    <div class="progress"><div class="bar"><i id="barfill"></i></div><b id="total"></b></div>
    <div class="progress xtra"><div class="bar"><i id="barfill2"></i></div><b id="total2"></b></div>
  </div>
  <div class="checker"></div>
</header>
```

   `[icon x]` = colar o SVG inline gerado por `icon("x")`, com `class="ic"`, `aria-hidden="true"` e `focusable="false"`.

2. **Rodapé:** fica só `<footer><p>Checklist fornecida pela Topps; o conteúdo real e as probabilidades podem variar.</p></footer>`. O texto "Clica numa carta…" sai (a ajuda passa a estar no `title` das cartas).

3. **CSS do cabeçalho:**
   - **`.hero`:** `padding: var(--s-5) var(--s-4) 0; padding-top: max(var(--s-5), env(safe-area-inset-top));`. Fundo `linear-gradient(105deg, rgba(225,6,0,.28), rgba(225,6,0,0) 50%), radial-gradient(120% 140% at 100% 0%, #1c1c24 0%, #0a0a0d 60%)`. Manter a faixa vermelha de 4 px no `::before`. **Sempre escuro**, também no tema claro (é uma marca).
   - **`.hero-in`:** grid `auto 1fr auto`, `gap: var(--s-5)`, `align-items: center`.
   - **`.logo`:** 150 px no computador e 112 px abaixo de 640 px.
   - **`h1`:** `--fs-2xl` (24 px no telemóvel), 800, itálico, maiúsculas.
   - **`.hero-stats`:** `display: flex; gap: var(--s-6); margin-top: var(--s-4)`; `.stat b` 28 px/800 itálico (24 px no telemóvel); `.stat span` em rótulo pequeno.
   - **Progresso:** `.bar` 10 px, fundo `rgba(255,255,255,.10)`, raio pílula. `.bar > i` com `linear-gradient(90deg, #e10600, #ff6a3d)`, `box-shadow: 0 0 12px rgba(225,6,0,.55)` e `transition: width var(--dur-4) var(--ease-out)`. A barra extra fica com 4 px e `linear-gradient(90deg, var(--relic), #ffd34d)`. `#total` 13 px/700 e `#total2` 12 px/500, alinhados à direita.
   - **`.checker`:** igual ao atual mas com 10 px de altura.
   - **Telemóvel (<640 px):** `.hero-in` com `grid-template-columns: 1fr auto; grid-template-areas: "logo acts" "txt txt"`.
   - **`.chip`:** `display: inline-flex; gap: 6px; align-items: center; height: 34px; padding: 0 12px; border-radius: var(--r-pill);` com o ícone de 16 px.
     - `[data-s=ok]`: verde `#5fe0a0`.
     - `[data-s=error]` e `[data-s=login]`: `#ff6a5e`.
     - `[data-s=syncing] .ic { animation: spin 1s linear infinite; }` com `@keyframes spin { to { transform: rotate(360deg) } }`.
     - Abaixo de 640 px o texto do chip esconde-se (`.chip span { display: none }`) e o chip fica 34×34. A explicação está no `title`.
   - **`.panel.menu`:** `right: 0; left: auto; width: 290px`.
     - `.mi`: `display: flex; gap: 10px; align-items: center; width: 100%; height: 42px; padding: 0 10px; border: 0; border-radius: var(--r-sm); background: transparent; color: var(--text); font: inherit; text-align: left; cursor: pointer;` e `:hover { background: var(--surface-2); }`.
     - `.msep`: 1 px de `--line`, margem de 8 px.
     - `.seg` a 100 % da largura.
   - `body.fv .hero { box-shadow: inset 0 -3px 0 var(--new); }`.

4. **JS** **[EXCEÇÃO UI]**:
   - `CHIP_TXT.ok = "Sincronizado"` (sem ✓) e `const CHIP_ICON = { local: "device", login: "login", syncing: "sync", ok: "cloud", error: "alert" };`.
   - Em `setState` trocar `ch.textContent = CHIP_TXT[s];` por `ch.innerHTML = icon(CHIP_ICON[s]) + "<span>" + CHIP_TXT[s] + "</span>"; ch.setAttribute("aria-label", CHIP_TXT[s]);`. Manter o `ch.title = msg || ""`, mas quando `msg` está vazio usar `CHIP_TXT[s]`.
   - Em `refreshFriendBadge` (orig 1253), trocar o SVG inline por `icon("users")`.
   - Menu "Mais", código novo junto a `setPanel`:

```js
function setMore(open) { $("mpanel").hidden = !open; $("more").setAttribute("aria-expanded", open); if (open) updIntroPref(); }
$("more").addEventListener("click", e => { e.stopPropagation(); setMore($("mpanel").hidden); });
document.addEventListener("click", e => { if (!$("mpanel").hidden && !e.target.closest("#mwrap")) setMore(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setMore(false); });
$("mpanel").addEventListener("click", e => { if (e.target.closest("#odds,#exp,#imp,#introNow")) setMore(false); });
function updIntroPref() { const p = window.Intro ? Intro.getPref() : "always"; document.querySelectorAll("#introPref button").forEach(b => b.classList.toggle("on", b.dataset.intro === p)); }
$("introPref").addEventListener("click", e => { const b = e.target.closest("[data-intro]"); if (!b || !window.Intro) return; Intro.setPref(b.dataset.intro); updIntroPref(); });
$("introNow").addEventListener("click", () => { if (window.Intro) Intro.play(); else location.href = location.pathname + "?intro=1"; });
```

   - **Atenção:** `window.Intro` é criado no `landing.js`, que carrega **depois** do `app.js`. Por isso o `Intro` só se consulta dentro de handlers, nunca ao carregar.
   - O `landing.js` publica sempre `window.Intro`, mesmo quando a intro não é mostrada: mover o `return` da API para fora do `if` de `start()`.

**Não tocar:** os handlers de `#odds`, `#exp`, `#imp`, `#file` e `#cfm` (continuam ligados pelos IDs); `updateTotal`.

**Aceitação:**
- Probabilidades, Exportar, Importar e Confirmações funcionam a partir do menu, e a confirmação persiste depois de recarregar.
- O chip mostra o ícone e o estado; tocar no chip faz o mesmo que antes.
- Em modo amigo, o menu não mostra Exportar, Importar nem Confirmações (`body.fv` continua a escondê-los).
- Já não há 🎲 nem texto longo no rodapé.

**Testar:** R1–R10, R13, R14, R17 e R19.

**Commit:** "Redesign header and progress, move footer actions into More menu".

---

### Fase 7 — Barra de ferramentas, filtros e pesquisa (M6)

**Objetivo:** uma barra *sticky* limpa, com o mesmo comportamento.

**Toca em:**
- HTML `nav.tools`.
- `css/app.css`: remover todas as regras de `.tools`, `.controls*`, `input[type=search]`, `.srch*`, `#fcur`, `#fbtn.active`, `.pop`, `.panel` (genérico), `.panel .plbl/.seg/select`, `.ibtn*`, `.vtabs*`, `.btn.tb*`, `.totop*` (orig 51–53, 194–232, 314–362) e escrever `/* ===== Barra de ferramentas ===== */`.

**Passos:**

1. **HTML:** a mesma estrutura (`.controls > .tl | #vw | .tr`). Trocar os SVG inline por `icon()` colado (search, filter, list, book, bulk, camera). O `#scan` mantém o `<span class="lb">Ler carta</span>`.

2. **CSS:**
   - **`.tools`:** `position: sticky; top: 0; z-index: var(--z-sticky); background: color-mix(in srgb, var(--bg) 82%, transparent); -webkit-backdrop-filter: saturate(1.4) blur(12px); backdrop-filter: saturate(1.4) blur(12px); border-bottom: 1px solid var(--line); padding: 10px var(--s-4);`. Alternativa para Safari antigo: antes desta linha, `background: var(--bg)`.
   - **`.controls`:** `display: flex; align-items: center; gap: 8px;`. `.tl` e `.tr` com `flex: 1 1 0`; `.tr` encostado à direita.
   - **`.ibtn`:** 42×42, `--r-md`, borda `--line`, fundo `--surface-1`.
     - `.ibtn.active::after`: ponto vermelho de 8 px (como hoje).
     - `.ibtn.primary`: fundo `--accent`, sombra `--glow-accent`, `width: auto; padding: 0 18px; gap: 8px; font-weight: 700`.
   - **Pesquisa expansível:** o mesmo comportamento (`.srch.open input` com `width: min(320px, 55vw)`) e transições `width var(--dur-2) var(--ease-out), opacity var(--dur-1)`.
   - **`.vtabs`:** segmentado com 42 px de altura, fundo `--surface-2` e `padding: 3px`. O botão ativo tem fundo `--accent` e um indicador que desliza: `.vtabs { position: relative }` e `.vtabs::before` com a largura de um botão e `transform: translateX(0 | 100%)` em `--dur-3 --ease-out`, controlado por `.vtabs[data-on="binder"]::before { transform: translateX(100%) }`. Os dois botões com a mesma largura (`flex: 1; min-width: 120px`).
     **[EXCEÇÃO UI]** em `applyView` (orig 1127), acrescentar `$("vw").dataset.on = view;`.
   - **`.panel`:** fundo `--surface-1`, `--r-lg`, sombra `--sh-3`, `padding: var(--s-4)`, `width: 300px`. Animação de entrada: `@keyframes popIn { from { opacity: 0; transform: translateY(-4px) } }` com `animation: popIn var(--dur-2) var(--ease-out)`.
   - **`#totop`:** 46×46, redondo, fundo `--surface-1`, sombra `--sh-2`. Escondido: `opacity: 0; transform: translateY(8px); pointer-events: none`. `.show` mostra-o. `bottom: max(20px, env(safe-area-inset-bottom))`.
   - **Telemóvel (<640 px):**
     - `.tools { position: relative }` (não *sticky*, como hoje).
     - `.vtabs` ocupa a primeira linha (`order: -3; flex: 1 1 100%`).
     - Segunda linha: pesquisa + filtros à esquerda; massa + ler carta à direita; `#scan .lb` escondido (o botão fica com 42 px).
     - Pesquisa aberta (`.controls.so`): esconde `.tr`, como hoje.

**Não tocar:** os handlers de `#sbtn`, `#q`, `#fbtn`, `#flt`, `#grp`, `#vw`, `#bulk` e `#scan`; `updFilterBtn`; `setSo`.

**Aceitação:**
- A pesquisa abre e fecha; o Escape limpa.
- O painel de filtros abre, filtra, mostra o ponto de "ativo" e fecha ao clicar fora.
- O indicador Lista/Caderneta desliza.
- No telemóvel cabe tudo em duas linhas a 390 px, sem cortes; a 320 px não há *scroll* horizontal.

**Testar:** R3, R11, R16 e R19 + largura de 320 px.

**Commit:** "Redesign toolbar, filters panel and search".

---

### Fase 8 — Lista: séries e cartas (M7)

**Objetivo:** séries como cartões limpos e cartas mais legíveis; "Marcar todas"/"Limpar" passam a ícones; quantidades com ícones.

**Toca em:**
- `js/app.js` **[EXCEÇÃO UI]**: só o template HTML dentro de `render()` (orig 1162–1203).
- `css/app.css`: remover `main`, `details`, `summary`, `.thumb*`, `.st`, `.stn*`, `.mp*`, `.cnt*`, `.tag`, `.mini*`, `.grid`, `.c*` (exceto `.c.cmp-*` e `.c.tsel*`, que são da Fase 10), `.dupb`, `.qs*`, `.qb*` e `.empty`, incluindo as versões no `@media` de orig 119–132. Escrever `/* ===== Lista ===== */`.

**Passos:**

1. **Template da série** em `render()` (manter `details[data-s]`, `style="--ac:…"`, `.thumb[data-slug]`, `.mini[data-act][data-s]` e `.cnt`):

```js
html += `<details data-s="${esc(g.sub)}" style="--ac:${GROUP_COLOR(g.sub)}"${closed.has(g.sub) ? "" : " open"}><summary>
  ${thumb}
  <span class="st"><span class="stn">${esc(title)}</span><small class="rng">${esc(first)}–${esc(last)}</small>
    <span class="mp"><i style="width:${(got / g.all.length * 100).toFixed(1)}%"></i></span></span>
  ${info ? `<span class="tag">${esc(info)}</span>` : ""}
  <span class="cnt${got === g.all.length ? " done" : ""}">${got === g.all.length ? icon("check") : ""}${got}/${g.all.length}</span>
  <span class="sacts"><button class="mini" data-act="all" data-s="${esc(g.sub)}" aria-label="Marcar todas" title="Marcar todas">${icon("check-all")}</button><button class="mini" data-act="none" data-s="${esc(g.sub)}" aria-label="Limpar série" title="Limpar série">${icon("eraser")}</button></span>
  <span class="chev" aria-hidden="true">${icon("chev-down")}</span>
</summary><div class="grid">`;
```

2. **Template da carta** (manter `.c`, `data-n`, `.have`, `cs`, `ts`, `.qs`, `.qb[data-d]`, `.dupb`, `.n`, `.nm`, `.tm`). Acrescentar `tabindex="0" role="button" aria-pressed="${q ? "true" : "false"}"`. Botões:

   `<button class="qb" data-d="-1" aria-label="Menos uma" title="Menos uma">${icon("minus")}</button><b>${q}</b><button class="qb" data-d="1" aria-label="Mais uma" title="Mais uma">${icon("plus")}</button>`

3. **Teclado** (código novo a seguir ao handler de clique de `#main`): Enter ou Espaço numa `.c` com foco simula um clique.

   ```js
   $("main").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("c")) { e.preventDefault(); e.target.click(); } });
   ```

4. **CSS:**
   - **`main`:** `padding: var(--s-5) var(--s-4)`.
   - **`details`:** fundo `--surface-1`, borda `--line`, `--r-lg`, `margin-bottom: var(--s-3)`, `overflow: hidden`. A barra colorida à esquerda é substituída por um `summary::before` de 4×28 px, cor `--ac`, raio 2, encostado à esquerda.
   - **`summary`:** grid `auto 1fr auto auto auto auto`, `gap: var(--s-3)`, `padding: 12px 14px`, `min-height: 72px`.
     - `.chev .ic`: roda `-90deg` quando fechado e `0` quando aberto (`details[open] .chev .ic { transform: none }`), com `transition: transform var(--dur-2) var(--ease-out)`.
   - **`.thumb`:** 48×66, `--r-sm`, sombra `--sh-1`. `img.thumb:hover`: `transform: scale(1.04)`.
   - **Textos e progresso:** `.stn` 15 px/800 itálico maiúsculas, `.rng` 12 px `--text-3`; `.mp` com 4 px e `max-width: 220px`.
   - **`.cnt`:** pílula `--surface-2`, 12 px/700. `.done`: fundo `--have-soft`, cor `--have`, com o ícone de 14 px.
   - **`.tag`:** pílula com borda `--ac`, 11 px.
   - **`.mini`:** 32×32, `--r-sm`, transparente, cor `--text-2`; `:hover` cor `--text` e borda `--ac`.
   - **`.grid`:** `repeat(auto-fill, minmax(210px, 1fr))`, `gap: 8px`, `padding: 4px 14px 16px`. Abaixo de 640 px: `minmax(150px, 1fr)` e `padding: 4px 10px 12px`.
   - **`.c`:** fundo `--surface-2`, borda `--line`, `--r-md`, `padding: 10px 42px 10px 12px`, `min-height: 62px`, `transition: border-color var(--dur-1), background-color var(--dur-2), transform var(--dur-1)`.
     - `:hover`: borda `--ac`. `:active`: `transform: scale(.98)`.
     - `.n`: pílula 11 px/700 `--text-2`; `.nm` 14 px/700; `.tm` 12 px `--text-3`.
   - **`.c.have`:** fundo `--have-soft` e borda `rgba(53,208,127,.45)`.
     - `.c.have::before`: círculo de 22 px, fundo `--have`, `top: 10px; right: 10px`.
     - `.c.have::after`: `content: ""`, 14 px, `background: var(--on-have); -webkit-mask: var(--ic-check) center/contain no-repeat; mask: var(--ic-check) center/contain no-repeat;` centrado no círculo (`top: 14px; right: 14px`).
   - **`.qs`:** pílula `--surface-1`, borda `--line`, `padding: 2px`, `gap: 4px`, `width: max-content`, `margin-top: 8px`. `.qb`: 28×28, sem borda, transparente, `.ic` 16 px; `:hover` fundo `--surface-3`.
   - **`.empty`:** ícone `search` de 32 px + texto, centrado, `padding: 48px 0`.

**Não tocar:** a lógica de `visible`, `render` (só o template), o handler de clique de `#main`, `hydrateThumbs` e `updateTotal`.

**Aceitação:**
- Marcar todas e Limpar funcionam (com confirmação) a partir dos ícones.
- +/− funcionam; o clique na carta marca e desmarca.
- As miniaturas carregam e ampliam.
- Tab chega às cartas e o Enter marca.
- Em modo amigo, `.mini` e `.qs` continuam escondidos.

**Testar:** R2–R6, R14, R17 e R19.

**Commit:** "Redesign series list and card tiles".

---

### Fase 9 — Janelas, toasts e fim dos confirm/alert (M2, M8)

**Objetivo:** janelas acessíveis e animadas; sem diálogos nativos; sem emojis dentro das janelas.

**Toca em:**
- `js/app.js` **[EXCEÇÃO UI]**: `modal`, `toast`, `askBox`, a função nova `alertBox`, os templates de `openLogin`, `openBulk`, `openScan`, `openOdds`, `openHistory` e `openImg`, o clique de `#chip` (`confirm` na 659) e o `change` de `#file` (`confirm`/`alert` nas 1589/1594).
- `css/app.css`: remover `.modal`, `.box*`, `.row`, `.hint`, `.bad`, `.cand*`, `.toast`, `.hday`, `.hrow*` (orig 100–117, 181, 190–191, 364–369) e escrever `/* ===== Janelas ===== */`.

**Passos:**

1. **`modal(inner)`**, nova versão. A assinatura e o retorno (`m` com `m.close`) **não mudam**:

```js
function modal(inner) {
  const prev = document.activeElement;
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true" tabindex="-1">${inner}</div>`;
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
  document.addEventListener("keydown", onKey);
  document.body.appendChild(m);
  if (!RM_UI.matches && box.animate) {
    box.animate(isSheet() ? [{ transform: "translateY(100%)" }, { transform: "none" }] : [{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { duration: isSheet() ? 280 : 180, easing: "cubic-bezier(.2,.8,.2,1)" });
    m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  }
  (box.querySelector("input:not([type=hidden]),textarea,select,button.primary,button") || box).focus({ preventScroll: true });
  m.close = close;
  return m;
}
const RM_UI = matchMedia("(prefers-reduced-motion: reduce)");
const isSheet = () => innerWidth < 600;
const topModal = () => { const all = document.querySelectorAll(".modal:not(.closing)"); return all[all.length - 1] || null; };
```

   **Atenção:**
   - No teclado da caderneta (orig 1154), trocar `document.querySelector(".modal")` por `topModal()`.
   - Em `askBox`, o foco explícito em `#ay` mantém-se.

2. **`alertBox`** (nova, a seguir a `askBox`):

   `function alertBox(title, msg) { const m = modal(\`<h2>${esc(title)}</h2><p class="hint">${esc(msg)}</p><div class="row"><button class="btn primary" id="aok">OK</button></div>\`); m.querySelector("#aok").onclick = m.close; }`

3. **Substituir os diálogos nativos:**
   - **orig 659** (`#chip`): `else askBox("Terminar sessão?", "As cartas continuam guardadas na nuvem e neste aparelho.", "Terminar sessão", false, logout);`
   - **orig 1589** (importar). Dentro do `onload`, substituir as linhas a partir de `if (!confirm(...)) return;` por:

```js
askBox("Importar cópia?", `Importar ${imported.size} cartas diferentes? Isto substitui as marcações atuais.`, "Importar", false, () => {
  const touched = new Set([...Object.keys(have.m), ...Object.keys(imported.m)]);
  attach(imported);
  suppressStamp = true; touched.forEach(n => markDirty(n)); suppressStamp = false;
  pruneStamps(); save(); render();
});
```

     As 4 linhas de dentro são **exatamente** as atuais, só passam para o *callback*.
   - **orig 1594:** `alert("Ficheiro inválido.")` → `alertBox("Ficheiro inválido", "Escolhe um ficheiro .json exportado por esta página.")`.
   - O `confirm` da 1434 (remover amigo) fica para a Fase 10.

4. **`toast(msg, ic)`:** o segundo parâmetro é opcional (nome de ícone). `t.innerHTML = (ic ? icon(ic) : "") + "<span>" + esc(msg) + "</span>"`. Acrescentar `role="status"` e `aria-live="polite"` ao criar. Entrada com `@keyframes toastIn { from { opacity: 0; transform: translate(-50%, 10px) } }` em 200 ms.
   - Chamadas a ajustar:
     - orig 747: ``toast(`${total} carta… adicionada…`, "check")`` (sem "✓ ").
     - orig 875: ``toast(`#${c.n} ${titleOf(c)} (×${have.get(c.n)})`, "check")``.
     - "Sessão iniciada" → com `"login"`.
   - Os outros toasts ficam como estão.

5. **Templates das janelas:**
   - `openScan`: `📷 Fotografar` → `${icon("camera")} Fotografar` e `Galeria` → `${icon("image")} Galeria`. Os botões são `label.btn`, que passam a `display: inline-flex; gap: 8px`.
   - `openHistory` (1075): `"✓ na caderneta"` → `` `${icon("check")} na caderneta` ``.
   - `openOdds`: tabela com cabeçalho em rótulo pequeno, linhas com 10 px de *padding* e a coluna "Chance" em 700 tabular. Os botões de packs passam a um `.seg`. **Não mudar os textos nem os cálculos.**
   - Cada `<h2>` passa a ter, ao lado, um botão fechar: `<button class="mx" aria-label="Fechar">${icon("x")}</button>`, posto por `modal()` no `box` (absoluto no canto superior direito, 36×36), que chama `close`. Os botões "Fechar" que já existem mantêm-se.

6. **CSS das janelas:**
   - **`.modal`:** `position: fixed; inset: 0; z-index: var(--z-modal); background: rgba(5,5,8,.62); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); display: flex; align-items: flex-end; justify-content: center;`. A partir de 600 px: `align-items: center`.
   - **`.box`:** `width: 100%; max-width: 520px; max-height: 92dvh; overflow: auto; overscroll-behavior: contain; background: var(--surface-1); border: 1px solid var(--line); border-radius: var(--r-xl) var(--r-xl) 0 0; padding: var(--s-6) var(--s-5) max(var(--s-5), env(safe-area-inset-bottom)); box-shadow: var(--sh-3); position: relative;`. A partir de 600 px: raio `--r-xl` em todos os cantos.
     - Pega no topo, só no telemóvel: `.box::before { content: ""; position: absolute; top: 8px; left: 50%; width: 40px; height: 4px; margin-left: -20px; border-radius: 4px; background: var(--line-strong); }` (decorativa).
   - **Conteúdo:** `.box h2` 20 px/800, `padding-right: 40px`; `.hint` 13 px `--text-2`; `.bad` com cor `--danger`.
   - **`.cand`:** `--r-md`, `padding: 12px`, borda `--line`. `.best`: borda `--have` e fundo `--have-soft`.
   - **`.toast`:**
     - `display: inline-flex; gap: 8px; align-items: center; left: 50%; bottom: max(20px, env(safe-area-inset-bottom)); transform: translateX(-50%); background: var(--text); color: var(--bg); padding: 12px 18px; border-radius: var(--r-pill); box-shadow: var(--sh-3); font-weight: 600; z-index: var(--z-toast);`.
     - `body.tb-on .toast { bottom: 90px; }`.
   - **`.hday` e `.hrow`:** os estilos atuais adaptados aos tokens. `.hs.pend` usa `--new-soft`/`--new`.

**Não tocar:** a lógica de `openBulk` (`parseBulk`, o ciclo de `have.set`), de `openScan` (`ocrImage`, `candidates`, `searchCards`, `addCard`) e de `openLogin` (`login`).

**Aceitação:**
- `grep -n "confirm(\|alert(" js/app.js` só encontra a linha do remover amigo (que sai na Fase 10).
- Abrir janela → o foco vai para o primeiro campo; Escape fecha só a de cima; o foco volta ao botão que a abriu.
- No telemóvel a janela sobe de baixo; no computador aparece com *zoom* suave.
- Importar um JSON válido pede confirmação numa janela própria e importa; um ficheiro inválido mostra a janela de erro.
- Já não há 📷 nem ✓ em texto.

**Testar:** R2, R7, R8, R9, R10, R12, R13 (terminar sessão) e R19.

**Commit:** "Accessible animated modals and toasts, replace native confirm/alert".

---

### Fase 10 — Amigos, comparar e pedidos de troca (M9)

**Objetivo:** redesenhar o modo amigo e as trocas; tirar os últimos emojis e o último `confirm`.

**Toca em:**
- HTML `#fbanner`.
- `js/app.js` **[EXCEÇÃO UI]**: os templates de `fvPanelHtml`, `updTbar`, `sendTrade` (só o HTML), `openFriends` (HTML e o `confirm` da 1434), `renderTNote` e `openTradeView`; o `cmpTag` (texto).
- `css/app.css`: remover `.fbanner*`, `.fb-*`, `body.fv …` (exceto as regras que escondem: reescrevê-las iguais), `.cmpt`, `.c.cmp-*`, `.pk.cmp-*` (as `.pk` passam para o `binder.css` na Fase 11), `.c.tsel*`, `#tbar*`, `body.tb-on*`, `.tnote*`, `.tn-*`, `body.tv*`, `#tradeview*`, `.tv-*`, `.ftabs*`, `.tbdg`, `.fpane`, `.fnote`, `.tg`, `.tchip*`, `.fgrid`, `.fc*`, `.panel .sw`, `.panel .opt*`, `#fvcur`, `#fvb.active`, `.box details`, `.box input[type=email]` e `.c { }`. Escrever `/* ===== Amigos e trocas ===== */`.

**Passos:**

1. **`#fbanner`:**
   - `<span class="fb-t">${icon eye} <b id="fbn"></b> <small>· só leitura</small></span>`.
   - O botão `#fvb` fica com `${icon swap}` em `.ic` (a classe `.ic` substitui o `<span class="ic">⇄</span>`) e `<span class="lb">Comparar e trocas</span><span id="fvcur"></span>`.
   - O botão voltar fica com `${icon arrow-left}<span class="lb">A minha coleção</span>`.
   - Estilo: barra com `background: linear-gradient(90deg, var(--new-soft), transparent)`, `border-bottom: 1px solid rgba(0,212,255,.45)`, *sticky* `top: 0` com `z-index: var(--z-banner)` **só a partir de 640 px**.

2. **Remover amigo (orig 1434):** reescrever o handler `box.querySelectorAll("[data-a]")` assim (a parte RPC fica igual):

```js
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
```

3. **Emojis restantes:**
   - `renderTNote` (1448): `🔔` → `icon("bell")`; `(em 👥 Amigos)` → `(em Amigos)`.
   - `openTradeView` (1464): `← Voltar` → `${icon("arrow-left")} Voltar`.

4. **Etiquetas de comparação:** cores em tokens (Ambos `--have`, Só ele `--new`, Só eu `#f5a623`, Nenhum com opacidade .65).
   - `.cmpt`: pílula 10 px/700 no canto inferior direito.
   - Seleção de troca: `.c.tsel.sel`, com `outline: 2px solid var(--new); background: var(--new-soft)`. O visto é feito como na Fase 8, com cor `--new`: `::before` círculo e `::after` máscara `--ic-check`.

5. **`#tbar`:** barra flutuante `width: min(560px, calc(100vw - 24px))`, `bottom: max(16px, env(safe-area-inset-bottom))`, fundo `--surface-1`, borda `--new`, `--r-lg`, sombra `--sh-3`. Entra com `translateY(20px) → 0` em 280 ms.

6. **`#tnote`:** faixa com o ícone do sino em círculo `--accent-soft`, texto 14 px e o botão primário pequeno.

7. **`#tradeview`:**
   - `.tv-bar` *sticky* com título 22 px/800.
   - Grupos como cartões com cabeçalho e ponto de cor `--ac`.
   - `.tv-c` igual às cartas da lista (sem estado `have`). `.gone` com opacidade .55 e a etiqueta "fica de fora" em `--relic`.

8. **Janela Amigos:** separadores `.ftabs` como `.seg` a 100 % (com o *badge* `.tbdg`); linhas `.cand` com avatar circular de 32 px com a inicial do email (`email[0].toUpperCase()`, fundo `--surface-3`).

**Não tocar:** `enterFriend`, `leaveFriend`, `refreshFv`, as chamadas `sb.rpc(...)`, `flush`/`syncNow` dentro dos handlers, `TR_ERR`/`FR_ERR`, o *listener* de captura de `#main` que bloqueia edições em modo amigo (orig 1357) e `cmpState`.

**Aceitação:**
- `grep -nP "[\x{1F300}-\x{1FAFF}\x{2190}\x{21C4}\x{2039}\x{203A}]" js/app.js checklist_turbo_attax_f1_2026.html` não encontra nada.
- `grep -n "confirm(\|alert(" js/app.js` não encontra nada.
- Em modo amigo, os cliques não alteram nada; comparar e "Repetidas dele que me faltam" funcionam; selecionar e pedir abre a confirmação.
- Remover amigo pede confirmação numa janela por cima da janela Amigos; o Escape fecha só a de cima.

**Testar:** R14 e R15 com duas contas reais (**pedir ao utilizador**), R17 e R19.

**Commit:** "Redesign friends, compare and trade request views; remove last emojis and confirm()".

---

### Fase 11 — Caderneta visual: álbum estático (M12, parte 1)

**Objetivo:** aspeto de álbum a sério, ainda sem as animações das fases 12–14.

**Toca em:**
- `css/binder.css` (novo, carregado depois de `app.css`); remover de `css/app.css` todas as regras de `body.bv`, `#binder`, `.bnav*`, `.binder*`, `.bp*`, `.bph*`, `.bg`, `.pk*`, `.legend*` (orig 134–180, 355–356).
- `js/app.js` **[EXCEÇÃO UI]**: `pocketHtml`, o template de `renderBinder` e a função nova `tcardHtml`.

**Passos:**

1. **Função partilhada `tcardHtml(c, q)`** (em `app.js`, antes de `pocketHtml`), que também passa a ser usada pelas cartas da landing:

```js
const FOIL_RE = /CHROME|DIAMOND|100 CLUB|BLACK EDGE|WINNING|SIGNATURE|STRATEGY/;
const SPECIAL_RE = /GUARDIANS|SUNSHINE|GREATS|LIMITED|BLACK GOLD/;
const foilKind = sub => /RELIC/.test(sub) ? "relic" : /F1® GOLD|BLACK GOLD/.test(sub) ? "gold" : SPECIAL_RE.test(sub) ? "special" : FOIL_RE.test(sub) ? "chrome" : "";
function tcardHtml(c, q) {
  const fk = foilKind(c.sub);
  return `<div class="tcard${fk ? " foil foil-" + fk : ""}" style="--ac:${GROUP_COLOR(c.sub)}">
    <i class="tc-band"></i><b class="tc-num">#${esc(c.n)}</b>
    <span class="tc-name">${esc(titleOf(c))}</span>
    ${c.name && c.team ? `<span class="tc-team">${esc(c.team.replace(/ Formula 1® Team| F1® Team|®/g, ""))}</span>` : ""}
    <span class="tc-sub">${esc(cleanSub(c.sub))}</span>
    ${fk ? `<i class="tc-foil"></i>` : ""}${q > 1 ? `<b class="pq">×${q}</b>` : ""}</div>`;
}
```

   Já verificado: as séries com GOLD no `CARDS` são exatamente `"F1® GOLD"` e `"BLACK GOLD LIMITED EDITION* only available via Topps.com"`, por isso a regex está certa.

2. **`pocketHtml(c)`**, nova versão (manter `.pk`, `data-n`, `.have`, `.new`, `cmp-*` e `title`):

```js
function pocketHtml(c) {
  const q = have.get(c.n), nw = isNew(c.n);
  const cs = viewing && state.cmp ? cmpState(c.n) : "";
  return `<div class="pk${q ? " have" : ""}${nw ? " new" : ""}${cs ? " cmp-" + cs : ""}" data-n="${esc(c.n)}" style="--ac:${GROUP_COLOR(c.sub)}" title="#${esc(c.n)} · ${esc(titleOf(c))}" tabindex="0" role="button" aria-pressed="${q ? "true" : "false"}">
    ${q ? tcardHtml(c, q) : `<span class="pk-ph"><b>#${esc(c.n)}</b><span>${esc(titleOf(c))}</span></span>`}
    ${nw ? `<b class="pnew">NOVA</b>` : ""}<i class="pk-sleeve"></i></div>`;
}
```

3. **`renderBinder()`**, só o HTML (a lógica de `idxs`, `normPage`, `BJUMPS` e `cur` fica igual):
   - Estrutura: `div.bnav` + `div.album-stage > div.binder(.one) [.bp, .rings, .bp]` + `p.hint`.
   - No computador (`per === 2`), inserir `<div class="rings" aria-hidden="true"><i></i><i></i><i></i><i></i></div>` **entre** as duas páginas. No telemóvel, o `.rings` vem antes da página.
   - Página vazia (`i < 0`): `<div class="bp inner">` com o conteúdo da contracapa:
     - `<img src="assets/logo.webp?v=V" alt="">` (largura 60 %);
     - "Caderneta de" + o nome de `$("ttl").textContent` (ou o email do amigo em modo amigo);
     - em grande, a percentagem atual: `Math.round(n/core*100)`, com o mesmo cálculo de `updateTotal`. **Não alterar o `updateTotal`**: repetir as duas linhas de contagem num `const pctCore = …` local.
   - Cabeçalho da página `.bph`: `Página N · título` + anel de progresso SVG:

     `<svg class="pring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" class="trk"/><circle cx="10" cy="10" r="8" class="val" stroke-dasharray="${(50.27 * got / pg.cards.length).toFixed(2)} 50.27"/></svg>`

     com `${got}/${len}`. Página completa: classe `.full` no `.bp` e `icon("trophy")` no lugar do anel.
   - `.bnav`: `<button class="ibtn" data-b="prev" aria-label="Página anterior">${icon("chev-left")}</button>`, `.info`, `<button class="ibtn" data-b="next" aria-label="Página seguinte">${icon("chev-right")}</button>`, `select#bj`, e (sem `viewing`) `<button class="ibtn" id="hist" aria-label="Histórico" title="Histórico">${icon("history")}</button>`.
   - Legenda (sem `viewing`): `<div class="legend"><span><i class="sw"></i> Por pôr na caderneta${nn ? ` · <b>${nn}</b>` : ""}</span>${nn ? `<button class="btn" id="placed">${icon("check")} Já as pus na caderneta</button>` : ""}</div>`.
   - O handler de clique de `#binder` usa `.pk[data-n]`, `#hist`, `#placed` e `[data-b]`, por isso continua a funcionar. Acrescentar teclado: Enter ou Espaço numa `.pk` com foco faz `click()` (igual à Fase 8, no `#binder`).

4. **`css/binder.css`** (valores exatos):
   - **Visibilidade:** `#binder { display: none; padding: var(--s-5) var(--s-4) var(--s-3); } body.bv #binder { display: block; } body.bv #main, body.bv .lst-only { display: none; }`.
   - **`.album-stage`:** `perspective: 2200px; max-width: 1060px; margin: 0 auto;`.
   - **`.binder`** (aberto, computador):
     - `position: relative; display: grid; grid-template-columns: 1fr 34px 1fr; padding: 14px; border-radius: 20px;`
     - `background: radial-gradient(140% 100% at 50% 0%, #26262e, #121216);`
     - `box-shadow: 0 30px 60px -20px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.04) inset;`
     - Contorno da capa: `::after` com `inset: -6px; border-radius: 24px; background: linear-gradient(145deg, #2b0806, #12090a); z-index: -1;`.
     - **Proibido** `overflow: hidden` no `.binder` e no `.album-stage` (apagaria o 3D).
   - **`.binder.one`:** `grid-template-columns: 22px 1fr; max-width: 470px; margin: 0 auto;`.
   - **`.bp`** (página):
     - `background: #121216; border-radius: 10px; padding: 12px 12px 14px; min-width: 0; position: relative;`
     - Textura fixa: `background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.05'/%3E%3C/svg%3E");`
     - Sombra junto à lombada: página esquerda `box-shadow: inset -22px 0 26px -18px rgba(0,0,0,.65)`; página direita `inset 22px 0 26px -18px rgba(0,0,0,.65)`. Usar `.binder > .bp:first-child` e `.binder > .bp:last-child`.
     - Espessura das folhas no lado de fora: página direita `box-shadow: …, 2px 0 0 #1c1c22, 4px 0 0 #16161b, 6px 0 0 #101014`; página esquerda espelhada (valores negativos em x).
   - **Tema claro:** `@media (prefers-color-scheme: light) { .bp { background-color: #f3f1ec; } .bph { color: #5e5e69; } }`. A capa e o contorno ficam escuros.
   - **`.rings`:** `display: flex; flex-direction: column; justify-content: space-around; align-items: center; padding: 18px 0;`.
     - `.rings i { width: 40px; height: 16px; border-radius: 999px; background: linear-gradient(#f4f4f7, #9a9aa6 40%, #5a5a64 60%, #c9c9d1); box-shadow: 0 2px 3px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.7); position: relative; }`
     - `.rings i::after { content: ""; position: absolute; inset: 4px 7px; border-radius: 999px; background: #0d0d10; }`.
     - Em `.binder.one`: `.rings i { width: 16px; height: 34px; }` e `::after` com `inset: 7px 4px`.
   - **`.bph`:** `display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--text-2); padding: 0 2px 10px;`.
     - `.pring { width: 18px; height: 18px; transform: rotate(-90deg); } .pring circle { fill: none; stroke-width: 3; } .pring .trk { stroke: var(--line); } .pring .val { stroke: var(--have); stroke-linecap: round; }`.
     - `.bp.full .bph { color: var(--gold); }`.
   - **`.bg`:** `display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;` (6 px abaixo de 640 px).
   - **`.pk`** (bolso):
     - `position: relative; aspect-ratio: 63/88; border-radius: 7px; overflow: hidden; background: rgba(255,255,255,.025); box-shadow: inset 0 0 0 1px rgba(255,255,255,.07), inset 0 6px 10px -6px rgba(0,0,0,.6); cursor: pointer;`
     - `:hover { box-shadow: inset 0 0 0 1px var(--ac), inset 0 6px 10px -6px rgba(0,0,0,.6); }`.
   - **`.pk-ph`:** `position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 4px; padding: 6px; text-align: center; color: var(--text-3);`.
     - `b`: 13 px/800 tabular, cor `--ac` com opacidade .7.
     - `span`: 10 px, 3 linhas no máximo (`-webkit-line-clamp: 3`).
   - **`.pk-sleeve`:** `position: absolute; inset: 0; pointer-events: none; z-index: 3; border-radius: inherit;`
     - `background: linear-gradient(115deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,0) 28%, rgba(255,255,255,0) 62%, rgba(255,255,255,.06) 75%, rgba(255,255,255,0) 90%);`
     - Aba do plástico: `::before { content: ""; position: absolute; left: 6%; right: 6%; top: 9%; height: 1px; background: rgba(255,255,255,.22); box-shadow: 0 1px 2px rgba(0,0,0,.35); }`.
   - **`.tcard`:**
     - `position: absolute; inset: 3px; border-radius: 5px; overflow: hidden; color: #fff; padding: 7px; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; text-shadow: 0 1px 2px rgba(0,0,0,.6); z-index: 1;`
     - `background: linear-gradient(160deg, rgba(255,255,255,.22), rgba(255,255,255,0) 35%, rgba(0,0,0,.7)), var(--ac);`
     - `.tc-band { position: absolute; inset: 0; background: rgba(255,255,255,.16); clip-path: polygon(0 16%, 100% 3%, 100% 10%, 0 23%); }`
     - `.tc-num { position: absolute; top: 6px; left: 6px; padding: 1px 6px; border-radius: 99px; background: rgba(0,0,0,.6); font: 800 11px var(--font); }`
     - `.tc-name { font: 900 italic 12px/1.05 var(--font); text-transform: uppercase; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }`
     - `.tc-team { font-size: 9px; opacity: .85; }` e `.tc-sub { font-size: 8px; text-transform: uppercase; letter-spacing: .05em; opacity: .75; }`
     - Abaixo de 640 px: `.tc-name` 10,5 px e `.tc-team` escondido.
   - **Etiquetas:**
     - `.pq { position: absolute; top: 6px; right: 6px; z-index: 2; background: rgba(0,0,0,.65); color: #fff; font: 700 11px var(--font); padding: 1px 6px; border-radius: 99px; }`
     - `.pnew { position: absolute; bottom: 6px; right: 6px; z-index: 4; background: var(--on-new); color: #7ff0ff; font: 800 9px var(--font); letter-spacing: .06em; padding: 1px 6px; border-radius: 99px; }`
   - **Brilho estático** (a interação chega na Fase 14):
     - `.tc-foil { position: absolute; inset: 0; mix-blend-mode: overlay; opacity: .55; background: linear-gradient(115deg, transparent 20%, rgba(255,0,128,.35) 35%, rgba(0,255,255,.35) 47%, rgba(255,255,0,.3) 58%, transparent 72%); background-size: 250% 250%; background-position: var(--mx, 50%) var(--my, 50%); }`
     - `.foil-gold .tc-foil` com `linear-gradient(115deg, transparent 25%, rgba(255,230,140,.55) 45%, rgba(255,255,255,.4) 52%, transparent 70%)`.
     - `.foil-relic .tc-foil` em tons de laranja.
     - `.foil-special .tc-foil` em violeta e ciano.
   - **`.pk.new`** (estático; a versão animada é na Fase 13): `box-shadow: 0 0 0 2px var(--new), 0 0 14px rgba(0,212,255,.45);`.
   - **`.pk.cmp-*`:** passar as regras antigas (orig 254–255) para aqui, com os tokens.
   - **`.bnav`:** `display: flex; gap: 8px; align-items: center; justify-content: center; flex-wrap: wrap; margin-bottom: 14px;`. `.info` 700 tabular com 150 px. `.ibtn[disabled]` com opacidade .35.
   - **`.legend`:** flex centrado; `.sw` com 12×12, raio 3 e fundo `--new`.
   - **`.bp.inner`:** `display: grid; place-content: center; text-align: center; gap: 10px; color: var(--text-2);`; o número da percentagem 48 px/900 itálico, cor `--text`.
   - **`.bp.inner`** é a contracapa: fundo `radial-gradient(120% 90% at 30% 20%, #3a0b08, #140708)` com o mesmo ruído.

**Não tocar:** `buildBinder`, `normPage`, `perView`, `goPage`, o *swipe*, o teclado, `markPlaced`, `openHistory` (lógica) e `isNew`.

**Aceitação:**
- Computador: a página 1 aparece à direita, com a contracapa à esquerda; depois pares 2–3, 4–5...; argolas na lombada; bolsos de plástico com brilho; as cartas que tenho aparecem como "cartas" na cor da série; as que faltam como marcador discreto com o número.
- Telemóvel: uma página, com as argolas à esquerda.
- Por pôr: contorno ciano e a etiqueta NOVA. As séries especiais começam em página nova (sem alteração).
- Modo amigo: só leitura (os cliques não fazem nada), com as etiquetas de comparação.

**Testar:** R11, R12, R14, R17 e R19.

**Commit:** "Binder visual: album spread, rings, plastic pockets and card faces".

---

### Fase 12 — Virar de página em 3D (A1)

**Objetivo:** mudar de página com uma folha a virar em 3D; os saltos longos usam *crossfade*.

**Toca em:**
- `js/binder-fx.js` (novo) e `<script src="js/binder-fx.js?v=V">` depois do `app.js`.
- `css/binder.css` (secção `/* animações */`).
- `js/app.js` **[EXCEÇÃO UI]**: `goPage` (orig 1132), mudança de 1 linha.

**Passos:**

1. **`goPage`:**

   `function goPage(p) { const from = bpage; bpage = p; if (window.BinderFX) BinderFX.turn(from, renderBinder); else renderBinder(); lsSet(BPAGE_KEY, String(bpage)); }`

   O `lsSet` usa o `bpage` já normalizado pelo `renderBinder`, como hoje.

2. **`js/binder-fx.js`:**

```js
// Efeitos visuais da caderneta. Não altera dados: só anima o que renderBinder() desenhou.
window.BinderFX = (() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const EASE_TURN = "cubic-bezier(.45,.05,.2,1)";
  let cur = [];                                   // animações em curso
  const finishAll = () => { cur.forEach(a => { try { a.finish(); } catch (e) {} }); cur = []; };
  const pagesEls = () => [...document.querySelectorAll("#binder .binder > .bp")];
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
    // seguinte: a folha é a página direita antiga e vira para a esquerda; por baixo, à esquerda, mantém-se a esquerda antiga
    const [slotUnder, slotLeaf] = dir > 0 ? [now[0], now[1]] : [now[1], now[0]];
    const under = dir > 0 ? oldEls[0] : oldEls[1];
    const front = dir > 0 ? oldEls[1] : oldEls[0];
    const back = (dir > 0 ? now[0] : now[1]).cloneNode(true);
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
    const r = rectIn(now, stage);
    if (dir > 0) {      // a página antiga vira para a esquerda e revela a nova
      place(old, r); old.classList.add("fx-face"); old.style.transformOrigin = "left center"; stage.append(old);
      const a = old.animate([{ transform: "rotateY(0deg)", opacity: 1 }, { transform: "rotateY(-100deg)", opacity: 1, offset: .75 }, { transform: "rotateY(-115deg)", opacity: 0 }], { duration: 480, easing: EASE_TURN });
      cur.push(a); a.onfinish = a.oncancel = () => old.remove();
    } else {            // a nova entra a rodar por cima da antiga
      place(old, r); old.classList.add("fx-under"); stage.append(old);
      const nw = now.cloneNode(true); place(nw, r); nw.classList.add("fx-face"); nw.style.transformOrigin = "left center"; stage.append(nw);
      const a = nw.animate([{ transform: "rotateY(-115deg)", opacity: 0 }, { transform: "rotateY(-100deg)", opacity: 1, offset: .25 }, { transform: "rotateY(0deg)", opacity: 1 }], { duration: 480, easing: EASE_TURN });
      cur.push(a); a.onfinish = a.oncancel = () => { nw.remove(); old.remove(); };
    }
  }
  return { turn };
})();
```

   **Nota técnica:** WAAPI com propriedades personalizadas (`--sh`) só interpola se a propriedade estiver registada. Registar no topo do ficheiro:

   `if (window.CSS && CSS.registerProperty) try { CSS.registerProperty({ name: "--sh", syntax: "<number>", inherits: false, initialValue: "0" }); } catch (e) {}`

   Sem suporte, a sombra fica fixa (alternativa aceitável).

3. **CSS das animações:**

```css
.fx-leaf { z-index: 6; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; pointer-events: none; will-change: transform; }
.fx-face { position: absolute !important; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; pointer-events: none; z-index: 6; }
.fx-back { transform: rotateY(180deg); }
.fx-face::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(90deg, rgba(0,0,0,.55), rgba(0,0,0,0) 70%); opacity: var(--sh, 0); pointer-events: none; }
.fx-under { z-index: 5; pointer-events: none; }
```

   - Durante a animação, o `.fx-leaf` não pode ter antepassados com `overflow: hidden` (confirmar `.album-stage`, `.binder` e `#binder`).
   - Cliques e *swipe* durante uma viragem: `finishAll()` termina a anterior de imediato e começa a nova. As setas premidas sem parar não acumulam animações.

**Não tocar:** `renderBinder` (a lógica), `normPage` e `buildBinder`.

**Aceitação:**
- Computador: "Seguinte" faz a página direita virar sobre a lombada e mostrar a nova página esquerda no verso; "Anterior" faz o inverso; sem cintilação.
- Telemóvel: a página vira para a esquerda (seguinte) ou entra da esquerda (anterior).
- "Ir para…" para longe e as setas premidas sem parar fazem *crossfade* ou terminam a animação, sem empilhar.
- Com `reduced-motion`: *fade* de 120 ms.
- 60 fps durante a viragem (Performance, CPU 4×).

**Testar:** R11 (com atenção ao *swipe*, às setas e ao "Ir para…") e R18. O iPhone real fica para depois do merge (S5).

**Commit:** "Add 3D page turn animation to the binder".

---

### Fase 13 — Capa, carta a entrar no bolso, destaque e "Já as pus" (A2, A3, A5, A6)

**Toca em:**
- `js/binder-fx.js` (as funções `enter`, `qty` e `placed`).
- `css/binder.css`.
- `js/app.js` **[EXCEÇÃO UI]**: 1 linha em cada uma destas funções: `applyView`, `changeQty` e `markPlaced`.

**Passos:**

1. **Hooks em `app.js`:**
   - `applyView` (orig 1127): depois de `if (view === "binder") renderBinder();` → `if (view === "binder" && window.BinderFX) BinderFX.enter();`.
   - `changeQty` (orig 914): `const apply = () => { have.set(n, next); save(); render(); if (window.BinderFX) BinderFX.qty(n, cur, next); };`.
   - `markPlaced` (orig 1049): dentro do *callback*, depois de `renderBinder();` → `if (window.BinderFX) BinderFX.placed(ids);`.

2. **A2, capa a abrir: `enter()`.**
   - Só se: não houver `viewing`, não houver `RM.matches` e `sessionStorage["turbo-attax-f1-2026-cover"]` não estiver definido. Nesse caso, defini-lo.
   - Criar `<div class="album-cover" role="button" aria-label="Abrir caderneta"><div class="ac-in"><img src="assets/logo.webp?v=V" alt=""><b>Turbo Attax · F1 2026</b><span>A minha caderneta</span></div></div>` e acrescentá-lo a `.binder` com `position: absolute; inset: -6px; z-index: 8; transform-origin: left center; border-radius: 22px;`.
   - **Couro:** `background: radial-gradient(120% 90% at 30% 20%, #4a0d09, #1a0807 70%)` com a mesma textura de ruído do passo 4 da Fase 11 (opacidade .08).
   - **Costura:** `box-shadow: inset 0 0 0 10px rgba(0,0,0,.25), inset 0 0 0 11px rgba(255,255,255,.08)`.
   - **Texto gravado:** `.ac-in b` 28 px/900 itálico maiúsculas, `color: rgba(255,255,255,.75); text-shadow: 0 -1px 0 rgba(0,0,0,.6), 0 1px 0 rgba(255,255,255,.12)`.
   - **Animação:** `cover.animate([{ transform: "rotateY(0)", opacity: 1 }, { transform: "rotateY(-120deg)", opacity: 1, offset: .7 }, { transform: "rotateY(-160deg)", opacity: 0 }], { duration: 900, delay: 250, easing: "cubic-bezier(.6,.05,.25,1)" })`. No fim, `remove()`.
   - Ao mesmo tempo, os bolsos visíveis: `opacity 0→1`, `translateY(6px)→0`, 260 ms, `delay: 450 + linha*40` (linha = `Math.floor(índice/3)`).
   - Clique, toque ou Escape na capa: `finish()`.
   - **Alternativa:** sem capa, e entrada com `fade(200)`.

3. **A3, carta no bolso: `qty(n, from, to)`.**
   - Sair se houver `viewing` ou `RM.matches`.
   - **Vista caderneta:** `const pk = document.querySelector(\`#binder .pk[data-n="${CSS.escape(n)}"]\`)`. Se não existir (outra página), saltar para o passo de celebração.
     - `from === 0 && to > 0`: animar `pk.querySelector(".tcard")` com `[{ transform: "translateY(-60%) rotate(-4deg) scale(1.04)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: "translateY(3%) rotate(0) scale(1)", offset: .8 }, { transform: "none", opacity: 1 }]`, 460 ms, `cubic-bezier(.2,.8,.2,1)`. A carta fica recortada pelo `overflow: hidden` do bolso e parece entrar pela aba.
       Em seguida, brilho no plástico: um elemento temporário `.pk-gleam` (`position: absolute; inset: 0; z-index: 4; background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,.35) 50%, transparent 65%)`) com `translateX(-120%)→translateX(120%)`, 420 ms, `delay` 300. Depois, remover.
     - `from > 0 && to === 0`: criar um fantasma `div` com `tcardHtml(BYID[compact(n)], 0)` dentro do `pk` (o `.tcard` é absoluto), animar `[{ transform: "none", opacity: 1 }, { transform: "translateY(-65%) rotate(3deg)", opacity: 0 }]`, 260 ms, `cubic-bezier(.4,0,1,1)`, e removê-lo.
     - `to > from > 0` ou `0 < to < from`: `.pq` com `[{ transform: "scale(1.6)" }, { transform: "scale(1)" }]`, 300 ms, `cubic-bezier(.34,1.56,.64,1)`.
   - **Vista lista:** `#main .c[data-n="…"]` com `[{ transform: "scale(.96)" }, { transform: "scale(1.03)", offset: .6 }, { transform: "none" }]`, 260 ms.
   - Depois, se `from === 0 && to > 0`, chamar `checkComplete([n])` (vazio até à Fase 14: `function checkComplete() {}`).

4. **A5, destaque das cartas por pôr** (CSS, substitui o estático da Fase 11):

```css
.pk.new { box-shadow: none; }
.pk.new::before { content: ""; position: absolute; inset: -50%; z-index: 0; background: conic-gradient(from 0deg, transparent 0 62%, #7ff0ff 78%, #00d4ff 88%, transparent 100%); animation: pkRing 2.4s linear infinite; }
.pk.new .tcard { inset: 3px; z-index: 1; }
@keyframes pkRing { to { transform: rotate(360deg); } }
body:not(.bv) .pk.new::before { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .pk.new::before { animation: none; background: none; } .pk.new { box-shadow: 0 0 0 2px var(--new); } }
```

   Os 3 px de margem entre o bolso (fundo) e o `.tcard` mostram o anel a rodar como uma borda viva.

5. **A6, "Já as pus": `placed(ids)`.** Para cada `.pk[data-n]` visível com o `n` em `ids`, por ordem do DOM: animar o `.tcard` com `[{ transform: "translateY(-6px) scale(1.03)", filter: "brightness(1.25)" }, { transform: "none", filter: "none" }]`, 380 ms, `cubic-bezier(.34,1.56,.64,1)`, `delay: i*45`. O `filter` aqui é de uma só passagem e em ≤18 elementos: aceitável. Com `reduced-motion`, nada.

**Aceitação:**
- Primeira vez que se abre a Caderneta na sessão: a capa abre. Depois, não volta a abrir.
- Marcar um bolso: a carta desce para dentro do plástico. Desmarcar: sai para cima.
- +1 numa repetida: o *badge* pulsa.
- As cartas NOVA têm uma borda ciano a rodar.
- "Já as pus" (depois da confirmação): as cartas dão um pequeno salto em sequência e ficam normais.
- Nada acontece em modo amigo.

**Testar:** R2, R11, R12 e R14 + `reduced-motion`.

**Commit:** "Binder cover opening, pocket insert animation and pending highlight".

---

### Fase 14 — Holográfico, giroscópio opcional e celebrações (A4, A7)

**Toca em:**
- `js/binder-fx.js` (`holo`, `gyro`, `confetti`, `checkComplete`).
- `css/binder.css`.
- HTML: menu "Mais" (uma opção nova).
- `js/app.js` **[EXCEÇÃO UI]**: 1 linha em `addCard` e 1 linha no "Adicionar tudo" de `openBulk`.

**Passos:**

1. **Holográfico com o rato** (só `matchMedia("(hover: hover) and (pointer: fine)")`):
   - Um *listener* `pointermove` em `#binder` (delegado).
   - Se o alvo estiver dentro de `.pk.have .tcard.foil`, num `rAF`: `x = (e.clientX - r.left) / r.width`, `y = …`, e no `.tcard`: `--mx: ${x*100}%`, `--my: ${y*100}%`, `--rx: ${(0.5 - y)*12}deg`, `--ry: ${(x - 0.5)*12}deg`.
   - O `getBoundingClientRect` é lido **só** quando muda o cartão alvo. Guardar o `r` em cache.
   - `pointerleave` ou mudança de cartão: limpar as variáveis do anterior (`style.removeProperty`).
   - CSS:
     - `.tcard.foil { transform: perspective(500px) rotateX(var(--rx, 0)) rotateY(var(--ry, 0)); transition: transform var(--dur-2) var(--ease-out); }`
     - Brilho: `.tcard.foil::after { content: ""; position: absolute; inset: 0; background: radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,.35), transparent 45%); mix-blend-mode: soft-light; pointer-events: none; z-index: 2; }`
   - **Faixa de brilho inativa** (sem rato, só composição): `.tcard.foil .tc-foil::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: 0; background: linear-gradient(100deg, transparent, rgba(255,255,255,.28), transparent); transform: translateX(-150%); animation: sheen 7s ease-in-out infinite; animation-delay: calc(var(--i, 0) * 0.6s); }` e `@keyframes sheen { 0%, 70% { transform: translateX(-150%) } 85%, 100% { transform: translateX(350%) } }`.
     - Em `tcardHtml`, `--i` é passado com o índice da carta na página (`pocketHtml` passa `i % 9`). **[EXCEÇÃO UI]**: acrescentar o parâmetro opcional `i` a `tcardHtml` e `pocketHtml` e o `style="--i:…"`.
     - `body:not(.bv) .tc-foil::after { animation-play-state: paused; }`; com `reduced-motion`, `animation: none`.

2. **Giroscópio (opcional, desligado por omissão):**
   - Menu "Mais": `<label class="mi chk"><input type="checkbox" id="gyro"><span>Brilho com o movimento do telemóvel</span></label>`, mostrado **só** se `"DeviceOrientationEvent" in window` e `!matchMedia("(hover: hover)").matches`.
   - Ao ligar (no próprio clique, que é o gesto do utilizador): se `typeof DeviceOrientationEvent.requestPermission === "function"` → `await DeviceOrientationEvent.requestPermission()`. Se não for `"granted"`, desmarcar e mostrar `toast("Sem acesso ao movimento")`.
   - Guardar `turbo-attax-f1-2026-gyro = "1"`.
   - Com a opção ligada, ao abrir a página (iOS volta a pedir autorização): no primeiro toque dentro de `#binder`, pedir de novo, uma só vez.
   - *Listener* `deviceorientation` só enquanto `view === "binder"` e `!document.hidden`; desligar no `visibilitychange` e quando se muda de vista (via `enter()` e `applyView`).
   - Num `rAF`: `gx = clamp(gamma, -25, 25) / 25` e `gy = clamp(beta - 45, -25, 25) / 25`; definir no `#binder`: `--mx: ${50 + gx*40}%`, `--my: ${50 + gy*40}%`. As cartas herdam (não há inclinação 3D no telemóvel).
   - **Nota:** só funciona em HTTPS. No servidor local por HTTP não dá para testar; testa-se depois do merge. Como está desligado por omissão, o risco é baixo.

3. **Confettis: `confetti({ x, y, colors, count, spread = 70, power = 900 })`:**
   - Um `<canvas class="fx-confetti">` fixo (`inset: 0; pointer-events: none; z-index: var(--z-fx)`), `dpr = Math.min(2, devicePixelRatio)`.
   - Partículas: retângulos de 6×10 px; velocidade inicial na direção −90° ± `spread/2` com `power·rand(.5,1)` px/s; gravidade 1400 px/s²; atrito .985 por frame; rotação ±8 rad/s; vida 1400 ms; desvanecer nos últimos 400 ms.
   - Parar o `rAF` e **remover o canvas** quando não restar nenhuma partícula.
   - `count`: página 70 (telemóvel 40); série 120 (70); 100 % do set 200 (110), com 3 rajadas espaçadas de 250 ms.
   - Cores: `["#e10600", "#ffffff", "#f5c518", "#00d4ff", corDaSérie]`.
   - Com `reduced-motion`: não lançar confettis.

4. **`checkComplete(ids)`:**
   - Para cada `n` (em `ids`) que agora tenho:
     - **Página:** `const pi = BPAGES.findIndex(pg => pg.cards.some(c => c.n === n))`; completa se `BPAGES[pi].cards.every(c => have.has(c.n))`.
     - **Série:** `CARDS.filter(c => c.sub === BYID[compact(n)].sub).every(c => have.has(c.n))`.
     - **Total:** `CARDS.filter(c => !isExtra(c)).every(c => have.has(c.n))`.
   - Celebrar **só o maior** (100 % > série > página), uma vez por chamada:
     - **Página** (visível na caderneta): no `.bp` dessa página, o ícone de troféu do `.bph` faz `scale(.6)→1.15→1` em 500 ms (spring) e há uma faixa dourada a varrer a página: `.bp::after` temporário com `linear-gradient(105deg, transparent 40%, rgba(245,197,24,.35) 50%, transparent 60%)` e `translateX(-100%→100%)` em 900 ms. Confettis a partir do centro da página.
     - **Série:** confettis do centro do ecrã e `toast("Série completa · " + cleanSub(sub), "trophy")`.
     - **100 %:** confettis em 3 rajadas e uma janela `alertBox("Caderneta completa!", "Tens as 383 cartas do set base e das latas.")`.
   - Chamadores:
     - `qty()` (Fase 13).
     - `addCard` (orig 702): depois de `render();` → `if (window.BinderFX) BinderFX.checkComplete([n]);`.
     - "Adicionar tudo" do `openBulk` (orig 746–747): depois de `render();` → `if (window.BinderFX) BinderFX.checkComplete(cur.list.map(x => x.card.n));`.
     - "Marcar todas" (`.mini`) **não** celebra (é uma ação em massa, evita ruído).

**Aceitação:**
- No computador, passar o rato sobre uma carta especial que tenho: inclina e o brilho segue o rato.
- No telemóvel, sem a opção, há uma faixa de brilho de vez em quando; com a opção, o brilho segue a inclinação (testar depois do merge).
- Completar uma página: troféu e confettis. Completar uma série: toast e confettis.
- O canvas desaparece do DOM depois da animação.
- Sem quebras de fps a passar o rato por 18 cartas.

**Testar:** R2, R7, R8, R11 e R18 + Performance (CPU 4×).

**Commit:** "Holographic foil, optional gyro tilt and completion celebrations".

---

### Fase 15 — Opcionais (cada um com o seu commit)

**Aprovados pelo utilizador (2026-12-03): O1, O2 e O6.** Fazer só estes três, por esta ordem. O3, O4, O5 e O7 **não** se fazem; ficam descritos abaixo só como referência para o futuro.

- **O1 Desfazer** (esforço P, risco baixo):
  - `toast(msg, ic, action)` aceita `{ label: "Desfazer", fn }` e mostra um botão no toast; o toast dura 5 s quando tem ação.
  - Em `changeQty.apply` **[EXCEÇÃO UI]**, depois do hook: `toast(next > cur ? \`#${n} adicionada\` : \`#${n} removida\`, next > cur ? "plus" : "minus", { label: "Desfazer", fn: () => { have.set(n, cur); save(); render(); } })`.
  - Só quando a confirmação está **desligada** (com confirmação já há uma janela).
- **O2 Copiar lista** (P, baixo): no menu "Mais", "Copiar faltas" e "Copiar repetidas" → `navigator.clipboard.writeText("Faltam (n): 4, 7, 22, GU 3…")`, a partir de `CARDS`/`have`. Alternativa: `textarea` + `document.execCommand("copy")`. Toast "Copiado".
- **O3 Estatísticas** (M, baixo): janela com a lista de séries (nome, barra, `got/total`, ordenadas por % ascendente), o total de cartas com repetidas e as páginas completas `x/BPAGES.length`. Só leitura.
- **O4 Tema manual** (M, baixo):
  - Chave `turbo-attax-f1-2026-theme`. Script inline no `<head>` (junto ao da intro): `document.documentElement.dataset.theme = localStorage.getItem(K) || "auto"`.
  - CSS: os tokens claros também em `:root[data-theme="light"]`; o `@media (prefers-color-scheme: light)` passa a `:root[data-theme="auto"]`.
  - Seletor no menu "Mais" (Auto/Escuro/Claro com os ícones sun/moon). Atualizar também `<meta name="theme-color">`.
- **O5 Navegação inferior no telemóvel** (M, médio): barra fixa em baixo (<640 px) com Lista, Caderneta, Ler carta (botão central elevado), Amigos e Mais. **Proxies** que chamam `.click()` dos botões existentes (`#vw [data-v]`, `#scan`, `#frd`, `#more`); não duplicar a lógica. Esconder a `.vtabs` de cima no telemóvel. `padding-bottom` no `body` igual à altura da barra mais a `safe-area`.
- **O6 Atalhos de teclado** (P, baixo): `/` abre a pesquisa; `L` e `C` mudam de vista (fora de inputs e sem janela aberta).
- **O7 Carro na pista da intro** (P, baixo): `<circle r="10" fill="#e10600"><animateMotion dur="8s" repeatCount="indefinite"><mpath href="#trk"/></animateMotion></circle>`, mais um rasto (`<use>` com `stroke-dasharray` animado), começando no `land()`.

---

### Fase 16 — Polimento, desempenho, acessibilidade e preparação do merge

**Passos:**

1. **Limpeza do CSS:** os aliases `--panel`, `--panel2`, `--muted` e `--card` são substituídos pelos tokens novos (`grep -n "var(--panel\|var(--muted\|var(--card" css/`). Apagar os aliases. Não pode restar nenhuma regra antiga sem dono (rever o `css/app.css` por secções).

2. **Acessibilidade:**
   - Lighthouse (Acessibilidade) ≥ 95 na app, a 390 px e a 1200 px.
   - Contraste AA no tema claro e no escuro (`--text-3` só em texto ≥ 12 px não essencial).
   - Todos os botões só com ícone têm `aria-label`.

3. **Desempenho:**
   - Intro, viragem e confettis com CPU 4× mais lenta: sem tarefas longas >50 ms durante as animações.
   - Garantir que não fica `will-change` permanente (`grep -n "will-change" css/`: só em elementos temporários).

4. **Teste offline:** DevTools → Offline → recarregar (com a cache HTTP de uma visita anterior). Testar também por `file://`.

5. **Versão:** atualizar o `?v=` de todos os ficheiros.

6. **Relatório final** ao utilizador: o que mudou, capturas antes/depois, o que não foi testado (iPhone real, giroscópio, trocas com 2 contas) e o pedido de aprovação para o merge.

**Commit:** "Polish, accessibility and performance pass".

---

### Merge e regresso (só depois de aprovação explícita)

**Merge:**
1. `git switch main && git pull --ff-only`
2. `git merge --no-ff redesign -m "Merge redesign"`
3. **Pedir confirmação** e depois `git push origin main`. O GitHub Pages publica em ~1 minuto e o cache das versões antigas expira em ~10 minutos.
4. Testar no iPhone pelo atalho de sempre (primeiro teste em iOS real, S5):
   - a intro aparece, sem a app a piscar antes; Saltar e Entrar funcionam; a barra do Safari não tapa o botão;
   - a coleção, as datas e a sessão continuam lá (R18 no iPhone: ver as contagens);
   - caderneta: virar página, capa, carta no bolso, sem cintilação no 3D;
   - Ler carta com a câmara (OCR real);
   - giroscópio (é aqui que se testa, por ser HTTPS).
   Se alguma coisa falhar no iPhone, corrigir num branch novo (`fix-ios`) a partir da `main` e fazer merge com aprovação. Reverter tudo (abaixo) só se a app ficar inutilizável.

**Se algo correr mal (sem perder dados):**
- **Opção rápida e segura:** `git revert -m 1 <hash-do-merge>` e `git push origin main`. A `main` volta ao estado anterior e o histórico fica intacto. As chaves de localStorage novas (`-intro`, `-gyro`, `-theme`) são ignoradas pela versão antiga; as antigas não mudaram, por isso a coleção, as datas e a sessão continuam intactas.
- **Ponto de referência:** a tag `pre-redesign` (local) marca o estado exato de antes. `git diff pre-redesign main` mostra tudo o que mudou.
- **Nunca** `git push --force` nem `git reset --hard` na `main` sem autorização explícita.

---

## 8. Checklist de regressões (correr no fim de cada fase)

> Sem sessão, salvo indicação. Indicar no relatório da fase quais foram corridos e quais não.

- **R1 Offline:** DevTools → Network: Offline → recarregar (depois de uma visita com rede). A lista aparece e as contagens estão certas; o chip mostra "Só neste dispositivo" ou erro, sem bloquear nada.
- **R2 Marcar:**
  - Clicar numa carta → confirmação → adicionada; +/− alteram a quantidade; remover.
  - Desligar "Confirmar ao adicionar ou remover" → sem janela; recarregar → a opção mantém-se.
- **R3 Filtros e pesquisa:**
  - Todas, Tenho, Faltam e Repetidas; "Set base" e "Exclusivas e extras".
  - Pesquisar `norris`, `gu 1`, `perez` (sem acento encontra "Pérez") e `hero`.
  - O ponto de "filtro ativo" aparece.
- **R4 Séries:** "Marcar todas" e "Limpar" numa série pequena (por exemplo Black Gold), com confirmação; depois repor.
- **R5 Progresso:** a barra principal conta 383 e a extra conta 40; diferentes, faltam e repetidas batem certo com a lista.
- **R6 Miniaturas:** carregam de `img/`; clicar amplia.
- **R7 Adicionar por números:** `4x2 GU 1 MR-NOR xyz` → 3 reconhecidas e "xyz" não reconhecida → "Adicionar tudo" → quantidades atualizadas → repor.
- **R8 Ler carta:**
  - A janela abre com os botões Fotografar e Galeria.
  - A pesquisa manual `norris hero` mostra candidatas; "Adicionar" funciona; repor.
  - (OCR real: utilizador, no telemóvel.)
- **R9 Probabilidades:** mudar o número de packs recalcula; os botões de packs funcionam.
- **R10 Exportar e importar:**
  - Exportar descarrega `turbo-attax-f1-2026-colecao.json` com `{"v":2,"qty":{…}}`.
  - Importar esse ficheiro pede confirmação e fica igual; importar um ficheiro inválido mostra erro.
- **R11 Caderneta:**
  - A 1200 px, a página 1 fica sozinha à direita e seguem-se os pares 2–3, 4–5.
  - A 390 px, uma página de cada vez.
  - Anterior/Seguinte, as setas do teclado, o *swipe* (emulação de toque) e "Ir para…" funcionam.
  - A página mantém-se depois de recarregar.
  - Guardians of the Grid começa numa página nova.
- **R12 Por pôr e histórico:**
  - Adicionar uma carta → fica NOVA (com destaque) e o contador sobe.
  - "Já as pus" → confirmação → normal.
  - O Histórico tem os 3 separadores e as datas.
- **R13 Sessão (com sessão):**
  - O chip passa por "A sincronizar" e "Sincronizado".
  - Uma alteração noutro separador aparece ao voltar a este.
  - Terminar sessão pede confirmação (janela própria).
- **R14 Amigos (com sessão):**
  - A janela Amigos abre, com os separadores.
  - "Ver coleção": banner, só leitura (os cliques não mudam nada, os botões de edição estão escondidos).
  - Comparar e as etiquetas funcionam; "Repetidas dele que me faltam" → selecionar → "Pedir" mostra a confirmação (**cancelar**).
  - Voltar à minha coleção.
- **R15 Pedidos (2 contas, o utilizador):** a notificação aparece; a página do pedido tem Recusar e Aceitar; aceitar passa 1 cópia de cada.
- **R16 Voltar ao topo:** aparece depois de 500 px de *scroll* e sobe de forma suave.
- **R17 Tema claro:** emular `prefers-color-scheme: light` → tudo legível (lista, janelas, caderneta).
- **R18 Consola e dados:**
  - Sem erros na consola.
  - `Object.keys(localStorage).filter(k => k.startsWith("turbo-attax")).sort()` contém as mesmas chaves de antes, mais as novas permitidas (§2.4).
  - `JSON.parse(localStorage["turbo-attax-f1-2026-v1"])` continua um mapa `n → qty`.
- **R19 Teclado e foco:** Tab percorre os controlos com foco visível; Escape fecha a janela de cima e os painéis; Enter ou Espaço numa carta marca-a.
- **R20 Movimento reduzido:** emular `prefers-reduced-motion: reduce` → intro estática, viragem com *fade*, sem confettis nem anéis a rodar.

---

## 9. Riscos e mitigação

| Risco | Onde | Mitigação |
|---|---|---|
| A intro bloqueia a app (erro de JS, sem rede) | Fases 3–5 | *Failsafe* de 3 s no `<head>`; Saltar visível desde o início; Escape; `try/catch` no script inline; a app arranca por baixo, sempre |
| A app pisca antes da intro | Fase 3 | Decisão no `<head>` antes do primeiro desenho, `#intro` é o primeiro filho do `body` e o fundo está em CSS inline |
| `transform` no `#app` parte o `sticky`/`fixed` | Fase 5 | Só `opacity` no `#app`; `transform` só no `.hero` |
| iOS Safari: o 3D pisca ou fica achatado | Fases 12–13 | `-webkit-backface-visibility`, `-webkit-transform-style: preserve-3d`, sem `overflow: hidden` nos antepassados, `perspective` no `.album-stage`; alternativa *crossfade* |
| iOS: altura do ecrã e barras do Safari | Fases 3, 9 | `100dvh` com alternativa `100vh`; `env(safe-area-inset-*)`; `viewport-fit=cover` |
| O atalho do iPhone perde dados | Global | **Não** adicionar `apple-mobile-web-app-capable` nem `manifest`; mesmo nome de ficheiro e mesmo URL; chaves de localStorage congeladas |
| HTML novo com CSS/JS antigo da cache | Desde a Fase 1 | `?v=` em todos os ficheiros, atualizado em cada commit |
| Desempenho no telemóvel | Fases 4, 12–14 | Menos elementos no telemóvel; sem `blur` animado; `will-change` temporário; pausa com `visibilitychange`; canvas removido; só a carta debaixo do rato repinta |
| OCR e câmara deixam de funcionar | Fase 9 | Manter `label > input[type=file][capture=environment][hidden]` e os IDs `sh1/sh2`; não mexer em `ocrImage`/`candidates`; o utilizador testa no iPhone |
| Sincronização afetada | Todas | Funções de dados e sincronização congeladas; os hooks só acontecem depois de `have.set`/`render`; R13 em cada fase com sessão; testes com sessão real anotam e repõem as alterações |
| Janelas sobrepostas e Escape | Fases 9–10 | `topModal()`; `.closing` excluída; o teclado da caderneta usa `topModal()` (orig 1154) |
| Giroscópio sem HTTPS no teste local | Fase 14 | Desligado por omissão; testar depois do merge; sem a opção, nada muda |
| `file://` | Fase 1 | Scripts clássicos (sem `module`), sem `fetch`; a sincronização falha sem bloquear, como hoje |

---

## 10. Fora do âmbito e ideias futuras

- Virar a página a arrastar com o dedo (*page curl* interativo). Risco alto no iOS: só depois de as animações A1–A7 estarem estáveis.
- PWA com service worker para a página abrir sem rede. Exige cuidado com caches antigas e com o modo *standalone* (que mudaria o armazenamento no iPhone).
- Notificações de pedidos em tempo real (Supabase Realtime) em vez de só ao sincronizar.
- Imagens por carta (fotos do utilizador em `assets/cards/<n>.jpg`). O `tcardHtml` pode receber uma imagem opcional mais tarde.
- Sons (virar página, confettis), com a opção desligada por omissão.
- Gráficos de evolução da coleção ao longo do tempo (com base em `stamps`).
- Opcionais não aprovados nesta ronda: O3 (estatísticas), O4 (tema manual), O5 (navegação inferior no telemóvel) e O7 (carro na pista da intro). Estão descritos na Fase 15.

---

## 11. Decisões do utilizador e perguntas em aberto

**Respondidas (2026-12-03):**
1. Intro: ~~sempre que se abre o site~~ → **revisto:** intro completa na primeira abertura de cada sessão, depois só o título; "Desligada" no menu (`PLAN_LANDING.md` L8).
2. Título: "Turbo Attax · F1 2026", com "A minha coleção" por baixo (S1).
3. iPhone: não é prioritário; testa-se depois do merge (S5).
4. Fotos: nada da loja da Topps. As cartas da intro são cópias WebP das imagens de `img/`; o fundo do título é a ilustração SVG de Silverstone, com `INTRO_PHOTO` para uma foto própria (`PLAN_LANDING.md`).

5. Opcionais: **O1 (desfazer), O2 (copiar listas) e O6 (atalhos de teclado)**. O3, O4, O5 e O7 ficam de fora (§10).

Não há perguntas em aberto.

**Landing:** feita segundo o `PLAN_LANDING.md` (fases L0–L10, registo de execução no §8 desse ficheiro). Próximo passo: Fase 6 deste plano.
