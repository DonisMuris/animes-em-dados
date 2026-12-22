"""Extração local -> limpeza -> modelo estrela -> Parquet. Uso: python etl/build.py"""
import hashlib, json, sys
from pathlib import Path
import duckdb

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data/raw"
STAR = ROOT / "data/star"
WEB = ROOT / "src/data"
P = RAW / "patelris_2026/anime_dataset.csv"
SNAP_P = "2026-04-24"
STAR.mkdir(parents=True, exist_ok=True)
WEB.mkdir(parents=True, exist_ok=True)
if not P.exists():
    sys.exit(f"Falta {P}. Veja "Como refazer os dados" no README.")

c = duckdb.connect()
c.execute("create table p_raw as select * from read_csv(?, sample_size=-1, quote='\"', escape='\"')", [str(P)])

# Linhas repetidas precisam ser idênticas nos campos analíticos; senão o build para.
bad = c.execute("""select count(*) from (select mal_id from p_raw group by 1
  having count(distinct concat_ws('|', type, score, scored_by, members, aired_from, studios, genres)) > 1)""").fetchone()[0]
if bad:
    sys.exit(f"{bad} IDs repetidos com valores divergentes")
c.execute("create table p as select * from p_raw qualify row_number() over (partition by mal_id) = 1")

c.execute(f"""create table fato_anime as select mal_id, date '{SNAP_P}' as snapshot, title, type as formato, source as fonte,
  status, rating as classificacao, year(aired_from) as ano, (year(aired_from) // 10) * 10 as decada, season as temporada,
  episodes, nullif(score, 0) as score, scored_by, members, favorites, popularity as posicao_popularidade,
  coalesce(rating, '') = 'Rx - Hentai' as rx from p""")
for nome, col in [("estudio", "studios"), ("genero", "genres"), ("tema", "themes"), ("demografia", "demographics")]:
    c.execute(f"""create table ponte_{nome} as with x as (
      select mal_id, trim(unnest(string_split({col}, '|'))) as {nome} from p where {col} is not null)
      select distinct mal_id, {nome}, 1.0 / count(*) over (partition by mal_id) as peso from x where {nome} <> ''""")
    c.execute(f"create table dim_{nome} as select distinct {nome} from ponte_{nome} order by 1")
c.execute("create table dim_fonte as select distinct fonte from fato_anime where fonte is not null order by 1")
c.execute("create table dim_tempo as select distinct ano, decada from fato_anime where ano is not null order by 1")

tables = [r[0] for r in c.execute("select table_name from information_schema.tables where table_name similar to '(fato|dim|ponte)_.*' order by 1").fetchall()]
for t in tables:
    c.execute(f"copy {t} to '{(STAR / (t + '.parquet')).as_posix()}' (format parquet, compression zstd)")

# D1: recorte público, só o necessário para a tela
c.execute(f"""copy (select mal_id, case when formato = 'TV Special' then 'Special' else formato end as formato, ano::int as ano,
  score, scored_by::int as scored_by from fato_anime
  where not rx and status <> 'Not yet aired' and ano between 1960 and 2025
    and formato in ('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special') order by mal_id) to '{(WEB / 'd1.parquet').as_posix()}' (format parquet)""")

# Testes de sanidade
def q(s): return c.execute(s).fetchone()[0]
assert q("select count(*) from fato_anime") == q("select count(distinct mal_id) from fato_anime")
assert q("select count(*) from fato_anime where score < 1 or score > 10") == 0
assert q("select max(abs(s - 1)) from (select mal_id, sum(peso) s from ponte_estudio group by 1)") < 1e-9
meta = {"linhas_brutas": q("select count(*) from p_raw"), "animes": q("select count(*) from fato_anime"),
        "snapshot": SNAP_P, "tabelas": {t: q(f"select count(*) from {t}") for t in tables},
        "sha256": {f.name + "@" + f.parent.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in (P,)}}
(WEB / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
print(json.dumps({k: meta[k] for k in ("linhas_brutas", "animes", "tabelas")}, indent=1))
