# Papéis de cor: justificativa de UX (escrita antes do código)

**Problema:** a mesma cor mudava de sentido entre páginas. Heurística 4 (consistência), severidade 2, aberta em D2, D3, D4 e D5.

## Como estava

| Cor | D1 | D2 | D3 | D4 | D5 |
|---|---|---|---|---|---|
| azul | TV e histograma de todos os formatos | estúdio A | gênero A | n/a | original |
| âmbar | n/a | estúdio B | gênero B | n/a | n/a |
| roxo | n/a | n/a | n/a | overhyped | n/a |
| ciano | n/a | n/a | n/a | hidden gem | n/a |
| vermelho | ONA | n/a | n/a | n/a | diferença ajustada |

**Achado novo, por medição:** no D3, a escala divergente azul ↔ laranja disputava com A e B na mesma página. O passo `--div-6` ficava a ΔE 3,6 (claro) e 5,4 (escuro) do âmbar de B, em visão normal, quando a meta entre cores distintas é 15. A heurística do D3 só registrava o azul.

Causa: os componentes usavam a ordem da paleta (`--cat-1`), que não diz o que a cor significa.

## Papéis

| Papel | Token | Cor | Forma | Onde |
|---|---|---|---|---|
| A, o lado escolhido | `--papel-a` | azul | círculo | D2, D3, D5 (fonte comparada e sua diferença) |
| B, a contraparte | `--papel-b` | âmbar | quadrado | D2, D3, D5 (original) |
| Acima do esperado | `--papel-acima` | verde | triângulo | D4 (hidden gem); D3 (par mais provável, escala) |
| Abaixo do esperado | `--papel-abaixo` | roxo | losango | D4 (overhyped); D3 (par menos provável, escala) |
| Formato TV | `--papel-tv` | ciano | cruz | D1 |
| Formato ONA | `--papel-ona` | vermelho | estrela | D1 |
| Contexto, totais e referências | `--ink-2`, `--axis` | neutro | n/a | todos |
| Interface (links, seleção, foco) | `--accent`, `--focus` | magenta, violeta | n/a | todos, nunca em dados |

As formas são as já previstas na tabela da Fase 0; antes, D1, D4 e D5 não a seguiam.

## Decisões

**DD-26. Componentes usam papéis, não a ordem da paleta**
Contexto: `--cat-1` não informa sentido, e cada página escolheu o seu.
Decisão: tokens `--papel-*`; o build falha se um componente usar `--cat-*` ou um papel inexistente.
Consequência: cor nova exige declarar o papel. A checagem vê nomes de token, não se o sentido está certo.

**DD-27. Verde e roxo na escala divergente**
Contexto: azul e laranja da escala competiam com A e B.
Decisão: verde acima do esperado, roxo abaixo, o mesmo sentido do D4; cinza no meio, número em cada célula.
Consequência: verde e roxo pedem cuidado em daltonismo. Passos espelhados ficam a ΔE 11,9 ou mais em todas as simulações. Entre escala e A/B, o mínimo passa de 1,4 a 5,2 (claro) e de 2,8 a 5,9 (escuro) em daltonismo: **melhora, mas não chega a 8**. É aceitável porque são marcas diferentes (célula com número e ponto ou linha com forma), em gráficos separados.

**DD-28. D5 vira A e B**
Contexto: a conta é fonte − original, como A − B no D2.
Decisão: fonte comparada é A; original é B, que já era quadrado. A diferença ajustada é do lado A; a bruta é neutra e vazada.
Consequência: a fonte comparada ganha destaque no primeiro gráfico, que antes não a mostrava.

**DD-29. O que não é comparação fica neutro**
Contexto: o histograma do D1 soma todos os formatos, mas tinha a cor da TV.
Decisão: cinza de eixo.
Consequência: menos ênfase; a mediana em tinta forte passa a ser o ponto de leitura.

## Para o D6
TV e ONA mantêm ciano e vermelho se o formato aparecer. Verde e roxo só se a leitura for acima ou abaixo do esperado. Desistência não ganha vermelho: vermelho é ONA.
