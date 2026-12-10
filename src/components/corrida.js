import * as Plot from "npm:@observablehq/plot";
import {genero} from "./generos.js";
import {abrir, comBalao, curto, eixo, el, gravarURL, num, opcoes, semAnimacao} from "./base.js";

const INI = 1980, FIM = 2025, JANELA = 5, TOP = 10, ALT = 42;
const PADRAO = {tipo: "estudio", medida: "pessoas", ano: FIM};
const COR = ["var(--papel-a)", "var(--papel-b)"];

export function corrida(dados, raiz) {
  const {t} = abrir(dados);
  const s = {...PADRAO, ritmo: 900};
  const u = new URLSearchParams(location.search);
  if (u.get("tipo") === "genero") s.tipo = "genero";
  if (u.get("medida") === "n") s.medida = "n";
  if (+u.get("ano") >= INI && +u.get("ano") <= FIM) s.ano = Math.floor(+u.get("ano"));
  const fixos = {estudio: ["A-1 Pictures", "MAPPA"], genero: ["Action", "Fantasy"]};
  const nomeDe = (k) => (s.tipo === "genero" ? genero(k) : k);

  // Para cada ano, soma o que saiu nos 5 anos terminados nele.
  const cache = {};
  function tabela(tipo) {
    if (cache[tipo]) return cache[tipo];
    const campo = tipo === "estudio" ? "es" : "gs", porAno = new Map(), r = {};
    for (const a of t) {
      for (const k of a[campo]) {
        const m = porAno.get(k) ?? porAno.set(k, new Map()).get(k), d = m.get(a.ano) ?? m.set(a.ano, {n: 0, pessoas: 0, top: a}).get(a.ano);
        d.n++;
        d.pessoas += a.pessoas;
      }
    }
    for (let y = INI; y <= FIM; y++) {
      r[y] = new Map();
      for (const [k, m] of porAno) {
        const x = {k, n: 0, pessoas: 0, top: null};
        for (let i = y - JANELA + 1; i <= y; i++) {
          const d = m.get(i);
          if (!d) continue;
          x.n += d.n;
          x.pessoas += d.pessoas;
          if (!x.top || d.top.pessoas > x.top.pessoas) x.top = d.top;
        }
        if (x.n) r[y].set(k, x);
      }
    }
    return (cache[tipo] = r);
  }
  const ordenar = (y) => [...tabela(s.tipo)[y].values()].sort((a, b) => b[s.medida] - a[s.medida] || b.pessoas - a.pessoas || a.k.localeCompare(b.k));

  const titulo = el("h1", {class: "titulo"});
  const pista = el("ol", {class: "pista", style: `height:${TOP * ALT}px`});
  const grande = el("div", {class: "ano-grande", "aria-hidden": "true"});
  const play = el("button", {type: "button", class: "botao cheio play"});
  const range = el("input", {type: "range", min: INI, max: FIM, step: 1, "aria-label": "Ano"});
  const rotAno = el("output", {});
  const vel = opcoes("Velocidade", [[1600, "Lento"], [900, "Normal"], [450, "Rápido"]], s.ritmo, (v) => { s.ritmo = v; if (timer) { parar(); tocar(); } });
  const tipo = opcoes("O que corre", [["estudio", "Estúdios"], ["genero", "Gêneros"]], s.tipo, (v) => { s.tipo = v; pista.replaceChildren(); atualizar(); });
  const medida = opcoes("Medir por", [["pessoas", "Popularidade"], ["n", "Nº de animes"]], s.medida, (v) => { s.medida = v; atualizar(); });
  const legenda = el("div", {class: "ativos"});
  const traj = el("div", {class: "traj"});
  const nota = el("p", {class: "discreto"});

  raiz.replaceChildren(titulo, el("p", {class: "sub"}, "Aperte o play. Clique em até duas barras para acompanhar."),
    el("div", {class: "controles"}, tipo, medida, vel),
    el("section", {class: "cartao cima"}, el("div", {class: "comando"}, play, range, rotAno), el("div", {class: "arena"}, grande, pista)),
    el("section", {class: "cartao"}, el("header", {}, el("h2", {}, "Trajetória"), legenda), traj), nota);

  const dur = () => (semAnimacao() ? 0 : Math.min(700, s.ritmo * 0.85));
  function novaLinha(d) {
    const b = el("button", {type: "button", class: "carro"}, el("span", {class: "pos"}), el("span", {class: "nome"}), el("span", {class: "trilho"}, el("i"), el("span", {class: "valor"})));
    const li = el("li", {}, b);
    li.dataset.k = d.k;
    li.v = d[s.medida];
    if (pista.pronta) li.style.transform = `translateY(${TOP * ALT}px)`;
    comBalao(b, () => [nomeDe(li.d.k), `${curto(li.d.pessoas)} adições em listas · ${num(li.d.n)} ${li.d.n === 1 ? "anime" : "animes"}`, `Maior sucesso: ${li.d.top.nome}`]);
    b.onclick = () => fixar(li.dataset.k);
    return li;
  }
  function desenhar() {
    const ls = ordenar(s.ano).slice(0, TOP), max = Math.max(1, ...ls.map((d) => d[s.medida])), fx = fixos[s.tipo];
    pista.pronta = pista.children.length > 0;
    const nos = new Map([...pista.children].filter((e) => !e.saindo).map((e) => [e.dataset.k, e]));
    pista.style.setProperty("--dur", `${dur()}ms`);
    const ordem = ls.map((d, i) => {
      let li = nos.get(d.k);
      if (!li) {
        li = novaLinha(d);
        pista.append(li);
        li.getBoundingClientRect(); // fixa a posição inicial antes de animar
      }
      nos.delete(d.k);
      li.d = d;
      li.style.transform = `translateY(${i * ALT}px)`;
      const b = li.firstChild, [pos, nome, trilho] = b.children, [barra, valor] = trilho.children, c = fx.indexOf(d.k);
      pos.textContent = i + 1;
      nome.textContent = nomeDe(d.k);
      barra.style.width = `calc((100% - var(--sobra)) * ${(d[s.medida] / max).toFixed(4)})`;
      barra.style.background = c >= 0 ? COR[c] : "";
      b.setAttribute("aria-pressed", c >= 0 ? "true" : "false");
      b.setAttribute("aria-label", `${i + 1}º: ${nomeDe(d.k)}, ${curto(d[s.medida])}. ${c >= 0 ? "Deixar de acompanhar" : "Acompanhar"}`);
      contar(li, valor, d[s.medida]);
      return li;
    });
    for (const li of nos.values()) {
      li.saindo = true;
      li.style.transform = `translateY(${TOP * ALT}px)`;
      li.style.opacity = 0;
      setTimeout(() => li.remove(), dur() + 50);
    }
    // Parada, a ordem no DOM acompanha a visual (teclado e leitor de tela).
    clearTimeout(pista.espera);
    pista.espera = setTimeout(() => { if (!timer && !pista.contains(document.activeElement)) pista.append(...ordem.filter((li) => li.isConnected)); }, dur() + 80);
    grande.textContent = s.ano;
    range.value = s.ano;
    range.setAttribute("aria-valuetext", `${s.ano}`);
    rotAno.textContent = `${s.ano - JANELA + 1} a ${s.ano}`;
  }
  function contar(li, alvo, ate) {
    const de = li.v, t0 = performance.now(), d = dur();
    cancelAnimationFrame(li.raf);
    if (!d || de === ate) {
      li.v = ate;
      alvo.textContent = curto(ate);
      return;
    }
    const passo = (agora) => {
      const p = Math.max(0, Math.min(1, (agora - t0) / d));
      li.v = de + (ate - de) * p;
      alvo.textContent = curto(li.v);
      if (p < 1) li.raf = requestAnimationFrame(passo);
    };
    li.raf = requestAnimationFrame(passo);
  }
  function fixar(k) {
    const f = fixos[s.tipo], i = f.indexOf(k);
    if (i >= 0) f[i] = null; // o outro mantém a cor
    else f[f[0] ? 1 : 0] = k; // com os dois ocupados, troca o segundo
    atualizar();
  }
  function desenharTraj() {
    const f = fixos[s.tipo], tb = tabela(s.tipo), w = Math.max(260, traj.clientWidth), est = w < 560;
    legenda.replaceChildren(...f.map((k, i) => k && el("button", {type: "button", class: "chip", "aria-label": `Deixar de acompanhar ${nomeDe(k)}`, onclick: () => fixar(k)}, el("i", {class: i ? "q" : "c", style: `background:${COR[i]}`}), nomeDe(k), el("span", {"aria-hidden": "true"}, "×"))).filter(Boolean));
    const pts = f.flatMap((k, i) => (k ? Array.from({length: FIM - INI + 1}, (_, j) => ({y: INI + j, i, k, v: tb[INI + j].get(k)?.[s.medida] ?? 0})) : []));
    if (!pts.length) return traj.replaceChildren(el("div", {class: "estado"}, "Clique em uma barra acima para acompanhar."));
    // Começa um ano antes do primeiro sinal de qualquer acompanhado, sem décadas de linha em zero.
    const primeiro = Math.min(FIM, ...pts.filter((d) => d.v > 0).map((d) => d.y));
    const comeco = Math.max(INI, Math.min(FIM - 5, primeiro - 1));
    const vis = pts.filter((d) => d.y >= comeco);
    const linha = (i) => Plot.line(vis.filter((d) => d.i === i), {x: "y", y: "v", stroke: COR[i], strokeWidth: 2.5, strokeDasharray: i ? "7,3" : undefined});
    const p = Plot.plot({
      width: w, height: est ? 220 : 240, marginLeft: 64, marginRight: 16, marginTop: 14, style: {background: "none", fontSize: "13px", overflow: "visible"},
      x: {label: null, tickFormat: "d", ticks: Math.min(est ? 4 : 9, FIM - comeco), domain: [comeco, FIM]},
      y: {label: null, grid: true, ticks: 4, tickFormat: eixo, domain: [0, Math.max(1, ...pts.map((d) => d.v))], nice: true},
      marks: [Plot.ruleY([0], {stroke: "var(--axis)"}), Plot.ruleX([s.ano], {stroke: "var(--axis)"}), linha(0), linha(1),
        Plot.dot(vis.filter((d) => d.y === s.ano), {x: "y", y: "v", r: 6, symbol: (d) => (d.i ? "square" : "circle"), fill: (d) => COR[d.i], stroke: "var(--surface)", strokeWidth: 2}),
        Plot.tip(vis, Plot.pointer({x: "y", y: "v", maxRadius: 60, title: (d) => `${nomeDe(d.k)}\n${d.y}: ${curto(d.v)}`, fill: "var(--surface)", stroke: "var(--axis)"}))],
      symbol: {type: "identity"}, color: {type: "identity"}
    });
    p.setAttribute("role", "img");
    p.setAttribute("aria-label", `Trajetória de ${f.filter(Boolean).map(nomeDe).join(" e ")}, de ${comeco} a ${FIM}`);
    traj.replaceChildren(p);
  }

  let timer = null;
  const botao = () => (play.textContent = timer ? "Pausar" : s.ano >= FIM ? "Play" : "Continuar");
  function parar() {
    clearInterval(timer);
    timer = null;
    botao();
    gravarURL(s, PADRAO);
  }
  function tocar() {
    if (s.ano >= FIM) { s.ano = INI; atualizar(); }
    timer = setInterval(() => {
      if (!raiz.isConnected) return clearInterval(timer);
      s.ano++;
      atualizar();
      if (s.ano >= FIM) parar();
    }, s.ritmo);
    botao();
  }
  play.onclick = () => (timer ? parar() : tocar());
  range.oninput = () => { if (timer) parar(); s.ano = +range.value; atualizar(); };

  function atualizar() {
    titulo.textContent = `${s.tipo === "estudio" ? "Estúdio" : "Gênero"} nº 1 em ${s.ano}: ${nomeDe(ordenar(s.ano)[0].k)}`;
    nota.textContent = s.medida === "n" ? "Animes lançados nos 5 anos até a data." : "Soma das pessoas que têm na lista os animes lançados nos 5 anos até a data. Animes recentes ainda estão ganhando público.";
    desenhar();
    desenharTraj();
    botao();
    if (!timer) gravarURL(s, PADRAO);
  }
  let w0 = traj.clientWidth;
  new ResizeObserver(() => { if (traj.clientWidth !== w0) { w0 = traj.clientWidth; desenharTraj(); } }).observe(traj);
  atualizar();
}
