"""D2: estúdios, consistência versus volume. Uso: python etl/d2.py (depois de etl/build.py)"""
import json, sys
from collections import defaultdict
from pathlib import Path
import duckdb
import numpy as np
from comum import franquia

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
STAR = (ROOT / "data/star").as_posix()
VOTOS_MIN, MINIMOS, PADRAO, B, SEED, SEGURO, BLOCO, BLOCO_MIN = 1000, [10, 30, 50], 50, 2000, 42, 0.95, 5, 5

rows = duckdb.sql(f"""select a.mal_id, a.title, e.estudio, e.peso, a.ano, a.score, a.formato
  from '{STAR}/fato_anime.parquet' a join '{STAR}/ponte_estudio.parquet' e using (mal_id)
  where not rx and status = 'Finished Airing' and ano between 1960 and 2025 and score is not null and scored_by >= {VOTOS_MIN}
    and formato in ('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special') order by e.estudio, a.mal_id""").fetchall()
sem_estudio = duckdb.sql(f"""select count(*) from '{STAR}/fato_anime.parquet' where not rx and status = 'Finished Airing' and ano between 1960 and 2025
  and score is not null and scored_by >= {VOTOS_MIN} and formato in ('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special')
  and mal_id not in (select mal_id from '{STAR}/ponte_estudio.parquet')""").fetchone()[0]
por = defaultdict(list)
for r in rows:
    por[r[2]].append(r)


def grupos(g):
    ch = [k if len(k := franquia(r[1])) > 2 else f"#{r[0]}" for r in g]
    return np.unique(ch, return_inverse=True)[1]


def media_dp(w, y):
    """w: réplicas × títulos. Média e desvio-padrão ponderados por linha (correção n/(n−1) por títulos distintos)."""
    t = w.sum(1)
    m = np.divide(w @ y, t, out=np.full(len(t), np.nan), where=t > 0)
    v = np.divide((w * (y[None, :] - m[:, None]) ** 2).sum(1), t, out=np.full(len(t), np.nan), where=t > 0)
    n = len(y)
    return m, np.sqrt(v * n / max(1, n - 1))


def replicas(g, rng, b=B):
    """Linha 0 = observado; demais = bootstrap sorteando franquias."""
    cl = grupos(g)
    k = cl.max() + 1
    w = np.array([r[3] for r in g])
    return np.vstack([w, rng.multinomial(k, np.full(k, 1 / k), size=b)[:, cl] * w]), k


saida, brutos = [], {}
for s, g in por.items():
    peso = sum(r[3] for r in g)
    if peso < min(MINIMOS):
        continue
    rng = np.random.default_rng([SEED, len(saida)])
    w, k = replicas(g, rng)
    y = np.array([r[5] for r in g])
    m, sd = media_dp(w, y)
    sdc = sd[1:] - (np.nanmean(sd[1:]) - sd[0])  # corrige o viés para baixo do DP reamostrado
    cont = np.bincount(grupos(g))
    brutos[s] = (m, sdc)
    blocos = []
    for ini in range(1960, 2026, BLOCO):
        h = [r for r in g if ini <= r[4] < ini + BLOCO]
        if sum(r[3] for r in h) < BLOCO_MIN:
            continue
        mb, _ = media_dp(replicas(h, rng, 500)[0], np.array([r[5] for r in h]))
        blocos.append({"ini": ini, "n": len(h), "media": round(float(mb[0]), 3), "ic": [round(float(x), 3) for x in np.nanpercentile(mb[1:], [2.5, 97.5])]})
    saida.append({"estudio": s, "n": len(g), "peso": round(float(peso), 1), "franquias": int(k), "maior_franquia": round(float(cont.max() / len(g)), 3),
                  "media": round(float(m[0]), 3), "media_ic": [round(float(x), 3) for x in np.nanpercentile(m[1:], [2.5, 97.5])], "media_ep": round(float(np.nanstd(m[1:])), 4),
                  "dp": round(float(sd[0]), 3), "dp_ic": [round(float(max(0, x)), 3) for x in np.nanpercentile(sdc, [2.5, 97.5])], "dp_ep": round(float(np.nanstd(sdc)), 4),
                  "de": min(r[4] for r in g), "ate": max(r[4] for r in g), "blocos": blocos})

ref = [d for d in saida if d["peso"] >= PADRAO]
ref_m, ref_dp = float(np.median([d["media"] for d in ref])), float(np.median([d["dp"] for d in ref]))
# Shrinkage (Bayes empírico) da média, com a variância entre estúdios do próprio conjunto
mu = np.average([d["media"] for d in saida], weights=[d["peso"] for d in saida])
tau2 = max(0, np.var([d["media"] for d in saida], ddof=1) - np.mean([d["media_ep"] ** 2 for d in saida]))
for d in saida:
    m, sdc = brutos[d["estudio"]]
    d["p_media"], d["p_dp"] = round(float(np.nanmean(m[1:] > ref_m)), 3), round(float(np.nanmean(sdc < ref_dp)), 3)
    d["seguro"] = d["p_media"] >= SEGURO and d["p_dp"] >= SEGURO
    f = tau2 / (tau2 + d["media_ep"] ** 2)
    d["media_enc"] = round(float(f * d["media"] + (1 - f) * mu), 3)


def sinal_ruido(lim):
    R = [d for d in saida if d["peso"] >= lim]
    o = {"n": len(R)}
    for k, e in (("media", "media_ep"), ("dp", "dp_ep")):
        v, r = float(np.var([d[k] for d in R], ddof=1)), float(np.mean([d[e] ** 2 for d in R]))
        o[k] = {"observado": round(v**0.5, 3), "ruido": round(r**0.5, 3), "real": round(max(0, v - r) ** 0.5, 3), "confiabilidade": round(max(0, 1 - r / v), 2)}
    lv, me = np.log([d["peso"] for d in R]), np.array([d["media"] for d in R])
    o["r_volume"] = round(float(np.corrcoef(lv, me)[0, 1]), 2)
    rng = np.random.default_rng(SEED)
    bs = [np.corrcoef(lv[i], me[i])[0, 1] for i in (rng.integers(0, len(R), len(R)) for _ in range(B))]
    o["r_volume_ic"] = [round(float(x), 2) for x in np.percentile(bs, [2.5, 97.5])]
    return o


# Referência temporal: média de todos os títulos do bloco (cada título uma vez)
geral = []
for ini in range(1960, 2026, BLOCO):
    h = {r[0]: r[5] for r in rows if ini <= r[4] < ini + BLOCO}
    if len(h) >= 30:
        geral.append({"ini": ini, "n": len(h), "media": round(float(np.mean(list(h.values()))), 3)})
saida.sort(key=lambda d: -d["peso"])
meta = {"votos_min": VOTOS_MIN, "minimos": MINIMOS, "padrao": PADRAO, "B": B, "seguro": SEGURO, "bloco": BLOCO, "bloco_min": BLOCO_MIN, "ref_media": round(ref_m, 3), "ref_dp": round(ref_dp, 3),
        "titulos": len({r[0] for r in rows}), "estudios_total": len(por), "sem_estudio": sem_estudio, "sinal": {str(x): sinal_ruido(x) for x in MINIMOS}, "geral": geral, "estudios": saida}
(ROOT / "src/data/d2.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")

assert abs(sum(r[3] for r in rows) - meta["titulos"]) < 1e-6, "pesos 1/n devem somar um por título"
assert all(d["media_ic"][0] <= d["media"] <= d["media_ic"][1] and d["dp_ic"][0] <= d["dp"] <= d["dp_ic"][1] for d in saida), [d["estudio"] for d in saida if not d["dp_ic"][0] <= d["dp"] <= d["dp_ic"][1]]
print({k: meta[k] for k in ("titulos", "estudios_total", "sem_estudio", "ref_media", "ref_dp")}, json.dumps(meta["sinal"], indent=0).replace("\n", " "))
for lim in MINIMOS:
    R = [d for d in saida if d["peso"] >= lim]
    print(lim, len(R), "seguros", [(d["estudio"], d["media"], d["dp"], d["p_media"], d["p_dp"], d["n"], d["franquias"], d["maior_franquia"]) for d in R if d["seguro"]])
    print("   média segura", sum(d["p_media"] >= SEGURO for d in R), "dp seguro", sum(d["p_dp"] >= SEGURO for d in R), "média segura abaixo", sum(d["p_media"] <= 1 - SEGURO for d in R))
print("quase", [(d["estudio"], d["media"], d["dp"], d["p_media"], d["p_dp"]) for d in saida if d["peso"] >= 50 and not d["seguro"] and d["p_media"] > .9 and d["p_dp"] > .7])
print("top média >=50", [(d["estudio"], d["media"], d["media_ic"], d["media_enc"]) for d in sorted(ref, key=lambda d: -d["media"])[:6]])
print("KyoAni", [(b["ini"], b["n"], b["media"], b["ic"]) for d in saida if d["estudio"] == "Kyoto Animation" for b in d["blocos"]])
