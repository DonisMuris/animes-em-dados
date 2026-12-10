import * as Plot from "npm:@observablehq/plot";
import {html, svg} from "npm:htl";
import {genero} from "./generos.js";

const PADRAO = {votos: "0", a: "Fantasy", b: "Sci-Fi", periodo: "todos"};
const FORMATO = {TV: "TV", ONA: "ONA", Movie: "Filme", OVA: "OVA", Special: "Especial"};
const FAIXA = {todos: "1960 a 2025", "1960-1999": "1960 a 1999", "2000-2014": "2000 a 2014", "2015-2025": "2015 a 2025"};
const COR = {a: "var(--papel-a)", b: "var(--papel-b)"};
const SIMB = {a: "circle", b: "square"};
const nf = new Intl.NumberFormat("pt-BR");
const nf1 = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1});
const pct = (x) => `${Math.round(100 * x)}%`;
const pct1 = (x) => `${nf1.format(100 * x)}%`;
const pts = (x) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${nf1.format(Math.abs(100 * x))}`;
const faixa = ([a, b]) => `${pct1(a)} a ${pct1(b)}`;
const faixaP = ([a, b]) => `${pts(a)} a ${pts(b)}`;
const rotP = (de, ate) => `${de}–${String(ate % 100).padStart(2, "0")}`;
const lf = (x) => (x >= 9.95 ? nf.format(Math.round(x)) : x === 0 ? "0" : x < 0.05 ? "<0,1" : nf1.format(x));

// Título calculado: só afirma a mudança se o IC da diferença não incluir zero.
export function titulo(m) {
  const g = m.muda.filter((d) => d.votos === 0).sort((x, y) => Math.abs(y.dif) - Math.abs(x.dif))[0];
  const p = (de) => m.serie.find((d) => d.votos === 0 && d.genero === g.genero && d.de === de).p;
  const [a, b] = [p(m.antes[0]), p(m.depois[0])];
  const [pa, pb] = [m.antes, m.depois].map(([x, y]) => `${x}⁠–⁠${String(y % 100).padStart(2, "0")}`);
  return g.ic[0] > 0 || g.ic[1] < 0
    ? `${genero(g.genero)} passou de ${pct(a)} para ${pct(b)} dos títulos entre ${pa} e ${pb}`
    : `Nenhum gênero mudou de participação além do intervalo entre ${pa} e ${pb}`;
}

const tabela = (cols, rows) => html`<table><thead><tr>${cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
  <tbody>${rows.map((r) => html`<tr>${r.map((x, i) => (i ? html`<td>${x}</td>` : html`<th scope="row">${x}</th>`))}</tr>`)}</tbody></table>`;

export function d3(m, raiz) {
  const nomes = [...m.generos].sort((x, y) => genero(x).localeCompare(genero(y), "pt-BR"));
  const validos = {votos: ["0", "1000"], a: nomes, b: nomes, periodo: Object.keys(FAIXA)};
  const s = {...PADRAO};
  const u = new URLSearchParams(location.search);
  for (const k in s) if (validos[k].includes(u.get(k))) s[k] = u.get(k);

  const op = (vs, f = (v) => v) => vs.map((v) => html`<option value=${v}>${f(v)}</option>`);
  const sel = {
    votos: html`<select>${op(validos.votos, (v) => (v === "0" ? "Catálogo todo" : "1.000 votos ou mais"))}</select>`,
    a: html`<select>${op(nomes, genero)}</select>`,
    b: html`<select>${op(nomes, genero)}</select>`,
    periodo: html`<select>${op(validos.periodo, (v) => FAIXA[v])}</select>`
  };
  const reset = html`<button type="button">Limpar filtros</button>`;
  const form = html`<form class="filtros" aria-label="Filtros"><label>Títulos ${sel.votos}</label><label>Gênero A ${sel.a}</label><label>Gênero B ${sel.b}</label>${reset}</form>`;
  const form2 = html`<form class="filtros" aria-label="Período das combinações"><label>Período ${sel.periodo}</label></form>`;
  form.onsubmit = form2.onsubmit = (e) => e.preventDefault();
  const vivo = () => html`<p aria-live="polite"></p>`;
  const kpis = html`<dl class="kpis"></dl>`, r1 = vivo(), r2 = vivo(), r3 = vivo();
  const g1 = html`<div class="painel"></div>`, g2 = html`<div class="painel"></div>`, g3 = html`<div class="painel mapa"></div>`, leg3 = html`<div></div>`, n3 = html`<p class="selo"></p>`;
  const reg = (t) => html`<div class="rolagem" tabindex="0" role="region" aria-label=${t}></div>`;
  const t1 = reg("Tabela de participação por período"), t2 = reg("Tabela por formato"), t3 = reg("Tabela de pares");
  const ico = (k, cheio, cor) => {
    const d = document.createElement("span");
    d.className = "ico";
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = `border-color:${cor};background:${cheio ? cor : "var(--surface)"};border-radius:${k === "q" ? "1px" : "50%"}`;
    return d;
  };
  const [pa, pb] = [m.antes, m.depois].map(([x, y]) => rotP(x, y));
  const cob = m.cobertura;

  raiz.replaceChildren(
    html`<h1>${titulo(m)}</h1>`,
    html`<p class="selo">Catálogo todo, ${nf.format(m.com_genero)} títulos com gênero · maior mudança entre ${m.generos.length} gêneros; de onde ela vem depende do corte de votos · coleta de 24/04/2026</p>`,
    form,
    kpis,
    html`<h2>Participação ao longo do tempo</h2>`, r1, g1,
    html`<details><summary>Ver como tabela</summary>${t1}</details>`,
    html`<h2>De onde vem a mudança</h2>`, r2, g2,
    html`<details><summary>Ver como tabela</summary>${t2}</details>`,
    html`<h2>Combinações mais e menos prováveis que o acaso</h2>`, form2, r3, g3, leg3, n3,
    html`<details><summary>Ver todos os pares como tabela</summary>${t3}</details>`,
    html`<details><summary>Método e limites</summary><ul>
      <li>Participação: títulos com o gênero ÷ títulos com algum gênero. Intervalo de 95% por bootstrap (${nf.format(m.B)} réplicas) sorteando franquias, inferidas do título.</li>
      <li>Lift: quantas vezes o par aparece em relação ao esperado se os gêneros fossem independentes. Só pares com ${m.esp_min} ou mais títulos esperados.</li>
      <li>Com todos os títulos no denominador, inclusive sem gênero, fantasia vai de ${pct(m.fantasia_todos[0])} a ${pct(m.fantasia_todos[1])} entre ${pa} e ${pb}.</li>
      <li>A cobertura de gênero vai de ${pct(cob[0].com / cob[0].total)} (${rotP(cob[0].de, cob[0].ate)}) a ${pct(cob.at(-1).com / cob.at(-1).total)} (${rotP(cob.at(-1).de, cob.at(-1).ate)}), e a média de gêneros por título varia entre ${nf1.format(Math.min(...cob.map((d) => d.tags)))} e ${nf1.format(Math.max(...cob.map((d) => d.tags)))}. As etiquetas são retroativas.</li>
      <li>“Zero estrutural”: nenhum título onde o acaso daria ${m.esp_zero} ou mais. Sugere regra de etiquetagem do MAL, o que não confirmei na documentação. Pares quase nulos, como ação com slice of life, podem ter a mesma origem.</li>
      <li>O MAL inclui animação de fora do Japão e o dataset não traz país. Não há correção para comparações múltiplas. Nada aqui é causal.</li></ul></details>`
  );

  const largura = () => Math.max(260, Math.min(1100, raiz.clientWidth - 34));
  const papel = (g) => (g === s.a ? "a" : g === s.b ? "b" : null);
  const rotular = (p, t) => { p.setAttribute("role", "img"); p.setAttribute("aria-label", t); return p; };

  function desenhar1(ser) {
    const w = largura(), est = w < 560;
    const ps = [...new Set(ser.map((d) => d.de))].sort((x, y) => x - y), fim = ps.at(-1);
    const rp = (de) => { const d = ser.find((x) => x.de === de); return rotP(d.de, d.ate); };
    const marcas = ["b", "a"].flatMap((k) => {
      const g = ser.filter((d) => papel(d.genero) === k);
      return [
        Plot.areaY(g, {x: "de", y1: (d) => d.ic[0], y2: (d) => d.ic[1], fill: COR[k], fillOpacity: 0.18}),
        Plot.line(g, {x: "de", y: "p", stroke: COR[k], strokeWidth: 3, strokeDasharray: k === "b" ? "7,3" : undefined}),
        Plot.dot(g, {x: "de", y: "p", r: 5, symbol: SIMB[k], fill: COR[k], stroke: "var(--surface)", strokeWidth: 1.5})
      ];
    });
    const ult = ["a", "b"].map((k) => ({k, ...ser.find((d) => papel(d.genero) === k && d.de === fim)})).sort((x, y) => y.p - x.p);
    ult.forEach((d, i) => (d.y = i ? Math.min(d.p, ult[0].y - 0.05) : d.p));
    g1.replaceChildren(
      html`<ul class="legenda"><li>${ico("c", true, COR.a)} ${genero(s.a)}</li><li>${ico("q", true, COR.b)} ${genero(s.b)} (tracejado)</li><li><span class="ico traco" aria-hidden="true"></span> outros gêneros</li></ul>`,
      rotular(Plot.plot({
        width: w, height: est ? 340 : 380, marginLeft: 46, marginRight: est ? 14 : 130, marginTop: 28, marginBottom: 34, style: {background: "none", fontSize: "13px", overflow: "visible"},
        x: {type: "point", domain: ps, label: null, padding: 0.3, tickFormat: (d) => (est ? (ps.indexOf(d) % 3 ? "" : `${d}`) : ps.indexOf(d) % (w < 800 ? 2 : 1) ? "" : rp(d))},
        y: {label: "dos títulos", grid: true, tickFormat: (d) => pct(d), domain: [0, Math.max(...ser.map((d) => d.p), ...ser.filter((d) => papel(d.genero)).map((d) => d.ic[1]))], nice: true},
        marks: [
          Plot.ruleY([0], {stroke: "var(--axis)"}),
          Plot.line(ser.filter((d) => !papel(d.genero)), {x: "de", y: "p", z: "genero", stroke: "var(--axis)", strokeWidth: 1}),
          ...marcas,
          est ? null : Plot.text(ult, {x: "de", y: "y", text: (d) => genero(d.genero), dx: 12, textAnchor: "start", fill: "var(--ink)", fontWeight: 700}),
          Plot.tip(ser, Plot.pointer({x: "de", y: "p", title: (d) => `${genero(d.genero)}\n${rotP(d.de, d.ate)}: ${pct1(d.p)}\nIC ${faixa(d.ic)}`, maxRadius: 18, fill: "var(--surface)", stroke: "var(--axis)"}))
        ],
        symbol: {type: "identity"}, color: {type: "identity"}
      }), r1.textContent));
    const tot = new Map(ser.map((d) => [d.de, d.n]));
    t1.replaceChildren(tabela(["Período", "Títulos", ...nomes.map(genero)], ps.map((p) => [rp(p), nf.format(tot.get(p)), ...nomes.map((g) => pct1(ser.find((d) => d.genero === g && d.de === p).p))])));
  }

  function desenhar2(fs) {
    const w = largura(), est = w < 560, ord = Object.keys(FORMATO);
    const cor = COR.a;
    g2.replaceChildren(
      html`<ul class="legenda"><li>${ico("c", false, cor)} ${pa}</li><li>${ico("c", true, cor)} ${pb}</li><li>negrito: a diferença resiste ao intervalo</li></ul>`,
      rotular(Plot.plot({
        width: w, height: 5 * 46 + 50, marginLeft: 70, marginRight: est ? 64 : 190, marginTop: 10, marginBottom: 32, style: {background: "none", fontSize: "13px", overflow: "visible"},
        x: {domain: [0, Math.max(0.1, ...fs.map((d) => Math.max(d.p0, d.p1))) * 1.08], tickFormat: (d) => pct(d), label: null, grid: true, ticks: est ? 4 : 7},
        y: {domain: ord, label: null, tickFormat: (d) => FORMATO[d], tickSize: 0},
        marks: [
          Plot.link(fs, {x1: "p0", x2: "p1", y: "formato", stroke: cor, strokeWidth: 2}),
          Plot.dot(fs, {x: "p0", y: "formato", r: 6, fill: "var(--surface)", stroke: cor, strokeWidth: 2}),
          Plot.dot(fs, {x: "p1", y: "formato", r: 6, fill: cor, stroke: cor, strokeWidth: 2}),
          ...[true, false].map((ok) => Plot.text(fs.filter((d) => (d.dif_ic[0] > 0 || d.dif_ic[1] < 0) === ok), {y: "formato", frameAnchor: "right", dx: 12, textAnchor: "start", fill: "var(--ink)", fontWeight: ok ? 800 : 400, text: (d) => (est ? pts(d.dif) : `${pts(d.dif)} pontos (${faixaP(d.dif_ic)})`)}))
        ],
        color: {type: "identity"}
      }), r2.textContent));
    t2.replaceChildren(tabela(["Formato", `${pa}`, `IC ${pa}`, "Títulos", `${pb}`, `IC ${pb}`, "Títulos", "Diferença (pontos)", "IC da diferença"], fs.map((d) => [FORMATO[d.formato], pct1(d.p0), faixa(d.ic0), nf.format(d.n0), pct1(d.p1), faixa(d.ic1), nf.format(d.n1), pts(d.dif), faixaP(d.dif_ic)])));
  }

  // Escala divergente por faixas de lift; texto da célula escolhido por contraste calculado.
  const FAIXAS = [[0.25, "--div-1"], [0.5, "--div-2"], [0.8, "--div-3"], [1.25, "--div-4"], [2, "--div-5"], [4, "--div-6"], [Infinity, "--div-7"]];
  const faixaLift = (x) => FAIXAS.find(([t]) => x < t)[1];
  const lum = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const tinta = (token) => {
    const L = lum(getComputedStyle(document.documentElement).getPropertyValue(token).trim());
    return (L + 0.05) / (lum("#171A26") + 0.05) >= 1.05 / (L + 0.05) ? "#171A26" : "#FFFFFF";
  };

  function desenhar3(ls) {
    const w = largura(), est = w < 720;
    const clar = ls.filter((d) => d.claro), zeros = ls.filter((d) => d.zero);
    n3.textContent = `${nf.format(ls.length)} pares com ${m.esp_min} títulos esperados ou mais; ${clar.length} com diferença que resiste ao intervalo e ${zeros.length} zeros estruturais.`;
    if (!ls.length) {
      g3.replaceChildren(html`<div class="estado">Nenhum par com ${m.esp_min} títulos esperados neste recorte. Use “Limpar filtros”.</div>`);
      leg3.replaceChildren();
      return;
    }
    if (est) {
      const item = (d) => html`<li><span>${genero(d.a)} × ${genero(d.b)}<small>${nf.format(d.k)} títulos, esperado ${nf.format(Math.round(d.esp))}</small></span><strong>${lf(d.lift)}×</strong></li>`;
      const mais = [...clar].filter((d) => d.lift > 1).sort((x, y) => y.lift - x.lift).slice(0, 10), menos = [...clar].filter((d) => d.lift < 1).sort((x, y) => x.lift - y.lift).slice(0, 10);
      g3.replaceChildren(html`<h3>Mais prováveis que o acaso</h3><ol class="pares">${mais.map(item)}</ol><h3>Menos prováveis</h3><ol class="pares">${menos.map(item)}</ol>
        <h3>Zeros estruturais</h3><ol class="pares">${zeros.sort((x, y) => y.esp - x.esp).map(item)}</ol>`);
      leg3.replaceChildren();
      return;
    }
    const n = m.ordem.length, esq = 130, baixo = 112, cw = Math.min(52, (w - esq - 10) / (n - 1)), chh = 30;
    const por = new Map(ls.flatMap((d) => [[`${d.a}|${d.b}`, d], [`${d.b}|${d.a}`, d]]));
    const H = (n - 1) * chh + baixo + 6, cels = [];
    for (let i = 1; i < n; i++) {
      for (let j = 0; j < i; j++) {
        const d = por.get(`${m.ordem[i]}|${m.ordem[j]}`), x = esq + j * cw, y = (i - 1) * chh + 4;
        if (!d) {
          cels.push(svg`<text x=${x + cw / 2} y=${y + chh / 2} dy="0.35em" text-anchor="middle" fill="var(--ink-muted)" font-size="12">·</text>`);
          continue;
        }
        const tk = faixaLift(d.lift), fundo = d.zero ? "url(#hachura)" : d.claro ? `var(${tk})` : "none";
        const cor = d.zero || !d.claro ? "var(--ink)" : tinta(tk);
        const alvo = papel(m.ordem[i]) || papel(m.ordem[j]);
        cels.push(svg`<g><title>${genero(d.a)} × ${genero(d.b)}: ${nf.format(d.k)} títulos, esperado ${nf.format(Math.round(d.esp))}, lift ${lf(d.lift)}</title>
          <rect x=${x + 1} y=${y + 1} width=${cw - 2} height=${chh - 2} rx="3" fill=${fundo} stroke=${d.claro || d.zero ? "var(--axis)" : "var(--line)"} stroke-width="1"></rect>
          ${d.zero ? svg`<rect x=${x + cw / 2 - 8} y=${y + chh / 2 - 9} width="16" height="18" fill="var(--surface)"></rect>` : ""}
          <text x=${x + cw / 2} y=${y + chh / 2} dy="0.35em" text-anchor="middle" font-size="12" font-weight=${alvo ? 700 : 400} fill=${cor}>${d.zero ? "0" : lf(d.lift)}</text></g>`);
      }
    }
    const rotY = m.ordem.slice(1).map((g, i) => svg`<text x=${esq - 8} y=${i * chh + 4 + chh / 2} dy="0.35em" text-anchor="end" font-size="13" font-weight=${papel(g) ? 800 : 400} fill="var(--ink)">${genero(g)}</text>`);
    const rotX = m.ordem.slice(0, -1).map((g, j) => svg`<text transform=${`translate(${esq + j * cw + cw / 2 + 4},${(n - 1) * chh + 14}) rotate(-45)`} text-anchor="end" font-size="13" font-weight=${papel(g) ? 800 : 400} fill="var(--ink)">${genero(g)}</text>`);
    g3.replaceChildren(rotular(svg`<svg width=${w} height=${H} viewBox=${`0 0 ${w} ${H}`} style="font-family: inherit">
      <defs><pattern id="hachura" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--axis)" stroke-width="2"></line></pattern></defs>
      ${cels}${rotY}${rotX}</svg>`, `${r3.textContent} Os valores estão na tabela.`));
    const qd = (f, b) => { const e = document.createElement("span"); e.className = "amostra"; e.setAttribute("aria-hidden", "true"); e.style.cssText = `background:${f};${b ? "border-style:dashed" : ""}`; return e; };
    leg3.replaceChildren(html`<ul class="legenda"><li>${qd("var(--div-1)")} menos provável</li><li>${qd("var(--div-4)")} perto do acaso</li><li>${qd("var(--div-7)")} mais provável (4× ou mais)</li>
      <li>${qd("none")} sem fundo: não dá para afirmar</li><li>${qd("repeating-linear-gradient(45deg, var(--axis) 0 2px, transparent 2px 6px)")} zero estrutural</li><li>·  poucos títulos esperados</li></ul>`);
  }

  function atualizar() {
    for (const k in sel) sel[k].value = s[k];
    const q = new URLSearchParams();
    for (const k in PADRAO) if (s[k] !== PADRAO[k]) q.set(k, s[k]);
    history.replaceState(null, "", location.pathname + (`${q}` ? `?${q}` : ""));
    reset.disabled = Object.keys(PADRAO).every((k) => s[k] === PADRAO[k]);
    const v = +s.votos, ser = m.serie.filter((d) => d.votos === v), muda = (g) => m.muda.find((d) => d.votos === v && d.genero === g);
    const fim = ser.filter((d) => d.genero === s.a).at(-1), fimB = ser.filter((d) => d.genero === s.b).at(-1), ma = muda(s.a), mb = muda(s.b);
    const resiste = (d) => d.ic[0] > 0 || d.ic[1] < 0;
    const fs = m.formato.filter((d) => d.votos === v && d.genero === s.a);
    const ls = m.lifts.filter((d) => d.votos === v && d.periodo === s.periodo);
    kpis.replaceChildren(
      html`<div><dt>${genero(s.a)} em ${pb}</dt><dd>${pct(fim.p)}<small>IC ${faixa(fim.ic)}</small></dd></div>`,
      html`<div><dt>${genero(s.a)}, mudança</dt><dd>${pts(ma.dif)}<small>pontos desde ${pa}, IC ${faixaP(ma.ic)}</small></dd></div>`,
      html`<div><dt>${genero(s.b)} em ${pb}</dt><dd>${pct(fimB.p)}<small>IC ${faixa(fimB.ic)}</small></dd></div>`,
      html`<div><dt>${genero(s.b)}, mudança</dt><dd>${pts(mb.dif)}<small>pontos desde ${pa}, IC ${faixaP(mb.ic)}</small></dd></div>`
    );
    const fr = (g, d) => `${genero(g)} ${resiste(d) ? (d.dif > 0 ? "cresceu" : "caiu") : "não mudou além do intervalo"} (${pts(d.dif)} pontos)`;
    r1.textContent = `Entre ${pa} e ${pb}: ${fr(s.a, ma)}; ${fr(s.b, mb)}. Faixa clara: intervalo de 95%.`;
    const ok = fs.filter((d) => d.dif_ic[0] > 0 || d.dif_ic[1] < 0), tv = fs.find((d) => d.formato === "TV");
    r2.textContent = `${genero(s.a)}, ${v ? "entre títulos com 1.000 votos ou mais" : "no catálogo todo"}: ${ok.length ? `a diferença resiste ao intervalo em ${ok.map((d) => `${FORMATO[d.formato]} (${pct(d.p0)} a ${pct(d.p1)})`).join(", ")}` : "nenhum formato tem diferença que resista ao intervalo"}. Na TV, vai de ${pct(tv.p0)} a ${pct(tv.p1)}. Troque o filtro “Títulos” para ver se a conclusão se mantém.`;
    const top = ls.filter((d) => d.claro).sort((x, y) => y.lift - x.lift)[0], zs = ls.filter((d) => d.zero).sort((x, y) => y.esp - x.esp)[0];
    r3.textContent = ls.length ? `${top ? `O par mais provável é ${genero(top.a)} com ${genero(top.b)}: ${lf(top.lift)} vezes o esperado (${nf.format(top.k)} títulos).` : ""}${zs ? ` ${genero(zs.a)} com ${genero(zs.b)} tem zero títulos contra ${nf.format(Math.round(zs.esp))} esperados, o que sugere regra de etiquetagem.` : ""}` : "";
    desenhar1(ser);
    desenhar2(fs);
    desenhar3(ls);
    t3.replaceChildren(tabela(["Par", "Títulos", "Esperado", "Lift", "IC do lift", "Leitura"], [...ls].sort((x, y) => y.lift - x.lift).map((d) => [`${genero(d.a)} × ${genero(d.b)}`, nf.format(d.k), nf.format(Math.round(d.esp)), lf(d.lift), d.k === 0 ? "–" : `${lf(d.ic[0])} a ${lf(d.ic[1])}`, d.zero ? "zero estrutural" : d.claro ? (d.lift > 1 ? "mais provável" : "menos provável") : "não dá para afirmar"])));
  }

  for (const k in sel) sel[k].onchange = () => {
    const antes = {...s};
    s[k] = sel[k].value;
    if (s.a === s.b) [s.a, s.b] = k === "a" ? [s.a, antes.a] : [antes.b, s.b];
    atualizar();
  };
  if (s.a === s.b) s.b = [PADRAO.b, PADRAO.a].find((g) => g !== s.a);
  reset.onclick = () => { Object.assign(s, PADRAO); sel.votos.focus(); atualizar(); };
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", atualizar);
  let w0 = raiz.clientWidth;
  new ResizeObserver(() => {
    if (raiz.clientWidth !== w0) { w0 = raiz.clientWidth; atualizar(); }
  }).observe(raiz);
  atualizar();
}
