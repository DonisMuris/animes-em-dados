# D5. Material de origem: justificativa de UX (escrita antes da interface)

**Pergunta:** qual fonte tem score maior, e a diferença resiste ao intervalo?
**Personas/tarefas:** Rafa (T2, T3), Nico (T8, T9).

## O que os dados mostraram (títulos com 1.000 votos ou mais)

| Hipótese do plano | Resultado |
|---|---|
| Mangá supera original | **Sustentada.** Diferença ajustada +0,34 (IC 95% 0,28 a 0,42) |
| Light novel se aproxima do original após 2015 | **Não sustentada.** A bruta cai (0,26 → 0,18), a ajustada por formato sobe (0,17 → 0,30). O sinal depende do ajuste |

Achado novo: a vantagem do mangá passa de +0,26 (0,20 a 0,36) em 2000–2014 para +0,52 (0,39 a 0,65) desde 2015. Os intervalos não se sobrepõem. Robustez:
- Só TV: +0,21 → +0,72
- Com 10.000 votos: +0,14 (0,04 a 0,23) → +0,46 (0,27 a 0,60), também separados
- Com 10.000 votos, light novel fica indistinguível de original nos dois períodos

Web novel lidera (7,59), mas são 120 títulos, 118 deles ONA, todos desde 2015. Com 10.000 votos some por falta de n. É provável efeito de seleção: **não vira manchete** e recebe aviso na tela.

## Método

- IC 95% por bootstrap percentil (1.000 réplicas, semente 42), **sorteando franquias** e não títulos. Sequências repetem público e nota.
- Franquia é uma chave aproximada do título (o dataset não tem o campo). O plano previa usar as relações do `svanoo`; esse arquivo não foi baixado, então a checagem cruzada segue **em aberto**.
- Ajuste: diferença de medianas dentro de cada estrato período × formato (mínimo 10 títulos de cada lado), ponderada pelos títulos da fonte. A cobertura aparece na tabela.
- Fonte com menos de 30 títulos no recorte não aparece. "Unknown" fica fora e é contada na tela.
- Os intervalos não são corrigidos para comparações múltiplas.
- Diferença não é causa: adaptações são escolhidas entre obras que já fizeram sucesso.

## Decisões

**DD-10. Pontos preenchidos e vazados**
Contexto: a pergunta é se a diferença resiste ao intervalo.
Decisão: ponto cheio quando o IC ajustado exclui zero; vazado quando não exclui.
Consequência: a resposta é lida sem cor. Exige legenda curta.

**DD-11. Valor e intervalo escritos na linha**
Contexto: tooltip esconde o número principal.
Decisão: rótulo direto com mediana e IC; no mobile, só a mediana.
Consequência: dispensa tooltip; o IC completo está na tabela.

**DD-12. Eixo cortado e declarado**
Contexto: as medianas cabem em cerca de 1 ponto da escala.
Decisão: eixo ajustado ao dado, com o intervalo escrito na tela.
Consequência: diferenças visíveis, com risco de parecerem grandes; o segundo gráfico mostra o tamanho real.

**DD-13. Sem DuckDB nesta página**
Contexto: são 233 linhas já agregadas.
Decisão: JSON lido direto.
Consequência: página mais leve; o filtro só oferece os recortes pré-calculados.

## Mobile
Mesmo dot plot em uma coluna, nomes acima da linha, só a mediana no rótulo.
