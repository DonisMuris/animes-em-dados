---
title: Estúdios
---

<p class="aviso">Primeira versão do projeto (novembro de 2026), mantida como histórico. A versão atual é o <a href="./">Painel</a>. <a href="./metodo#historico-do-projeto">Ver o histórico</a></p>

<div id="d2"><div class="estado" role="status">Carregando os estúdios…</div></div>

```js
import {d2} from "./components/d2.js";
```

```js
const raiz = document.getElementById("d2");
FileAttachment("data/d2.json").json()
  .then((m) => d2(m, raiz))
  .catch((e) => {
    console.error(e);
    raiz.innerHTML = '<div class="estado" role="alert"><strong>Não foi possível carregar os dados.</strong><br>Verifique a conexão e recarregue a página.</div>';
  });
```
