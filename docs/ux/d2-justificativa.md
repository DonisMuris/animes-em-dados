# D2. Estúdios: justificativa de UX (escrita antes da interface)

**Pergunta:** quais estúdios são consistentes, e não só prolíficos?
**Persona/tarefas:** Nico (T5, T8, T9); Rafa (T2, T3).

## O que os dados mostraram
9.073 títulos com estúdio, 693 estúdios; 36 com volume de 50 ou mais (peso 1/n em coproduções). 236 títulos sem estúdio ficam fora.

| Hipótese do plano | Resultado |
|---|---|
| Entre prolíficos, a variância separa mais que a média | **Não sustentada** |

| Volume mínimo | Estúdios | Confiabilidade da média | Confiabilidade do desvio | Variação real da média | Variação real do desvio |
|---|---|---|---|---|---|
| 10 | 146 | 0,83 | 0,53 | 0,36 | 0,11 |
| 30 | 67 | 0,84 | 0,57 | 0,29 | 0,09 |
| **50** | **36** | **0,88** | **0,61** | **0,24** | **0,08** |

Descontado o ruído, a média varia cerca de três vezes mais, e quase 40% da diferença de desvio entre prolíficos é acaso. Volume quase não se relaciona com nota: r = 0,10 (IC −0,23 a 0,39) entre os 36.

**Manchete:** de 36, 9 têm média acima da mediana do grupo com segurança; só a Nippon Animation é também mais regular. "Segurança" = 95% das réplicas. Passa em 90%, 95% e 97,5% (com 90%, entra Shin-Ei).

Fragilidades ditas na tela:
- Volume da Nippon Animation concentrado em 1975–2009: títulos antigos que sobrevivem por serem lembrados.
- Tokyo Movie Shinsha fica de fora por 1 título (49,0 de 50); com mínimo de 30, entra.
- São 36 testes, sem correção. A lista curta pode mudar por acaso.
- Regularidade também pode vir de franquia longa. Por isso há a coluna da maior franquia.

## Método
- Média e desvio com peso 1/n; IC por bootstrap (2.000 réplicas) sorteando **franquias** (chave aproximada).
- Desvio das réplicas corrigido pelo viés para baixo; IC percentil depois da correção.
- "Encolhida": média puxada para a geral conforme o erro (Bayes empírico). Serve para ordenar; o gráfico mostra a observada.
- Referências fixas: medianas dos 36. Não mudam com o filtro.
- Diferença entre dois estúdios: aproximação normal com os erros do bootstrap, sem contar coproduções entre eles.
- Ajuste por formato e década não muda a ordem (r = 0,98 entre estúdios com 30 ou mais), então não foi aplicado.

## Decisões

**DD-18. Dispersão com regularidade para cima**
Contexto: desvio baixo é bom, e "para baixo é melhor" confunde.
Decisão: eixo do desvio invertido, com rótulo "mais regular".
Consequência: canto superior direito é bom e regular; exige rótulo explícito.

**DD-19. Cheio = passa nos dois testes**
Contexto: a pergunta é quem é consistente com segurança.
Decisão: mesmo código de D4/D5 (cheio passa na ressalva).
Consequência: a resposta é lida sem cor.

**DD-20. Comparar dois estúdios, nunca mais**
Contexto: T5 pede comparação; mais linhas viram espaguete.
Decisão: A (azul, círculo) e B (âmbar, quadrado), com linha do tempo.
Consequência: duas cores bastam; outras comparações exigem trocar.

**DD-21. A lista substitui a dispersão no mobile**
Contexto: 36 pontos rotulados não cabem em 375 px.
Decisão: lista ordenável com intervalo, sem dispersão.
Consequência: perde a relação média × desvio; o desvio aparece no texto.

## Mobile
Lista com barra de intervalo, dois seletores e a linha do tempo.
