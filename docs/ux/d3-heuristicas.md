# D3. Avaliação heurística (Nielsen)

Feita por quem construiu a tela, em 29/11/2026, sobre o build no Edge headless (1280 e 375 px, claro e escuro). **Não substitui o teste com usuários.** Severidade de 0 a 4.

| # | Heurística | Achado | Sev. | Situação |
|---|---|---|---|---|
| 1 | Visibilidade do estado | Resumos em texto mudam com cada filtro (`aria-live`) | 0 | ok |
| 2 | Linguagem do usuário | "Lift" só aparece na tabela e no método; na tela é "vezes o esperado" | 0 | ok |
| 2 | Linguagem do usuário | "0,0" em par que não é zero | 2 | Corrigido: "<0,1" |
| 3 | Controle e liberdade | Escolher o mesmo gênero nos dois campos troca os papéis, sem avisar | 1 | **Aberto** |
| 4 | Consistência | Nomes de gênero em inglês no D4 | 1 | Corrigido: mapa único em português |
| 4 | Consistência | Azul da escala divergente e azul de "A" na mesma página | 2 | Corrigido: escala verde e roxa. O laranja era pior que o azul (ΔE 3,6 do âmbar de B) |
| 4 | Consistência | Em daltonismo, escala e A/B chegam a ΔE 5,2 (meta 8) | 1 | **Aberto**, aceito: marcas e gráficos diferentes (DD-27) |
| 5 | Prevenção de erro | Zero estrutural seria lido como "raro" | 3 | Tratado: hachura, fora da escala |
| 6 | Reconhecimento | Legenda prometia negrito que não existia | 2 | Corrigido (e no D1) |
| 5 | Prevenção de erro | Pares com 0 títulos e poucos esperados passavam por evidência | 3 | Corrigido no ETL, com teste |
| 7 | Flexibilidade | Filtros na URL; 144 combinações sem tela vazia | 0 | ok |
| 8 | Minimalismo | Três gráficos grandes; 18 linhas cinzas sem nome | 2 | **Aberto**: nome só por ponteiro ou tabela |
| 9 | Recuperação de erro | Erro de carga exercitado com 404 | 0 | ok |
| 10 | Ajuda | A ressalva do corte de votos está no subtítulo e no texto do gráfico | 0 | ok |

Contraste do número na célula, calculado por passo da escala verde e roxa: pior caso 4,73:1 (claro) e 5,50:1 (escuro).
