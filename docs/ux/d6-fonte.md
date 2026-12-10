# D6. Decisão de fonte (29/11/2026)

**Regra do projeto:** nunca usar scraping do HTML do MAL.

## Como o `svanoo` foi coletado
O [repositório do autor](https://github.com/svan0/anime_recommendation_system) tem dois coletores: um que lê o HTML de `myanimelist.net` e outro via Jikan v4. Evidências de que o arquivo publicado veio do HTML:
- `clubs` só é preenchido pelo coletor HTML (o da Jikan não tem o campo) e aparece em 11.618 de 13.379 títulos (87%).
- Das estações, só 1 está em minúscula, o formato da Jikan; as outras têm a inicial maiúscula do HTML.
- Os títulos restantes sem `clubs` podem ter vindo de qualquer um dos dois: não dá para separar linha a linha.
- O coletor aceita lista de proxies rotativos.

O pipeline do autor também descarta fontes que não conhece (ex.: *Unknown*), um viés a mais.

## Consequências
- `fato_status` e o `svanoo` saíram do ETL. D1 a D5 não os usam.
- A sugestão de baixar `anime_anime.csv` (D4, D5 e D2) está **retirada**: a mesma origem.
- O arquivo bruto baixado aguarda decisão sobre apagar.

## Alternativas

| Opção | O que mede | A favor | Contra |
|---|---|---|---|
| **A. API oficial do MAL v2** | Drop real: a documentação mostra `statistics.status` com `completed` e `dropped` | Fonte oficial, dado atual | Exige Client ID seu e aceite do contrato; cerca de 9.300 chamadas, uma por título |
| B. `animelist.csv` de Hernan4444 (2020) | Drop numa amostra de 325.772 usuários; o autor credita a Jikan pelas listas | Atende à regra, se confirmada a origem | 2 GB, dados individuais (anonimizados), de 2020 |
| C. Proxies do dataset de 2026 | Favoritos ÷ membros; votos ÷ membros | Sem download | **Não mede desistência**: votos ÷ membros quase não varia com a duração (0,41, 0,40 e 0,39 em TV de 7–13, 14–26 e 27–52 episódios) |
| D. Encerrar com cinco dashboards | n/a | Honesto e imediato | Perde a pergunta de engajamento |

Cláusulas a ler antes de A: 3(a)(xii), sobre alterar o conteúdo, e 4(b), sobre avisar no lançamento.

## Escolha
Opção A, API oficial. Extrator escrito e testado com servidor local (11 testes); **nenhuma chamada real ao MAL foi feita**. Falta o Client ID.

A mesma chamada devolve `related_anime`, que pode substituir a franquia inferida do título em D2, D4 e D5. Reprocessar esses painéis pode mudar números já publicados nos documentos.
