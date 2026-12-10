import * as Plot from "npm:@observablehq/plot";
import {html} from "npm:htl";

const NOME = {
  Original: "Original", Manga: "Mangá", "Light novel": "Light novel", "Web novel": "Web novel", Novel: "Novel",
  "Web manga": "Web mangá", "4-koma manga": "Mangá 4-koma", Game: "Game", "Visual novel": "Visual novel",
  "Mixed media": "Mídia mista", Other: "Outra", Book: "Livro", "Card game": "Jogo de cartas"
};
const FORMATO = {todos: "Todos", TV: "TV", Movie: "Filme", OVA: "OVA", ONA: "ONA", Special: "Especial"};
const PERIODO = {todos: "1960 a 2025", "1960-1999": "1960 a 1999", "2000-2014": "2000 a 2014", "2015-2025": "2015 a 2025"};
const CURTO = {"1960-1999": "até 1999", "2000-2014": "2000–14", "2015-2025": "2015–25"};
const PERIODOS = ["1960-1999", "2000-2014", "2015-2025"];
const VOTOS = [1000, 10000];
const PADRAO = {periodo: "todos", formato: "todos", votos: "1000", fonte: "Manga"};
const nf = new Intl.NumberFormat("pt-BR");
const nf2 = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const sinal = (x) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${nf2.format(Math.abs(x))}`;
const faixa = ([a, b]) => `${nf2.format(a)} a ${nf2.format(b)}`;
const faixaS = ([a, b]) => `${sinal(a)} a ${sinal(b)}`;
const nome = (f) => NOME[f] ?? f;
const clara = (d) => !!d.ajustada_ic && (d.ajustada_ic[0] > 0 || d.ajustada_ic[1] < 0);

// Título calculado: só afirma crescimento se os intervalos não se sobrepõem.
export function titulo(linhas) {
  const pega = (p) => linhas.find((d) => d.fonte === "Manga" && d.votos === 1000 && d.formato === "todos" && d.periodo === p);
  const [a, b, t] = [pega("2000-2014"), pega("2015-2025"), pega("todos")];
  if (b && a && b.ajustada_ic[0] > a.ajustada_ic[1])
    return `A vantagem do mangá sobre o original cresceu: de ${sinal(a.ajustada)} em 2000⁠–⁠2014 para ${sinal(b.ajustada)} ponto desde 2015`;
  if (t && clara(t) && t.ajustada > 0) return `Mangá supera original em ${sinal(t.ajustada)} ponto, e a diferença resiste ao intervalo`;
  return "A diferença entre mangá e original não resiste ao intervalo de confiança";
}

const tabela = (cols, rows) => html`<table><thead><tr>${cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
  <tbody>${rows.map((r) => html`<tr>${r.map((x, i) => (i ? html`<td>${x}</td>` : html`<th scope="row">${x}</th>`))}</tr>`)}</tbody></table>`;

export function d5(dados, raiz) {
  const {linhas} = dados;
  const fontes = [...new Set(linhas.filter((d) => d.ajustada !== undefined && d.periodo !== "todos").map((d) => d.fonte))].sort((a, b) => nome(a).localeCompare(nome(b), "pt-BR"));
  const validos = {periodo: Object.keys(PERIODO), formato: Object.keys(FORMATO), votos: VOTOS.map(String), fonte: fontes};
  const s = {...PADRAO};
  const u = new URLSearchParams(location.search);
  for (const k in s) if (validos[k].includes(u.get(k))) s[k] = u.get(k);

  const sel = {
    periodo: html`<select>${validos.periodo.map((v) => html`<option value=${v}>${PERIODO[v]}</option>`)}</select>`,
    formato: html`<select>${validos.formato.map((v) => html`<option value=${v}>${FORMATO[v]}</option>`)}</select>`,
    votos: html`<select>${VOTOS.map((v) => html`<option value=${String(v)}>${nf.format(v)} ou mais</option>`)}</select>`,
    fonte: html`<select>${fontes.map((v) => html`<option value=${v}>${nome(v)}</option>`)}</select>`
  };
  const reset = html`<button type="button">Limpar filtros</button>`;
  const form = html`<form class="filtros" aria-label="Filtros"><label>Período ${sel.periodo}</label><label>Formato ${sel.formato}</label><label>Votos por título ${sel.votos}</label>${reset}</form>`;
  const form2 = html`<form class="filtros" aria-label="Fonte comparada"><label>Comparar com original ${sel.fonte}</label></form>`;
  form.onsubmit = form2.onsubmit = (e) => e.preventDefault();
  const kpis = html`<dl class="kpis"></dl>`;
  const r1 = html`<p aria-live="polite"></p>`, r2 = html`<p aria-live="polite"></p>`, n1 = html`<p class="selo"></p>`, aviso = html`<p class="aviso" hidden></p>`;
  const g1 = html`<div class="painel"></div>`, g2 = html`<div class="painel"></div>`;
  const t1 = html`<div class="rolagem" tabindex="0" role="region" aria-label="Tabela de score por fonte"></div>`;
  const t2 = html`<div class="rolagem" tabindex="0" role="region" aria-label="Tabela da diferença por período"></div>`;
  const legenda = html`<ul class="legenda"><li><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="var(--ink-2)" stroke="var(--ink-2)" stroke-width="2"></circle></svg> diferença ajustada resiste ao intervalo</li>
    <li><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="var(--surface)" stroke="var(--ink-2)" stroke-width="2"></circle></svg> não resiste, ou não dá para ajustar</li>
    <li hidden><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="var(--papel-a)" stroke="var(--papel-a)" stroke-width="2"></circle></svg> <span></span></li>
    <li><svg width="14" height="14" aria-hidden="true"><rect x="2" y="2" width="10" height="10" fill="var(--papel-b)" stroke="var(--papel-b)" stroke-width="2"></rect></svg> original, a referência</li></ul>`;
  const [legA, legB] = [...legenda.children].slice(-2);

  raiz.replaceChildren(
    html`<h1>${titulo(linhas)}</h1>`,
    html`<p class="selo">Títulos do MyAnimeList com 1.000 votos ou mais · diferença de medianas, ajustada por formato · coleta de 24/04/2026</p>`,
    form,
    kpis,
    html`<h2>Score mediano por material de origem</h2>`,
    r1,
    aviso,
    g1,
    legenda,
    n1,
    html`<details><summary>Ver como tabela</summary>${t1}</details>`,
    html`<h2>Diferença contra original, por período</h2>`,
    form2,
    r2,
    g2,
    html`<ul class="legenda"><li><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="var(--papel-a)" stroke="var(--papel-a)" stroke-width="2"></circle></svg> ajustada por formato</li><li><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="var(--surface)" stroke="var(--axis)" stroke-width="2"></circle></svg> bruta</li></ul>`,
    html`<details><summary>Ver como tabela</summary>${t2}</details>`,
    html`<details><summary>Método e limites</summary><ul>
      <li>Intervalo de 95% por bootstrap (${nf.format(dados.B)} réplicas), sorteando franquias em vez de títulos, porque sequências repetem público e nota.</li>
      <li>A franquia é inferida do título, já que o dataset não traz esse campo. O agrupamento erra em alguns casos.</li>
      <li>Diferença ajustada: compara medianas dentro do mesmo período e formato (mínimo de ${dados.n_estrato} títulos de cada lado) e pondera pelos títulos da fonte.</li>
      <li>Fontes com menos de ${dados.n_min} títulos no recorte não aparecem. Os intervalos não são corrigidos para comparações múltiplas.</li>
      <li>Diferença não é causa: obras adaptadas costumam ser escolhidas por já terem sucesso, e títulos antigos passam por seleção.</li></ul></details>`
  );

  const largura = () => Math.max(260, Math.min(1100, g1.clientWidth - 34));
  const rotular = (p, txt) => { p.setAttribute("role", "img"); p.setAttribute("aria-label", txt); return p; };

  function desenhar1(ls, ref) {
    const w = largura(), est = w < 560;
    const ord = [...ls].sort((a, b) => b.mediana - a.mediana || a.fonte.localeCompare(b.fonte));
    const lo = Math.floor(Math.min(...ord.map((d) => d.ic[0])) * 4) / 4, hi = Math.ceil(Math.max(...ord.map((d) => d.ic[1])) * 4) / 4;
    const cor = (d) => (d.fonte === "Original" ? "var(--papel-b)" : d.fonte === s.fonte ? "var(--papel-a)" : "var(--ink-2)");
    const esc = ord.find((d) => d.fonte === s.fonte);
    legA.hidden = !esc;
    legA.querySelector("circle").setAttribute("fill", esc && clara(esc) ? "var(--papel-a)" : "var(--surface)");
    legA.lastElementChild.textContent = `${nome(s.fonte)}, a fonte comparada no gráfico abaixo`;
    legB.hidden = !ref;
    n1.textContent = `O eixo vai de ${nf2.format(lo)} a ${nf2.format(hi)}, não de 1 a 10. Barras: intervalo de 95%.`;
    g1.replaceChildren(rotular(Plot.plot({
      width: w, height: ord.length * (est ? 46 : 36) + 60, marginLeft: est ? 10 : 120, marginRight: est ? 48 : 150, marginTop: 10, marginBottom: 34,
      style: {background: "none", fontSize: "13px", overflow: "visible"},
      x: {domain: [lo, hi], label: null, grid: true, ticks: est ? 4 : 8, tickFormat: (d) => nf2.format(d)},
      y: {domain: ord.map((d) => d.fonte), label: null, axis: est ? null : "left", tickFormat: nome, tickSize: 0, padding: 0.2},
      marks: [
        ref ? Plot.ruleX([ref.mediana], {stroke: "var(--papel-b)", strokeDasharray: "4,3"}) : null,
        Plot.link(ord, {x1: (d) => d.ic[0], x2: (d) => d.ic[1], y: "fonte", stroke: cor, strokeWidth: 2.5}),
        Plot.dot(ord, {x: "mediana", y: "fonte", r: 6, symbol: (d) => (d.fonte === "Original" ? "square" : "circle"), fill: (d) => (d.fonte === "Original" || clara(d) ? cor(d) : "var(--surface)"), stroke: cor, strokeWidth: 2}),
        est ? Plot.text(ord, {y: "fonte", text: (d) => nome(d.fonte), frameAnchor: "left", dy: -15, fill: "var(--ink)", stroke: "var(--surface)", strokeWidth: 5, fontWeight: 600, textAnchor: "start"}) : null,
        Plot.text(ord, {y: "fonte", frameAnchor: "right", dx: 12, textAnchor: "start", fill: "var(--ink)", text: (d) => (est ? nf2.format(d.mediana) : `${nf2.format(d.mediana)} (${faixa(d.ic)})`)})
      ],
      symbol: {type: "identity"}, color: {type: "identity"}
    }), r1.textContent));
  }

  function desenhar2(ls) {
    const w = largura(), est = w < 560;
    const pts = ls.flatMap((d) => [
      {p: d.periodo, v: d.bruta, ic: d.bruta_ic, t: "bruta"},
      ...(d.ajustada === undefined ? [] : [{p: d.periodo, v: d.ajustada, ic: d.ajustada_ic, t: "ajustada"}])
    ]);
    const lo = Math.min(-0.1, ...pts.map((d) => d.ic[0])), hi = Math.max(0.1, ...pts.map((d) => d.ic[1]));
    const desl = (t) => (t === "ajustada" ? -12 : 12);
    const marcas = ["ajustada", "bruta"].flatMap((t) => {
      const g = pts.filter((d) => d.t === t), aj = t === "ajustada", c = aj ? "var(--papel-a)" : "var(--axis)";
      return [
        Plot.ruleX(g, {x: "p", y1: (d) => d.ic[0], y2: (d) => d.ic[1], dx: desl(t), stroke: c, strokeWidth: 2.5}),
        Plot.dot(g, {x: "p", y: "v", dx: desl(t), r: 6, symbol: "circle", fill: aj ? c : "var(--surface)", stroke: c, strokeWidth: 2}),
        Plot.text(g.filter(() => aj), {x: "p", y: "v", dx: desl(t) - 12, text: (d) => sinal(d.v), textAnchor: "end", fill: "var(--ink)", fontWeight: 700})
      ];
    });
    g2.replaceChildren(rotular(Plot.plot({
      width: w, height: 320, marginLeft: 52, marginTop: 28, marginBottom: 34, style: {background: "none", fontSize: "13px", overflow: "visible"},
      x: {type: "point", domain: PERIODOS, label: null, padding: 0.6, tickFormat: (d) => (est ? CURTO[d] : PERIODO[d])},
      y: {domain: [lo, hi], label: "pontos de score", grid: true, nice: true, tickFormat: (d) => sinal(d)},
      marks: [Plot.ruleY([0], {stroke: "var(--ink-2)", strokeWidth: 1.5}), ...marcas],
      symbol: {type: "identity"}, color: {type: "identity"}
    }), r2.textContent));
  }

  // Opções sem dados no recorte atual ficam desativadas, para não levar a uma tela vazia.
  const temRecorte = (p, f, v) => linhas.some((d) => d.periodo === p && d.formato === f && d.votos === +v);
  const temSerie = (x) => linhas.some((d) => d.fonte === x && d.formato === s.formato && d.votos === +s.votos && d.periodo !== "todos" && d.bruta !== undefined);
  function marcarOpcoes() {
    for (const o of sel.periodo.options) o.disabled = !temRecorte(o.value, s.formato, s.votos);
    for (const o of sel.formato.options) o.disabled = !temRecorte(s.periodo, o.value, s.votos);
    for (const o of sel.votos.options) o.disabled = !temRecorte(s.periodo, s.formato, o.value);
    for (const o of sel.fonte.options) o.disabled = !temSerie(o.value);
  }

  function atualizar() {
    // Se o recorte eliminou a fonte comparada, volta ao mangá ou à primeira disponível.
    if (!temSerie(s.fonte)) s.fonte = ["Manga", ...fontes].find(temSerie) ?? s.fonte;
    marcarOpcoes();
    for (const k in sel) sel[k].value = s[k];
    const q = new URLSearchParams();
    for (const k in PADRAO) if (s[k] !== PADRAO[k]) q.set(k, s[k]);
    history.replaceState(null, "", location.pathname + (`${q}` ? `?${q}` : ""));
    reset.disabled = Object.keys(PADRAO).every((k) => s[k] === PADRAO[k]);

    const base = linhas.filter((d) => d.formato === s.formato && d.votos === +s.votos);
    const ls = base.filter((d) => d.periodo === s.periodo);
    const ref = ls.find((d) => d.fonte === "Original");
    const man = ls.find((d) => d.fonte === "Manga");
    const comp = ls.filter((d) => d.ajustada !== undefined);
    const vazio = (g, t) => g.replaceChildren(html`<div class="estado">${t}</div>`);

    aviso.hidden = true;
    if (!ls.length) {
      r1.textContent = "";
      n1.textContent = "";
      kpis.replaceChildren();
      t1.replaceChildren();
      vazio(g1, `Nenhuma fonte chega a ${dados.n_min} títulos neste recorte. Use “Limpar filtros”.`);
    } else {
      const ok = comp.filter(clara);
      r1.textContent = ref
        ? `Original tem mediana ${nf2.format(ref.mediana)}. ${ok.length} de ${comp.length} fontes comparáveis têm diferença ajustada que resiste ao intervalo${ok.length ? `: ${ok.sort((a, b) => b.ajustada - a.ajustada).map((d) => `${nome(d.fonte)} ${sinal(d.ajustada)}`).join(", ")}` : ""}.`
        : `Original tem menos de ${dados.n_min} títulos neste recorte, então não há comparação.`;
      const conc = ls.filter((d) => d.formato_dom_pct >= 0.95 && s.formato === "todos" && d.fonte !== "Original");
      if (conc.length) {
        aviso.hidden = false;
        aviso.textContent = `Cuidado: ${conc.map((d) => `${nome(d.fonte)} é ${Math.round(100 * d.formato_dom_pct)}% ${FORMATO[d.formato_dom]} (${nf.format(d.n)} títulos)`).join("; ")}. Pode refletir seleção de títulos e público, não a fonte.`;
      }
      kpis.replaceChildren(
        html`<div><dt>Mangá − original</dt><dd>${man?.ajustada !== undefined ? sinal(man.ajustada) : "–"}<small>${man?.ajustada !== undefined ? `ajustada, IC ${faixaS(man.ajustada_ic)}` : "sem base para comparar"}</small></dd></div>`,
        html`<div><dt>Mediana do original</dt><dd>${ref ? nf2.format(ref.mediana) : "–"}<small>${ref ? `IC ${faixa(ref.ic)}` : ""}</small></dd></div>`,
        html`<div><dt>Diferença resiste</dt><dd>${ok.length} de ${comp.length}<small>IC ajustado exclui zero</small></dd></div>`,
        html`<div><dt>Títulos no recorte</dt><dd>${nf.format(ls.reduce((a, d) => a + d.n, 0))}<small>nas fontes exibidas</small></dd></div>`
      );
      desenhar1(ls, ref);
      t1.replaceChildren(tabela(["Fonte", "Títulos", "Franquias", "Mediana", "IC 95%", "Dif. bruta", "Dif. ajustada", "IC da ajustada", "Cobertura do ajuste"],
        [...ls].sort((a, b) => b.mediana - a.mediana).map((d) => [nome(d.fonte), nf.format(d.n), nf.format(d.franquias), nf2.format(d.mediana), faixa(d.ic),
          d.bruta === undefined ? "–" : sinal(d.bruta), d.ajustada === undefined ? "–" : sinal(d.ajustada), d.ajustada_ic ? faixaS(d.ajustada_ic) : "–", d.cobertura === undefined ? "–" : `${Math.round(100 * d.cobertura)}%`])));
      n1.textContent += ` ${nf.format(dados.desconhecida[s.votos])} títulos com fonte desconhecida (todos os períodos e formatos) ficam fora.`;
    }

    const serie = base.filter((d) => d.fonte === s.fonte && PERIODOS.includes(d.periodo) && d.bruta !== undefined);
    if (!serie.length) {
      r2.textContent = "";
      t2.replaceChildren();
      vazio(g2, `${nome(s.fonte)} ou original não chegam a ${dados.n_min} títulos em nenhum período deste recorte.`);
    } else {
      r2.textContent = `${nome(s.fonte)} contra original, diferença ajustada: ` + serie.map((d) => `${PERIODO[d.periodo]}: ${d.ajustada === undefined ? "sem ajuste possível" : `${sinal(d.ajustada)} (IC ${faixaS(d.ajustada_ic)})`}`).join("; ") + ".";
      desenhar2(serie);
      t2.replaceChildren(tabela(["Período", "Títulos", "Bruta", "IC da bruta", "Ajustada", "IC da ajustada"], serie.map((d) => [PERIODO[d.periodo], nf.format(d.n), sinal(d.bruta), faixaS(d.bruta_ic), d.ajustada === undefined ? "–" : sinal(d.ajustada), d.ajustada_ic ? faixaS(d.ajustada_ic) : "–"])));
    }
  }

  for (const k in sel) sel[k].onchange = () => { s[k] = sel[k].value; atualizar(); };
  reset.onclick = () => { Object.assign(s, PADRAO); sel.periodo.focus(); atualizar(); };
  let w0 = g1.clientWidth;
  new ResizeObserver(() => {
    if (g1.clientWidth !== w0) { w0 = g1.clientWidth; atualizar(); }
  }).observe(g1);
  atualizar();
}
