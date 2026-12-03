// Verifica os caminhos da intro: movimento reduzido, tocar para saltar ao título, Saltar, Entrar, Escape.
// Uso: tools/node.sh tools/intro_flow.mjs
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { openChrome } from "./cdp.mjs";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const URL0 = "file:///" + ROOT.replace(/\\/g, "/") + "/checklist_turbo_attax_f1_2026.html";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "OK    " : "FALHA ") + name + (extra ? "  " + extra : "")); if (!ok) fails++; };
// espera (até 5 s) que a intro e a varredura saiam do DOM; o Chrome sem ecrã às vezes pára os frames mais de 1 s ao arrancar a app
async function gone(b) { for (let i = 0; i < 50; i++) { if (await b.evalJs("!document.getElementById('intro') && !document.querySelector('.ix-sweep')")) break; await sleep(100); } await sleep(100); }
const S = "JSON.stringify({intro:!!document.getElementById('intro'),inert:document.getElementById('app').inert,on:document.documentElement.classList.contains('intro-on'),static:document.documentElement.classList.contains('intro-static'),enter:document.getElementById('ixEnter')&&getComputedStyle(document.getElementById('ixEnter')).opacity,focus:document.activeElement&&document.activeElement.id})";
async function run(name, opts, fn) {
  const b = await openChrome({ width: 390, height: 844, dpr: 1, ...opts });
  try { await b.cmd("Page.navigate", { url: URL0 + (opts.q || "?intro=1") });
    for (let i = 0; i < 50; i++) { try { if (await b.evalJs("!!window.Intro")) break; } catch {} await sleep(100); }   // espera que o landing.js arranque (o disco do Windows às vezes demora)
    await sleep(opts.wait ?? 600); await fn(b, async () => JSON.parse(await b.evalJs(S))); }
  finally { await b.close(); }
  if (b.errors.length) { fails++; console.log("FALHA erros em", name, b.errors); }
}
await run("rm", { reducedMotion: true, wait: 800 }, async (b, st) => { const s = await st(); check("movimento reduzido: título logo, 'Entrar' visível e com foco", s.static && s.enter === "1" && s.focus === "ixEnter", JSON.stringify(s)); });
await run("toque", {}, async (b, st) => {
  let s = await st(); check("a meio da animação o 'Entrar' ainda não se vê", s.enter === "0", JSON.stringify(s));
  await b.cmd("Input.dispatchMouseEvent", { type: "mousePressed", x: 200, y: 400, button: "left", clickCount: 1 });
  await b.cmd("Input.dispatchMouseEvent", { type: "mouseReleased", x: 200, y: 400, button: "left", clickCount: 1 });
  await sleep(300); s = await st(); check("tocar salta para o título", s.enter === "1" && s.focus === "ixEnter" && s.intro, JSON.stringify(s));
});
await run("saltar", { wait: 400 }, async (b, st) => {
  await b.evalJs("document.getElementById('ixSkip').click()"); await gone(b);
  const s = await st(); check("Saltar leva à app (sem #intro, app ativa)", !s.intro && !s.inert && !s.on, JSON.stringify(s));
});
await run("entrar", { q: "?introT=5" }, async (b, st) => {
  await b.evalJs("document.getElementById('ixEnter').click()"); await gone(b);
  const s = await st(); check("Entrar leva à app", !s.intro && !s.inert && !s.on, JSON.stringify(s));
});
await run("escape", { wait: 400 }, async (b, st) => {
  await b.cmd("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await gone(b);
  const s = await st(); check("Escape leva à app", !s.intro && !s.inert, JSON.stringify(s));
});
await run("tab", { q: "?introT=5" }, async (b, st) => {
  let s = await st(); check("título: o foco começa no 'Entrar'", s.focus === "ixEnter", JSON.stringify(s));
  await b.cmd("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await b.cmd("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await sleep(100); s = await st(); check("Tab leva ao 'Saltar' (ordem de foco)", s.focus === "ixSkip", JSON.stringify(s));
  const n = await b.evalJs("document.querySelectorAll('#intro button, #intro a[href]:not([hidden])').length");
  check("só 2 controlos focáveis na intro", n === 2, "n=" + n);
  const lab = await b.evalJs("document.getElementById('ixSkip').getAttribute('aria-label') + '|' + document.getElementById('intro').getAttribute('aria-labelledby') + '|' + document.getElementById('ixTitle').textContent");
  check("rótulos de acessibilidade", /Saltar introdução\|ixTitle\|Turbo Attax/.test(lab), lab);
  const vis = await b.evalJs("[...document.querySelectorAll('#intro > :not(.ix-title):not(.ix-skip):not(.ix-credit)')].every(e => e.getAttribute('aria-hidden') === 'true')");
  check("camadas decorativas com aria-hidden", vis === true);
});
await run("clarão", { q: "?introT=0" }, async (b, st) => {
  const r = JSON.parse(await b.evalJs("(() => { const f = document.querySelector('.ix-flash'); let max = 0, peaks = 0, prev = 0, rising = false; for (let t = 0; t <= 5.0001; t += .01) { Intro.seek(t); const o = +getComputedStyle(f).opacity; if (o > max) max = o; if (o > prev + 1e-6) rising = true; else if (o < prev - 1e-6 && rising) { peaks++; rising = false; } prev = o; } return JSON.stringify({ max, peaks }); })()"));
  check("um só clarão de ecrã inteiro, máx. 0,45", r.max <= .4501 && r.peaks === 1, JSON.stringify(r));
});
await run("rm-sem-efeitos", { reducedMotion: true, wait: 800 }, async (b, st) => {
  const r = await b.evalJs("JSON.stringify({ flash: getComputedStyle(document.querySelector('.ix-flash')).opacity, flag: getComputedStyle(document.querySelector('.ix-flag')).display, road: getComputedStyle(document.getElementById('ixRoad')).opacity, lights: getComputedStyle(document.getElementById('ixLights')).opacity })");
  const o = JSON.parse(r); check("movimento reduzido: sem clarão, bandeira, pista nem semáforo", o.flash === "0" && o.flag === "none" && o.road === "0" && o.lights === "0", r);
});
await run("libertar", { wait: 6800 }, async (b, st) => {
  const r = await b.evalJs("JSON.stringify({ w: document.getElementById('ixRoad').width, cards: document.getElementById('ixCards').children.length, enter: getComputedStyle(document.getElementById('ixEnter')).opacity, running: document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().progress < 1 && a.effect.getComputedTiming().endTime !== Infinity).length })");
  const o = JSON.parse(r); check("depois do título: canvas libertado, sem cartas e sem animações a correr", o.w === 0 && o.cards === 0 && o.enter === "1" && o.running === 0, r);
});
await run("sem-intro", { q: "?intro=0", wait: 800 }, async (b, st) => { const s = await st(); check("?intro=0 mostra a app, sem intro", !s.intro && !s.inert, JSON.stringify(s)); });
console.log(fails ? `\nFALHOU (${fails})` : "\nOK"); process.exit(fails ? 1 : 0);
