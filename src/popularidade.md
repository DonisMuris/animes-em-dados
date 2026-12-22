---
title: Popularidade × qualidade
---

<p class="aviso">Primeira versão do projeto (novembro de 2026), mantida como histórico. A versão atual é o <a href="./">Painel</a>. <a href="./metodo#historico-do-projeto">Ver o histórico</a></p>

<div id="d4"><div class="estado" role="status">Carregando os títulos…</div></div>

```js
import {DuckDBClient} from "npm:@observablehq/duckdb";
import {d4} from "./components/d4.js";
```

```js
const raiz = document.getElementById("d4");
Promise.all([DuckDBClient.of({t: FileAttachment("data/d4.parquet")}), FileAttachment("data/d4.json").json()])
  .then(([db, m]) => d4(db, m, raiz))
  .catch((e) => {
    console.error(e);
    raiz.innerHTML = '<div class="estado" role="alert"><strong>Não foi possível abrir os dados no navegador.</strong><br>Recarregue a página ou use um navegador com WebAssembly.</div>';
  });
```
