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
  return { turn, enter, qty, placed };
})();
