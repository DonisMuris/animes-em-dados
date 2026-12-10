# D5. Avaliação heurística (Nielsen)

Feita por quem construiu a tela, em 29/11/2026, sobre o build no Edge headless (1280 e 375 px, claro e escuro). **Não substitui o teste com usuários.** Severidade de 0 a 4.

| # | Heurística | Achado | Sev. | Situação |
|---|---|---|---|---|
| 1 | Visibilidade do estado | Resumo em texto muda a cada filtro (`aria-live`) | 0 | ok |
| 2 | Linguagem do usuário | "Bootstrap", "IC" e "ajustada" exigem estatística | 2 | **Aberto**: testar com Nico |
| 2 | Linguagem do usuário | "Romance" para *novel* lembrava gênero | 1 | Corrigido: "Novel" |
| 3 | Controle e liberdade | Trocar o recorte pode mudar a fonte comparada para mangá | 1 | **Aberto**: muda sem avisar |
| 4 | Consistência | Vermelho é "ONA" no D1 e "ajustada" aqui | 2 | Corrigido: fonte comparada é A, original é B (`cores.md`) |
| 8 | Minimalismo | Em 375 px, o valor de um período encosta na barra do período anterior | 1 | **Aberto** |
| 5 | Prevenção de erro | 276 de 528 combinações tinham gráfico vazio | 3 | Corrigido: opções sem dados ficam desativadas; 0 de 189 |
| 5 | Prevenção de erro | Web novel lidera e convida à conclusão errada | 3 | Aviso quando 95% ou mais dos títulos são de um só formato |
| 6 | Reconhecimento | Valor e intervalo escritos na linha | 0 | ok |
| 7 | Flexibilidade | Filtros e fonte na URL; parâmetro inválido volta ao padrão | 0 | ok |
| 8 | Minimalismo | Períodos se sobrepunham no mobile; título quebrava no intervalo | 2 | Corrigido |
| 9 | Recuperação de erro | Erro de carga exercitado com 404, aqui e no D1 | 0 | ok |
| 10 | Ajuda | Método e limites recolhidos no fim | 1 | **Aberto**: ver T3 no teste |

O título não muda com os filtros: descreve sempre o recorte padrão, escrito logo abaixo dele.
