import {abrir, curto, el, gravarURL, nota, num, opcoes, semAcento} from "./base.js";

const PADRAO = {tipo: "anime", a: "", b: ""};
const INICIO = {anime: ["16498", "5114"], estudio: ["Madhouse", "MAPPA"]}; // Attack on Titan e Fullmetal Alchemist: Brotherhood

export function duelo(dados, raiz) {
  const {t, porId} = abrir(dados);
  const est = new Map();
  for (const a of t) for (const k of a.es) (est.get(k) ?? est.set(k, []).get(k)).push(a);
  const estudios = new Map([...est].map(([k, ls]) => {
    const com = ls.filter((a) => a.nota), soma = (c, l = ls) => l.reduce((x, a) => x + a[c], 0);
    return [k, {id: k, nome: k, pessoas: soma("pessoas"), n: ls.length, nota: com.length ? soma("nota", com) / com.length : 0, fav: soma("fav"), top: ls[0], de: Math.min(...ls.map((a) => a.ano))}];
  }));
  const bases = {
    anime: {
      lista: t, pega: (id) => porId.get(+id), info: (a) => `${a.ano} · ${a.ep ? `${num(a.ep)} ep.` : "–"} · ${a.es[0] ?? "–"}`,
      campos: [["pessoas", "Pessoas na lista", curto], ["nota", "Nota", nota, 10], ["fav", "Favoritos", curto]]
    },
    estudio: {
      lista: [...estudios.values()].sort((a, b) => b.pessoas - a.pessoas), pega: (k) => estudios.get(k), info: (d) => `desde ${d.de} · maior sucesso: ${d.top.nome}`,
      campos: [["pessoas", "Popularidade somada", curto], ["nota", "Nota média", nota, 10], ["n", "Animes lançados", num], ["fav", "Favoritos", curto]]
    }
  };
  for (const k in bases) bases[k].busca = bases[k].lista.map((d) => semAcento(`${d.nome} ${d.original ?? ""}`));
  const s = {...PADRAO};
  const u = new URLSearchParams(location.search);
  if (u.get("tipo") === "estudio") s.tipo = "estudio";
  const base = () => bases[s.tipo];
  function iniciar(a, b) {
    s.a = base().pega(a) ? a : INICIO[s.tipo][0];
    s.b = base().pega(b) && b !== s.a ? b : INICIO[s.tipo].find((x) => x !== s.a);
  }
  iniciar(u.get("a"), u.get("b"));

  const titulo = el("h1", {class: "titulo", "aria-live": "polite"}), placar = el("div", {class: "placar"}), linhas = el("div", {});
  const campo = {a: criar("a"), b: criar("b")};
  const tipo = opcoes("Comparar", [["anime", "Animes"], ["estudio", "Estúdios"]], s.tipo, (v) => { s.tipo = v; iniciar(); atualizar(); });
  const sortear = el("button", {type: "button", class: "botao cheio"}, "Sortear duelo");
  const trocar = el("button", {type: "button", class: "botao"}, "Trocar lados");
  sortear.onclick = () => {
    const ls = base().lista.slice(0, s.tipo === "anime" ? 300 : 60), i = Math.floor(Math.random() * ls.length), j = (i + 1 + Math.floor(Math.random() * (ls.length - 1))) % ls.length;
    s.a = String(ls[i].id);
    s.b = String(ls[j].id);
    atualizar();
  };
  trocar.onclick = () => { [s.a, s.b] = [s.b, s.a]; atualizar(); };
  raiz.replaceChildren(titulo, el("p", {class: "sub"}, "Digite um nome ou sorteie."), el("div", {class: "controles"}, tipo, sortear, trocar),
    el("div", {class: "cantos"}, campo.a.el, el("span", {class: "vs", "aria-hidden": "true"}, "×"), campo.b.el),
    el("section", {class: "cartao"}, placar, linhas));

  // Busca com sugestões, por mouse ou teclado.
  function criar(lado) {
    const idl = `lista-${lado}`, inp = el("input", {type: "text", id: `busca-${lado}`, role: "combobox", autocomplete: "off", "aria-expanded": "false", "aria-controls": idl, "aria-autocomplete": "list"});
    const lista = el("ul", {id: idl, role: "listbox", class: "sugestoes", hidden: true, "aria-label": "Sugestões"}), info = el("p", {class: "discreto"}), rot = el("label", {for: `busca-${lado}`});
    let ops = [], foco = -1;
    const fechar = () => {
      lista.hidden = true;
      foco = -1;
      inp.setAttribute("aria-expanded", "false");
      inp.removeAttribute("aria-activedescendant");
    };
    const escolher = (d) => {
      const id = String(d.id), outro = lado === "a" ? "b" : "a";
      if (s[outro] === id) s[outro] = s[lado]; // escolher o mesmo nos dois troca os lados
      s[lado] = id;
      fechar();
      atualizar();
    };
    const marcar = (i) => {
      foco = i;
      [...lista.children].forEach((li, j) => li.setAttribute("aria-selected", j === i ? "true" : "false"));
      inp.setAttribute("aria-activedescendant", `${idl}-${i}`);
      lista.children[i].scrollIntoView({block: "nearest"});
    };
    const buscar = (tudo) => {
      const q = tudo === true ? "" : semAcento(inp.value.trim()), b = base();
      ops = [];
      for (let i = 0; i < b.lista.length && ops.length < 8; i++) if (!q || b.busca[i].includes(q)) ops.push(b.lista[i]);
      lista.replaceChildren(...(ops.length ? ops.map((d, i) => {
        const li = el("li", {role: "option", id: `${idl}-${i}`, "aria-selected": "false"}, el("span", {}, d.nome), el("small", {}, s.tipo === "anime" ? `${d.ano}` : `${num(d.n)} ${d.n === 1 ? "anime" : "animes"}`));
        li.onpointerdown = (e) => e.preventDefault(); // não tira o foco do campo
        li.onclick = () => escolher(d);
        return li;
      }) : [el("li", {class: "vazio"}, "Nada encontrado")]));
      lista.hidden = false;
      foco = -1;
      inp.setAttribute("aria-expanded", "true");
    };
    inp.onclick = () => { inp.select(); buscar(true); };
    inp.oninput = buscar;
    inp.onblur = () => { fechar(); inp.value = base().pega(s[lado]).nome; };
    inp.onkeydown = (e) => {
      if (e.key === "Escape") fechar();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (lista.hidden) buscar(true);
        if (ops.length) marcar(e.key === "ArrowDown" ? (foco + 1) % ops.length : (foco <= 0 ? ops.length : foco) - 1);
      }
      if (e.key === "Enter" && !lista.hidden && ops.length) {
        e.preventDefault();
        escolher(ops[Math.max(0, foco)]);
      }
    };
    return {el: el("div", {class: `canto ${lado}`}, rot, el("div", {class: "combo"}, inp, lista), info), inp, info, rot};
  }

  function atualizar() {
    const b = base(), A = b.pega(s.a), B = b.pega(s.b), ini = s.a === INICIO[s.tipo][0] && s.b === INICIO[s.tipo][1];
    gravarURL(ini ? {...s, a: "", b: ""} : s, PADRAO);
    tipo.marcar(s.tipo);
    for (const [l, d] of [["a", A], ["b", B]]) {
      campo[l].inp.value = d.nome;
      campo[l].info.textContent = b.info(d);
      campo[l].rot.textContent = `${s.tipo === "anime" ? "Anime" : "Estúdio"} ${l.toUpperCase()}`;
    }
    const pontos = {a: 0, b: 0}, velhas = new Map([...linhas.children].map((e) => [e.dataset.k, e]));
    linhas.replaceChildren(...b.campos.map(([k, nome, f, max]) => {
      const x = A[k], y = B[k], m = max ?? Math.max(1, x, y), fx = f(x), fy = f(y), vence = fx === fy ? "" : x > y ? "a" : "b"; // empata se os valores mostrados são iguais
      if (vence) pontos[vence]++;
      const id = `${s.tipo}-${k}`;
      const e = velhas.get(id) ?? el("div", {class: "duelo-linha"}, el("h3", {}), el("strong", {class: "va"}), el("span", {class: "ta"}, el("i")), el("span", {class: "tb"}, el("i")), el("strong", {class: "vb"}));
      e.dataset.k = id;
      const [h, va, ta, tb, vb] = e.children;
      h.textContent = nome;
      va.textContent = fx;
      vb.textContent = fy;
      va.classList.toggle("vence", vence === "a");
      vb.classList.toggle("vence", vence === "b");
      ta.firstChild.style.width = `${(100 * x) / m}%`;
      tb.firstChild.style.width = `${(100 * y) / m}%`;
      return e;
    }));
    placar.replaceChildren(el("span", {class: "pa"}, `${pontos.a}`), el("span", {class: "x"}, "×"), el("span", {class: "pb"}, `${pontos.b}`));
    titulo.textContent = pontos.a === pontos.b ? `${A.nome} e ${B.nome} empatam` : pontos.a > pontos.b ? `${A.nome} vence ${B.nome}` : `${B.nome} vence ${A.nome}`;
  }
  atualizar();
}
