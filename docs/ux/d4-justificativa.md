# D4. Popularidade × qualidade: justificativa de UX (escrita antes da interface)

**Pergunta:** que títulos fogem do score esperado para o seu público?
**Persona/tarefas:** Nico (T6, T7, T8, T9); Rafa (T2, T3).

## O que os dados mostraram
9.309 títulos finalizados, com 1.000 votos ou mais. O score sobe com o público (correlação de postos 0,52).

| Limiar | Hidden gems | Continuações entre elas | IC 95% | Overhyped |
|---|---|---|---|---|
| 1,5 | 198 | 129 (65%) | 58% a 71% | 83 |
| **2,0** | **42** | **35 (83%)** | **69% a 92%** | **33** |
| 2,5 | 10 | 9 (90%) | 60% a 98% | 17 |

Continuações são 50% dos títulos abaixo da mediana de público (2.311 de 4.654), então 83% não é efeito do catálogo. Explicação provável: só quem gostou da primeira parte assiste à continuação e vota. É uma interpretação: o dado mostra o excesso, não a causa. O título da tela afirma só o excesso.

A hipótese do plano ("gems concentradas em poucos gêneros") **não dá para testar**: sobram 7 títulos independentes no limiar 2.

## Mudanças no critério do plano
1. **Curva:** mediana por faixa de ~60 títulos, forçada a não cair, constante nas pontas. A isotônica pura superajustava: um título com score 6,61 virava "gem".
2. **Formato entra no esperado** (deslocamento pela mediana do resíduo). Filmes ficam +0,27 acima na mediana (menos entre os de público muito baixo) e seriam favorecidos na lista.
3. **Escala local:** MAD dos 800 títulos de público mais próximo. O plano previa MAD única.
4. **Coortes:** décadas a partir de 1990; antes disso, um grupo só.

Critério final: gem se z ≥ limiar e público abaixo da mediana (26.865); overhyped se z ≤ −limiar e público no decil superior (297.005 ou mais).

## Limites
- "Continuação" é inferida do título e erra nos dois sentidos. Exemplo conhecido: *Nezha Zhi Mo Tong Nao Hai* é continuação e passou como independente.
- "Overhyped" é resíduo negativo, não julgamento da obra. Notas baixas também vêm de protesto, e o dado não separa.
- Com 1.000 votos, o erro da média é pequeno perto da dispersão entre títulos, e por isso não entra no z.
- Esperado e classificação usam os mesmos títulos (sem validação fora da amostra).

- A cauda é assimétrica: o z vai a −9 e só a +3, porque o score tem teto. O mesmo limiar marca coisas de raridade diferente, e a tela avisa.
- O z é arredondado a 2 casas antes de classificar, para título, KPI e lista baterem (o primeiro build dava 41 no título e 42 na lista).

## Decisões

**DD-14. Eixo vertical em desvio, não em score**
Contexto: o esperado muda por década e formato; em score haveria cinco curvas.
Decisão: y = z; zero é o esperado; zonas desenhadas.
Consequência: o critério fica visível. O score aparece na ficha.

**DD-15. Cheio = independente, vazado = continuação**
Contexto: a ressalva é o insight.
Decisão: preenchimento carrega a distinção; forma e cor, o tipo.
Consequência: funciona sem cor. Mesmo código do D5 (cheio = resiste à ressalva).

**DD-16. Lista antes de tooltip**
Contexto: ponto em dispersão é inacessível por teclado.
Decisão: cada título marcado é um botão na lista; abre a ficha e destaca o ponto.
Consequência: o gráfico ilustra, a lista opera.

**DD-17. A ficha explica também os não marcados**
Contexto: T7 pede "por que foi marcado (ou não)".
Decisão: busca em todos os títulos; a ficha diz qual condição falhou.
Consequência: responde à desconfiança do Nico sem abrir o método.

## Mobile
Gráfico mais alto que largo, listas empilhadas e busca depois delas. Cogitei pôr busca e listas antes do gráfico; fica como alternativa para o teste com usuários.
