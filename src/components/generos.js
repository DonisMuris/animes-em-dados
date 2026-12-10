// Nomes em português dos gêneros do MAL, usados em mais de um dashboard.
const NOME = {
  Action: "Ação", Adventure: "Aventura", "Avant Garde": "Experimental", "Award Winning": "Premiado", "Boys Love": "Boys love", Comedy: "Comédia",
  Drama: "Drama", Ecchi: "Ecchi", Erotica: "Erótico", Fantasy: "Fantasia", "Girls Love": "Girls love", Gourmet: "Culinária", Horror: "Terror",
  Mystery: "Mistério", Romance: "Romance", "Sci-Fi": "Ficção científica", "Slice of Life": "Slice of life", Sports: "Esportes", Supernatural: "Sobrenatural", Suspense: "Suspense"
};
export const genero = (g) => NOME[g] ?? g;
