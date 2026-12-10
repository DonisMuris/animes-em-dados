// Usa o site como uma pessoa usaria. Uso: npm run build && node tests/site.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import {abrirNavegador, espera} from "../scripts/navegador.mjs";

const d = JSON.parse(fs.readFileSync(new URL("../src/data/catalogo.json", import.meta.url), "utf8"));
const nav = await abrirNavegador();
const {js} = nav;
let ok = 0;
const falhas = [];
async function teste(nome, f) {
  nav.erros.length = 0;
  try {
    await f();
    assert.deepEqual(nav.erros, [], "erros no console");
    ok++;
  } catch (e) { falhas.push(`${nome}: ${e.message}`); }
}
const txt = (sel) => js(`document.querySelector(${JSON.stringify(sel)})?.textContent`);
const clicar = async (sel, i = 0) => { await js(`document.querySelectorAll(${JSON.stringify(sel)})[${i}].click()`); await espera(450); };
const botao = async (t) => { await js(`[...document.querySelectorAll("button")].find((b) => b.textContent === ${JSON.stringify(t)}).click()`); await espera(450); };
const nomes = (sel) => js(`[...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => e.textContent)`);
const busca = () => js("location.search");
const num = (n) => new Intl.NumberFormat("pt-BR").format(n);
const E = (k) => d.estudios.indexOf(k), G = (k) => d.generos.indexOf(k);
// Com "Juntar temporadas" (padrão), cada série aparece uma vez: fica a primeira na ordem dada.
const juntar = (ls) => { const v = new Set(); return ls.filter((a) => !a[12] || (!v.has(a[12]) && v.add(a[12]))); };

// Painel: os números da tela conferem com o arquivo, recalculados aqui.
await teste("painel mostra o catálogo", async () => {
  await nav.ir("");
  assert.equal(await txt(".numeros dd"), num(d.t.length));
  assert.deepEqual(await nomes(".top .nome .texto"), juntar(d.t).slice(0, 15).map((a) => a[1]));
  assert.equal(await txt("h1"), `${d.t[0][1]} é o anime mais popular`);
});
await teste("clicar em estúdio filtra tudo e clicar de novo desfaz", async () => {
  await nav.ir("");
  const e = (await nomes(".coluna .cartao:first-child .nome"))[0];
  await clicar(".coluna .cartao:first-child .linha");
  const ls = d.t.filter((a) => a[8].includes(E(e)));
  assert.equal(await txt(".numeros dd"), num(ls.length));
  assert.deepEqual(await nomes(".top .nome .texto"), juntar(ls).slice(0, 15).map((a) => a[1]));
  assert.equal(await txt(".chip"), `${e}×`);
  assert.match(await busca(), /estudio=/);
  await clicar(".coluna .cartao:first-child .linha[aria-pressed=true]");
  assert.equal(await txt(".numeros dd"), num(d.t.length));
  assert.equal(await busca(), "");
});
await teste("gênero e década combinam", async () => {
  await nav.ir("?genero=Sports");
  await botao("Anos 2010");
  const ls = d.t.filter((a) => a[9].includes(G("Sports")) && a[4] >= 2010 && a[4] <= 2019);
  assert.equal(await txt(".numeros dd"), num(ls.length));
  assert.equal((await nomes(".top .nome .texto"))[0], ls[0][1]);
  assert.equal(await txt("h1"), `${ls[0][1]} é o mais popular entre os animes de esportes dos anos 2010`);
  await botao("Limpar tudo");
  assert.equal(await txt(".numeros dd"), num(d.t.length));
});
await teste("arrastar na linha do tempo escolhe o período", async () => {
  await nav.ir("");
  const r = await js("(() => { const r = document.querySelector('.linha-tempo').getBoundingClientRect(); return {x: r.x, y: r.y + 40, w: r.width}; })()");
  const x = (a) => r.x + ((a - 1960 + 0.5) / 66) * r.w;
  await nav.mouse("mousePressed", x(1995), r.y);
  await nav.mouse("mouseMoved", x(1998), r.y);
  await nav.mouse("mouseMoved", x(2003), r.y);
  await nav.mouse("mouseReleased", x(2003), r.y);
  await espera(300);
  assert.equal(await busca(), "?de=1995&ate=2003");
  assert.equal(await txt(".numeros dd"), num(d.t.filter((a) => a[4] >= 1995 && a[4] <= 2003).length));
  await nav.mouse("mouseMoved", x(2010), r.y);
  assert.equal(await busca(), "?de=1995&ate=2003", "soltou o botão, não pode continuar mudando");
});
await teste("ordenar por nota e favoritos", async () => {
  await nav.ir("");
  await botao("Melhor nota");
  const n = d.t.filter((a) => a[5] >= 10000 && a[6]).sort((a, b) => b[6] - a[6] || b[5] - a[5]);
  assert.deepEqual(await nomes(".top .nome .texto"), juntar(n).slice(0, 15).map((a) => a[1]));
  await botao("Mais favoritos");
  const f = [...d.t].sort((a, b) => b[7] - a[7] || b[5] - a[5]);
  await botao("Mostrar 30");
  assert.deepEqual(await nomes(".top .nome .texto"), juntar(f).slice(0, 30).map((a) => a[1]));
  await js("document.querySelector('#juntar').click()");
  await espera(450);
  assert.deepEqual(await nomes(".top .nome .texto"), f.slice(0, 30).map((a) => a[1]), "separar temporadas volta à lista crua");
  assert.match(await busca(), /temporadas=separar/);
});
await teste("ficha abre, filtra pelo estúdio e fecha", async () => {
  await nav.ir("");
  await clicar(".top .linha");
  assert.equal(await js("document.querySelector('dialog').open"), true);
  assert.equal(await txt("dialog h2"), d.t[0][1]);
  await botao(`Ver tudo de ${d.estudios[d.t[0][8][0]]}`);
  assert.equal(await js("document.querySelector('dialog').open"), false);
  assert.match(await busca(), /estudio=Wit/);
});
await teste("sugestão respeita os filtros e muda", async () => {
  await nav.ir("?genero=Horror&de=2000&ate=2009");
  const pool = new Set(d.t.filter((a) => a[9].includes(G("Horror")) && a[4] >= 2000 && a[4] <= 2009).map((a) => a[1]));
  await botao("Sortear um anime");
  for (let i = 0; i < 5; i++) {
    const a = await txt("dialog h2");
    assert.ok(pool.has(a), a);
    await botao("Sortear outro");
    assert.notEqual(await txt("dialog h2"), a);
  }
});
await teste("sem resultado explica a saída; URL inválida volta ao padrão", async () => {
  await nav.ir("?estudio=Wit%20Studio&ate=1970");
  assert.match(await txt(".cartao.top .discreto"), /Nenhum anime/);
  await nav.ir("?de=abc&formato=toString&genero=x&estudio=%3Cimg%3E&ordem=z");
  assert.equal(await txt(".numeros dd"), num(d.t.length));
});

await teste("busca abre a ficha, com capa e a série", async () => {
  await nav.ir("");
  await js("document.querySelector('#busca-painel').focus()");
  await nav.escrever("fullmetal brotherhood");
  await espera(200);
  await nav.tecla("Enter");
  await espera(300);
  assert.equal(await txt("dialog h2"), "Fullmetal Alchemist: Brotherhood");
  assert.match(await txt("dialog .serie"), /Mesma série/);
  assert.match(await js("document.querySelector('dialog img.capa')?.src ?? ''"), /^https:\/\/cdn\.myanimelist\.net\/images\/anime\/\d+\/\d+\.jpg$/);
  assert.equal(await js("document.querySelector('#busca-painel').value"), "", "campo limpa depois de escolher");
});
await teste("gêneros contam animes; ver mais mostra 20 estúdios", async () => {
  await nav.ir("");
  const cont = new Map();
  for (const a of d.t) for (const g of a[9]) cont.set(g, (cont.get(g) ?? 0) + 1);
  const [g, n] = [...cont].sort((a, b) => b[1] - a[1])[0];
  assert.equal((await nomes(".coluna .cartao:last-child .valor"))[0], num(n));
  assert.equal(await js("document.querySelectorAll('.numeros dd')[3].textContent"), (await nomes(".coluna .cartao:last-child .nome .texto"))[0], "gênero nº 1 segue a lista");
  await botao("Ver mais estúdios");
  assert.equal(await js("document.querySelectorAll('.coluna .cartao:first-child .linha').length"), 20);
  assert.match(await busca(), /ne=20/);
  assert.ok(g >= 0);
});
await teste("capas: desligar some com elas e a escolha fica salva", async () => {
  await nav.ir("");
  assert.equal(await js("document.querySelectorAll('.top img.capa').length"), 15);
  await js("document.querySelector('#capas').click()");
  await espera(400);
  assert.equal(await js("document.querySelectorAll('img.capa').length"), 0);
  await nav.ir("");
  assert.equal(await js("document.querySelectorAll('img.capa').length"), 0, "lembrou da escolha");
  await js("document.querySelector('#capas').click()");
  await espera(400);
});
await teste("nota por ano aparece e segue o período, também em filtro pequeno", async () => {
  await nav.ir("?estudio=Studio%20Ghibli");
  assert.ok(await js("!!document.querySelector('.linha-nota path.dentro')"), "Ghibli tem linha");
  await nav.ir("?de=1990&ate=1999");
  assert.ok(await js("!!document.querySelector('.linha-nota path.dentro')"));
  assert.match(await js("document.querySelector('.linha-nota svg').getAttribute('aria-label')"), /Nota média por ano/);
});

// Corrida
const corrida = (campo, y, medida) => {
  const m = new Map();
  for (const a of d.t) if (a[4] > y - 5 && a[4] <= y) for (const k of a[campo]) m.set(k, (m.get(k) ?? 0) + (medida === "n" ? 1 : a[5]));
  return [...m].sort((a, b) => b[1] - a[1]).map(([k]) => (campo === 8 ? d.estudios : d.generos)[k]);
};
const visual = () => js("[...document.querySelectorAll('.pista li')].filter((l) => !l.saindo).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((l) => l.dataset.k)");
for (const y of [1980, 1995, 2010, 2025]) {
  await teste(`corrida ${y} confere`, async () => {
    await nav.ir(`corrida?ano=${y}`, {calmo: true});
    assert.deepEqual(await visual(), corrida(8, y).slice(0, 10));
  });
}
await teste("corrida toca, pausa e chega ao fim", async () => {
  await nav.ir("corrida?ano=2020");
  await botao("Rápido");
  await botao("Continuar");
  assert.equal(await txt(".play"), "Pausar");
  await botao("Pausar");
  const a = await txt(".ano-grande");
  await espera(900);
  assert.equal(await txt(".ano-grande"), a, "pausada, não anda");
  await botao("Continuar");
  await espera(3600);
  assert.equal(await txt(".ano-grande"), "2025");
  assert.equal(await txt(".play"), "Play");
  await espera(900);
  assert.deepEqual(await visual(), corrida(8, 2025).slice(0, 10));
  assert.equal(await js("document.querySelectorAll('.pista li').length"), 10, "linhas que saíram foram removidas");
});
await teste("trajetória começa quando o estúdio aparece", async () => {
  await nav.ir("corrida", {calmo: true});
  const anos = await js("[...document.querySelectorAll('.traj svg [aria-label=x-axis] text, .traj svg g[aria-label*=tick] text')].map((e) => +e.textContent).filter(Boolean)");
  assert.ok(anos.length >= 3, `achei ${anos.length} anos no eixo`);
  assert.ok(Math.min(...anos) > 1995, `eixo começa em ${Math.min(...anos)}`);
});
await teste("acompanhar: no máximo dois, e a cor não muda de dono", async () => {
  await nav.ir("corrida?tipo=genero", {calmo: true});
  const chips = () => nomes(".chip");
  assert.deepEqual(await chips(), ["Ação×", "Fantasia×"]);
  assert.ok(!d.generos.includes("Award Winning"));
  await clicar(".carro[aria-pressed=true]", 0);
  const sobra = await chips();
  assert.equal(sobra.length, 1);
  await js("[...document.querySelectorAll('.carro')].find((b) => b.textContent.includes('Comédia')).click()");
  await espera(200);
  assert.equal((await chips()).length, 2);
  await js("[...document.querySelectorAll('.carro')].find((b) => b.textContent.includes('Romance')).click()");
  await espera(200);
  assert.equal((await chips()).length, 2);
  await botao("Nº de animes");
  assert.deepEqual(await visual(), corrida(9, 2025, "n").slice(0, 10));
  await botao("Estúdios");
  assert.equal(await js("document.querySelectorAll('.pista li').length"), 10);
});

// Duelo
await teste("duelo: busca por teclado, com acento e nome original", async () => {
  await nav.ir("duelo");
  await js("document.querySelector('#busca-a').focus(); document.querySelector('#busca-a').select()");
  await nav.escrever("shingeki no kyojin");
  await espera(200);
  assert.equal(await js("document.querySelector('#lista-a').hidden"), false);
  await nav.tecla("ArrowDown");
  await nav.tecla("ArrowDown");
  const alvo = await txt("#lista-a [aria-selected=true] span");
  await nav.tecla("Enter");
  await espera(200);
  assert.equal(await js("document.querySelector('#busca-a').value"), alvo);
  assert.equal(await js("document.querySelector('#lista-a').hidden"), true);
});
await teste("duelo: placar soma certo e trocar lados inverte", async () => {
  await nav.ir("duelo?a=5114&b=16498");
  const v = async () => js("[...document.querySelectorAll('.duelo-linha')].map((l) => [l.querySelector('.va').classList.contains('vence'), l.querySelector('.vb').classList.contains('vence')])");
  const p = async () => [await txt(".pa"), await txt(".pb")].map(Number);
  const a = await v(), pa = await p();
  assert.deepEqual(pa, [a.filter((x) => x[0]).length, a.filter((x) => x[1]).length]);
  const t = await txt("h1");
  await botao("Trocar lados");
  assert.deepEqual(await p(), [...pa].reverse());
  assert.equal(await txt("h1"), t, "quem vence não depende do lado");
});
await teste("duelo: escolher o mesmo nos dois troca os lados; sorteio nunca repete", async () => {
  await nav.ir("duelo?tipo=estudio");
  const vs = () => js("['a', 'b'].map((l) => document.querySelector('#busca-' + l).value)");
  const [a, b] = await vs();
  await js(`(() => { const i = document.querySelector('#busca-a'); i.focus(); i.value = ${JSON.stringify(b)}; i.dispatchEvent(new Event('input')); })()`);
  await js("document.querySelector('#lista-a li').click()");
  assert.deepEqual(await vs(), [b, a]);
  for (let i = 0; i < 20; i++) { await js("[...document.querySelectorAll('button')].find((x) => x.textContent === 'Sortear duelo').click()"); const [x, y] = await vs(); assert.notEqual(x, y); }
  await nav.ir("duelo?a=999999999&b=abc");
  assert.match(await txt("h1"), /vence|empatam/);
});

// Toda página cabe na tela, e o cabeçalho leva às outras.
for (const p of ["", "corrida", "duelo", "metodo"]) {
  for (const w of [1280, 768, 375, 320]) {
    await teste(`${p || "painel"} cabe em ${w} px`, async () => {
      await nav.ir(p, {w, calmo: true});
      assert.ok(await js("document.documentElement.scrollWidth <= innerWidth"), "rolagem horizontal");
      assert.deepEqual(await js("[...document.querySelectorAll('#observablehq-header a')].filter((a) => a.offsetParent && (a.getBoundingClientRect().right > innerWidth + 1 || a.getBoundingClientRect().left < -1)).map((a) => a.textContent)"), [], "link do cabeçalho fora da tela");
      assert.ok((await js("[...document.querySelectorAll('.topo a, .opcoes button, .botao, .chip, .linha, .carro')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 24).length")) === 0, "alvo menor que 24 px");
    });
  }
}
for (const p of ["catalogo", "estudios", "generos", "popularidade", "origem"]) await teste(`estudo ${p} abre`, async () => { await nav.ir(p); await espera(1500); assert.ok(await txt("h1")); });
await teste("links do cabeçalho funcionam no subcaminho", async () => {
  await nav.ir("");
  for (const n of ["Corrida", "Duelo", "Sobre", "Painel"]) {
    await js(`[...document.querySelectorAll('.topo a')].find((a) => a.textContent === '${n}').click()`);
    await espera(1500);
    assert.equal(await txt(".topo [aria-current]"), n);
  }
});

await nav.fechar();
console.log(`${ok} testes passaram, ${falhas.length} falharam`);
if (falhas.length) { console.error(falhas.join("\n")); process.exit(1); }
