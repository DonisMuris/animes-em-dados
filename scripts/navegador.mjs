// Serve dist/ em um subcaminho (como o GitHub Pages) e controla o Edge ou o Chrome sem dependências.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const BASE = "/animes-em-dados";
const TIPO = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm"};
const NAVEGADORES = [process.env.NAVEGADOR, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export async function abrirNavegador() {
  if (!fs.existsSync(path.join(DIST, "index.html"))) throw new Error("Rode npm run build antes.");
  const exe = NAVEGADORES.find((p) => p && fs.existsSync(p));
  if (!exe) throw new Error("Edge ou Chrome não encontrado. Defina NAVEGADOR com o caminho do executável.");
  const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(q.url.split("?")[0]);
    const rel = p.startsWith(BASE + "/") ? p.slice(BASE.length + 1) || "index" : null;
    let f = rel === null ? "" : path.resolve(DIST, rel);
    if (f.startsWith(path.resolve(DIST)) && !path.extname(f)) f += ".html";
    if (!f.startsWith(path.resolve(DIST)) || !fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, {"content-type": TIPO[path.extname(f)] ?? "application/octet-stream"});
    fs.createReadStream(f).pipe(r);
  }).listen(0, "127.0.0.1");
  await new Promise((r) => srv.once("listening", r));
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "animes-"));
  const proc = spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run", "about:blank"], {stdio: "ignore"});
  const arq = path.join(perfil, "DevToolsActivePort");
  let porta;
  for (let i = 0; i < 80 && !porta; i++) {
    await espera(250);
    if (fs.existsSync(arq)) porta = fs.readFileSync(arq, "utf8").split("\n")[0];
  }
  const alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = new Map(), erros = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { pend.get(m.id)?.(m); pend.delete(m.id); }
    else if (m.method === "Runtime.exceptionThrown") erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") erros.push(m.params.args.map((a) => a.description ?? a.value).join(" "));
    else if (m.method === "Network.responseReceived" && m.params.response.status >= 400) erros.push(`${m.params.response.status} ${m.params.response.url}`);
  };
  const cdp = (method, params = {}) => new Promise((r) => { pend.set(++id, (m) => r(m.result ?? m)); ws.send(JSON.stringify({id, method, params})); });
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Network.enable");
  const js = async (expression) => {
    const r = await cdp("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}\nem: ${expression}`);
    return r.result.value;
  };
  return {
    cdp, js, erros,
    async ir(pagina, {w = 1280, h = 900, tema = "light", calmo = false, escala = 1} = {}) {
      await cdp("Emulation.setDeviceMetricsOverride", {width: w, height: h, deviceScaleFactor: escala, mobile: false});
      await cdp("Emulation.setEmulatedMedia", {features: [{name: "prefers-color-scheme", value: tema}, {name: "prefers-reduced-motion", value: calmo ? "reduce" : "no-preference"}]});
      await cdp("Page.navigate", {url: "about:blank"});
      await cdp("Page.navigate", {url: `http://127.0.0.1:${srv.address().port}${BASE}/${pagina}`});
      for (let i = 0; i < 100; i++) {
        await espera(100);
        if (await js("!!document.querySelector('h1') && !document.querySelector('.estado[role=status]')")) break;
      }
      await espera(500);
    },
    async mouse(type, x, y) { await cdp("Input.dispatchMouseEvent", {type, x, y, button: type === "mouseMoved" ? "none" : "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1}); },
    async tecla(key, text) { await cdp("Input.dispatchKeyEvent", {type: "keyDown", key, code: key, text, windowsVirtualKeyCode: {ArrowDown: 40, ArrowUp: 38, Enter: 13, Escape: 27, Tab: 9}[key]}); await cdp("Input.dispatchKeyEvent", {type: "keyUp", key, code: key}); },
    async escrever(text) { await cdp("Input.insertText", {text}); },
    async foto(arquivo, clip) {
      const r = await cdp("Page.captureScreenshot", {format: "png", captureBeyondViewport: !!clip, ...(clip ? {clip: {scale: 1, ...clip}} : {})});
      fs.writeFileSync(arquivo, Buffer.from(r.data, "base64"));
    },
    async fechar() { await cdp("Browser.close"); ws.close(); srv.close(); srv.closeAllConnections(); await espera(500); proc.kill(); try { fs.rmSync(perfil, {recursive: true, force: true}); } catch {} }
  };
}
