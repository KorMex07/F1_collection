// Intro: cena da queda e entrada na app. Nunca deve impedir o uso da app.
window.Intro = (() => {
  const root = document.documentElement, el = document.getElementById("intro");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // Pontos de entrada para fotos do utilizador (vazio = cenas e cartas desenhadas por nós)
  const INTRO_GROUND_PHOTO = "";
  const INTRO_CARD_IMAGES = [];   // ex.: ["assets/intro/c1.jpg", ...]
  let done = false;

  function cleanUrl() {
    if (/[?&]intro=|#app/.test(location.search + location.hash)) history.replaceState(null, "", location.pathname);
  }
  function exit() {
    /* transição suave: Fase 5 */
    if (done) return;
    done = true;
    if (el) el.remove();
    root.classList.remove("intro-on", "intro-static");
    const app = document.getElementById("app");
    if (app) app.inert = false;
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
    root.classList.add("intro-static");   // Fase 4: só quando RM.matches
    document.getElementById("ixEnter").addEventListener("click", () => exit("enter"));
    document.getElementById("ixSkip").addEventListener("click", () => exit("skip"));
    document.addEventListener("keydown", e => { if (!done && e.key === "Escape") exit("skip"); });
    document.getElementById("ixEnter").focus({ preventScroll: true });
  }
  start();
  return { exit, play: () => { location.href = location.pathname + "?intro=1"; } };
})();
