---
title: Painel
---

<div id="painel"><div class="estado" role="status">Carregando…</div></div>

```js
import {painel} from "./components/painel.js";
import {erro} from "./components/base.js";
```

```js
const raiz = document.getElementById("painel");
FileAttachment("data/catalogo.json").json().then((d) => painel(d, raiz)).catch(erro(raiz));
```
