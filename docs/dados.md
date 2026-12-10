# Dados

| Arquivo em `data/raw/` | Origem | Coleta | Licença declarada |
|---|---|---|---|
| `patelris_2026/anime_dataset.csv` | Kaggle `patelris/anime-and-manga-dataset-2026` (via Jikan) | 24/04/2026 | CC BY 4.0 |
| ~~`svanoo_2022/anime.csv`~~ | Kaggle `svanoo/myanimelist-dataset` | 27/03/2022 | **fora do projeto**: raspagem de HTML do MAL, ver `docs/ux/d6-fonte.md` |

`src/data/meta.json` guarda o SHA-256 dos brutos.

## Dicionário (fato_anime)
| Campo | Significado |
|---|---|
| mal_id | ID no MAL |
| ano, decada | de `aired_from`; confiável por ano, não por mês (pico artificial em 1º de janeiro) |
| temporada | só parte dos títulos de TV |
| score | 1 a 10; 0 vira nulo |
| scored_by | nº de votos; mínimo observado com score: 101 |
| members | usuários com o título na lista |
| posicao_popularidade | posição no ranking (menor = mais popular) |
| rx | classificação Rx, fora das análises |
| pontes: peso | 1/n, para não contar em dobro |

## Vieses
Ver `docs/fase-0-plano.md`, seção 2. Acréscimo: 139 linhas repetidas idênticas indicam deriva de paginação na coleta; pode haver títulos faltando.

## Dependência do ETL
NumPy (já instalado com o Python local), em `etl/d2.py` e `etl/d3.py` (bootstrap), `etl/d4.py` (regressão monótona e MAD local) e `etl/d5.py`: 1.000 réplicas de mediana ponderada por recorte, inviável em Python puro.

## API oficial do MAL (D6)
`etl/extrair_mal.py` faz uma chamada por título, porque a documentação diz que `statistics` não pode vir em lista. Guarda em `data/raw/mal_api/` (fora do git) só contagens por status, episódios e relações.

- **Credencial:** variável de ambiente `MAL_CLIENT_ID`, enviada só no cabeçalho `X-MAL-CLIENT-ID`.
- **Ritmo:** 1 chamada a cada 1,1 s; o MAL não publica um limite na documentação lida. Backoff com jitter, `Retry-After` respeitado, parada imediata em 401, 403 e redirecionamento.
- **Retomada:** rodar de novo continua do cache. `--seco` mostra o que falta; `--limite 5` faz um teste curto.
- **Contrato:** ler 3(a)(xii) e 4(b) antes de publicar.
