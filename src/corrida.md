---
title: Corrida
---

<div id="corrida"><div class="estado" role="status">Carregando…</div></div>

```js
import {corrida} from "./components/corrida.js";
import {erro} from "./components/base.js";
```

```js
const raiz = document.getElementById("corrida");
FileAttachment("data/catalogo.json").json().then((d) => corrida(d, raiz)).catch(erro(raiz));
```
