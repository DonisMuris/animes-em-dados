// Peças usadas por Painel, Corrida e Duelo.
import {genero} from "./generos.js";

export const FORMATO = {TV: "Série de TV", Movie: "Filme", ONA: "Web (ONA)", OVA: "Vídeo (OVA)", Special: "Especial"};
const nf = new Intl.NumberFormat("pt-BR");
const nfNota = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const nf1 = new Intl.NumberFormat("pt-BR", {maximumFractionDigits: 1});
export const num = (v) => nf.format(v);
export const nota = (v) => (v ? nfNota.format(v) : "–");
const nfMi = new Intl.NumberFormat("pt-BR", {minimumFractionDigits: 1, maximumFractionDigits: 1});
export const eixo = (v) => (v >= 1e6 ? `${nf1.format(v / 1e6)} mi` : v >= 1e3 ? `${nf1.format(v / 1e3)} mil` : nf.format(v));
export const curto = (v) => (v >= 1e6 ? `${nfMi.format(v / 1e6)} mi` : v >= 1e4 ? `${nf.format(Math.round(v / 1e3))} mil` : nf.format(Math.round(v)));
export const semAnimacao = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Cria elementos sem innerHTML: os nomes vêm do dataset.
export function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...filhos.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

export function abrir(d) {
  const t = d.t.map(([id, nome, original, f, ano, pessoas, n, fav, es, gs, ep, capa, serie]) => ({
    id, nome, original: original || null, formato: d.formatos[f], ano, pessoas, nota: n / 100, fav, es: es.map((i) => d.estudios[i]), gs: gs.map((i) => d.generos[i]), ep,
    capa: capa || null, serie: serie || 0
  }));
  const series = new Map();
  for (const a of t) if (a.serie) (series.get(a.serie) ?? series.set(a.serie, []).get(a.serie)).push(a); // já em ordem de popularidade
  return {t, porId: new Map(t.map((a) => [a.id, a])), series};
}

// Capas: opcionais, vindas do servidor do MyAnimeList. A escolha fica salva neste navegador.
const CHAVE_CAPAS = "animes-capas";
export const capasLigadas = () => { try { return localStorage.getItem(CHAVE_CAPAS) !== "0"; } catch { return true; } };
export const ligarCapas = (v) => { try { localStorage.setItem(CHAVE_CAPAS, v ? "1" : "0"); } catch {} };
export function capa(a, grande = false) {
  if (!a.capa || !capasLigadas()) return null;
  const img = el("img", {class: grande ? "capa grande" : "capa", src: `https://cdn.myanimelist.net/images/anime/${a.capa}${grande ? "" : "t"}.jpg`, alt: "",
    loading: "lazy", decoding: "async", referrerpolicy: "no-referrer", width: grande ? 120 : 30, height: grande ? 170 : 42});
  img.onerror = () => img.remove();
  return img;
}

export const semAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Um balão por página, com o mesmo conteúdo no ponteiro e no foco.
const balao = el("div", {class: "balao", role: "tooltip", hidden: true});
export function comBalao(e, linhas) {
  const mostrar = (x, y) => {
    const [forte, ...resto] = linhas();
    balao.replaceChildren(el("strong", {}, forte), ...resto.filter(Boolean).map((l) => el("span", {}, l)));
    if (!balao.isConnected) document.body.append(balao);
    balao.hidden = false;
    const r = balao.getBoundingClientRect();
    balao.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, x + 14))}px`;
    balao.style.top = `${y + 18 + r.height > innerHeight ? y - r.height - 12 : y + 18}px`;
  };
  const sumir = () => (balao.hidden = true);
  e.addEventListener("pointermove", (v) => v.pointerType !== "touch" && mostrar(v.clientX, v.clientY));
  e.addEventListener("focus", () => { if (e.matches(":focus-visible")) { const r = e.getBoundingClientRect(); mostrar(r.left + 40, r.bottom - 12); } });
  for (const t of ["pointerleave", "blur", "click"]) e.addEventListener(t, sumir);
}

// Lista de barras clicáveis. Reaproveita as linhas, então largura e ordem animam.
export function barras(lista, itens, {max, aoClicar, ativo = null, dica, rotulo, podio = false}) {
  const velhas = new Map([...lista.children].map((li) => [li.dataset.k, li]));
  const antes = new Map([...velhas].map(([k, li]) => [k, li.getBoundingClientRect().top]));
  const topo = max ?? Math.max(1, ...itens.map((d) => d.v));
  const novas = itens.map((d, i) => {
    const k = String(d.k);
    let li = velhas.get(k);
    if (!li) {
      const b = el("button", {type: "button", class: "linha"}, el("span", {class: "pos"}), el("span", {class: "nome"}, el("span", {class: "texto"})), el("span", {class: "valor"}), el("span", {class: "trilho"}, el("i")));
      li = el("li", {}, b);
      li.dataset.k = k;
      comBalao(b, () => li.dica());
    }
    // Por classe, não por posição: a capa entra e sai como filho do botão.
    const b = li.firstChild, [pos, nome, valor, trilho] = [".pos", ".nome", ".valor", ".trilho"].map((c) => b.querySelector(`:scope > ${c}`)), p = d.pos ?? i + 1;
    pos.textContent = p;
    li.className = podio && p <= 3 ? `podio p${p}` : "";
    // Capa e etiqueta mudam com o item; o texto fica num span próprio para não perder a animação.
    b.querySelector(":scope > .capa")?.remove();
    nome.querySelector(".extra")?.remove();
    const c = d.capa?.();
    if (c) b.insertBefore(c, nome); // coluna própria: a barra segue com a largura toda
    nome.querySelector(".texto").textContent = d.nome;
    if (d.extra) nome.append(el("span", {class: "extra"}, d.extra));
    b.classList.toggle("com-capa", !!c);
    valor.textContent = d.rotulo;
    trilho.firstChild.style.width = `${Math.max(0.5, (100 * d.v) / topo)}%`;
    b.setAttribute("aria-label", rotulo(d, p));
    if (ativo !== null) {
      b.setAttribute("aria-pressed", d.k === ativo ? "true" : "false");
      b.classList.toggle("apagada", !!ativo && d.k !== ativo);
    }
    li.dica = () => dica(d);
    b.onclick = () => aoClicar(d);
    return li;
  });
  const foco = lista.contains(document.activeElement) ? document.activeElement.parentElement.dataset.k : null;
  lista.replaceChildren(...novas);
  if (foco) novas.find((li) => li.dataset.k === foco)?.firstChild.focus({preventScroll: true});
  if (semAnimacao()) return;
  for (const li of novas) {
    const y0 = antes.get(li.dataset.k);
    if (y0 === undefined) { li.animate([{opacity: 0}, {opacity: 1}], {duration: 250}); continue; }
    const dy = y0 - li.getBoundingClientRect().top;
    if (dy) li.animate([{transform: `translateY(${dy}px)`}, {transform: "none"}], {duration: 350, easing: "ease-out"});
  }
}

// Botões em que só um fica ligado.
export function opcoes(nome, pares, valor, aoMudar) {
  const bs = pares.map(([v, t]) => {
    const b = el("button", {type: "button"}, t);
    b.onclick = () => { marcar(v); aoMudar(v); };
    b.v = v;
    return b;
  });
  const marcar = (v) => bs.forEach((b) => b.setAttribute("aria-pressed", b.v === v ? "true" : "false"));
  marcar(valor);
  const g = el("div", {class: "opcoes", role: "group", "aria-label": nome}, bs);
  g.marcar = marcar;
  return g;
}

export function gravarURL(estado, padrao) {
  const q = new URLSearchParams();
  for (const k in padrao) if (estado[k] !== padrao[k]) q.set(k, estado[k]);
  history.replaceState(null, "", location.pathname + (`${q}` ? `?${q}` : ""));
}

export function ficha(a, acoes = [], partes = []) {
  const item = (t, v) => el("div", {}, el("dt", {}, t), el("dd", {}, v));
  const outras = partes.filter((x) => x !== a);
  const c = capa(a, true);
  return [
    el("div", {class: c ? "ficha-topo com-capa" : "ficha-topo"}, c ? el("a", {href: `https://myanimelist.net/anime/${a.id}`, target: "_blank", rel: "noopener", "aria-label": `Capa de ${a.nome} no MyAnimeList`}, c) : null,
      el("div", {}, el("h2", {}, a.nome), a.original ? el("p", {class: "discreto"}, a.original) : null,
        el("p", {class: "etiquetas"}, a.gs.map((g) => el("span", {}, genero(g)))))),
    el("dl", {class: "ficha-dados"}, item("Nota", nota(a.nota)), item("Pessoas na lista", curto(a.pessoas)), item("Favoritos", curto(a.fav)), item("Lançamento", `${a.ano}`), item("Episódios", a.ep ? num(a.ep) : "–"), item("Formato", FORMATO[a.formato])),
    outras.length ? el("p", {class: "serie"}, el("strong", {}, `Mesma série (${num(outras.length)}): `), outras.slice(0, 4).map((x) => x.nome).join(" · "), outras.length > 4 ? ` e mais ${num(outras.length - 4)}` : "") : null,
    el("div", {class: "acoes"}, acoes, el("a", {class: "botao", href: `./duelo?a=${a.id}`}, "Levar ao duelo"), el("a", {class: "botao", href: `https://myanimelist.net/anime/${a.id}`, target: "_blank", rel: "noopener"}, "Ver no MyAnimeList"))
  ].filter(Boolean);
}

// Campo de busca com sugestões, por mouse ou teclado (padrão combobox).
export function busca({id, rotulo, dica, lista, texto, detalhe, aoEscolher}) {
  const idl = `${id}-lista`, chaves = lista.map((d) => semAcento(texto(d)));
  const inp = el("input", {type: "search", id, role: "combobox", autocomplete: "off", placeholder: dica, "aria-expanded": "false", "aria-controls": idl, "aria-autocomplete": "list"});
  const ul = el("ul", {id: idl, role: "listbox", class: "sugestoes", hidden: true, "aria-label": "Sugestões"});
  let ops = [], foco = -1;
  const fechar = () => { ul.hidden = true; foco = -1; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); };
  const escolher = (d) => { fechar(); inp.value = ""; aoEscolher(d); };
  const marcar = (i) => {
    foco = i;
    [...ul.children].forEach((li, j) => li.setAttribute("aria-selected", j === i ? "true" : "false"));
    inp.setAttribute("aria-activedescendant", `${idl}-${i}`);
    ul.children[i].scrollIntoView({block: "nearest"});
  };
  inp.oninput = () => {
    // Todas as palavras precisam aparecer, em qualquer ordem: "fullmetal brotherhood" acha o título completo.
    const ps = semAcento(inp.value).split(/\s+/).filter(Boolean);
    if (!ps.length) return fechar();
    ops = [];
    for (let i = 0; i < lista.length && ops.length < 8; i++) if (ps.every((p) => chaves[i].includes(p))) ops.push(lista[i]);
    ul.replaceChildren(...(ops.length ? ops.map((d, i) => {
      const li = el("li", {role: "option", id: `${idl}-${i}`, "aria-selected": "false"}, el("span", {}, d.nome), el("small", {}, detalhe(d)));
      li.onpointerdown = (e) => e.preventDefault(); // não tira o foco do campo
      li.onclick = () => escolher(d);
      return li;
    }) : [el("li", {class: "vazio"}, "Nada encontrado")]));
    ul.hidden = false;
    foco = -1;
    inp.setAttribute("aria-expanded", "true");
  };
  inp.onblur = fechar;
  inp.onkeydown = (e) => {
    if (e.key === "Escape") { fechar(); inp.value = ""; }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && ops.length && !ul.hidden) {
      e.preventDefault();
      marcar(e.key === "ArrowDown" ? (foco + 1) % ops.length : (foco <= 0 ? ops.length : foco) - 1);
    }
    if (e.key === "Enter" && !ul.hidden && ops.length) { e.preventDefault(); escolher(ops[Math.max(0, foco)]); }
  };
  return el("label", {class: "busca", for: id}, rotulo, el("div", {class: "combo"}, inp, ul));
}

export function erro(raiz) {
  return (e) => {
    console.error(e);
    raiz.replaceChildren(el("div", {class: "estado", role: "alert"}, "Não foi possível carregar os dados. Recarregue a página."));
  };
}
