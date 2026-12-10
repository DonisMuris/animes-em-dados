# D3. Gêneros: justificativa de UX (escrita antes da interface)

**Perguntas:** que gêneros ganharam e perderam espaço, e que combinações são mais comuns que o acaso?
**Persona/tarefas:** Nico (T8, T9); Rafa (T2, T3).

## O que os dados mostraram
19.048 títulos com gênero, de 21.513 no recorte narrativo; 18 gêneros (fora *Award Winning*, que é prêmio, e resíduos de conteúdo adulto).

| Hipótese do plano | Resultado |
|---|---|
| Fantasia cresceu desde 2010 | **Sustentada:** 25% → 38% entre 2010–14 e 2020–25, +12,7 pontos (IC 9,7 a 15,6). Maior mudança entre os 18 |

Com todos os títulos no denominador, inclusive sem gênero: 21% → 35%. Não é artefato de cobertura.

**De onde vem o crescimento depende do corte, e a tela mostra os dois:**

| | Catálogo todo | 1.000 votos ou mais |
|---|---|---|
| TV | 31% → 34% (IC da diferença inclui zero) | 19% → 38% |
| ONA | 19% → 47% | 16% → 44% |

Leitura possível: a fantasia já existia na TV pouco vista e passou a ocupar a TV popular. O dado não prova.

**Zeros estruturais:** 6 pares têm zero títulos onde o acaso daria 10 ou mais (comédia × slice of life: 0 contra 400; fantasia × supernatural: 0 contra 358). Zero exato nessa escala sugere **regra de etiquetagem**, não escolha criativa. Não confirmei a regra na documentação do MAL. Esses pares recebem marca própria e não entram no ranking de "raros".

## Método
- Participação = títulos com o gênero ÷ títulos com algum gênero. Um título conta em vários gêneros, então a soma passa de 100%.
- Lift = P(A∩B) ÷ (P(A)·P(B)). Só pares com 5 ou mais esperados.
- IC 95% por bootstrap (1.000 réplicas) sorteando franquias (chave aproximada).
- Ordem do mapa: vetor de Fiedler da associação positiva, fixa em qualquer filtro.

## Limites
- Tags são retroativas e seguem regras do MAL que mudam. A média de tags por título também varia entre períodos.
- Cobertura de gênero de 77% (anos 60) a 92% (2020–25).
- 18 × 2 mudanças e 140 pares sem correção para comparações múltiplas.
- O MAL inclui animação de fora do Japão e o dataset não traz país.
- Par com 0 títulos e menos de 10 esperados fica como "não dá para afirmar": o bootstrap de um zero dá intervalo [0, 0], que não mede incerteza.
- Lift alto de gênero raro pode vir de poucos títulos; n está na tabela.

## Decisões

**DD-22. Dois gêneros em destaque, o resto em cinza**
Contexto: 18 linhas coloridas são ilegíveis.
Decisão: A (azul, círculo) e B (âmbar, quadrado); demais em linha de eixo.
Consequência: mesmo código de A/B do D2.

**DD-23. Halteres por formato ao lado da tendência**
Contexto: a origem do crescimento é a ressalva principal.
Decisão: 2010–14 vazado, 2020–25 cheio, por formato, ligado ao filtro de votos.
Consequência: a contradição entre cortes fica a um clique.

**DD-24. Heatmap triangular com valor escrito**
Contexto: cor sozinha não basta, e a diagonal não informa.
Decisão: triângulo, número na célula, fundo só quando o IC exclui 1.
Consequência: célula sem fundo = não dá para afirmar.

**DD-25. Zero estrutural com hachura e "0"**
Contexto: pintá-lo como "raro" venderia regra como gosto.
Decisão: padrão próprio, fora da escala de cor.
Consequência: legenda com três estados.

## Mobile
Sem heatmap: lista dos 10 pares mais e dos 10 menos prováveis, com barra.
