"""D3: participação de gênero por período e coocorrência (lift). Uso: python etl/d3.py (depois de etl/build.py)"""
import json, sys
from itertools import combinations
from pathlib import Path
import duckdb
import numpy as np
from comum import franquia

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
STAR = (ROOT / "data/star").as_posix()
B, SEED, VOTOS, N_MIN, ESP_MIN, ESP_ZERO = 1000, 42, [0, 1000], 100, 5, 10
FORA = {"Award Winning", "Hentai", "Erotica"}  # prêmio não é gênero; os outros dois são resíduo de conteúdo adulto
FORMATOS = ["TV", "ONA", "Movie", "OVA", "Special"]
PERIODOS = [(a, a + 4 if a < 2020 else 2025) for a in range(1960, 2021, 5)]
ANTES, DEPOIS = (2010, 2014), (2020, 2025)
FAIXAS = {"todos": (1960, 2025), "1960-1999": (1960, 1999), "2000-2014": (2000, 2014), "2015-2025": (2015, 2025)}

c = duckdb.connect()
base = c.execute(f"""select a.mal_id, a.title, case when formato = 'TV Special' then 'Special' else formato end, ano, coalesce(scored_by, 0),
    (select list(genero) from '{STAR}/ponte_genero.parquet' g where g.mal_id = a.mal_id)
  from '{STAR}/fato_anime.parquet' a where not rx and status <> 'Not yet aired' and ano between 1960 and 2025
    and formato in ('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special') order by a.mal_id""").fetchall()
com = [r for r in base if r[5]]
generos = sorted({g for r in com for g in r[5]} - FORA)
ix = {g: i for i, g in enumerate(generos)}
fmt, ano, votos = np.array([r[2] for r in com]), np.array([r[3] for r in com]), np.array([r[4] for r in com])
G = np.zeros((len(com), len(generos)), np.float32)
for i, r in enumerate(com):
    for g in r[5]:
        if g in ix:
            G[i, ix[g]] = 1
pares = list(combinations(range(len(generos)), 2))
GP = np.column_stack([G[:, a] * G[:, b] for a, b in pares])
ch = [k if len(k := franquia(r[1])) > 2 else f"#{r[0]}" for r in com]
cl = np.unique(ch, return_inverse=True)[1]
K = cl.max() + 1
sorteio = np.random.default_rng(SEED).multinomial(K, np.full(K, 1 / K), size=B).astype(np.float32)


def somas(m, M):
    """Linha 0 = observado; demais = réplicas. Soma por franquia antes, para não montar réplicas × títulos."""
    i = np.where(m)[0]
    ag = np.zeros((K, M.shape[1]), np.float32)
    np.add.at(ag, cl[i], M[i])
    return np.vstack([M[i].sum(0)[None, :], sorteio @ ag]), np.concatenate([[len(i)], sorteio @ np.bincount(cl[i], minlength=K).astype(np.float32)])


ic = lambda v: [round(float(x), 4) for x in np.nanpercentile(v, [2.5, 97.5])]
serie, formato, lifts, muda = [], [], [], []
for v in VOTOS:
    mv = votos >= v
    cache = {}
    for a, b in PERIODOS:
        m = mv & (ano >= a) & (ano <= b)
        if m.sum() < N_MIN:
            continue
        s, n = somas(m, G)
        p = s / n[:, None]
        cache[(a, b)] = p
        for g, j in ix.items():
            serie.append({"votos": v, "genero": g, "de": a, "ate": b, "n": int(n[0]), "k": int(s[0, j]), "p": round(float(p[0, j]), 4), "ic": ic(p[1:, j])})
    dif = cache[DEPOIS] - cache[ANTES]
    for g, j in ix.items():
        muda.append({"votos": v, "genero": g, "dif": round(float(dif[0, j]), 4), "ic": ic(dif[1:, j])})
    for f in FORMATOS:
        ps = []
        for a, b in (ANTES, DEPOIS):
            s, n = somas(mv & (fmt == f) & (ano >= a) & (ano <= b), G)
            ps.append((s / n[:, None], int(n[0])))
        for g, j in ix.items():
            (p0, n0), (p1, n1) = ps
            formato.append({"votos": v, "genero": g, "formato": f, "n0": n0, "n1": n1, "p0": round(float(p0[0, j]), 4), "p1": round(float(p1[0, j]), 4),
                            "ic0": ic(p0[1:, j]), "ic1": ic(p1[1:, j]), "dif": round(float(p1[0, j] - p0[0, j]), 4), "dif_ic": ic(p1[1:, j] - p0[1:, j])})
    for nome, (a, b) in FAIXAS.items():
        m = mv & (ano >= a) & (ano <= b)
        s, n = somas(m, G)
        sp, _ = somas(m, GP)
        for q, (i, j) in enumerate(pares):
            esp = float(s[0, i] * s[0, j] / n[0])
            if esp < ESP_MIN:
                continue
            with np.errstate(divide="ignore", invalid="ignore"):
                l = sp[:, q] * n / (s[:, i] * s[:, j])
            k = int(sp[0, q])
            d = {"votos": v, "periodo": nome, "a": generos[i], "b": generos[j], "k": k, "esp": round(esp, 1), "lift": round(float(l[0]), 3), "ic": ic(l[1:])}
            d["zero"] = k == 0 and esp >= ESP_ZERO
            # Zero observado: o bootstrap dá [0, 0], que não mede incerteza. Não serve de prova.
            d["claro"] = k > 0 and (d["ic"][0] > 1 or d["ic"][1] < 1)
            lifts.append(d)

# Ordem fixa do mapa: vetor de Fiedler da associação positiva (catálogo todo)
A = np.zeros((len(generos),) * 2)
for d in lifts:
    if d["votos"] == 0 and d["periodo"] == "todos":
        A[ix[d["a"]], ix[d["b"]]] = A[ix[d["b"]], ix[d["a"]]] = max(0.05, np.log2(max(d["lift"], 0.1)) + 1.2)
L = np.diag(A.sum(1)) - A
ordem = [generos[i] for i in np.argsort(np.linalg.eigh(L)[1][:, 1])]
cobertura = [{"de": a, "ate": b, "total": sum(a <= r[3] <= b for r in base), "com": sum(a <= r[3] <= b for r in com), "tags": round(float(np.mean([len(r[5]) for r in com if a <= r[3] <= b])), 2)} for a, b in PERIODOS]
# Sensibilidade: denominador com todos os títulos, inclusive sem gênero
fant = [sum("Fantasy" in r[5] for r in com if a <= r[3] <= b) / sum(a <= r[3] <= b for r in base) for a, b in (ANTES, DEPOIS)]
meta = {"B": B, "n_min": N_MIN, "esp_min": ESP_MIN, "esp_zero": ESP_ZERO, "titulos": len(base), "com_genero": len(com), "franquias": int(K), "antes": list(ANTES), "depois": list(DEPOIS), "fora": sorted(FORA),
        "generos": generos, "ordem": ordem, "cobertura": cobertura, "fantasia_todos": [round(x, 4) for x in fant], "serie": serie, "muda": muda, "formato": formato, "lifts": lifts}
(ROOT / "src/data/d3.json").write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

assert all(d["ic"][0] <= d["p"] <= d["ic"][1] for d in serie), [d for d in serie if not d["ic"][0] <= d["p"] <= d["ic"][1]][:3]
assert not any(d["claro"] and d["k"] == 0 for d in lifts)
assert all(abs(d["lift"] * d["esp"] - d["k"]) <= 0.02 * max(d["k"], 1) + 0.6 for d in lifts)
print(len(generos), "gêneros", len(com), "títulos", K, "franquias;", len(serie), len(lifts))
print("ordem", ordem)
print("fantasia", [(d["de"], d["p"], d["ic"]) for d in serie if d["genero"] == "Fantasy" and d["votos"] == 0 and d["de"] >= 2005], [d for d in muda if d["genero"] in ("Fantasy", "Sci-Fi", "Action", "Comedy")], fant)
for v in VOTOS: print(v, [(d["formato"], d["p0"], d["p1"], d["dif_ic"], d["n1"]) for d in formato if d["genero"] == "Fantasy" and d["votos"] == v])
t = [d for d in lifts if d["votos"] == 0 and d["periodo"] == "todos"]
print("zeros", [(d["a"], d["b"], d["esp"]) for d in t if d["zero"]]); print("pares", len(t), "claros", sum(d["claro"] for d in t))
print("top", [(d["a"], d["b"], d["lift"], d["ic"], d["k"]) for d in sorted(t, key=lambda d: -d["lift"])[:8]])
print("maior mudança", sorted([(d["genero"], d["dif"], d["ic"]) for d in muda if d["votos"] == 0], key=lambda x: -abs(x[1]))[:6])
