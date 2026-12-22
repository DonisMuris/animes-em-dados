# Fase 0: plano do projeto MAL

Data: 29/11/2026. Plano inicial, mantido como registro. Ele virou os estudos D1 a D5; depois o projeto foi simplificado para o Painel, a Corrida e o Duelo (ver a página Sobre do site).

## 1. A fonte primária do briefing não existe mais

A API pública do Jikan foi **encerrada em 01/10/2026**, segundo o [aviso do mantenedor](https://github.com/jikan-me/jikan-rest/issues/613). Daqui, `api.jikan.moe` não responde (timeout). Jikan v4 continua útil como referência de schema, pela [especificação OpenAPI](https://github.com/jikan-me/jikan-rest/blob/master/storage/api-docs/api-docs.json).

| Opção | A favor | Contra |
|---|---|---|
| **A. Snapshots do Kaggle (recomendada)** | Reproduzível, sem API ao vivo, atende às 6 análises | Datas diferentes (2026 e 2022); não atualiza |
| B. A + API oficial do MAL v2 | Fonte oficial, dados atuais, lista o campo `statistics` | Você precisa criar o Client ID e aceitar o contrato, que restringe alterar o conteúdo (3.a.xii) e pede aviso no lançamento (4.b) |
| C. Tenrai | Segundo terceiros, usa o schema do Jikan v4 | Beta, operador não identificado; os termos proíbem serviço de redistribuição de dados brutos; o site bloqueou meu acesso no Cloudflare e não insisti |
| D. Hospedar o jikan-rest | Schema idêntico | A instância faz scraping do HTML do MAL, o que viola sua regra. **Descartada** |

### Datasets propostos na opção A

| Dataset | Cobertura | Data | Licença declarada | Uso |
|---|---|---|---|---|
| [patelris/anime-and-manga-dataset-2026](https://www.kaggle.com/datasets/patelris/anime-and-manga-dataset-2026) | 30.075 animes, via Jikan | coleta 24/04/2026 | CC BY 4.0 | D1 a D5 |
| [svanoo/myanimelist-dataset](https://www.kaggle.com/datasets/svanoo/myanimelist-dataset), só `anime.csv` (13 MB) | 13.379 animes; contagem por status e votos de 1 a 10 | 27/03/2022 | CC0 | D6 e sensibilidade de D4/D5 |

Colunas e datas vêm dos metadados do Kaggle; os arquivos não foram abertos. A busca web dizia que o `svanoo` era de julho de 2025, mas o Kaggle registra março de 2022. O método de coleta do `svanoo` precisa ser conferido antes do uso, por causa da regra de não usar scraping. As licenças são as declaradas por quem publicou e não eliminam direitos do MAL.

### Campos confirmados na especificação do Jikan v4

`mal_id, type, source, episodes, status, aired, duration, rating, score, scored_by, rank, popularity, members, favorites, season, year, studios, producers, genres, explicit_genres, themes, demographics`. Em `/statistics`: `watching, completed, on_hold, dropped, plan_to_watch, total, scores[]`.

Armadilhas do schema:
- `popularity` é **posição no ranking** (menor é melhor). O tamanho do público está em `members`.
- `score` indefinido vem como **0**, não nulo.
- Gênero, tema e demografia são campos separados.
- `season` e `year` podem ser nulos. Suspeito que faltem em filmes e OVAs, e o dataset de 2026 não documenta `aired`. **Primeira checagem da Fase 1**: se faltarem, D1 e D3 ficam restritos a TV ou buscam a data em outra fonte.

## 2. Pipeline e modelo

Extração para cache local imutável (com hash e data) → limpeza → estrela → Parquet. Se houver API: backoff exponencial com jitter, respeito a `Retry-After`, cache por ID.

- `fato_anime` (grão: anime × snapshot): score, scored_by, members, favorites, episodes
- `fato_status` (grão: anime × snapshot, só 2022): watching, completed, on_hold, dropped, plan_to_watch
- Dimensões: estúdio, gênero, fonte, demografia, tempo, formato
- Pontes: anime × estúdio e anime × gênero, com peso 1/n, para não contar em dobro

Snapshots diferentes nunca aparecem no mesmo gráfico. Padrão: exclui `Rx` e títulos não exibidos.

### Vieses a declarar
1. Usuários do MAL não representam a população geral.
2. Sobrevivência: de títulos antigos, só os lembrados recebem votos. Sequências são vistas por quem gostou da primeira temporada.
3. Votos não são independentes (os mesmos usuários votam em muitos títulos). IC sobre milhões de votos seria falsamente estreito, então **a unidade de análise é o título**.
4. Poucos votos: corte mínimo de `scored_by` definido após ver a distribuição, com análise de sensibilidade.
5. O score do MAL pode já ser ponderado. Confirmar antes de aplicar qualquer shrinkage, para não encolher duas vezes.
6. Tags são retroativas; tendência de gênero mistura produção e classificação.

## 3. Proto-personas (hipóteses, a validar nos testes)

**Rafa, tech lead de Dados/BI, 2 min.** Chega pelo LinkedIn, entre reuniões, talvez no celular. Quer saber se a pessoa candidata pensa bem.
- T1. Dizer o que o projeto demonstra em até 15 s
- T2. Repetir um insight com o número
- T3. Achar como um KPI foi calculado em até 2 cliques
- T4. Achar o case study e o repositório

**Nico, fã analítico, 20 min.** Conhece o MAL, desconfia de score e quer testar suas intuições.
- T5. Comparar dois estúdios
- T6. Achar hidden gems de um gênero e período
- T7. Entender por que um título foi marcado (ou não)
- T8. Compartilhar a visão filtrada por link
- T9. Voltar ao estado inicial

## 4. Arquitetura da informação

```
Início: 6 afirmações, uma por dashboard        → overview
└─ Dashboard
   ├─ Título que afirma + KPIs + gráfico       → overview
   ├─ Filtros (na URL, reset visível)          → zoom and filter
   ├─ Tooltip por foco/hover, ficha do título  → details on demand
   └─ Tabela acessível + método + limitações   → details on demand
Case study · Dados e método · Acessibilidade
```

Filtros globais: período, formato, votos mínimos. Cada dashboard tem no máximo mais dois.

## 5. Dashboards refinados

Os insights abaixo são **hipóteses**. O título final é gerado no build a partir do dado; se a hipótese cair, o título muda.

### D1. Visão geral
- **Pergunta:** o catálogo cresceu ou só mudou de formato?
- **KPIs:** títulos por ano = `count(mal_id)`; participação do formato = `n_formato / n_ano`; mediana e IQR do score
- **Persona:** Rafa (T1, T2)
- **Gráfico:** linhas por formato em pequenos múltiplos (séries de escala diferente sem empilhar); histograma de score com mediana anotada
- **Hipótese:** o crescimento recente vem de ONA, não de TV
- **Mobile:** KPIs e um formato por vez, com seletor
- **Viabilidade:** média, depende da data em filmes e OVAs

### D2. Estúdios
- **Pergunta:** quais estúdios são consistentes, e não só prolíficos?
- **KPIs:** score médio com peso 1/n; desvio-padrão entre títulos; volume; IC 95% por bootstrap. Mínimo de 10 títulos
- **Persona:** Nico (T5)
- **Gráfico:** dispersão média × desvio, com volume no tamanho e rótulo só nos selecionados; linha do tempo do estúdio sob demanda
- **Hipótese:** entre os estúdios mais prolíficos, a variância separa mais que a média
- **Mobile:** lista ordenável com intervalo, sem bolhas
- **Viabilidade:** alta. Estúdio pequeno exige shrinkage

### D3. Gêneros
- **Pergunta:** que combinações são mais comuns que o acaso, e como mudaram?
- **KPIs:** lift = `P(A∩B) / (P(A)·P(B))`; participação por década
- **Persona:** Nico
- **Gráfico:** heatmap de lift ordenado por cluster (rede esconde magnitude); linhas por gênero com destaque
- **Hipótese:** a fantasia cresceu em participação desde 2010
- **Mobile:** top 10 pares em barras
- **Viabilidade:** alta, com a ressalva das tags retroativas

### D4. Popularidade × qualidade
- **Pergunta:** que títulos fogem do score esperado para o seu público?
- **KPIs:** resíduo robusto `z = (score − f(log10 members)) / (1,4826·MAD)`, com `f` monótona ajustada por coorte de década
- **Critério:** hidden gem: z ≥ 2 e members abaixo da mediana; overhyped: z ≤ −2 e members no decil superior. Ambos com votos mínimos e sensibilidade a 1,5 e 2,5
- **Persona:** Nico (T6, T7)
- **Gráfico:** dispersão (hexbin em alta densidade) com a faixa esperada
- **Hipótese:** há gems concentradas em poucos gêneros
- **Mobile:** lista de títulos com z e explicação
- **Viabilidade:** alta. "Overhyped" significa só resíduo negativo, não julgamento da obra

### D5. Material de origem
- **Pergunta:** qual fonte tem score maior, e a diferença resiste ao intervalo?
- **KPIs:** mediana por fonte e IC 95% (bootstrap por título); diferença contra "Original", ajustada por década e formato
- **Persona:** Rafa (T2, T3)
- **Gráfico:** dot plot com intervalo; nunca barras sem IC
- **Hipótese:** mangá supera original, mas light novel se aproxima do original após 2015
- **Mobile:** mesmo dot plot, uma coluna
- **Viabilidade:** média. Sequências contam em dobro; sem campo de franquia no dataset de 2026, faço sensibilidade com as relações do `svanoo`

### D6. Engajamento (snapshot de 2022)
- **Pergunta:** onde as pessoas desistem?
- **KPIs:** drop = `dropped / (completed + dropped)`; IC por bootstrap de títulos. Só títulos finalizados
- **Persona:** Rafa e Nico
- **Gráfico:** dot plot por gênero; curva por faixa de episódios
- **Hipótese:** o drop sobe com o nº de episódios
- **Mobile:** seletor de dimensão e um gráfico
- **Viabilidade:** depende do dataset de 2022. O dataset de 2026 não documenta contagem por status. Selo "dados até mar/2022" fixo na tela. A taxa ignora `on_hold`

## 6. Paleta (calculada, não estimada)

A Okabe-Ito original **reprova em fundo branco**: laranja 2,25:1, azul-céu 2,31:1, amarelo 1,32:1. Também cai a ΔE 7,6 entre verde e roxo em deuteranopia. Mantive as famílias de matiz e reotimizei em OKLCH. Método: Machado 2009 (severidade 1,0), ΔE em OKLab ×100, todos os pares.

### Interface

| Token | Light | Contraste fundo / superfície | Dark | Contraste fundo / superfície | Mínimo |
|---|---|---|---|---|---|
| fundo / superfície | `#F6F7FB` / `#FFFFFF` | n/a | `#12141D` / `#1B1E2A` | n/a | n/a |
| texto | `#171A26` | 16,18 / 17,32 | `#F1F2F7` | 16,43 / 14,84 | 4,5 |
| texto secundário | `#454A5E` | 8,19 / 8,77 | `#C3C7D6` | 10,90 / 9,84 | 4,5 |
| texto discreto | `#5F6579` | 5,41 / 5,79 | `#9AA0B4` | 7,05 / 6,37 | 4,5 |
| acento | `#B0124F` | 6,44 / 6,90 | `#FF7FA8` | 7,74 / 6,99 | 4,5 |
| foco | `#5A32D6` | 6,85 / 7,34 | `#B9A4FF` | 8,58 / 7,76 | 3 |
| eixo / borda | `#7C8296` | 3,57 / 3,82 | `#777E94` | 4,54 / 4,11 | 3 |

### Categórica (6 cores, ordem fixa, com forma associada)

| # | Nome | Forma | Light | fundo / superfície | Dark | fundo / superfície |
|---|---|---|---|---|---|---|
| 1 | azul | círculo | `#323ABE` | 7,90 / 8,45 | `#576BFD` | 4,31 / 3,89 |
| 2 | âmbar | quadrado | `#C97A02` | 3,13 / 3,35 | `#BD8800` | 5,85 / 5,28 |
| 3 | verde | triângulo | `#007D60` | 4,78 / 5,12 | `#047C4A` | 3,49 / 3,15 |
| 4 | roxo | losango | `#733671` | 7,86 / 8,42 | `#B32FAF` | 3,45 / 3,11 |
| 5 | ciano | cruz | `#0096CF` | 3,13 / 3,35 | `#01A2D0` | 6,19 / 5,59 |
| 6 | vermelho | estrela | `#C61D00` | 5,48 / 5,87 | `#CC3101` | 3,50 / 3,17 |

Menor ΔE entre todos os pares (meta 8 em CVD, 15 em visão normal):

| Modo | Normal | Protan | Deutan | Tritan |
|---|---|---|---|---|
| Light | 16,9 | 10,4 | 10,5 | 10,3 |
| Dark | 17,0 | 10,1 | 9,6 | 9,4 |

Os dois modos passaram também em um segundo validador independente (luminosidade, croma, CVD, visão normal, contraste).

### Sequencial (OKLCH, luminosidade monótona)
- Light: `#B0E8FF #5AC6FA #359EDB #2377B6 #1E538B #18325D`
- Dark: `#173669 #145995 #0A7AB6 #29ACDD #57D0F3 #ADF2FF`
- Texto na célula: pior caso 4,79:1 (light) e 4,70:1 (dark)
- Os dois passos mais próximos da superfície ficam abaixo de 3:1, então a célula recebe borda de eixo e valor escrito

### Divergente
- Light: `#69027C #A94BBE #D199DE #E9EAEE #90C891 #399E43 #066B1B`
- Dark: `#E4AAFE #C36DE7 #815396 #3A3E4B #357245 #3BB360 #77EB94`
- ΔE entre polos: pior caso 20,3 (light) e 16,2 (dark)
- Texto na célula: pior caso 4,73:1 (light) e 5,50:1 (dark)
- Trocada em 29/11/2026; a anterior, azul e laranja, competia com A e B no D3. Papéis e motivos: `docs/ux/cores.md`

O acento magenta aparece em títulos, links e microinterações, nunca em dados. Na Fase 1 o validador vira script do repositório e o build falha se algum par reprovar.

## 7. Decisões de design

**DD-01. Trocar Okabe-Ito pura por derivada**
Contexto: três cores reprovam 3:1 em fundo branco.
Decisão: manter os matizes e reotimizar por modo.
Consequência: passa em AA e CVD, mas perde a identidade exata da Okabe-Ito.

**DD-02. Título que afirma, gerado do dado**
Contexto: título fixo mente quando o dado muda.
Decisão: template com número e condição de validade.
Consequência: exige texto neutro quando a hipótese não se sustenta.

**DD-03. Dot plot com IC em vez de barra**
Contexto: scores ficam numa faixa estreita e a barra exige zero.
Decisão: ponto + intervalo, eixo truncado declarado.
Consequência: mais rigor, com legenda explicando o intervalo.

**DD-04. Heatmap em vez de rede**
Contexto: a pergunta de D3 é magnitude de pares.
Decisão: heatmap ordenado por cluster.
Consequência: perde o apelo visual da rede, ganha leitura e tabela equivalente.

**DD-05. Data do snapshot sempre visível**
Contexto: D6 usa dados de 2022 e o resto, de 2026.
Decisão: selo fixo por dashboard.
Consequência: menos "ao vivo", mais honesto.

## 8. Dependências e entregas

DuckDB (já instalado, 1.5.3) e Observable Framework com Plot, D3 e DuckDB-WASM. Fonte de título auto-hospedada (OFL); texto em `system-ui`. Sem outras dependências.

Ordem após a aprovação: fundação (tokens, validador, pipeline) → D1 → D5 → D4 → D2 → D3 → D6 → case study. Em cada dashboard: justificativa de UX, código, heurísticas de Nielsen. O roteiro de teste com 5 usuários (sucesso, tempo, SEQ) usa T1 a T9 e sai junto com D1; recrutar e conduzir os testes é com você.

## 9. O que preciso de você

1. Fonte de dados: A, B ou C
2. Autorização para baixar do Kaggle: `anime_dataset.csv` (17,9 MB) e `anime.csv` do `svanoo` (13,3 MB)
3. Idioma: o briefing veio como `[PT-BR | EN]`. Sugiro PT-BR, com o case study também em EN
