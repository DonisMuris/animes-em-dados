---
title: Duelo
---

<div id="duelo"><div class="estado" role="status">Carregando…</div></div>

```js
import {duelo} from "./components/duelo.js";
import {erro} from "./components/base.js";
```

```js
const raiz = document.getElementById("duelo");
FileAttachment("data/catalogo.json").json().then((d) => duelo(d, raiz)).catch(erro(raiz));
```
