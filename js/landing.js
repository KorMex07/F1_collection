/* Landing: ecrã estático (foto + título + "Entrar"). O HTML/CSS já o mostram quando <html> tem a classe intro-on
   (posta no <head>); aqui só se trata da saída. */
(function () {
  "use strict";
  const root = document.documentElement, el = document.getElementById("intro"), app = document.getElementById("app");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const PREF_K = "turbo-attax-f1-2026-intro";   // "always" (por omissão) ou "never"; lida também pelo <head>
  let done = false;

  function cleanUrl() {   // limpa ?intro= e #app do endereço
    if (/[?&]intro=|#app\b/.test(location.search + location.hash)) history.replaceState(null, "", location.pathname);
  }
  function finish() {
    if (done) return; done = true;
    el.remove();
    root.classList.remove("intro-on");
    if (app) app.inert = false;
    window.scrollTo(0, 0);
    const ttl = document.getElementById("ttl");
    if (ttl) { ttl.setAttribute("tabindex", "-1"); ttl.focus({ preventScroll: true }); }
  }
  function exit() {
    if (done) return;
    document.removeEventListener("keydown", onKey);
    if (RM.matches || !el.animate) { finish(); return; }
    const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
    a.onfinish = a.oncancel = finish;
    setTimeout(finish, 600);   // rede de segurança
  }
  function onKey(e) { if (e.key === "Escape") exit(); }

  if (el && root.classList.contains("intro-on")) {
    window.__introStarted = true;
    cleanUrl();
    if (app) app.inert = true;
    const enter = document.getElementById("ixEnter");
    enter.addEventListener("click", exit);
    document.addEventListener("keydown", onKey);
    enter.focus({ preventScroll: true });
  } else if (el) {
    el.remove();
  }

  window.Intro = {
    exit,
    play: () => { location.href = location.pathname + "?intro=1"; },
    getPref: () => { try { return localStorage.getItem(PREF_K) === "never" ? "never" : "always"; } catch (e) { return "always"; } },
    setPref: v => { try { localStorage.setItem(PREF_K, v === "never" ? "never" : "always"); } catch (e) {} }
  };
})();
