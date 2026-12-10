// Valida contraste WCAG 2.2 AA e simula daltonismo (Machado 2009, severidade 1,0) lendo src/tokens.css.
// Sai com código 1 se qualquer par reprovar. Uso: node scripts/validate-palette.mjs [arquivo.css]
import {readFileSync, readdirSync} from "node:fs";
const css = readFileSync(process.argv[2] ?? new URL("../src/tokens.css", import.meta.url), "utf8");
const parse = (t) => Object.fromEntries([...t.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const [l, d] = css.split("@media (prefers-color-scheme: dark)");
if (!d) throw new Error("bloco dark não encontrado");
const themes = {light: parse(l), dark: {...parse(l), ...parse(d)}};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
const Y = (h) => {const [r, g, b] = rgb(h); return .2126 * r + .7152 * g + .0722 * b;};
const cr = (a, b) => {const x = Y(a), y = Y(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);};
const lab = ([r, g, b]) => {
  const a = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * a + .793617785 * m - .0040720468 * s, 1.9779984951 * a - 2.428592205 * m + .4505937099 * s, .0259040371 * a + .7827717662 * m - .808675766 * s];
};
const CVD = {
  normal: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protanopia: [.152286, 1.052583, -.204868, .114503, .786281, .099216, -.003882, -.048116, 1.051998],
  deuteranopia: [.367322, .860646, -.227968, .280085, .672501, .047413, -.01182, .04294, .968881],
  tritanopia: [1.255528, -.076749, -.178779, -.078411, .930809, .147602, .004733, .691367, .3039]
};
const sim = (h, k) => {const v = rgb(h), m = CVD[k]; return [0, 3, 6].map((i) => Math.min(1, Math.max(0, m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2])));};
const dE = (a, b, k) => {const x = lab(sim(a, k)), y = lab(sim(b, k)); return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);};
let checks = 0; const fails = [];
const check = (name, v, min) => {checks++; if (!(v >= min)) fails.push(`${name}: ${v.toFixed(2)} < ${min}`);};
for (const [mode, t] of Object.entries(themes)) {
  for (const s of ["bg", "surface"]) {
    for (const k of ["ink", "ink-2", "ink-muted", "accent"]) check(`${mode} ${k}/${s}`, cr(t[k], t[s]), 4.5);
    for (const k of ["focus", "axis", ...[1, 2, 3, 4, 5, 6].map((i) => `cat-${i}`)]) check(`${mode} ${k}/${s}`, cr(t[k], t[s]), 3);
  }
  check(`${mode} on-accent/accent`, cr(t["on-accent"], t.accent), 4.5);
  for (const k in CVD) for (let i = 1; i <= 6; i++) for (let j = i + 1; j <= 6; j++) check(`${mode} cat-${i}/cat-${j} ${k}`, dE(t[`cat-${i}`], t[`cat-${j}`], k), k === "normal" ? 15 : 8);
  const seq = [1, 2, 3, 4, 5, 6].map((i) => t[`seq-${i}`]), div = [1, 2, 3, 4, 5, 6, 7].map((i) => t[`div-${i}`]);
  for (const c of [...seq, ...div]) check(`${mode} texto sobre ${c}`, Math.max(cr(c, "#171A26"), cr(c, "#FFFFFF")), 4.5);
  for (const k in CVD) {
    for (const r of [seq, div]) r.slice(1).forEach((c, i) => check(`${mode} passo ${r[i]}→${c} ${k}`, dE(r[i], c, k), 8));
    check(`${mode} polos divergentes ${k}`, dE(div[0], div[6], k), 15);
    for (let i = 0; i < 3; i++) check(`${mode} div-${i + 1}/div-${7 - i} ${k}`, dE(div[i], div[6 - i], k), 8);
  }
  // No D3 a escala divide a página com A e B. Em daltonismo o mínimo é 5,2 (docs/ux/cores.md, DD-27); aqui só visão normal.
  for (const i of [1, 2]) div.forEach((c, j) => check(`${mode} cat-${i}/div-${j + 1} normal`, dE(t[`cat-${i}`], c, "normal"), 15));
  const L = seq.map((c) => lab(rgb(c))[0] * (mode === "light" ? -1 : 1));
  L.slice(1).forEach((v, i) => check(`${mode} seq monótona ${i + 1}`, (v - L[i]) * 100, 1));
}
// Papéis: cada um aponta para uma cor própria, e os componentes só usam papéis declarados.
const papeis = Object.fromEntries([...l.matchAll(/--(papel-[\w-]+):\s*var\(--(cat-\d)\)/g)].map((m) => [m[1], m[2]]));
check("papéis declarados", Object.keys(papeis).length, 1);
check("cores distintas entre papéis", new Set(Object.values(papeis)).size, Object.keys(papeis).length);
const dir = new URL("../src/components/", import.meta.url);
for (const f of readdirSync(dir).filter((x) => x.endsWith(".js"))) {
  const js = readFileSync(new URL(f, dir), "utf8");
  check(`${f} sem --cat-*`, js.includes("--cat-") ? 0 : 1, 1);
  for (const [, p] of js.matchAll(/--(papel-[\w-]+)/g)) check(`${f} usa --${p}, não declarado`, p in papeis ? 1 : 0, 1);
}
console.log(`${checks} checagens, ${fails.length} reprovadas`);
if (fails.length) {console.error(fails.join("\n")); process.exit(1);}
