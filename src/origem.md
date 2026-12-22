---
title: Material de origem
---

<p class="aviso">Primeira versão do projeto (novembro de 2026), mantida como histórico. A versão atual é o <a href="./">Painel</a>. <a href="./metodo#historico-do-projeto">Ver o histórico</a></p>

<div id="d5"><div class="estado" role="status">Carregando as fontes…</div></div>

```js
import {d5} from "./components/d5.js";
```

```js
const raiz = document.getElementById("d5");
FileAttachment("data/d5.json").json()
  .then((dados) => d5(dados, raiz))
  .catch((e) => {
    console.error(e);
    raiz.innerHTML = '<div class="estado" role="alert"><strong>Não foi possível carregar os dados.</strong><br>Verifique a conexão e recarregue a página.</div>';
  });
```
