// Gera os prints e os GIFs do README em docs/img. Uso: npm run prints (precisa de Edge ou Chrome; os GIFs, de ffmpeg).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {abrirNavegador, espera} from "./navegador.mjs";

const OUT = fileURLToPath(new URL("../docs/img/", import.meta.url));
fs.mkdirSync(OUT, {recursive: true});
const nav = await abrirNavegador();
const {js} = nav;
await nav.cdp("Emulation.setScrollbarsHidden", {hidden: true});
const clicar = (t) => js(`[...document.querySelectorAll("button")].find((b) => b.textContent === ${JSON.stringify(t)}).click()`);
const alturaDe = (sel) => js(`Math.ceil(document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().bottom + scrollY) + 16`);

for (const tema of ["light", "dark"]) {
  const s = tema === "light" ? "claro" : "escuro";
  await nav.ir("", {tema, calmo: true});
  await nav.foto(`${OUT}painel-${s}.png`, {x: 0, y: 0, width: 1280, height: await alturaDe(".grade:not(.tempo)")});
  await nav.ir("corrida", {tema, calmo: true});
  await nav.foto(`${OUT}corrida-${s}.png`, {x: 0, y: 0, width: 1280, height: await alturaDe(".traj")});
  await nav.ir("duelo", {tema, calmo: true});
  await nav.foto(`${OUT}duelo-${s}.png`, {x: 0, y: 0, width: 1280, height: await alturaDe("#duelo .cartao")});
}
await nav.ir("?estudio=Studio%20Ghibli", {calmo: true});
await nav.foto(`${OUT}filtro.png`, {x: 0, y: 0, width: 1280, height: await alturaDe(".grade:not(.tempo)")});
await nav.ir("", {calmo: true, h: 760});
await js("document.querySelector('.top .linha').click()");
await espera(300);
await nav.foto(`${OUT}ficha.png`);
await nav.ir("", {w: 390, calmo: true});
await nav.foto(`${OUT}celular.png`, {x: 0, y: 0, width: 390, height: 1500});

// GIFs: quadros da tela ao vivo, com a hora real de cada um.
async function gif(nome, largura, acao) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "quadros-"));
  const fim = {v: false}, lista = [];
  const captura = (async () => {
    for (let i = 0; !fim.v; i++) {
      const t = performance.now();
      const f = path.join(dir, `${String(i).padStart(4, "0")}.png`);
      await nav.foto(f);
      lista.push([f, t]);
      await espera(Math.max(0, 90 - (performance.now() - t)));
    }
  })();
  await acao();
  fim.v = true;
  await captura;
  const txt = lista.map(([f, t], i) => `file '${f.replaceAll("\\", "/")}'\nduration ${(i + 1 < lista.length ? (lista[i + 1][1] - t) / 1000 : 2).toFixed(3)}`).join("\n") + `\nfile '${lista.at(-1)[0].replaceAll("\\", "/")}'\n`;
  fs.writeFileSync(path.join(dir, "lista.txt"), txt);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(dir, "lista.txt"), "-vf", `fps=10,scale=${largura}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none`, `${OUT}${nome}.gif`], {encoding: "utf8"});
  fs.rmSync(dir, {recursive: true, force: true});
  if (r.error || r.status) throw new Error(`GIF ${nome}: ${r.error?.message ?? r.stderr}`);
  console.log(`${nome}.gif`, lista.length, "quadros", Math.round(fs.statSync(`${OUT}${nome}.gif`).size / 1024), "KB");
}
await nav.ir("corrida?ano=2000", {w: 1000, h: 800});
await js("document.querySelector('.comando').scrollIntoView(); scrollBy(0, -70)");
await gif("corrida", 800, async () => { await espera(400); await clicar("Continuar"); await espera(23500); });
await nav.ir("", {w: 1280, h: 1120});
await gif("painel", 800, async () => {
  await espera(1200);
  await clicar("Anos 90");
  await espera(1800);
  await js("[...document.querySelectorAll('.coluna .linha')].find((b) => b.textContent.includes('Toei')).click()");
  await espera(1800);
  await clicar("Melhor nota");
  await espera(1800);
  await js("document.querySelector('.limpar').click()");
  await clicar("Mais populares");
  await espera(1200);
  const r = await js("(() => { const r = document.querySelector('.linha-tempo').getBoundingClientRect(); return {x: r.x, y: r.y + 60, w: r.width}; })()");
  const x = (a) => r.x + ((a - 1960 + 0.5) / 66) * r.w;
  await nav.mouse("mousePressed", x(2001), r.y);
  for (let a = 2002; a <= 2008; a++) { await nav.mouse("mouseMoved", x(a), r.y); await espera(140); }
  await nav.mouse("mouseReleased", x(2008), r.y);
  await espera(1500);
});
await nav.fechar();
for (const f of fs.readdirSync(OUT)) console.log(f, Math.round(fs.statSync(OUT + f).size / 1024), "KB");
