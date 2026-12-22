---
title: Gêneros
---

<p class="aviso">Primeira versão do projeto (novembro de 2026), mantida como histórico. A versão atual é o <a href="./">Painel</a>. <a href="./metodo#historico-do-projeto">Ver o histórico</a></p>

<div id="d3"><div class="estado" role="status">Carregando os gêneros…</div></div>

```js
import {d3} from "./components/d3.js";
```

```js
const raiz = document.getElementById("d3");
FileAttachment("data/d3.json").json()
  .then((m) => d3(m, raiz))
  .catch((e) => {
    console.error(e);
    raiz.innerHTML = '<div class="estado" role="alert"><strong>Não foi possível carregar os dados.</strong><br>Verifique a conexão e recarregue a página.</div>';
  });
```
