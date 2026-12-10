"""Catálogo compacto para o Painel, a Corrida e o Duelo. Uso: python etl/simples.py"""
import json, re, sys
from pathlib import Path
import duckdb
from comum import franquia

sys.stdout.reconfigure(encoding="utf-8")
CAPA = re.compile(r"https://myanimelist\.net/images/anime/(\d+/\d+)\.jpg")


def serie(titulo):
    """Nome-base da série, para juntar temporadas, filmes e especiais. Chaves curtas demais ficam sozinhas."""
    k = franquia(titulo)
    return k if (" " in k and len(k) >= 5) or len(k) >= 6 else None
ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / "data/raw/patelris_2026/anime_dataset.csv"
FORMATOS = ["TV", "Movie", "ONA", "OVA", "Special"]
FORA = {"Hentai", "Erotica"}  # títulos que não entram
ROTULO = {"Award Winning"}  # o MAL lista como gênero, mas não é
MIN = 1000  # pessoas com o anime na lista

c = duckdb.connect()
rows = c.execute("""select mal_id, title, title_english, case when type = 'TV Special' then 'Special' else type end, year(aired_from)::int,
    members::int, score, favorites::int, studios, genres, episodes::int, image_url
  from (select * from read_csv(?, sample_size=-1, quote='"', escape='"') qualify row_number() over (partition by mal_id) = 1)
  where coalesce(rating, '') <> 'Rx - Hentai' and status <> 'Not yet aired' and year(aired_from) between 1960 and 2025
    and type in ('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special') and members >= ?
  order by members desc, mal_id""", [str(CSV), MIN]).fetchall()

partes = lambda s: list(dict.fromkeys(x.strip() for x in (s or "").split("|") if x.strip()))
est, gen, t, chaves = {}, {}, [], []
for i, titulo, ingles, f, ano, mem, nota, fav, es, gs, ep, img in rows:
    gs = partes(gs)
    if FORA & set(gs):
        continue
    gs = [x for x in gs if x not in ROTULO]
    nome = (ingles or titulo).strip()
    capa = CAPA.fullmatch(img or "")
    t.append([i, nome, titulo if titulo != nome else 0, FORMATOS.index(f), ano, mem, round(nota * 100) if nota else 0, fav or 0,
              [est.setdefault(x, len(est)) for x in partes(es)], [gen.setdefault(x, len(gen)) for x in gs], ep or 0, capa[1] if capa else 0])
    chaves.append(serie(titulo))

# Série: número só para quem tem companhia; 0 = título sozinho.
conta = {}
for k in chaves:
    if k:
        conta[k] = conta.get(k, 0) + 1
ids = {}
for a, k in zip(t, chaves):
    a.append(ids.setdefault(k, len(ids) + 1) if k and conta[k] > 1 else 0)

assert len({x[0] for x in t}) == len(t) and all(x[5] >= MIN and 0 <= x[6] <= 1000 for x in t)
assert all(a[5] >= b[5] for a, b in zip(t, t[1:]))  # o site conta com a ordem por popularidade
assert sum(1 for a in t if a[11]) / len(t) > 0.99, "capas faltando"
porSerie = {}
for a in t:
    porSerie.setdefault(a[12], []).append(a[1])
assert "Attack on Titan Season 2" in porSerie[next(a[12] for a in t if a[1] == "Attack on Titan")]
out = ROOT / "src/data/catalogo.json"
out.write_text(json.dumps({"coleta": "2026-04-24", "min": MIN, "formatos": FORMATOS, "estudios": list(est), "generos": list(gen), "t": t}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(t), "animes,", len(est), "estúdios,", len(gen), "gêneros,", len(ids), "séries,", sum(1 for a in t if a[12]), "títulos em série,", out.stat().st_size // 1024, "KB")
