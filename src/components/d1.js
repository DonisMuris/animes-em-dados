import * as Plot from "npm:@observablehq/plot";
import {html} from "npm:htl";

const FORMATOS = ["TV", "ONA", "Movie", "OVA", "Special"];
const NOME = {TV: "TV", ONA: "ONA", Movie: "Filme", OVA: "OVA", Special: "Especial"};
const COR = {TV: "var(--papel-tv)", ONA: "var(--papel-ona)"};
const SIMBOLO = {TV: "cross", ONA: "star"};
const PADRAO = {desde: 2000, votos: 1000};
const DESDE = [1960, 1980, 2000, 2010];
const VOTOS = [101, 1000, 10000];
const nf = new Intl.NumberFormat("pt-BR");
const nf2 = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});

function lerURL() {
  const u = new URLSearchParams(location.search);
  const ler = (k, ok) => (ok.includes(+u.get(k)) ? +u.get(k) : PADRAO[k]);
  return {desde: ler("desde", DESDE), votos: ler("votos", VOTOS)};
}

function gravarURL(s) {
  const u = new URLSearchParams();
  for (const k in PADRAO) if (s[k] !== PADRAO[k]) u.set(k, s[k]);
  const q = u.toString();
  history.replaceState(null, "", location.pathname + (q ? `?${q}` : ""));
}

// Título calculado: só afirma o que a série mostra.
export function titulo(serie) {
  const v = new Map(serie.map((d) => [`${d.ano}|${d.formato}`, d.n]));
  const anos = [...new Set(serie.map((d) => d.ano))].sort((a, b) => a - b);
  const get = (a, f) => v.get(`${a}|${f}`) ?? 0;
  const fim = anos.at(-1);
  const acima = anos.filter((a) => a >= 2000 && get(a, "ONA") > get(a, "TV"));
  if (!acima.length) return "TV lançou mais títulos que ONA em todos os anos desde 2000";
  const ult = acima.at(-1);
  let ini = ult;
  while (acima.includes(ini - 1)) ini--;
  const faixa = ini === ult ? `Em ${ult}` : `De ${ini} a ${ult}`;
  const [tv, ona] = [nf.format(get(fim, "TV")), nf.format(get(fim, "ONA"))];
  return ult === fim
    ? `${faixa}, ONA lançou mais títulos que a TV (${ona} a ${tv} em ${fim})`
    : `${faixa}, ONA lançou mais títulos que a TV; em ${fim} a TV voltou à frente (${tv} a ${ona})`;
}

function tabela(cols, rows) {
  return html`<table><thead><tr>${cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
    <tbody>${rows.map((r) => html`<tr>${r.map((x, i) => (i ? html`<td>${x}</td>` : html`<th scope="row">${x}</th>`))}</tr>`)}</tbody></table>`;
}

export async function d1(db, raiz) {
  raiz.replaceChildren(html`<div class="estado" role="status">Carregando o catálogo…</div>`);
  let serie;
  try {
    const r = await db.query("select ano, formato, count(*)::int as n from d1 group by all order by ano");
    serie = Array.from(r, (d) => ({ano: Number(d.ano), formato: d.formato, n: Number(d.n)}));
  } catch (e) {
    console.error(e);
    raiz.replaceChildren(html`<div class="estado" role="alert"><strong>Não foi possível carregar os dados.</strong><br>Verifique a conexão e recarregue a página.</div>`);
    return;
  }
  const fim = Math.max(...serie.map((d) => d.ano));
  const get = (a, f) => serie.find((d) => d.ano === a && d.formato === f)?.n ?? 0;
  const s = {...lerURL(), ano: fim};

  const opcoes = (vs, cur, f) => vs.map((v) => html`<option value=${v} selected=${v === cur}>${f(v)}</option>`);
  const selDesde = html`<select>${opcoes(DESDE, s.desde, (v) => `${v}`)}</select>`;
  const selVotos = html`<select>${opcoes(VOTOS, s.votos, (v) => `${nf.format(v)} ou mais`)}</select>`;
  const reset = html`<button type="button">Limpar filtros</button>`;
  const form = html`<form class="filtros" aria-label="Filtros"><label>Desde ${selDesde}</label><label>Votos por título ${selVotos}</label>${reset}</form>`;
  form.onsubmit = (e) => e.preventDefault();
  const kpis = html`<dl class="kpis"></dl>`;
  const g1 = html`<div></div>`;
  const g2 = html`<div></div>`;
  const range = html`<input type="range" step="1" aria-label="Ano em destaque">`;
  const rotulo = html`<output></output>`;
  const leitura = html`<p class="leitura" aria-live="polite"></p>`;
  const resumo1 = html`<p></p>`;
  const resumo2 = html`<p></p>`;
  const t1 = html`<div class="rolagem" tabindex="0" role="region" aria-label="Tabela de títulos por ano"></div>`;
  const t2 = html`<div class="rolagem" tabindex="0" role="region" aria-label="Tabela da distribuição de score"></div>`;

  raiz.replaceChildren(
    html`<h1>${titulo(serie)}</h1>`,
    html`<p class="selo">Catálogo do MyAnimeList até ${fim} · coleta de 24/04/2026 · 2026 fica fora por estar incompleto; 2025 ainda pode crescer com cadastros tardios</p>`,
    form,
    kpis,
    html`<h2>Títulos lançados por ano e formato</h2>`,
    resumo1,
    html`<div class="painel">${g1}<div class="cursor">${rotulo}${range}</div>${leitura}</div>`,
    html`<details><summary>Ver como tabela</summary>${t1}</details>`,
    html`<h2>Distribuição do score</h2>`,
    resumo2,
    html`<div class="painel">${g2}</div>`,
    html`<details><summary>Ver como tabela</summary>${t2}</details>`,
    html`<details><summary>Método e limites</summary><ul>
      <li>Inclui TV, ONA, filme, OVA e especial. Música, comercial, PV e conteúdo Rx ficam fora.</li>
      <li>O ano vem da data de estreia. O cadastro do MAL é retroativo: anos recentes ainda podem crescer.</li>
      <li>O MAL pode incluir animação de fora do Japão; o dataset não traz o país, então não há como separar.</li>
      <li>O score vem de usuários do MAL, que não representam o público geral. Títulos antigos passam por seleção: os lembrados recebem votos.</li></ul></details>`
  );

  const largura = () => Math.max(260, Math.min(1100, raiz.clientWidth - 34));

  function desenhar1() {
    const w = largura();
    const est = w < 560;
    const dados = serie.filter((d) => d.ano >= s.desde);
    const ymax = Math.max(...dados.map((d) => d.n));
    const alt = est ? 380 : 360;
    const px = (alt - 60) / ymax;
    // Rótulos no fim da linha, afastados para não colidir.
    const rot = FORMATOS.map((f) => ({f, n: get(fim, f)})).sort((a, b) => b.n - a.n);
    rot.forEach((r, i) => (r.y = i ? Math.min(r.n, rot[i - 1].y - 16 / px) : r.n));
    const plot = Plot.plot({
      width: w, height: alt, marginRight: est ? 68 : 80, marginLeft: 44, marginTop: 28,
      style: {background: "none", fontSize: "13px", overflow: "visible"},
      x: {label: null, tickFormat: "d", ticks: est ? 4 : 8, domain: [s.desde, fim]},
      y: {label: "títulos por ano", grid: true, domain: [Math.min(0, rot.at(-1).y), ymax], ticks: 6},
      marks: [
        Plot.ruleY([0], {stroke: "var(--axis)"}),
        Plot.line(dados.filter((d) => !COR[d.formato]), {x: "ano", y: "n", z: "formato", stroke: "var(--axis)", strokeWidth: 1.5}),
        Plot.line(dados.filter((d) => COR[d.formato]), {x: "ano", y: "n", z: "formato", stroke: (d) => COR[d.formato], strokeWidth: 2.5}),
        Plot.ruleX([s.ano], {stroke: "var(--ink-2)", strokeDasharray: "3,3"}),
        Plot.dot(dados.filter((d) => d.ano === s.ano), {
          x: "ano", y: "n", r: (d) => (COR[d.formato] ? 8 : 5), symbol: (d) => SIMBOLO[d.formato] ?? "circle",
          fill: (d) => COR[d.formato] ?? "var(--axis)", stroke: "var(--surface)", strokeWidth: 1.5
        }),
        ...[true, false].map((alvo) => Plot.text(rot.filter((d) => !!COR[d.f] === alvo), {x: () => fim, y: "y", text: (d) => NOME[d.f], dx: 10, textAnchor: "start", fill: "var(--ink)", fontWeight: alvo ? 700 : 400}))
      ],
      r: {type: "identity"},
      symbol: {type: "identity"},
      color: {type: "identity"}
    });
    plot.setAttribute("role", "img");
    plot.setAttribute("aria-label", resumo1.textContent);
    g1.replaceChildren(plot);
    g1.escala = plot.scale("x");
    g1.w = w;
  }

  g1.onpointermove = (e) => {
    if (!g1.escala) return;
    const r = g1.getBoundingClientRect();
    const a = Math.round(Math.min(fim, Math.max(s.desde, g1.escala.invert(e.clientX - r.left))));
    if (a !== s.ano) {
      s.ano = a;
      range.value = a;
      cursor();
    }
  };

  function cursor() {
    rotulo.textContent = `Ano ${s.ano}`;
    range.setAttribute("aria-valuetext", `${s.ano}`);
    leitura.textContent = `${s.ano}: ` + FORMATOS.map((f) => `${NOME[f]} ${nf.format(get(s.ano, f))}`).join(" · ");
    desenhar1();
  }

  async function atualizar() {
    s.ano = Math.max(s.ano, s.desde);
    range.min = s.desde;
    range.max = fim;
    range.value = s.ano;
    const sel = serie.filter((d) => d.ano >= s.desde);
    const total = sel.reduce((a, d) => a + d.n, 0);
    const pico = (f) => sel.filter((d) => d.formato === f).reduce((a, d) => (d.n > a.n ? d : a), {n: 0});
    const pt = pico("TV");
    const po = pico("ONA");
    resumo1.textContent = `A TV teve o pico de ${nf.format(pt.n)} títulos em ${pt.ano}; a ONA, de ${nf.format(po.n)} em ${po.ano}. Mova o ano para comparar.`;
    cursor();
    gravarURL(s);
    reset.disabled = s.desde === PADRAO.desde && s.votos === PADRAO.votos;

    const onde = `where ano >= ${s.desde} and score is not null and scored_by >= ${s.votos}`;
    const [m] = Array.from(await db.query(`select count(*)::int n, quantile_cont(score, 0.25) q1, quantile_cont(score, 0.5) md, quantile_cont(score, 0.75) q3 from d1 ${onde}`));
    const bins = Array.from(
      await db.query(`select (least(floor(score * 4), 39) / 4)::double b, count(*)::int n from d1 ${onde} group by 1 order by 1`),
      (d) => ({b: Number(d.b), n: Number(d.n)})
    );
    const n = Number(m.n);
    const doAno = FORMATOS.reduce((a, f) => a + get(fim, f), 0);
    kpis.replaceChildren(
      html`<div><dt>Títulos desde ${s.desde}</dt><dd>${nf.format(total)}</dd></div>`,
      html`<div><dt>Títulos em ${fim}</dt><dd>${nf.format(doAno)}</dd></div>`,
      html`<div><dt>ONA em ${fim}</dt><dd>${nf.format(Math.round((100 * get(fim, "ONA")) / doAno))}%<small>ONA ÷ títulos do ano</small></dd></div>`,
      html`<div><dt>Score mediano</dt><dd>${n ? nf2.format(m.md) : "–"}<small>${n ? `IQR ${nf2.format(m.q1)} a ${nf2.format(m.q3)}` : "sem títulos"}</small></dd></div>`
    );
    if (!n) {
      resumo2.textContent = "";
      g2.replaceChildren(html`<div class="estado">Nenhum título com esse corte de votos. Use “Limpar filtros”.</div>`);
      t2.replaceChildren();
    } else {
      resumo2.textContent = `Metade dos ${nf.format(n)} títulos com ${nf.format(s.votos)} votos ou mais fica entre ${nf2.format(m.q1)} e ${nf2.format(m.q3)}; a mediana é ${nf2.format(m.md)}.`;
      const plot = Plot.plot({
        width: largura(), height: 240, marginLeft: 48, marginTop: 32,
        style: {background: "none", fontSize: "13px"},
        x: {label: null, domain: [1, 10], ticks: 9},
        y: {label: "títulos", grid: true, tickFormat: (d) => nf.format(d)},
        marks: [
          Plot.rectY(bins, {x1: "b", x2: (d) => d.b + 0.25, y: "n", fill: "var(--axis)", insetLeft: 1, insetRight: 1}),
          Plot.ruleY([0], {stroke: "var(--axis)"}),
          Plot.ruleX([m.md], {stroke: "var(--ink)", strokeWidth: 2}),
          Plot.text([m.md], {x: (d) => d, frameAnchor: "top", dy: -18, text: (d) => `mediana ${nf2.format(d)}`, fill: "var(--ink)", fontWeight: 700})
        ]
      });
      plot.setAttribute("role", "img");
      plot.setAttribute("aria-label", resumo2.textContent);
      g2.replaceChildren(plot);
      t2.replaceChildren(tabela(["Score", "Títulos"], bins.map((d) => [`${nf2.format(d.b)} a ${nf2.format(d.b + 0.25)}`, nf.format(d.n)])));
    }
    const anos = [...new Set(sel.map((d) => d.ano))];
    t1.replaceChildren(tabela(["Ano", ...FORMATOS.map((f) => NOME[f])], anos.map((a) => [a, ...FORMATOS.map((f) => nf.format(get(a, f)))])));
  }

  selDesde.onchange = () => { s.desde = +selDesde.value; atualizar(); };
  selVotos.onchange = () => { s.votos = +selVotos.value; atualizar(); };
  range.oninput = () => { s.ano = +range.value; cursor(); };
  reset.onclick = () => {
    Object.assign(s, PADRAO);
    selDesde.value = s.desde;
    selVotos.value = s.votos;
    selDesde.focus();
    atualizar();
  };
  let w0 = raiz.clientWidth;
  new ResizeObserver(() => {
    if (raiz.clientWidth !== w0) {
      w0 = raiz.clientWidth;
      atualizar();
    }
  }).observe(raiz);
  await atualizar();
}
