# D4. Avaliação heurística (Nielsen)

Feita por quem construiu a tela, em 29/11/2026, sobre o build no Edge headless (1280 e 375 px, claro e escuro). **Não substitui o teste com usuários.** Severidade de 0 a 4.

| # | Heurística | Achado | Sev. | Situação |
|---|---|---|---|---|
| 1 | Visibilidade do estado | Título dizia 41 e a lista 42 | 4 | Corrigido; o ETL falha se divergirem |
| 2 | Linguagem do usuário | Título afirmava causa ("público fiel") | 3 | Corrigido: só compara proporções |
| 2 | Linguagem do usuário | "Overhyped" soa como julgamento | 2 | **Aberto**: explicado no método; testar o termo |
| 3 | Controle e liberdade | Reset limpa filtros e mantém o título consultado | 1 | **Aberto**: não há botão para fechar a ficha |
| 4 | Consistência | Cheio/vazado quer dizer "passa na ressalva" aqui e no D5 | 0 | ok |
| 4 | Consistência | Roxo e ciano são novos; vermelho segue ambíguo entre D1 e D5 | 2 | Corrigido: gem é verde, o mesmo "acima do esperado" do D3 (`cores.md`) |
| 6 | Reconhecimento | Gem no tema escuro caiu de 5,59:1 para 3,15:1 com o verde; no claro subiu de 3,35 para 5,12 | 1 | **Aberto**: passa no mínimo de 3:1; a forma ajuda |
| 5 | Prevenção de erro | 12 de 324 combinações sem títulos (ex.: ONA até 1989) | 1 | Mensagem com saída; opção não é desativada |
| 6 | Reconhecimento | Zonas do critério desenhadas no gráfico | 0 | ok |
| 7 | Flexibilidade | Busca em japonês e inglês; título na URL | 0 | ok |
| 8 | Minimalismo | Cinco filtros, duas listas e busca na mesma tela | 2 | **Aberto**: medir com T6 |
| 9 | Recuperação de erro | Erro de carga exercitado com 404; busca sem resultado explica o recorte | 0 | ok |
| 10 | Ajuda | A ficha diz qual condição falhou | 0 | ok |

Fundo do gráfico com opacidade ficava abaixo de 3:1; agora é contorno na cor de eixo (3,8:1). O validador de paleta não enxerga opacidade.
