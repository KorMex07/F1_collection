// Capturas e medições da intro. Uso: tools/node.sh tools/shoot.mjs [opções]
//   --t 0.8,1.5   instantes (s) com ?introT      --sizes 390x844x2,1200x800x1   --seed 1
//   --app         captura a app (?intro=0)       --seen   testa a regra "já vi" da sessão
//   --sweep       captura a varredura de saída (clicar em Entrar)
//   --contrast    captura só o fundo do título e imprime o comando de tools/contrast.py
//   --rm          movimento reduzido             --perf   mede os intervalos entre frames
//   --out tools/shots
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openChrome } from "./cdp.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : true); };
const sizes = String(opt("sizes", "390x844x2,1200x800x1")).split(",").map(s => { const [w, h, d] = s.split("x").map(Number); return { w, h, d: d || 1 }; });
const ts = String(opt("t", "0.8,1.5,2.7,4.0,4.8,5.0")).split(",");
const seed = opt("seed", "1"), out = resolve(ROOT, String(opt("out", "tools/shots")));
const URL0 = "file:///" + ROOT.replace(/\\/g, "/") + "/checklist_turbo_attax_f1_2026.html";
mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const png = async (b, name) => { const r = await b.cmd("Page.captureScreenshot", { format: "png" }); writeFileSync(join(out, name), Buffer.from(r.data, "base64")); console.log("  ->", name); };
const go = async (b, url, wait = 600) => {
  await b.cmd("Page.navigate", { url });
  for (let i = 0; i < 50; i++) { try { if (await b.evalJs("!!window.Intro")) break; } catch {} await sleep(100); }   // espera que o landing.js arranque
  await sleep(wait);
};
let bad = 0;

for (const s of sizes) {
  console.log(`\n== ${s.w}x${s.h} @${s.d}x${opt("rm", false) ? " (movimento reduzido)" : ""}`);
  const b = await openChrome({ width: s.w, height: s.h, dpr: s.d, reducedMotion: !!opt("rm", false) });
  try {
    if (opt("app", false)) {
      await go(b, URL0 + "?intro=0", 2500);
      console.log("  scrollWidth/innerWidth:", await b.evalJs("document.documentElement.scrollWidth + '/' + innerWidth"));
      await png(b, `${s.w}-app.png`);
    } else if (opt("contrast", false)) {
      await go(b, URL0 + `?introT=5&introSeed=${seed}`, 400);
      try { await b.evalJs("window.__introReady", true); } catch (e) {}
      const r = JSON.parse(await b.evalJs(`JSON.stringify(["#intro .ix-kicker","#intro h1 span:nth-child(1)","#intro h1 span:nth-child(2)","#intro .ix-sub"].map(q => { const r = document.querySelector(q).getBoundingClientRect(), s = getComputedStyle(document.querySelector(q)); const t = document.createRange(); t.selectNodeContents(document.querySelector(q)); const b = t.getBoundingClientRect(); return [b.x, b.y, b.width, b.height, s.color]; }))`));
      await b.evalJs("document.querySelector('.ix-title').style.visibility = 'hidden'");
      await sleep(150); await png(b, `${s.w}-bg.png`);
      const hex = c => "#" + c.match(/\d+/g).slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join("");
      console.log("  python3 -I tools/contrast.py tools/shots/" + s.w + "-bg.png " + s.d + " " + r.map(x => `${x[0].toFixed(0)},${x[1].toFixed(0)},${x[2].toFixed(0)},${x[3].toFixed(0)},${hex(x[4])}`).join(" "));
    } else if (opt("sweep", false)) {
      await go(b, URL0 + `?introT=5&introSeed=${seed}`, 400);
      try { await b.evalJs("window.__introReady", true); } catch (e) {}
      await b.evalJs("document.getElementById('ixEnter').click()");
      let prev = 0;
      for (const ms of [150, 450, 900]) { await sleep(ms - prev); prev = ms; await png(b, `${s.w}-sweep-${ms}.png`); }
      await sleep(1000);
      console.log("  depois da varredura:", await b.evalJs("JSON.stringify({intro: !!document.getElementById('intro'), sweep: !!document.querySelector('.ix-sweep'), inert: document.getElementById('app').inert, on: document.documentElement.classList.contains('intro-on')})"));
    } else if (opt("seen", false)) {
      await go(b, URL0 + `?introSeed=${seed}`, 400);
      await go(b, URL0, 600);
      await png(b, `${s.w}-seen.png`);
    } else if (opt("perf", false)) {
      for (const cpu of [0, 4]) {
        await b.cmd("Emulation.setCPUThrottlingRate", { rate: cpu || 1 });
        await go(b, URL0 + `?intro=1&introPerf=1&introSeed=${seed}`, 6200);
        const f = await b.evalJs("JSON.stringify(window.__introFrames || [])");
        const a = JSON.parse(f).sort((x, y) => x - y);
        const q = p => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1) : "n/d";
        console.log(`  CPU ${cpu || 1}x: ${a.length} frames, p50 ${q(.5)} ms, p95 ${q(.95)} ms, máx ${q(1)} ms`);
        const cs = JSON.parse(await b.evalJs("JSON.stringify(window.__introCost || [])")).sort((x, y) => x - y);
        const qc = p => cs.length ? cs[Math.min(cs.length - 1, Math.floor(cs.length * p))].toFixed(2) : "n/d";
        console.log(`          custo de render(t) por frame: p50 ${qc(.5)} ms, p95 ${qc(.95)} ms, máx ${qc(1)} ms (o que importa; o Chrome sem ecrã não tem vsync e os intervalos acima não são fiáveis)`);
      }
    } else {
      for (const t of ts) {
        await go(b, URL0 + `?introT=${t}&introSeed=${seed}`, 300);
        try { await b.evalJs("window.__introReady", true); } catch (e) { console.log("  (sem __introReady)"); }
        await sleep(150);
        await png(b, `${s.w}-t${t}.png`);
      }
    }
  } finally { await b.close(); }
  if (b.errors.length) { bad++; console.log("  ERROS:"); b.errors.forEach(e => console.log("   ", e)); }
}
console.log(bad ? `\nFALHOU (${bad} tamanhos com erros)` : "\nOK");
process.exit(bad ? 1 : 0);
