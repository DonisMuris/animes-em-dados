# D2. Avaliação heurística (Nielsen)

Feita por quem construiu a tela, em 29/11/2026, sobre o build no Edge headless (1280 e 375 px, claro e escuro). **Não substitui o teste com usuários.** Severidade de 0 a 4.

| # | Heurística | Achado | Sev. | Situação |
|---|---|---|---|---|
| 1 | Visibilidade do estado | Dispersão sumia no desktop depois de oculta uma vez | 4 | Corrigido; o teste agora conta pontos e redimensiona |
| 2 | Linguagem do usuário | "Encolhida", "réplicas" e "com segurança" exigem estatística | 2 | **Aberto**: testar com Nico |
| 2 | Linguagem do usuário | "62,1 títulos" (peso de coprodução) | 1 | Corrigido: arredondado; o peso exato fica na tabela |
| 3 | Controle e liberdade | Escolher o mesmo estúdio nos dois campos troca os papéis, sem avisar | 1 | **Aberto** |
| 4 | Consistência | Azul e âmbar são A e B aqui; azul é "TV" no D1 e "original" no D5 | 2 | Corrigido: papéis de cor fixos (`cores.md`) |
| 4 | Consistência | B era círculo na lista e quadrado no gráfico; legenda de A vazada com ponto cheio | 1 | Corrigido |
| 5 | Prevenção de erro | 438 combinações de filtro sem tela vazia nem A igual a B | 0 | ok |
| 6 | Reconhecimento | Rótulos cobriam os pontos; só os escolhidos e os que passam têm nome | 2 | Corrigido |
| 7 | Flexibilidade | Lista por teclado, com foco mantido após a escolha | 0 | ok |
| 8 | Minimalismo | Cinco KPIs, dispersão, lista e linha do tempo | 2 | **Aberto**: medir com T5 |
| 9 | Recuperação de erro | Erro de carga exercitado com 404 | 0 | ok |
| 10 | Ajuda | Fragilidades da manchete ficam recolhidas em "Método e limites" | 2 | **Aberto**: testar se Rafa as encontra |
