"""D5: score por material de origem, com IC por bootstrap de franquia e diferença ajustada contra Original.
Uso: python etl/d5.py (depois de etl/build.py)"""
import json, sys
from pathlib import Path
import duckdb
import numpy as np
from comum import franquia

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
B, SEED, N_MIN, N_ESTRATO = 1000, 42, 30, 10
PERIODOS = {"todos": (1960, 2025), "1960-1999": (1960, 1999), "2000-2014": (2000, 2014), "2015-2025": (2015, 2025)}
FORMATOS = ["todos", "TV", "Movie", "OVA", "ONA", "Special"]
VOTOS = [1000, 10000]


rows = duckdb.sql(f"""select mal_id, title, fonte, case when formato = 'TV Special' then 'Special' else formato end, ano, score, scored_by
  from '{(ROOT / 'data/star/fato_anime.parquet').as_posix()}'
  where not rx and status <> 'Not yet aired' and ano between 1960 and 2025 and score is not null and fonte is not null
    and formato in ('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special') and scored_by >= {min(VOTOS)} order by mal_id""").fetchall()
fonte = np.array([r[2] for r in rows])
formato = np.array([r[3] for r in rows])
ano = np.array([r[4] for r in rows])
score = np.array([r[5] for r in rows])
votos = np.array([r[6] for r in rows])
# Título sem chave útil não pode virar franquia com outros: usa o próprio ID.
chaves = np.array([k if len(k := franquia(r[1])) > 2 else f"#{r[0]}" for r in rows])
faixa = np.select([ano < 2000, ano < 2015], ["1960-1999", "2000-2014"], "2015-2025")


def medianas(idx, pesos):
    """Mediana ponderada de score[idx] em cada réplica (linhas de pesos). NaN se a réplica não tem nenhum título."""
    o = idx[np.argsort(score[idx], kind="stable")]
    cum = np.cumsum(pesos[:, o], axis=1)
    tot = cum[:, -1]
    lo = np.argmax(cum >= tot[:, None] / 2, axis=1)
    hi = np.argmax(cum > tot[:, None] / 2, axis=1)
    m = (score[o][lo] + score[o][hi]) / 2
    return np.where(tot > 0, m, np.nan)


def ic(v):
    v = v[~np.isnan(v)]
    return [round(float(x), 3) for x in np.percentile(v, [2.5, 97.5])]


saida = []
for votos_min in VOTOS:
    for per, (a, b) in PERIODOS.items():
        for fmt in FORMATOS:
            sub = np.where((votos >= votos_min) & (ano >= a) & (ano <= b) & ((formato == fmt) | (fmt == "todos")))[0]
            if len(sub) < N_MIN:
                continue
            _, cl = np.unique(chaves[sub], return_inverse=True)
            K = cl.max() + 1
            rng = np.random.default_rng(SEED)
            sorteio = rng.multinomial(K, np.full(K, 1 / K), size=B).astype(np.int32)
            pesos = np.zeros((B + 1, len(score)), dtype=np.int32)
            pesos[0, sub] = 1  # linha 0 = amostra observada
            pesos[1:, sub] = sorteio[:, cl]
            porfonte = {f: sub[fonte[sub] == f] for f in np.unique(fonte[sub]) if f != "Unknown"}
            base = porfonte.get("Original", np.array([], int))
            m0 = medianas(base, pesos) if len(base) >= N_MIN else None
            estr = list(zip(faixa, formato))
            for f, i in porfonte.items():
                if len(i) < N_MIN:
                    continue
                m = medianas(i, pesos)
                fs, ns = np.unique(formato[i], return_counts=True)
                d = {"votos": votos_min, "periodo": per, "formato": fmt, "fonte": f, "n": len(i),
                     "franquias": len(set(chaves[i])), "mediana": round(float(m[0]), 3), "ic": ic(m[1:]),
                     "votos_medianos": int(np.median(votos[i])),
                     "formato_dom": str(fs[ns.argmax()]), "formato_dom_pct": round(float(ns.max() / len(i)), 3)}
                if m0 is not None and f != "Original":
                    bruta = m - m0
                    d["bruta"], d["bruta_ic"] = round(float(bruta[0]), 3), ic(bruta[1:])
                    soma, peso = np.zeros(B + 1), 0
                    for e in sorted({estr[j] for j in i}):
                        g = np.array([j for j in i if estr[j] == e])
                        h = np.array([j for j in base if estr[j] == e])
                        if len(g) >= N_ESTRATO and len(h) >= N_ESTRATO:
                            soma += len(g) * (medianas(g, pesos) - medianas(h, pesos))
                            peso += len(g)
                    if peso >= N_MIN:
                        aj = soma / peso
                        d["ajustada"], d["ajustada_ic"], d["cobertura"] = round(float(aj[0]), 3), ic(aj[1:]), round(peso / len(i), 3)
                saida.append(d)

ocultas = {str(v): int(((fonte == "Unknown") & (votos >= v)).sum()) for v in VOTOS}
(ROOT / "src/data/d5.json").write_text(json.dumps({"B": B, "n_min": N_MIN, "n_estrato": N_ESTRATO, "titulos": len(rows), "franquias": len(set(chaves)), "desconhecida": ocultas, "linhas": saida}, ensure_ascii=False), encoding="utf-8")

# Sanidade
pega = lambda f, p="todos", x="todos", v=1000: next(d for d in saida if (d["fonte"], d["periodo"], d["formato"], d["votos"]) == (f, p, x, v))
assert abs(pega("Manga")["mediana"] - np.median(score[fonte == "Manga"])) < 1e-9
assert all(d["ic"][0] <= d["mediana"] <= d["ic"][1] for d in saida), [d for d in saida if not d["ic"][0] <= d["mediana"] <= d["ic"][1]]
print(len(saida), "linhas")
for p in PERIODOS:
    for f in ("Original", "Manga", "Light novel", "Web novel", "Novel", "Game", "Visual novel"):
        try: d = pega(f, p)
        except StopIteration: continue
        print(p, f, d["n"], d["franquias"], d["mediana"], d["ic"], "bruta", d.get("bruta"), d.get("bruta_ic"), "ajust", d.get("ajustada"), d.get("ajustada_ic"), d.get("cobertura"), "votos", d["votos_medianos"])
for v in VOTOS: print(v, [(d["fonte"], d["mediana"], d.get("ajustada"), d.get("ajustada_ic")) for d in saida if d["votos"] == v and d["periodo"] == "2015-2025" and d["formato"] == "todos"])
