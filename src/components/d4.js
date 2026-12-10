import * as Plot from "npm:@observablehq/plot";
import {html} from "npm:htl";
import {genero} from "./generos.js";

const FORMATO = {"": "Todos", TV: "TV", Movie: "Filme", OVA: "OVA", ONA: "ONA", Special: "Especial"};
const PADRAO = {limiar: "2", formato: "", coorte: "", genero: "", cont: "", id: ""};
const TIPO = {
  gem: {nome: "Hidden gem", cor: "var(--papel-acima)", simbolo: "triangle"},
  over: {nome: "Overhyped", cor: "var(--papel-abaixo)", simbolo: "diamond"}
};
const nf = new Intl.NumberFormat("pt-BR");
const nf1 = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1});
const nf2 = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const sinal = (x) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${nf2.format(Math.abs(x))}`;
const pct = (x) => `${Math.round(100 * x)}%`;
const compacto = (v) => (v >= 1e6 ? `${nf.format(v / 1e6)} mi` : v >= 1e3 ? `${nf.format(v / 1e3)} mil` : nf.format(v));

// Título calculado: só afirma o excesso se o IC ficar acima da taxa-base.
export function titulo(m) {
  const r = m.resumo["2.0"], base = m.base.pequenos_cont / m.base.pequenos;
  if (r.gems && r.ic_cont[0] > base)
    return `${pct(r.gems_cont / r.gems)} das “hidden gems” são continuações, contra ${pct(base)} dos títulos de pouco público`;
  return `${r.gems} títulos superam o esperado para o seu público, e ${r.over} ficam abaixo`;
}

const tabela = (cols, rows) => html`<table><thead><tr>${cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
  <tbody>${rows.map((r) => html`<tr>${r.map((x, i) => (i ? html`<td>${x}</td>` : html`<th scope="row">${x}</th>`))}</tr>`)}</tbody></table>`;

export async function d4(db, m, raiz) {
  const todos = Array.from(await db.query("select * from t order by id"), (d) => ({
    id: Number(d.id), titulo: d.titulo, ingles: d.ingles, formato: d.formato, ano: Number(d.ano), coorte: d.coorte, score: Number(d.score), votos: Number(d.votos),
    membros: Number(d.membros), esperado: Number(d.esperado), z: Number(d.z), cont: d.cont, pequeno: d.pequeno, grande: d.grande, generos: d.generos
  }));
  const porId = new Map(todos.map((d) => [d.id, d]));
  const validos = {
    limiar: m.limiares.map(String), formato: Object.keys(FORMATO), coorte: ["", ...m.coortes], genero: ["", ...m.generos], cont: ["", "indep", "cont"]
  };
  const s = {...PADRAO};
  const u = new URLSearchParams(location.search);
  for (const k in validos) if (validos[k].includes(u.get(k))) s[k] = u.get(k);
  if (porId.has(+u.get("id"))) s.id = u.get("id");

  const op = (vs, f) => vs.map((v) => html`<option value=${v}>${f(v)}</option>`);
  const sel = {
    limiar: html`<select>${op(validos.limiar, (v) => `${nf1.format(+v)} desvios`)}</select>`,
    cont: html`<select>${op(validos.cont, (v) => ({"": "Todos", indep: "Só independentes", cont: "Só continuações"})[v])}</select>`,
    formato: html`<select>${op(validos.formato, (v) => FORMATO[v])}</select>`,
    coorte: html`<select>${op(validos.coorte, (v) => v || "Todos")}</select>`,
    genero: html`<select>${op(validos.genero, (v) => (v ? genero(v) : "Todos"))}</select>`
  };
  const reset = html`<button type="button">Limpar filtros</button>`;
  const form = html`<form class="filtros" aria-label="Filtros"><label>Limiar ${sel.limiar}</label><label>Continuações ${sel.cont}</label><label>Formato ${sel.formato}</label><label>Período ${sel.coorte}</label><label>Gênero ${sel.genero}</label>${reset}</form>`;
  const campo = html`<input type="search" autocomplete="off" placeholder="Nome em japonês ou inglês">`;
  const busca = html`<form class="filtros" role="search"><label>Por que um título foi marcado (ou não)? ${campo}</label></form>`;
  form.onsubmit = busca.onsubmit = (e) => e.preventDefault();
  const achados = html`<ul class="achados" aria-label="Resultados da busca"></ul>`, msg = html`<p class="selo" aria-live="polite"></p>`;
  const ficha = html`<section class="ficha" aria-live="polite" tabindex="-1"></section>`;
  const kpis = html`<dl class="kpis"></dl>`, resumo = html`<p aria-live="polite"></p>`, g = html`<div class="painel"></div>`;
  const lg = html`<div></div>`, lo = html`<div></div>`, sens = html`<div class="rolagem" tabindex="0" role="region" aria-label="Sensibilidade ao limiar"></div>`;
  const gc = html`<div></div>`;
  const marca = (t, vazio) => html`<svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true"><path d=${t === "gem" ? "M0,-5.5L5.5,4.5L-5.5,4.5Z" : "M0,-6L4.5,0L0,6L-4.5,0Z"} fill=${vazio ? "var(--surface)" : TIPO[t].cor} stroke=${TIPO[t].cor} stroke-width="2"></path></svg>`;
  const b = m.base, r2 = m.resumo["2.0"];

  raiz.replaceChildren(
    html`<h1>${titulo(m)}</h1>`,
    html`<p class="selo">${r2.gems_cont} de ${r2.gems} no limiar de 2 desvios (IC 95%: ${pct(r2.ic_cont[0])} a ${pct(r2.ic_cont[1])}); entre todos os títulos de público abaixo da mediana, são ${pct(b.pequenos_cont / b.pequenos)} · continuação inferida pelo título · coleta de 24/04/2026</p>`,
    form,
    kpis,
    html`<h2>Quem foge do score esperado para o seu público</h2>`,
    resumo,
    g,
    html`<ul class="legenda"><li>${marca("gem")} hidden gem independente</li><li>${marca("gem", true)} hidden gem que é continuação</li><li>${marca("over")} overhyped independente</li><li>${marca("over", true)} overhyped que é continuação</li><li>fundo: todos os títulos, hexágono maior = mais títulos</li></ul>`,
    html`<div class="duas"><section><h2>Hidden gems</h2><p class="selo">Acima do esperado, com público abaixo da mediana (${nf.format(b.mediana)} membros)</p>${lg}</section>
      <section><h2>Overhyped</h2><p class="selo">Abaixo do esperado, com público no decil superior (${nf.format(b.p90)} membros ou mais)</p>${lo}</section></div>`,
    html`<h2>Consultar um título</h2>`,
    busca, msg, achados, ficha,
    html`<details><summary>O resultado depende do limiar?</summary>${sens}</details>`,
    html`<details><summary>Como o esperado é calculado</summary>${gc}<p class="selo">Mediana do score por faixa de público, forçada a não cair. Some-se o deslocamento do formato: ${Object.entries(m.deslocamento).map(([k, v]) => `${FORMATO[k]} ${sinal(v)}`).join(", ")}.</p></details>`,
    html`<details><summary>Método e limites</summary><ul>
      <li>${nf.format(b.titulos)} títulos finalizados, com ${nf.format(m.votos_min)} votos ou mais. Desvio: (score − esperado) ÷ dispersão local (MAD × 1,4826).</li>
      <li>“Continuação” é inferida do título: existe outro mais popular com o mesmo nome-base. Erra nos dois sentidos, então a lista de independentes ainda contém continuações.</li>
      <li>“Overhyped” quer dizer só nota menor que a esperada para o tamanho do público. Não julga a obra, e notas de protesto entram na conta.</li>
      <li>O limiar não é simétrico na prática: há mais espaço para cair (até −9 desvios) do que para subir (cerca de +3), porque o score tem teto. Não compare a quantidade de gems com a de overhyped.</li>
      <li>Popularidade e nota se influenciam. Nada aqui é causal.</li>
      <li>O modelo usa os mesmos títulos para estimar e classificar, sem validação fora da amostra.</li></ul></details>`
  );

  const tipo = (d, t) => (d.pequeno && d.z >= t ? "gem" : d.grande && d.z <= -t ? "over" : null);
  const largura = () => Math.max(260, Math.min(1100, g.clientWidth - 34));

  function desenhar(fundo, marc) {
    const w = largura(), est = w < 560, t = +s.limiar, alvo = porId.get(+s.id);
    const zmin = Math.floor(Math.min(...todos.map((d) => d.z))), zmax = Math.ceil(Math.max(...todos.map((d) => d.z)));
    const xd = [1500, 5e6];
    const plot = Plot.plot({
      width: w, height: est ? 460 : 440, marginLeft: 44, marginRight: 16, marginTop: 30, marginBottom: 44,
      style: {background: "none", fontSize: "13px", overflow: "visible"},
      x: {type: "log", domain: xd, label: "membros (escala log)", labelAnchor: "center", ticks: est ? [1e4, 1e5, 1e6] : [2e3, 1e4, 1e5, 1e6], tickFormat: compacto},
      y: {domain: [zmin, zmax], label: est ? "desvios do esperado" : "desvios em relação ao esperado", grid: true, tickFormat: (d) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0")},
      r: {range: [0, est ? 6 : 8]},
      marks: [
        Plot.rect([0], {x1: xd[0], x2: b.mediana, y1: t, y2: zmax, fill: "none", stroke: TIPO.gem.cor, strokeWidth: 1.5, strokeDasharray: "4,3"}),
        Plot.rect([0], {x1: b.p90, x2: xd[1], y1: zmin, y2: -t, fill: "none", stroke: TIPO.over.cor, strokeWidth: 1.5, strokeDasharray: "4,3"}),
        Plot.dot(fundo, Plot.hexbin({r: "count"}, {x: "membros", y: "z", binWidth: est ? 12 : 16, fill: "none", stroke: "var(--axis)", strokeWidth: 1})),
        Plot.ruleY([0], {stroke: "var(--ink-2)", strokeWidth: 1.5}),
        Plot.dot(marc, {x: "membros", y: "z", r: 5, symbol: (d) => TIPO[tipo(d, t)].simbolo, stroke: (d) => TIPO[tipo(d, t)].cor, fill: (d) => (d.cont ? "var(--surface)" : TIPO[tipo(d, t)].cor), strokeWidth: 2}),
        alvo ? Plot.dot([alvo], {x: "membros", y: "z", r: 11, stroke: "var(--accent)", strokeWidth: 3}) : null,
        alvo ? Plot.text([alvo], {x: "membros", y: "z", text: (d) => (d.titulo.length > 28 ? `${d.titulo.slice(0, 27)}…` : d.titulo), dy: -20, fill: "var(--ink)", stroke: "var(--surface)", strokeWidth: 4, fontWeight: 700, textAnchor: alvo.membros > 1e5 ? "end" : "start"}) : null,
        Plot.text(["zona hidden gem"], {x: () => xd[0], y: () => zmax, dx: 6, dy: 10, textAnchor: "start", fill: "var(--ink-2)", text: (d) => d}),
        Plot.text(["zona overhyped"], {x: () => xd[1], y: () => zmin, dx: -6, dy: -10, textAnchor: "end", fill: "var(--ink-2)", text: (d) => d}),
        Plot.tip(marc, Plot.pointer({x: "membros", y: "z", title: (d) => `${d.titulo}\n${d.ano} · score ${nf2.format(d.score)} · esperado ${nf2.format(d.esperado)}`, maxRadius: 14, fill: "var(--surface)", stroke: "var(--axis)"}))
      ],
      symbol: {type: "identity"}, color: {type: "identity"}
    });
    plot.setAttribute("role", "img");
    plot.setAttribute("aria-label", `${resumo.textContent} Os títulos marcados estão nas listas abaixo.`);
    g.replaceChildren(plot);
  }

  function lista(el, ls, t) {
    if (!ls.length) {
      el.replaceChildren(html`<div class="estado">Nenhum título com esses filtros.</div>`);
      return;
    }
    el.replaceChildren(html`<ul class="titulos" tabindex="-1">${ls.map((d) => {
      const bt = html`<button type="button" aria-pressed=${String(d.id) === s.id ? "true" : "false"}>${marca(t, d.cont)}<span>${d.titulo}<small>${FORMATO[d.formato]} ${d.ano} · score ${nf2.format(d.score)}, esperado ${nf2.format(d.esperado)}${d.cont ? " · continuação" : ""}</small></span><strong>${sinal(d.z)}</strong></button>`;
      bt.onclick = () => escolher(d.id, bt);
      return html`<li>${bt}</li>`;
    })}</ul>`);
  }

  function mostrarFicha() {
    const d = porId.get(+s.id);
    if (!d) { ficha.replaceChildren(); return; }
    const t = +s.limiar, k = tipo(d, t), lim = nf1.format(t);
    let motivo;
    if (k === "gem") motivo = `Marcado como hidden gem: fica ${sinal(d.z)} desvios do esperado (limiar +${lim}) e tem público abaixo da mediana.${d.cont ? " É provável continuação, então a nota pode refletir um público já fiel." : ""}`;
    else if (k === "over") motivo = `Marcado como overhyped: fica ${sinal(d.z)} desvios do esperado (limiar −${lim}) e está no decil superior de público.`;
    else if (d.z >= t) motivo = `Não é hidden gem: a nota passa do limiar (${sinal(d.z)}), mas o público (${nf.format(d.membros)}) não fica abaixo da mediana (${nf.format(b.mediana)}).`;
    else if (d.z <= -t) motivo = `Não é overhyped: a nota fica abaixo do limiar (${sinal(d.z)}), mas o público (${nf.format(d.membros)}) não chega ao decil superior (${nf.format(b.p90)}).`;
    else motivo = `Não foi marcado: ${sinal(d.z)} desvios do esperado não chega ao limiar de ${lim}, para cima ou para baixo.`;
    ficha.replaceChildren(
      html`<h3>${d.titulo}${d.ingles ? html`<small>${d.ingles}</small>` : ""}</h3>`,
      html`<p><strong>${motivo}</strong></p>`,
      html`<p>Score ${nf2.format(d.score)} com ${nf.format(d.votos)} votos; esperado ${nf2.format(d.esperado)} para ${FORMATO[d.formato]} de ${d.coorte} com ${nf.format(d.membros)} membros. ${d.generos ? `Gêneros: ${d.generos.split("|").map(genero).join(", ")}.` : "Sem gênero cadastrado."}</p>`,
      html`<p><a href=${`https://myanimelist.net/anime/${d.id}`} rel="external">Ver no MyAnimeList</a></p>`
    );
  }

  function escolher(id, origem) {
    s.id = String(id);
    atualizar();
    mostrarFicha();
    if (origem) {
      ficha.scrollIntoView({block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
      ficha.focus({preventScroll: true});
    }
  }

  let turno = 0;
  async function buscar() {
    const meu = ++turno, q = campo.value.trim();
    if (q.length < 2) { achados.replaceChildren(); msg.textContent = ""; return; }
    const r = Array.from(await db.query("select id, titulo, ingles, ano, formato from t where contains(lower(titulo), lower(?)) or contains(lower(coalesce(ingles, '')), lower(?)) order by membros desc limit 8", [q, q]));
    if (meu !== turno) return;
    msg.textContent = r.length ? `${r.length}${r.length === 8 ? " primeiros" : ""} resultados, por popularidade.` : `Nenhum título com “${q}”. Só entram títulos finalizados, com ${nf.format(m.votos_min)} votos ou mais.`;
    achados.replaceChildren(...r.map((d) => {
      const bt = html`<button type="button">${d.titulo} <small>${d.ingles ? `${d.ingles} · ` : ""}${FORMATO[d.formato]} ${Number(d.ano)}</small></button>`;
      bt.onclick = () => escolher(Number(d.id), bt);
      return html`<li>${bt}</li>`;
    }));
  }

  function atualizar() {
    for (const k in sel) sel[k].value = s[k];
    const q = new URLSearchParams();
    for (const k in PADRAO) if (s[k] !== PADRAO[k]) q.set(k, s[k]);
    history.replaceState(null, "", location.pathname + (`${q}` ? `?${q}` : ""));
    reset.disabled = Object.keys(PADRAO).every((k) => k === "id" || s[k] === PADRAO[k]);
    const t = +s.limiar;
    const fundo = todos.filter((d) => (!s.formato || d.formato === s.formato) && (!s.coorte || d.coorte === s.coorte) && (!s.genero || d.generos.split("|").includes(s.genero)) && (!s.cont || d.cont === (s.cont === "cont")));
    const gems = fundo.filter((d) => tipo(d, t) === "gem").sort((a, c) => c.z - a.z), over = fundo.filter((d) => tipo(d, t) === "over").sort((a, c) => a.z - c.z);
    const gc2 = gems.filter((d) => d.cont).length, oc2 = over.filter((d) => d.cont).length;
    const peq = fundo.filter((d) => d.pequeno), pc = peq.filter((d) => d.cont).length;
    kpis.replaceChildren(
      html`<div><dt>Títulos no recorte</dt><dd>${nf.format(fundo.length)}</dd></div>`,
      html`<div><dt>Hidden gems</dt><dd>${nf.format(gems.length)}<small>${gc2} ${gc2 === 1 ? "continuação" : "continuações"}</small></dd></div>`,
      html`<div><dt>Overhyped</dt><dd>${nf.format(over.length)}<small>${oc2} ${oc2 === 1 ? "continuação" : "continuações"}</small></dd></div>`,
      html`<div><dt>Continuações no recorte</dt><dd>${peq.length && !s.cont ? pct(pc / peq.length) : "–"}<small>${s.cont ? "filtro de continuações ativo" : "dos títulos de público abaixo da mediana"}</small></dd></div>`
    );
    resumo.textContent = fundo.length
      ? `Com limiar de ${nf1.format(t)} desvios: ${nf.format(gems.length)} hidden gems${gems.length && !s.cont ? ` (${gc2} continuações)` : ""} e ${nf.format(over.length)} overhyped, entre ${nf.format(fundo.length)} títulos.`
      : "Nenhum título com esses filtros. Use “Limpar filtros”.";
    lista(lg, gems, "gem");
    lista(lo, over, "over");
    if (fundo.length) desenhar(fundo, [...gems, ...over]);
    else g.replaceChildren(html`<div class="estado">Nenhum título com esses filtros. Use “Limpar filtros”.</div>`);
    sens.replaceChildren(tabela(["Limiar", "Hidden gems", "Continuações", "IC 95% da fatia", "Gems entre continuações", "Gems entre independentes", "Overhyped"],
      Object.entries(m.resumo).map(([k, r]) => [nf1.format(+k), r.gems, `${r.gems_cont} (${pct(r.gems_cont / r.gems)})`, `${pct(r.ic_cont[0])} a ${pct(r.ic_cont[1])}`, `${nf2.format(100 * r.taxa_cont)}%`, `${nf2.format(100 * r.taxa_indep)}%`, r.over])));
    const wc = largura(), est = wc < 560;
    const pts = Object.entries(m.curvas).flatMap(([k, v]) => v.map(([a, e]) => ({k, a, e})));
    const fins = Object.entries(m.curvas).map(([k, v]) => ({k, a: v.at(-1)[0], e: v.at(-1)[1]})).sort((p, q2) => q2.e - p.e);
    fins.forEach((d, i) => (d.y = i ? Math.min(d.e, fins[i - 1].y - 0.13) : d.e));
    const cp = Plot.plot({
      width: wc, height: 300, marginLeft: 44, marginRight: 96, marginTop: 26, marginBottom: 40, style: {background: "none", fontSize: "13px", overflow: "visible"},
      x: {type: "log", label: "membros", labelAnchor: "center", ticks: est ? [1e4, 1e6] : [1e4, 1e5, 1e6], tickFormat: compacto}, y: {label: "score esperado", grid: true},
      marks: [Plot.line(pts, {x: "a", y: "e", z: "k", stroke: "var(--ink-2)", strokeWidth: 1.5}), Plot.text(fins, {x: () => Math.max(...fins.map((d) => d.a)), y: "y", text: "k", dx: 8, textAnchor: "start", fill: "var(--ink)"})]
    });
    cp.setAttribute("role", "img");
    cp.setAttribute("aria-label", "Score esperado por número de membros, uma linha por período. Em todos os períodos o esperado sobe com o público.");
    gc.replaceChildren(cp);
    mostrarFicha();
  }

  for (const k in sel) sel[k].onchange = () => { s[k] = sel[k].value; atualizar(); };
  campo.oninput = () => buscar().catch((e) => { console.error(e); msg.textContent = "A busca falhou. Recarregue a página."; });
  reset.onclick = () => { Object.assign(s, {...PADRAO, id: s.id}); sel.limiar.focus(); atualizar(); };
  let w0 = g.clientWidth;
  new ResizeObserver(() => {
    if (g.clientWidth !== w0) { w0 = g.clientWidth; atualizar(); }
  }).observe(g);
  atualizar();
}
