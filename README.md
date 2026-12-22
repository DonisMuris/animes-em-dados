# Animes em dados

Painel interativo com **12 mil animes** do MyAnimeList, de 1960 a 2025. Dá para ver os mais populares, acompanhar os estúdios década a década e colocar dois animes frente a frente.

**[▶ Abrir a versão interativa](https://donismuris.github.io/animes-em-dados/)**

![Demonstração do painel: escolher os anos 90, filtrar por estúdio, ordenar por nota e arrastar na linha do tempo](docs/img/painel.gif)

## O que dá para fazer

### Painel: clique e tudo se filtra

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/painel-escuro.png">
  <img alt="Painel com animes por ano, ranking de animes, estúdios e gêneros" src="docs/img/painel-claro.png">
</picture>

| Experimente | O que acontece |
|---|---|
| Clicar em um **estúdio** ou **gênero** | O painel inteiro mostra só ele. Clicar de novo desfaz |
| **Arrastar** sobre os anos | Escolhe o período |
| Trocar para **Melhor nota** ou **Mais favoritos** | O ranking se reorganiza com animação |
| Clicar em um **anime** | Abre a ficha, com atalho para o duelo |
| **Sortear um anime** | Sorteia um bem avaliado dentro dos seus filtros |
| **Buscar** | Digite o nome e a ficha abre, com as outras partes da série |
| **Juntar temporadas** | Cada série aparece uma vez no ranking |
| Copiar o **endereço da página** | Os filtros vão junto: quem abrir vê o mesmo painel |

Com o Studio Ghibli escolhido, por exemplo:

<img alt="Painel filtrado pelo Studio Ghibli" src="docs/img/filtro.png" width="760">

### Corrida: os estúdios mais populares de cada época

![Corrida de barras dos estúdios, de 2000 a 2025](docs/img/corrida.gif)

- **Play**, **pausa**, velocidade e barra para ir direto a um ano
- Troca entre **estúdios** e **gêneros**, por popularidade ou quantidade de animes
- Clique em até duas barras para **acompanhar a trajetória** no gráfico de baixo

### Duelo: dois animes ou dois estúdios

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/duelo-escuro.png">
  <img alt="Duelo entre Attack on Titan e Fullmetal Alchemist: Brotherhood" src="docs/img/duelo-claro.png" width="760">
</picture>

- Busca com sugestões, pelo nome em inglês ou no original (`Shingeki no Kyojin` acha *Attack on Titan*)
- **Sortear duelo** e **Trocar lados**

### No celular e no tema escuro

<p>
  <img alt="Painel no celular" src="docs/img/celular.png" width="250">
  <img alt="Ficha de um anime" src="docs/img/ficha.png" width="520">
</p>

O site segue o tema do sistema, funciona pelo teclado e respeita quem prefere menos animação.

## Como rodar

Precisa de Node 22 ou mais novo. Os dados já vêm prontos em `src/data`.

```bash
npm install
npm run dev
```

`npm run build` valida a paleta e gera o site em `dist/`.

### Como refazer os dados

1. Baixe o `anime_dataset.csv` do [dataset no Kaggle](https://www.kaggle.com/datasets/patelris/anime-and-manga-dataset-2026) e ponha em `data/raw/patelris_2026/`. O arquivo usado aqui é a coleta de 24/04/2026; o SHA-256 dele está em `src/data/meta.json`.
2. Instale Python 3 com `duckdb` e `numpy`.
3. Rode `make data`, ou os scripts de `etl/` na ordem do `Makefile`.

`etl/simples.py` gera os dados do Painel, da Corrida e do Duelo. Os outros geram os estudos da primeira versão, que o site mantém como histórico.

## Como foi feito

- **Dados:** Python e DuckDB transformam o CSV em um JSON compacto (cerca de 1 MB)
- **Site:** [Observable Framework](https://observablehq.com/framework/), JavaScript sem framework de interface, e Observable Plot no gráfico de trajetória
- **Sem servidor:** os filtros rodam no navegador, então basta hospedagem estática
- **Cores:** o build calcula contraste e simula daltonismo, e falha se uma cor reprovar

## Sobre os dados

[MyAnimeList via Kaggle (patelris)](https://www.kaggle.com/datasets/patelris/anime-and-manga-dataset-2026), CC BY 4.0, coleta de 24/04/2026.

**Popularidade** é quantas pessoas têm o anime na lista, inclusive quem ainda planeja ver. Entram animes com 1.000 pessoas ou mais; conteúdo adulto fica fora. Cada temporada conta como um anime.

Projeto independente, sem vínculo com o MyAnimeList.
