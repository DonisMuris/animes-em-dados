---
title: Material de origem
---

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
