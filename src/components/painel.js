import {genero} from "./generos.js";
import {FORMATO, abrir, barras, busca, capa, capasLigadas, comBalao, curto, el, ficha, gravarURL, ligarCapas, nota, num, opcoes} from "./base.js";

const INI = 1960, FIM = 2025, MIN_NOTA = 10000, CURTA = 8, LONGA = 20;
const PADRAO = {de: INI, ate: FIM, formato: "", genero: "", estudio: "", ordem: "pessoas", estudios: "pessoas", generos: "n", n: 15, ne: CURTA, ng: CURTA, temporadas: "juntar"};
const DECADAS = [["Tudo", INI, FIM], ["Anos 80", 1980, 1989], ["Anos 90", 1990, 1999], ["Anos 2000", 2000, 2009], ["Anos 2010", 2010, 2019], ["2020 em diante", 2020, FIM]];
const ORDEM = [["pessoas", "Mais populares"], ["nota", "Melhor nota"], ["fav", "Mais favoritos"]];
const DESTAQUE = {pessoas: "o mais popular", nota: "o mais bem avaliado", fav: "o mais favoritado"};
const COLETIVO = {"": "os animes", TV: "as séries de TV", Movie: "os filmes", ONA: "os animes web", OVA: "os OVAs", Special: "os especiais"};
const NS = "http://www.w3.org/2000/svg";

export function painel(dados, raiz) {
  const {t, series} = abrir(dados);
  const s = {...PADRAO};
  const generos = [...new Set(t.flatMap((a) => a.gs))].sort((a, b) => genero(a).localeCompare(genero(b), "pt-BR"));
  const estudios = new Set(t.flatMap((a) => a.es));
  const u = new URLSearchParams(location.search);
  const ano = (k) => { const v = +u.get(k); return u.has(k) && Number.isInteger(v) && v >= INI && v <= FIM ? v : s[k]; };
  s.de = ano("de");
  s.ate = ano("ate");
  if (s.de > s.ate) [s.de, s.ate] = [s.ate, s.de];
  if (Object.hasOwn(FORMATO, u.get("formato"))) s.formato = u.get("formato");
  if (generos.includes(u.get("genero"))) s.genero = u.get("genero");
  if (estudios.has(u.get("estudio"))) s.estudio = u.get("estudio");
  if (ORDEM.some(([k]) => k === u.get("ordem"))) s.ordem = u.get("ordem");
  if (u.get("estudios") === "n") s.estudios = "n";
  if (u.get("generos") === "media") s.generos = "media";
  if (u.get("n") === "30") s.n = 30;
  if (u.get("ne") === `${LONGA}`) s.ne = LONGA;
  if (u.get("ng") === `${LONGA}`) s.ng = LONGA;
  if (u.get("temporadas") === "separar") s.temporadas = "separar";

  // Cada gráfico ignora o próprio filtro, para as outras opções continuarem visíveis.
  const filtra = (menos) => t.filter((a) => (menos === "ano" || (a.ano >= s.de && a.ano <= s.ate)) && (!s.formato || a.formato === s.formato)
    && (menos === "genero" || !s.genero || a.gs.includes(s.genero)) && (menos === "estudio" || !s.estudio || a.es.includes(s.estudio)));
  // O catálogo vem por popularidade, então o primeiro de cada grupo é o mais popular.
  const agrupa = (ls, campo) => {
    const m = new Map();
    for (const a of ls) {
      for (const k of a[campo]) {
        const d = m.get(k) ?? m.set(k, {k, n: 0, pessoas: 0, top: a}).get(k);
        d.n++;
        d.pessoas += a.pessoas;
      }
    }
    for (const d of m.values()) d.media = d.pessoas / d.n;
    return [...m.values()];
  };
  // Com temporadas juntas, fica a primeira parte de cada série na ordem já escolhida.
  const juntar = (ls) => {
    if (s.temporadas !== "juntar") return ls.map((a) => ({a, n: 1}));
    const vistos = new Map(), r = [];
    for (const a of ls) {
      if (!a.serie) { r.push({a, n: 1}); continue; }
      const d = vistos.get(a.serie);
      if (d) d.n++;
      else { const x = {a, n: 1}; vistos.set(a.serie, x); r.push(x); }
    }
    return r;
  };
  const muda = (x) => { Object.assign(s, x); atualizar(); };

  const anos = () => Array.from({length: FIM - INI + 1}, (_, i) => el("option", {value: INI + i}, `${INI + i}`));
  const selDe = el("select", {}, anos()), selAte = el("select", {}, anos());
  const selF = el("select", {}, el("option", {value: ""}, "Todos"), Object.entries(FORMATO).map(([v, n]) => el("option", {value: v}, n)));
  const selG = el("select", {}, el("option", {value: ""}, "Todos"), generos.map((g) => el("option", {value: g}, genero(g))));
  selDe.onchange = () => muda({de: +selDe.value, ate: Math.max(+selDe.value, s.ate)});
  selAte.onchange = () => muda({ate: +selAte.value, de: Math.min(+selAte.value, s.de)});
  selF.onchange = () => muda({formato: selF.value});
  selG.onchange = () => muda({genero: selG.value});
  const decadas = opcoes("Período", DECADAS.map(([n]) => [n, n]), "Tudo", (n) => { const [, de, ate] = DECADAS.find((d) => d[0] === n); muda({de, ate}); });
  const sortear = el("button", {type: "button", class: "botao cheio"}, "Sortear um anime");
  const procurar = busca({id: "busca-painel", rotulo: "Buscar", dica: "Nome do anime", lista: t, texto: (a) => `${a.nome} ${a.original ?? ""}`, detalhe: (a) => `${a.ano}`, aoEscolher: (a) => mostrar(a)});
  const ativos = el("div", {class: "ativos", "aria-live": "polite"});

  const kpi = (rot) => { const v = el("dd", {}), e = el("div", {}, el("dt", {}, rot), v); e.v = v; return e; };
  const k1 = kpi("Animes"), k2 = kpi("Nota média"), k3 = kpi("Estúdio nº 1"), k4 = kpi("Gênero nº 1");
  const titulo = el("h1", {class: "titulo", "aria-live": "polite"});
  const linha = el("div", {class: "linha-tempo"}), notas = el("div", {class: "linha-nota"});
  const topL = el("ol", {class: "barras"}), estL = el("ol", {class: "barras"}), genL = el("ol", {class: "barras"});
  const mais = el("button", {type: "button", class: "botao"}), maisE = el("button", {type: "button", class: "botao"}), maisG = el("button", {type: "button", class: "botao"});
  const ordem = opcoes("Ordenar animes por", ORDEM, s.ordem, (v) => muda({ordem: v}));
  const medida = opcoes("Medir estúdios por", [["pessoas", "Popularidade"], ["n", "Nº de animes"]], s.estudios, (v) => muda({estudios: v}));
  const medidaG = opcoes("Medir gêneros por", [["n", "Nº de animes"], ["media", "Público médio"]], s.generos, (v) => muda({generos: v}));
  const temporadas = el("input", {type: "checkbox", id: "juntar"}), capas = el("input", {type: "checkbox", id: "capas"});
  temporadas.onchange = () => muda({temporadas: temporadas.checked ? "juntar" : "separar"});
  capas.checked = capasLigadas();
  capas.onchange = () => { ligarCapas(capas.checked); topL.replaceChildren(); atualizar(); };
  const notaTop = el("p", {class: "discreto"}), notaG = el("p", {class: "discreto"}), notaRodape = el("p", {class: "discreto"});
  const dlg = el("dialog", {class: "ficha-modal", "aria-label": "Detalhes do anime"});
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  const cartao = (cls, nome, controle, ...resto) => el("section", {class: `cartao ${cls}`}, el("header", {}, el("h2", {}, nome), controle), ...resto);

  raiz.replaceChildren(
    el("div", {class: "abertura"}, titulo, el("p", {class: "sub"}, "Clique em qualquer barra para explorar. Estúdios e gêneros filtram o painel inteiro.")),
    el("div", {class: "controles"}, decadas,
      el("label", {}, "De", selDe), el("label", {}, "Até", selAte), el("label", {}, "Formato", selF), el("label", {}, "Gênero", selG), procurar, sortear),
    ativos,
    el("dl", {class: "numeros"}, k1, k2, k3, k4),
    el("div", {class: "grade tempo"},
      cartao("", "Animes lançados por ano", el("span", {class: "discreto"}, "arraste para escolher um período"), linha),
      cartao("", "Nota média por ano", null, notas, notaRodape)),
    el("div", {class: "grade"},
      cartao("top", "Ranking de animes", ordem, topL, notaTop,
        el("div", {class: "rodape"}, mais, el("label", {class: "marcar"}, temporadas, "Juntar temporadas"), el("label", {class: "marcar"}, capas, "Mostrar capas"))),
      el("div", {class: "coluna"}, cartao("", "Estúdios", medida, estL, el("div", {class: "rodape"}, maisE)), cartao("", "Gêneros", medidaG, genL, notaG, el("div", {class: "rodape"}, maisG)))),
    dlg
  );

  function mostrar(a, ...extra) {
    const filtrar = a.es.length ? el("button", {type: "button", class: "botao", onclick: () => { dlg.close(); muda({estudio: a.es[0]}); }}, `Ver tudo de ${a.es[0]}`) : null;
    dlg.replaceChildren(el("button", {type: "button", class: "fechar", "aria-label": "Fechar", onclick: () => dlg.close()}, "×"), ...ficha(a, [...extra, filtrar], series.get(a.serie) ?? []));
    if (!dlg.open) dlg.showModal();
  }
  function sorteio(menos) {
    const ls = filtra(), bons = ls.filter((a) => a.nota >= 7.5 && a.pessoas >= MIN_NOTA);
    const pool = (bons.length > 1 ? bons : ls).filter((a) => a !== menos);
    const a = pool.length ? pool[Math.floor(Math.random() * pool.length)] : menos;
    if (a) mostrar(a, pool.length ? el("button", {type: "button", class: "botao cheio", onclick: () => sorteio(a)}, "Sortear outro") : null);
  }
  sortear.onclick = () => sorteio();
  mais.onclick = () => muda({n: s.n === 15 ? 30 : 15});
  maisE.onclick = () => muda({ne: s.ne === CURTA ? LONGA : CURTA});
  maisG.onclick = () => muda({ng: s.ng === CURTA ? LONGA : CURTA});

  // Título que responde: quem lidera o recorte, dito com os filtros escolhidos.
  function frase(top) {
    if (!top) return [el("span", {}, "Nenhum anime com esses filtros")];
    const periodo = s.de === INI && s.ate === FIM ? "" : DECADAS.find(([, a, b]) => a === s.de && b === s.ate && a !== INI)?.[0].replace("Anos", "dos anos").replace("2020 em diante", "de 2020 em diante")
      ?? (s.de === s.ate ? `de ${s.de}` : `de ${s.de} a ${s.ate}`);
    const grupo = [COLETIVO[s.formato], s.genero ? `de ${genero(s.genero).toLowerCase()}` : "", s.estudio ? `de ${s.estudio}` : "", periodo].filter(Boolean).join(" ");
    const sem = !s.formato && !s.genero && !s.estudio && !periodo;
    return [el("span", {class: "destaque"}, top.nome), sem ? ` é ${DESTAQUE[s.ordem].replace("o mais", "o anime mais")}` : ` é ${DESTAQUE[s.ordem]} entre ${grupo}`];
  }

  // Colunas por ano: arrastar escolhe o período, clicar escolhe um ano.
  let arrasto = null;
  function desenharLinha(ls) {
    const w = Math.max(240, linha.clientWidth), h = w < 560 ? 120 : 150, base = h - 22, n = FIM - INI + 1, passo = w / n;
    const cont = new Map(), top = new Map();
    for (const a of ls) {
      cont.set(a.ano, (cont.get(a.ano) ?? 0) + 1);
      if (!top.has(a.ano)) top.set(a.ano, a);
    }
    const max = Math.max(1, ...cont.values());
    const svg = document.createElementNS(NS, "svg");
    const no = (tag, at, pai = svg) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); pai.append(e); return e; };
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `Animes lançados por ano. Período escolhido: ${s.de} a ${s.ate}. Pelo teclado, use os campos De e Até.`);
    for (let i = 0; i < n; i++) {
      const a = INI + i, v = cont.get(a) ?? 0, alt = (v / max) * (base - 8), dentro = a >= s.de && a <= s.ate;
      const g = no("g", {class: "ano"});
      no("rect", {x: i * passo, y: 0, width: passo, height: base, fill: "transparent"}, g);
      if (v) no("rect", {x: i * passo + passo * 0.1, y: base - alt, width: passo * 0.8, height: alt, rx: Math.min(3, passo / 4), class: dentro ? "dentro" : "fora"}, g);
      comBalao(g, () => [`${a}: ${num(v)} ${v === 1 ? "anime" : "animes"}`, top.get(a) ? `Mais popular: ${top.get(a).nome}` : null]);
      if (a % (w < 560 ? 20 : 10) === 0) no("text", {x: i ? i * passo + passo / 2 : 0, y: h - 5, "text-anchor": i ? "middle" : "start"}).textContent = a;
    }
    no("line", {x1: 0, x2: w, y1: base + 0.5, y2: base + 0.5, class: "base"});
    linha.replaceChildren(svg);
  }
  const anoEm = (e) => { const r = linha.getBoundingClientRect(); return Math.max(INI, Math.min(FIM, INI + Math.floor(((e.clientX - r.left) / r.width) * (FIM - INI + 1)))); };
  linha.onpointerdown = (e) => {
    if (e.button) return;
    arrasto = anoEm(e);
    linha.setPointerCapture(e.pointerId);
    muda({de: arrasto, ate: arrasto});
  };
  linha.onpointermove = (e) => {
    if (arrasto === null) return;
    const a = anoEm(e), de = Math.min(a, arrasto), ate = Math.max(a, arrasto);
    if (de !== s.de || ate !== s.ate) muda({de, ate});
  };
  linha.onpointerup = linha.onpointercancel = () => (arrasto = null);

  // Nota média por ano, no mesmo eixo de anos e com o mesmo período destacado.
  function desenharNotas(ls) {
    const w = Math.max(240, notas.clientWidth), h = w < 560 ? 120 : 150, topo = 10, base = h - 22, esq = 30;
    const soma = new Map();
    for (const a of ls) if (a.nota) { const d = soma.get(a.ano) ?? soma.set(a.ano, {n: 0, s: 0}).get(a.ano); d.n++; d.s += a.nota; }
    // Recorte grande: só anos com 5 ou mais animes, para não oscilar à toa. Recorte pequeno: todos os anos com nota.
    const minimo = ls.length > 300 ? 5 : 1;
    notaRodape.textContent = minimo > 1 ? "Anos com menos de 5 animes ficam de fora." : "Poucos animes no filtro: cada ponto pode ser um anime só.";
    const pts = [...soma].filter(([, d]) => d.n >= minimo).map(([a, d]) => ({a, v: d.s / d.n, n: d.n})).sort((x, y) => x.a - y.a);
    if (pts.length < 2) return notas.replaceChildren(el("div", {class: "estado"}, "Poucos animes para traçar a nota ao longo dos anos."));
    const lo = Math.floor(Math.min(...pts.map((d) => d.v)) * 2) / 2, hi = Math.ceil(Math.max(...pts.map((d) => d.v)) * 2) / 2 || lo + 0.5;
    const x = (a) => esq + ((a - INI) / (FIM - INI)) * (w - esq - 6), y = (v) => base - ((v - lo) / Math.max(0.5, hi - lo)) * (base - topo);
    const svg = document.createElementNS(NS, "svg");
    const no = (tag, at, pai = svg) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); pai.append(e); return e; };
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("role", "img");
    const ini = pts[0], fim = pts.at(-1);
    svg.setAttribute("aria-label", `Nota média por ano: ${nota(ini.v)} em ${ini.a} e ${nota(fim.v)} em ${fim.a}.`);
    for (const v of [lo, hi]) {
      no("line", {x1: esq, x2: w, y1: y(v), y2: y(v), class: "grade-linha"});
      no("text", {x: esq - 6, y: y(v) + 4, "text-anchor": "end"}).textContent = nota(v).replace(/0$/, "");
    }
    // Trecho fora do período em cinza, dentro na cor do dado.
    const caminho = (ps) => ps.map((d, i) => `${i ? "L" : "M"}${x(d.a).toFixed(1)},${y(d.v).toFixed(1)}`).join("");
    no("path", {d: caminho(pts), class: "fora"});
    const dentro = pts.filter((d) => d.a >= s.de && d.a <= s.ate);
    if (dentro.length > 1) no("path", {d: caminho(dentro), class: "dentro"});
    for (const d of pts) {
      const g = no("g", {class: "ponto"});
      no("rect", {x: x(d.a) - 5, y: topo, width: 10, height: base - topo, fill: "transparent"}, g);
      no("circle", {cx: x(d.a), cy: y(d.v), r: d.a >= s.de && d.a <= s.ate ? 2.6 : 0}, g);
      comBalao(g, () => [`${d.a}: nota média ${nota(d.v)}`, `${num(d.n)} ${d.n === 1 ? "anime" : "animes"} com nota`]);
    }
    for (const a of [1960, 1980, 2000, 2020]) if (a >= INI) no("text", {x: x(a), y: h - 5, "text-anchor": a === INI ? "start" : "middle"}).textContent = a;
    no("line", {x1: esq, x2: w, y1: base + 0.5, y2: base + 0.5, class: "base"});
    notas.replaceChildren(svg);
  }

  function atualizar() {
    gravarURL(s, PADRAO);
    selDe.value = s.de;
    selAte.value = s.ate;
    selF.value = s.formato;
    selG.value = s.genero;
    temporadas.checked = s.temporadas === "juntar";
    decadas.marcar(DECADAS.find(([, a, b]) => a === s.de && b === s.ate)?.[0]);
    ordem.marcar(s.ordem);
    medida.marcar(s.estudios);
    medidaG.marcar(s.generos);

    const chip = (txt, limpa) => el("button", {type: "button", class: "chip", "aria-label": `Remover filtro ${txt}`, onclick: () => muda(limpa)}, txt, el("span", {"aria-hidden": "true"}, "×"));
    const chips = [
      s.de !== INI || s.ate !== FIM ? chip(s.de === s.ate ? `${s.de}` : `${s.de} a ${s.ate}`, {de: INI, ate: FIM}) : null,
      s.formato ? chip(FORMATO[s.formato], {formato: ""}) : null,
      s.genero ? chip(genero(s.genero), {genero: ""}) : null,
      s.estudio ? chip(s.estudio, {estudio: ""}) : null
    ].filter(Boolean);
    const limpar = el("button", {type: "button", class: "limpar", onclick: () => muda({de: INI, ate: FIM, formato: "", genero: "", estudio: ""})}, "Limpar tudo");
    ativos.replaceChildren(...(chips.length ? [el("span", {class: "discreto"}, "Filtros:"), ...chips, limpar] : [el("span", {class: "discreto"}, "Dica: clique em um estúdio ou gênero para filtrar o painel.")]));

    const ls = filtra(), com = ls.filter((a) => a.nota);
    // Cada destaque segue a medida padrão da sua lista: estúdio por popularidade, gênero por nº de animes.
    const lider = (gs, c) => gs.reduce((a, d) => (d[c] > (a?.[c] ?? 0) ? d : a), null)?.k;
    const g1 = s.genero || lider(agrupa(ls, "gs"), "n");
    k1.v.textContent = num(ls.length);
    k2.v.textContent = com.length ? nota(com.reduce((a, d) => a + d.nota, 0) / com.length) : "–";
    k3.v.textContent = s.estudio || lider(agrupa(ls, "es"), "pessoas") || "–";
    k4.v.textContent = g1 ? genero(g1) : "–";
    k3.firstChild.textContent = s.estudio ? "Estúdio escolhido" : "Estúdio nº 1";
    k4.firstChild.textContent = s.genero ? "Gênero escolhido" : "Gênero nº 1";
    sortear.disabled = !ls.length;

    desenharLinha(filtra("ano"));
    desenharNotas(filtra("ano"));

    const pool = s.ordem === "nota" ? ls.filter((a) => a.pessoas >= MIN_NOTA && a.nota) : ls;
    const ordenados = juntar([...pool].sort((a, b) => b[s.ordem] - a[s.ordem] || b.pessoas - a.pessoas));
    const top = ordenados.slice(0, s.n);
    titulo.replaceChildren(...frase(top[0]?.a));
    notaTop.textContent = !top.length ? "Nenhum anime com esses filtros. Remova um deles acima."
      : {pessoas: "Pessoas que têm o anime na lista do MyAnimeList.", nota: "Nota de 0 a 10. Só animes com 10 mil pessoas ou mais.", fav: "Pessoas que marcaram o anime como favorito."}[s.ordem]
        + (s.temporadas === "juntar" ? " Cada série aparece uma vez, pela parte que lidera." : "");
    barras(topL, top.map(({a, n}) => ({k: a.id, nome: a.nome, v: a[s.ordem], rotulo: s.ordem === "nota" ? nota(a.nota) : curto(a[s.ordem]), a, capa: () => capa(a), extra: n > 1 ? `+${n - 1}` : null})), {
      max: s.ordem === "nota" ? 10 : undefined, podio: true, aoClicar: (d) => mostrar(d.a),
      rotulo: (d, p) => `${p}º: ${d.nome}${d.extra ? ` e mais ${d.extra.slice(1)} da mesma série` : ""}, ${d.rotulo}. Abrir detalhes`,
      dica: ({a, extra}) => [a.nome, `Nota ${nota(a.nota)} · ${curto(a.pessoas)} pessoas`, `${a.ano} · ${a.es[0] ?? "estúdio não informado"}`, extra ? `${extra.slice(1)} outras partes da série no filtro` : null, "Clique para ver detalhes"]
    });
    mais.textContent = s.n === 15 ? "Mostrar 30" : "Mostrar 15";
    mais.hidden = ordenados.length <= 15;

    const listar = (lista, botao, campo, gs, medir, nome, n, fmt) => {
      const o = gs.sort((a, b) => b[medir] - a[medir] || b.pessoas - a.pessoas), vis = o.slice(0, n), i = o.findIndex((d) => d.k === s[campo]);
      if (i >= n) vis.push(o[i]); // o escolhido aparece mesmo fora da lista
      barras(lista, vis.map((d) => ({k: d.k, nome: nome(d.k), v: d[medir], rotulo: fmt(d[medir]), pos: o.indexOf(d) + 1, d})), {
        ativo: s[campo], aoClicar: (x) => muda({[campo]: s[campo] === x.k ? "" : x.k}), rotulo: (x, p) => `${p}º: ${x.nome}, ${x.rotulo}. Filtrar o painel`,
        dica: (x) => [x.nome, `${num(x.d.n)} ${x.d.n === 1 ? "anime" : "animes"} · ${curto(x.d.media)} pessoas por anime`, `Mais popular: ${x.d.top.nome}`]
      });
      botao.textContent = n === CURTA ? `Ver mais ${campo === "estudio" ? "estúdios" : "gêneros"}` : "Ver menos";
      botao.hidden = o.length <= CURTA;
    };
    listar(estL, maisE, "estudio", agrupa(filtra("estudio"), "es"), s.estudios, (x) => x, s.ne, (v) => (s.estudios === "n" ? num(v) : curto(v)));
    listar(genL, maisG, "genero", agrupa(filtra("genero"), "gs"), s.generos, genero, s.ng, (v) => (s.generos === "n" ? num(v) : curto(v)));
    notaG.textContent = s.generos === "n" ? "Quantos animes têm o gênero. Um anime pode ter vários." : "Média de pessoas com cada anime do gênero na lista.";
  }

  let w0 = linha.clientWidth;
  new ResizeObserver(() => { if (linha.clientWidth !== w0) { w0 = linha.clientWidth; desenharLinha(filtra("ano")); desenharNotas(filtra("ano")); } }).observe(raiz);
  atualizar();
}
