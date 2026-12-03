// Chrome headless via DevTools Protocol, sem dependências (Node 22 tem fetch e WebSocket globais).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CANDIDATES = [process.env.CHROME, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function openChrome({ width = 390, height = 844, dpr = 2, mobile = width < 600, reducedMotion = false, cpu = 0 } = {}) {
  const exe = CANDIDATES.find(p => existsSync(p));
  if (!exe) throw new Error("Chrome/Edge não encontrado (definir CHROME=caminho)");
  const port = 9300 + Math.floor(Math.random() * 100), prof = mkdtempSync(join(tmpdir(), "ta-cdp-"));
  const proc = spawn(exe, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let tgt;
  for (let i = 0; i < 50 && !tgt; i++) { try { tgt = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(); } catch { await sleep(200); } }
  if (!tgt) { proc.kill(); throw new Error("Chrome não respondeu"); }
  const ws = new WebSocket(tgt.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const pend = {}, handlers = {}, errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    else if (m.method) (handlers[m.method] || []).forEach(f => f(m.params));
  };
  const cmd = (method, params = {}) => new Promise((ok, no) => {
    pend[++id] = m => (m.error ? no(new Error(method + ": " + m.error.message)) : ok(m.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (ev, fn) => (handlers[ev] = handlers[ev] || []).push(fn);
  on("Runtime.exceptionThrown", p => errors.push("exceção: " + (p.exceptionDetails.exception?.description || p.exceptionDetails.text)));
  on("Runtime.consoleAPICalled", p => { if (p.type === "error") errors.push("consola: " + p.args.map(a => a.value ?? a.description).join(" ")); });
  on("Log.entryAdded", p => { if (p.entry.level === "error") errors.push("log: " + p.entry.text + " " + (p.entry.url || "")); });
  await cmd("Runtime.enable"); await cmd("Log.enable"); await cmd("Page.enable");
  await cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile });
  await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" }] });
  if (cpu) await cmd("Emulation.setCPUThrottlingRate", { rate: cpu });
  const evalJs = async (expression, awaitPromise = false) => {
    const r = await cmd("Runtime.evaluate", { expression, awaitPromise, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  async function close() {
    try { ws.close(); } catch {}
    proc.kill(); await sleep(300);
    try { rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
  return { cmd, on, evalJs, errors, close };
}
