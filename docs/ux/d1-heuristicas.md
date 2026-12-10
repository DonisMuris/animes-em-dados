# D1. Avaliação heurística (Nielsen)

Feita por quem construiu a tela, em 29/11/2026, sobre o build no Edge headless (1280 e 375 px, claro e escuro). **Não substitui o teste com usuários.** Severidade de 0 a 4.

| # | Heurística | Achado | Sev. | Situação |
|---|---|---|---|---|
| 1 | Visibilidade do estado | Página vazia até o DuckDB abrir | 3 | Corrigido: estado de carregamento estático |
| 2 | Linguagem do usuário | "ONA", "OVA" e "IQR" não são explicados | 2 | **Aberto** |
| 3 | Controle e liberdade | Reset visível, desativado quando não há filtro | 0 | ok |
| 4 | Consistência e padrões | Página sem `lang` (WCAG 3.1.1) | 2 | Corrigido por script no `head`; o ideal é no HTML gerado |
| 4 | Consistência | Histograma de todos os formatos tinha a cor da TV | 2 | Corrigido: neutro (`cores.md`) |
| 5 | Prevenção de erro | Parâmetro inválido na URL volta ao padrão | 0 | ok |
| 6 | Reconhecimento | Rótulo direto nas linhas, sem legenda separada | 0 | ok |
| 7 | Flexibilidade | Ano por mouse, toque e setas; não é guardado na URL | 1 | **Aberto** |
| 8 | Minimalismo | KPIs em uma coluna empurravam o gráfico no mobile | 2 | Corrigido: duas colunas |
| 9 | Recuperação de erro | Erro e filtro vazio têm texto e saída | 0 | erro não exercitado em teste |
| 10 | Ajuda | Método e limites recolhidos no fim da página | 1 | **Aberto**: testar se Rafa encontra (T3) |
