---
title: Catálogo
---

<p class="aviso">Primeira versão do projeto (novembro de 2026), mantida como histórico. A versão atual é o <a href="./">Painel</a>. <a href="./metodo#historico-do-projeto">Ver o histórico</a></p>

<div id="d1"><div class="estado" role="status">Carregando o catálogo…</div></div>

```js
import {DuckDBClient} from "npm:@observablehq/duckdb";
import {d1} from "./components/d1.js";
```

```js
const raiz = document.getElementById("d1");
DuckDBClient.of({d1: FileAttachment("data/d1.parquet")})
  .then((db) => d1(db, raiz))
  .catch((e) => {
    console.error(e);
    raiz.innerHTML = '<div class="estado" role="alert"><strong>Não foi possível abrir os dados no navegador.</strong><br>Recarregue a página ou use um navegador com WebAssembly.</div>';
  });
```
