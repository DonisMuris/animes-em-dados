import * as Plot from "npm:@observablehq/plot";
import {html} from "npm:htl";

const PADRAO = {min: "50", a: "Nippon Animation", b: "Kyoto Animation", ordem: "media_enc"};
const ORDEM = {media_enc: "Média (encolhida)", dp: "Mais regular", peso: "Volume"};
const COR = {a: "var(--papel-a)", b: "var(--papel-b)"};
const SIMB = {a: "circle", b: "square"};
const nf = new Intl.NumberFormat("pt-BR", {maximumFractionDigits: 1});
const nf2 = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const sinal = (x) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${nf2.format(Math.abs(x))}`;
const faixa = ([a, b]) => `${nf2.format(a)} a ${nf2.format(b)}`;
const bloco = (i, t = 5) => `${i}–${String((i + t - 1) % 100).padStart(2, "0")}`;

// Título calculado a partir dos testes; nunca nomeia quem não passou.
export function titulo(m) {
  const g = m.estudios.filter((d) => d.peso >= m.padrao), s = g.filter((d) => d.seguro), alta = g.filter((d) => d.p_media >= m.seguro);
  if (!s.length) return `Nenhum dos ${g.length} estúdios mais prolíficos tem nota alta e regular com segurança`;
  const nomes = s.map((d) => d.estudio);
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0];
  return nomes.length > 3
    ? `${nomes.length} de ${g.length} estúdios prolíficos têm nota alta e regular com segurança`
    : `De ${g.length} estúdios prolíficos, ${alta.length} têm nota alta com segurança; só em ${lista} a regularidade também é segura`;
}

const tabela = (cols, rows) => html`<table><thead><tr>${cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
  <tbody>${rows.map((r) => html`<tr>${r.map((x, i) => (i ? html`<td>${x}</td>` : html`<th scope="row">${x}</th>`))}</tr>`)}</tbody></table>`;

export function d2(m, raiz) {
  const todos = m.estudios, por = new Map(todos.map((d) => [d.estudio, d]));
  const nomes = [...por.keys()].sort((x, y) => x.localeCompare(y, "pt-BR"));
  const validos = {min: m.minimos.map(String), a: nomes, b: nomes, ordem: Object.keys(ORDEM)};
  const s = {...PADRAO};
  const u = new URLSearchParams(location.search);
  for (const k in s) if (validos[k].includes(u.get(k))) s[k] = u.get(k);

  const op = (vs, f = (v) => v) => vs.map((v) => html`<option value=${v}>${f(v)}</option>`);
  const sel = {
    min: html`<select>${op(validos.min, (v) => `${v} ou mais`)}</select>`,
    a: html`<select>${op(nomes)}</select>`,
    b: html`<select>${op(nomes)}</select>`,
    ordem: html`<select>${op(validos.ordem, (v) => ORDEM[v])}</select>`
  };
  const reset = html`<button type="button">Limpar filtros</button>`;
  const form = html`<form class="filtros" aria-label="Filtros"><label>Títulos por estúdio ${sel.min}</label><label>Estúdio A ${sel.a}</label><label>Estúdio B ${sel.b}</label>${reset}</form>`;
  const form2 = html`<form class="filtros" aria-label="Ordem da lista"><label>Ordenar por ${sel.ordem}</label></form>`;
  form.onsubmit = form2.onsubmit = (e) => e.preventDefault();
  const kpis = html`<dl class="kpis"></dl>`, r1 = html`<p aria-live="polite"></p>`, r2 = html`<p aria-live="polite"></p>`, n1 = html`<p class="selo"></p>`;
  const g1 = html`<div class="painel"></div>`, g2 = html`<div class="painel"></div>`, leg = html`<div></div>`, lista = html`<div></div>`;
  const t1 = html`<div class="rolagem" tabindex="0" role="region" aria-label="Tabela de estúdios"></div>`;
  const t2 = html`<div class="rolagem" tabindex="0" role="region" aria-label="Tabela da evolução"></div>`;
  const ico = (k, cheio, cor) => {
    const d = document.createElement("span");
    d.setAttribute("aria-hidden", "true");
    d.className = "ico";
    d.style.cssText = `border-color:${cor};background:${cheio ? cor : "var(--surface)"};border-radius:${k === "q" ? "1px" : "50%"}`;
    return d;
  };
  const p50 = m.sinal[String(m.padrao)];
  const quase = todos.filter((d) => d.peso >= m.padrao && !d.seguro && d.p_media >= 0.9 && d.p_dp >= 0.9).map((d) => d.estudio);
  const fora = todos.filter((d) => d.seguro && d.peso < m.padrao && d.peso >= 0.9 * m.padrao);
  const unicos = todos.filter((d) => d.peso >= m.padrao && d.seguro);

  raiz.replaceChildren(
    html`<h1>${titulo(m)}</h1>`,
    html`<p class="selo">Volume de ${m.padrao} títulos ou mais, com 1.000 votos cada · “com segurança”: 95% das réplicas passam a mediana do grupo · coleta de 24/04/2026</p>`,
    form,
    kpis,
    html`<h2>Média e regularidade</h2>`,
    r1,
    g1,
    leg,
    n1,
    html`<div class="duas"><section><h2>Estúdios no recorte</h2>${form2}${lista}</section>
      <section><h2>Evolução no tempo</h2>${r2}${g2}<details><summary>Ver como tabela</summary>${t2}</details></section></div>`,
    html`<details><summary>Ver todos os estúdios como tabela</summary>${t1}</details>`,
    html`<details><summary>Regularidade é sinal ou ruído?</summary><p>Entre os ${p50.n} estúdios do recorte padrão, a média tem confiabilidade ${nf2.format(p50.media.confiabilidade)} e o desvio, ${nf2.format(p50.dp.confiabilidade)} (0 = só acaso, 1 = só diferença real). Descontado o acaso, a média varia ${nf2.format(p50.media.real)} ponto entre estúdios e o desvio, ${nf2.format(p50.dp.real)}. Volume e média: r = ${nf2.format(p50.r_volume)} (IC ${p50.r_volume_ic.map(sinal).join(" a ")}).</p></details>`,
    html`<details><summary>Método e limites</summary><ul>
      <li>Coproduções contam 1/n para cada estúdio. ${nf.format(m.sem_estudio)} títulos sem estúdio cadastrado ficam fora.</li>
      <li>Intervalos por bootstrap (${nf.format(m.B)} réplicas) sorteando franquias, inferidas do título. “Regular” é desvio-padrão menor que a mediana do grupo.</li>
      <li>São ${p50.n} testes sem correção: a lista curta pode mudar por acaso.${quase.length ? ` Com limiar de 90% em vez de 95%, entraria também ${quase.join(", ")}.` : ""}</li>
      ${fora.length ? html`<li>O corte de ${m.padrao} títulos decide: ${fora.map((d) => `${d.estudio} (${nf.format(d.peso)})`).join(", ")} passaria nos dois testes e fica fora por pouco.</li>` : ""}
      <li>${unicos.map((d) => `${d.estudio}: ${d.blocos.length ? `volume concentrado em ${d.blocos[0].ini}–${d.blocos.at(-1).ini + m.bloco - 1}` : `atividade de ${d.de} a ${d.ate}`}`).join("; ")}. Títulos antigos passam por seleção: os lembrados recebem votos.</li>
      <li>Regularidade pode vir de uma franquia longa; a tabela mostra o peso da maior franquia.</li>
      <li>O crédito de estúdio não distingue equipe nem diretor, e nada aqui é causal.</li></ul></details>`
  );

  const largura = (el) => Math.max(240, Math.min(1100, el.clientWidth - 34));
  const papel = (d) => (d.estudio === s.a ? "a" : d.estudio === s.b ? "b" : null);

  function desenhar1(ls) {
    const w = largura(raiz); // o painel pode estar oculto (largura 0), então mede o contêiner
    if (w < 526) {
      g1.hidden = leg.hidden = true;
      n1.textContent = `Referências: média ${nf2.format(m.ref_media)} e desvio ${nf2.format(m.ref_dp)} (medianas dos ${p50.n} estúdios mais prolíficos).`;
      return;
    }
    g1.hidden = leg.hidden = false;
    const rot = ls.filter((d) => papel(d) || d.seguro);
    const esc = ls.filter(papel); // os escolhidos precisam caber com o intervalo inteiro
    const x0 = Math.min(...ls.map((d) => d.media), ...esc.map((d) => d.media_ic[0])) - 0.08, x1 = Math.max(...ls.map((d) => d.media), ...esc.map((d) => d.media_ic[1])) + 0.12;
    const y0 = Math.min(...ls.map((d) => d.dp), ...esc.map((d) => d.dp_ic[0])) - 0.04, y1 = Math.max(...ls.map((d) => d.dp), ...esc.map((d) => d.dp_ic[1])) + 0.04;
    const plot = Plot.plot({
      width: w, height: 440, marginLeft: 52, marginRight: 20, marginTop: 34, marginBottom: 44, style: {background: "none", fontSize: "13px", overflow: "visible"},
      x: {domain: [x0, x1], label: "score médio", labelAnchor: "center", tickFormat: (d) => nf2.format(d), ticks: 7},
      y: {domain: [y1, y0], label: "↑ mais regular (desvio-padrão menor)", tickFormat: (d) => nf2.format(d), ticks: 6, grid: true, labelArrow: "none"},
      r: {range: [3, 16], domain: [0, 480]},
      marks: [
        Plot.ruleX([m.ref_media], {stroke: "var(--ink-2)", strokeDasharray: "4,3"}),
        Plot.ruleY([m.ref_dp], {stroke: "var(--ink-2)", strokeDasharray: "4,3"}),
        Plot.dot(ls, {x: "media", y: "dp", r: "peso", sort: {channel: "r", order: "descending"}, symbol: (d) => (papel(d) === "b" ? "square" : "circle"), stroke: (d) => (papel(d) ? COR[papel(d)] : "var(--ink-2)"), fill: (d) => (d.seguro ? (papel(d) ? COR[papel(d)] : "var(--ink-2)") : "var(--surface)"), fillOpacity: (d) => (d.seguro ? 1 : 0), strokeWidth: (d) => (papel(d) ? 3 : 1.5)}),
        Plot.ruleY(rot.filter(papel), {y: "dp", x1: (d) => d.media_ic[0], x2: (d) => d.media_ic[1], stroke: (d) => COR[papel(d)], strokeWidth: 1.5}),
        Plot.ruleX(rot.filter(papel), {x: "media", y1: (d) => d.dp_ic[0], y2: (d) => d.dp_ic[1], stroke: (d) => COR[papel(d)], strokeWidth: 1.5}),
        Plot.text(rot, {x: "media", y: "dp", text: "estudio", dy: -16, dx: 10, lineAnchor: "bottom", textAnchor: "start", fill: "var(--ink)", stroke: "var(--surface)", strokeWidth: 4, fontWeight: 700}),
        Plot.tip(ls, Plot.pointer({x: "media", y: "dp", title: (d) => `${d.estudio}\nmédia ${nf2.format(d.media)} · desvio ${nf2.format(d.dp)}\n${Math.round(d.peso)} títulos`, maxRadius: 18, fill: "var(--surface)", stroke: "var(--axis)"}))
      ],
      symbol: {type: "identity"}, color: {type: "identity"}
    });
    plot.setAttribute("role", "img");
    plot.setAttribute("aria-label", `${r1.textContent} Os estúdios estão na lista e na tabela.`);
    g1.replaceChildren(plot);
    leg.replaceChildren(html`<ul class="legenda"><li>${ico("c", true, "var(--ink-2)")} nota alta e regular com segurança</li><li>${ico("c", false, "var(--ink-2)")} não passa nos dois testes</li><li>${ico("c", por.get(s.a).seguro, COR.a)} estúdio A</li><li>${ico("q", por.get(s.b).seguro, COR.b)} estúdio B</li><li>tamanho: títulos; cruz: IC de 95%; tracejado: medianas de referência</li></ul>`);
    n1.textContent = `Os eixos não começam em zero. Referências: média ${nf2.format(m.ref_media)} e desvio ${nf2.format(m.ref_dp)} (medianas dos ${p50.n} estúdios mais prolíficos), fixas em qualquer filtro.`;
  }

  function barra(d, lo, hi) {
    const w = 90, x = (v) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * w;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", w + 8);
    svg.setAttribute("height", 16);
    svg.setAttribute("viewBox", `-4 -8 ${w + 8} 16`);
    svg.setAttribute("aria-hidden", "true");
    const add = (n, at) => { const e = document.createElementNS(svg.namespaceURI, n); for (const k in at) e.setAttribute(k, at[k]); svg.append(e); };
    const cor = papel(d) ? COR[papel(d)] : "var(--ink-2)";
    add("line", {x1: x(m.ref_media), x2: x(m.ref_media), y1: -7, y2: 7, stroke: "var(--axis)", "stroke-dasharray": "2,2"});
    add("line", {x1: x(d.media_ic[0]), x2: x(d.media_ic[1]), y1: 0, y2: 0, stroke: cor, "stroke-width": 2});
    const pt = {fill: d.seguro ? cor : "var(--surface)", stroke: cor, "stroke-width": 1.5};
    if (papel(d) === "b") add("rect", {x: x(d.media) - 3.5, y: -3.5, width: 7, height: 7, ...pt});
    else add("circle", {cx: x(d.media), cy: 0, r: 3.5, ...pt});
    return svg;
  }

  function desenharLista(ls) {
    const o = [...ls].sort(s.ordem === "dp" ? (p, q) => p.dp - q.dp : (p, q) => q[s.ordem] - p[s.ordem]);
    const lo = Math.min(...ls.map((d) => d.media_ic[0])), hi = Math.max(...ls.map((d) => d.media_ic[1]));
    const rolagem = lista.querySelector(".titulos")?.scrollTop ?? 0;
    lista.replaceChildren(html`<ul class="titulos estudios">${o.map((d) => {
      const b = html`<button type="button" aria-pressed=${s.a === d.estudio ? "true" : "false"} aria-label=${`Usar ${d.estudio} como estúdio A. Média ${nf2.format(d.media)}, desvio ${nf2.format(d.dp)}, ${Math.round(d.peso)} títulos${d.seguro ? ", nota alta e regular com segurança" : ""}`}><span>${d.estudio}<small>desvio ${nf2.format(d.dp)} · ${Math.round(d.peso)} títulos</small></span>${barra(d, lo, hi)}<strong>${nf2.format(d.media)}</strong></button>`;
      b.onclick = () => { s.a = d.estudio; if (s.b === s.a) s.b = o.find((x) => x.estudio !== s.a).estudio; atualizar(); lista.querySelector('[aria-pressed="true"]')?.focus({preventScroll: true}); };
      return html`<li>${b}</li>`;
    })}</ul>`);
    lista.querySelector(".titulos").scrollTop = rolagem;
  }

  function desenhar2(A, B) {
    const w = largura(g2), est = w < 420;
    const serie = [A, B].flatMap((d, i) => d.blocos.map((b) => ({...b, k: i ? "b" : "a", nome: d.estudio})));
    if (!serie.length) {
      g2.replaceChildren(html`<div class="estado">Nenhum dos dois estúdios tem ${m.bloco_min} títulos em um mesmo período de ${m.bloco} anos.</div>`);
      t2.replaceChildren();
      return;
    }
    const xs = serie.map((d) => d.ini), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const ref = m.geral.filter((d) => d.ini >= x0 && d.ini <= x1);
    const dom = [];
    for (let i = x0; i <= x1; i += m.bloco) dom.push(i);
    const lo = Math.min(...serie.map((d) => d.ic[0]), ...ref.map((d) => d.media)), hi = Math.max(...serie.map((d) => d.ic[1]), ...ref.map((d) => d.media));
    const marcas = ["a", "b"].flatMap((k) => {
      const g = serie.filter((d) => d.k === k), dx = k === "a" ? -4 : 4;
      return [
        Plot.ruleX(g, {x: "ini", y1: (d) => d.ic[0], y2: (d) => d.ic[1], dx, stroke: COR[k], strokeWidth: 1.5}),
        Plot.line(g, {x: "ini", y: "media", dx, stroke: COR[k], strokeWidth: 2.5, strokeDasharray: k === "b" ? "6,3" : undefined}),
        Plot.dot(g, {x: "ini", y: "media", dx, r: 5, symbol: SIMB[k], fill: COR[k], stroke: "var(--surface)", strokeWidth: 1.5})
      ];
    });
    const plot = Plot.plot({
      width: w, height: 320, marginLeft: 46, marginRight: 14, marginTop: 28, marginBottom: 34, style: {background: "none", fontSize: "12px", overflow: "visible"},
      x: {type: "point", domain: dom, label: null, padding: 0.3, tickFormat: (d) => (dom.length > (est ? 4 : 6) && ((d - x0) / m.bloco) % 2 ? "" : est ? `${d}` : bloco(d, m.bloco))},
      y: {domain: [lo, hi], nice: true, label: "score médio", grid: true, tickFormat: (d) => nf2.format(d), ticks: 5},
      marks: [Plot.line(ref, {x: "ini", y: "media", stroke: "var(--axis)", strokeWidth: 2}), ...marcas],
      symbol: {type: "identity"}, color: {type: "identity"}
    });
    plot.setAttribute("role", "img");
    plot.setAttribute("aria-label", r2.textContent);
    g2.replaceChildren(html`<ul class="legenda"><li>${ico("c", true, COR.a)} ${A.estudio}</li><li>${ico("q", true, COR.b)} ${B.estudio} (tracejado)</li><li><span class="ico traco" aria-hidden="true"></span> todos os títulos</li></ul>`, plot);
    const cel = (d, i) => { const b = d.blocos.find((x) => x.ini === i); return b ? `${nf2.format(b.media)} (${faixa(b.ic)}), n=${b.n}` : "–"; };
    t2.replaceChildren(tabela(["Período", A.estudio, B.estudio, "Todos"], dom.map((i) => [bloco(i, m.bloco), cel(A, i), cel(B, i), ref.find((x) => x.ini === i) ? nf2.format(ref.find((x) => x.ini === i).media) : "–"])));
  }

  function atualizar() {
    if (s.a === s.b) s.b = [PADRAO.b, PADRAO.a].find((n) => n !== s.a);
    for (const k in sel) sel[k].value = s[k];
    const q = new URLSearchParams();
    for (const k in PADRAO) if (s[k] !== PADRAO[k]) q.set(k, s[k]);
    history.replaceState(null, "", location.pathname + (`${q}` ? `?${q}` : ""));
    reset.disabled = Object.keys(PADRAO).every((k) => s[k] === PADRAO[k]);
    const base = todos.filter((d) => d.peso >= +s.min);
    // Os dois escolhidos aparecem mesmo abaixo do mínimo, para a comparação não sumir.
    const ls = [...new Set([...base, por.get(s.a), por.get(s.b)])];
    const A = por.get(s.a), B = por.get(s.b);
    const seg = base.filter((d) => d.seguro), alta = base.filter((d) => d.p_media >= m.seguro), reg = base.filter((d) => d.p_dp >= m.seguro);
    const dif = A.media - B.media, ep = 1.96 * Math.hypot(A.media_ep, B.media_ep), clara = Math.abs(dif) > ep;
    const ab = [A, B].filter((d) => d.peso < +s.min).map((d) => d.estudio);
    kpis.replaceChildren(
      html`<div><dt>Estúdios no recorte</dt><dd>${base.length}<small>${s.min} títulos ou mais</small></dd></div>`,
      html`<div><dt>Nota alta com segurança</dt><dd>${alta.length}<small>média acima de ${nf2.format(m.ref_media)}</small></dd></div>`,
      html`<div><dt>Regular com segurança</dt><dd>${reg.length}<small>desvio abaixo de ${nf2.format(m.ref_dp)}</small></dd></div>`,
      html`<div><dt>As duas coisas</dt><dd>${seg.length}</dd></div>`,
      html`<div><dt>A − B (média)</dt><dd>${sinal(dif)}<small>IC ${sinal(dif - ep)} a ${sinal(dif + ep)}</small></dd></div>`
    );
    r1.textContent = `${seg.length ? `Nota alta e regular com segurança: ${seg.map((d) => d.estudio).join(", ")}.` : "Nenhum estúdio do recorte passa nos dois testes."} Entre ${A.estudio} e ${B.estudio}, a diferença de média ${clara ? "resiste ao" : "não resiste ao"} intervalo (${sinal(dif)}).${ab.length ? ` Abaixo do mínimo escolhido, mas exibido: ${ab.join(" e ")}.` : ""}`;
    const tend = (d) => (d.blocos.length > 1 ? `${d.estudio} vai de ${nf2.format(d.blocos[0].media)} em ${bloco(d.blocos[0].ini, m.bloco)} a ${nf2.format(d.blocos.at(-1).media)} em ${bloco(d.blocos.at(-1).ini, m.bloco)}` : `${d.estudio} tem dados em ${d.blocos.length || "nenhum"} período`);
    r2.textContent = `${tend(A)}; ${tend(B)}. Só períodos com ${m.bloco_min} títulos ou mais.`;
    desenhar1(ls);
    desenharLista(ls);
    desenhar2(A, B);
    t1.replaceChildren(tabela(["Estúdio", "Títulos (peso)", "Franquias", "Maior franquia", "Média", "IC", "Encolhida", "Desvio", "IC do desvio", "Passa nos dois"], ls.map((d) => [d.estudio, nf.format(d.peso), d.franquias, `${Math.round(100 * d.maior_franquia)}%`, nf2.format(d.media), faixa(d.media_ic), nf2.format(d.media_enc), nf2.format(d.dp), faixa(d.dp_ic), d.seguro ? "sim" : "não"])));
  }

  for (const k in sel) sel[k].onchange = () => {
    const antes = {...s};
    s[k] = sel[k].value;
    if (s.a === s.b) [s.a, s.b] = k === "a" ? [s.a, antes.a] : [antes.b, s.b]; // escolher o mesmo nos dois troca os papéis
    atualizar();
  };
  reset.onclick = () => { Object.assign(s, PADRAO); sel.min.focus(); atualizar(); };
  let w0 = raiz.clientWidth;
  new ResizeObserver(() => {
    if (raiz.clientWidth !== w0) { w0 = raiz.clientWidth; atualizar(); }
  }).observe(raiz);
  atualizar();
}
