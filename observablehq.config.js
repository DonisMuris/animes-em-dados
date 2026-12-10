const PAGINAS = [["/index", "./", "Painel"], ["/corrida", "./corrida", "Corrida"], ["/duelo", "./duelo", "Duelo"], ["/metodo", "./metodo", "Sobre"]];
export default {
  title: "Animes em dados",
  root: "src",
  style: "style.css",
  toc: false,
  pager: false,
  search: false,
  sidebar: false,
  pages: [{name: "Painel", path: "/"}, {name: "Corrida", path: "/corrida"}, {name: "Duelo", path: "/duelo"}, {name: "Sobre", path: "/metodo"}],
  head: '<meta name="color-scheme" content="light dark"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22%3E%3Cpath fill=%22%23B0124F%22 d=%22M2 2h12v3H2zM2 6.5h9v3H2zM2 11h6v3H2z%22/%3E%3C/svg%3E"><script>document.documentElement.lang = "pt-BR";</script>',
  header: ({path}) => `<a class="marca" href="./">Animes em dados</a><nav class="topo" aria-label="Páginas">${PAGINAS.map(([p, h, n]) => `<a href="${h}"${p === path ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>`,
  footer: "Dados do MyAnimeList via Kaggle (patelris, CC BY 4.0), coleta de 24/04/2026. Projeto independente, sem vínculo com o MyAnimeList."
};
