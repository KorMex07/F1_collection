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
const S = "JSON.stringify({intro:!!document.getElementById('intro'),inert:document.getElementById('app').inert,on:document.documentElement.classList.contains('intro-on'),static:document.documentElement.classList.contains('intro-static'),enter:document.getElementById('ixEnter')&&getComputedStyle(document.getElementById('ixEnter')).opacity,focus:document.activeElement&&document.activeElement.id})";
async function run(name, opts, fn) {
  const b = await openChrome({ width: 390, height: 844, dpr: 1, ...opts });
  try { await b.cmd("Page.navigate", { url: URL0 + (opts.q || "?intro=1") }); await sleep(opts.wait ?? 600); await fn(b, async () => JSON.parse(await b.evalJs(S))); }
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
  await b.evalJs("document.getElementById('ixSkip').click()"); await sleep(1300);
  const s = await st(); check("Saltar leva à app (sem #intro, app ativa)", !s.intro && !s.inert && !s.on, JSON.stringify(s));
});
await run("entrar", { q: "?introT=5" }, async (b, st) => {
  await b.evalJs("document.getElementById('ixEnter').click()"); await sleep(1300);
  const s = await st(); check("Entrar leva à app", !s.intro && !s.inert && !s.on, JSON.stringify(s));
});
await run("escape", { wait: 400 }, async (b, st) => {
  await b.cmd("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(1300);
  const s = await st(); check("Escape leva à app", !s.intro && !s.inert, JSON.stringify(s));
});
await run("sem-intro", { q: "?intro=0", wait: 800 }, async (b, st) => { const s = await st(); check("?intro=0 mostra a app, sem intro", !s.intro && !s.inert, JSON.stringify(s)); });
console.log(fails ? `\nFALHOU (${fails})` : "\nOK"); process.exit(fails ? 1 : 0);
