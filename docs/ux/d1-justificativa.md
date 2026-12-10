# D1. Visão geral: justificativa de UX (escrita antes do código)

**Pergunta:** o catálogo cresceu ou mudou de formato?
**Personas/tarefas:** Rafa (T1, T2, T3), Nico (T8, T9).

## O que os dados mostraram
- 30.075 linhas, 29.936 IDs: 139 linhas repetidas idênticas, removidas. Repetição sugere deriva de paginação na coleta, então pode haver títulos **faltando**, em número desconhecido.
- `aired_from` existe e cobre filmes e OVAs; `year`/`season` só existem em parte dos TV. Uso o ano de `aired_from`.
- Dia 1º de janeiro aparece demais (1.510 filmes): o **ano** é usável, o mês não. Por isso não há sazonalidade fora de TV.
- 2026 é parcial (coleta em 24/04) e fica fora da série.
- Hipótese sustentada com nuance: ONA superou TV de 2021 a 2024; em 2025 a TV voltou à frente.

## Decisões

**DD-06. Uma linha por formato, só TV e ONA coloridas**
Contexto: a afirmação compara dois formatos; cinco cores iguais competem.
Decisão: TV e ONA com cor + forma; demais em cinza; todas com rótulo direto.
Consequência: troca os pequenos múltiplos do plano por um gráfico. A comparação fica direta.

**DD-07. Ano em destaque por controle deslizante nativo**
Contexto: tooltip só por hover exclui teclado e toque.
Decisão: `<input type="range">` move o cursor; o mouse faz o mesmo.
Consequência: setas funcionam sem código extra; leitura fixa sob o gráfico.

**DD-08. Música, CM e PV fora do recorte**
Contexto: clipes e comerciais inflam o volume sem serem obras narrativas.
Decisão: excluir e dizer isso na tela.
Consequência: o total difere do MAL; a regra está em "Método".

**DD-09. Score com corte de votos visível**
Contexto: o menor `scored_by` com score é 101.
Decisão: filtro de votos com padrão 1.000 e contagem de títulos restantes.
Consequência: a distribuição muda com o corte, e o usuário vê isso.

## Mobile
Título e KPIs primeiro; gráfico mais alto; rótulos abreviados; histograma abaixo.
