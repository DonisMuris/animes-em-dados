"""D4: score esperado para o público, e títulos que fogem dele. Uso: python etl/d4.py (depois de etl/build.py)"""
import json, sys
from collections import Counter, defaultdict
from pathlib import Path
import duckdb
import numpy as np
from comum import franquia

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
VOTOS_MIN, POR_FAIXA, JANELA, LIMIARES = 1000, 60, 400, [1.5, 2.0, 2.5]
COORTES = ["até 1989", "1990–1999", "2000–2009", "2010–2019", "2020–2025"]
NARR = "('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special')"
STAR = (ROOT / "data/star").as_posix()

c = duckdb.connect()
rows = c.execute(f"""select a.mal_id, a.title, case when formato = 'TV Special' then 'Special' else formato end, ano, score, scored_by, members,
    (select string_agg(genero, '|' order by genero) from '{STAR}/ponte_genero.parquet' g where g.mal_id = a.mal_id), r.title_english
  from '{STAR}/fato_anime.parquet' a
  left join (select mal_id, any_value(title_english) title_english from read_csv('{(ROOT / 'data/raw/patelris_2026/anime_dataset.csv').as_posix()}', sample_size=-1, quote='"', escape='"') group by 1) r using (mal_id)
  where not rx and status = 'Finished Airing' and ano between 1960 and 2025 and score is not null and formato in {NARR} and scored_by >= {VOTOS_MIN}
  order by a.mal_id""").fetchall()
ids = [r[0] for r in rows]
assert len(ids) == len(set(ids))
fmt, ano = np.array([r[2] for r in rows]), np.array([r[3] for r in rows])
y, mem = np.array([r[4] for r in rows]), np.array([r[6] for r in rows], float)
x = np.log10(mem)
coorte = np.select([ano < 1990, ano < 2000, ano < 2010, ano < 2020], [0, 1, 2, 3], 4)


def pav(v, w):
    """Regressão isotônica (não decrescente) por pool adjacent violators."""
    bl = []
    for a, b in zip(v, w):
        bl.append([a, b, 1])
        while len(bl) > 1 and bl[-2][0] > bl[-1][0]:
            q, p = bl.pop(), bl.pop()
            bl.append([(p[0] * p[1] + q[0] * q[1]) / (p[1] + q[1]), p[1] + q[1], p[2] + q[2]])
    return np.concatenate([[b[0]] * b[2] for b in bl])


def curva(xx, yy):
    """Mediana por faixa de ~60 títulos, forçada a não cair, interpolada; constante nas pontas."""
    o = np.argsort(xx, kind="stable")
    fx = np.array_split(o, max(2, len(o) // POR_FAIXA))
    return np.array([np.median(xx[f]) for f in fx]), pav([np.median(yy[f]) for f in fx], [len(f) for f in fx])


# Esperado = curva da coorte + deslocamento do formato (mediana do resíduo do formato)
esp, curvas = np.empty(len(y)), {}
for k, nome in enumerate(COORTES):
    m = coorte == k
    px, py = curva(x[m], y[m])
    esp[m] = np.interp(x[m], px, py)
    curvas[nome] = [[round(float(10**a)), round(float(b), 3)] for a, b in zip(px, py)]
desloc = {f: float(np.median((y - esp)[fmt == f])) for f in sorted(set(fmt))}
esp += np.array([desloc[f] for f in fmt])
res = y - esp
# Escala robusta local: dispersão varia com o público
o = np.argsort(x, kind="stable")
esc = np.empty(len(y))
for i, j in enumerate(o):
    w = o[max(0, i - JANELA): i + JANELA]
    esc[j] = 1.4826 * np.median(np.abs(res[w] - np.median(res[w])))
z = np.round(res / esc, 2)  # arredonda antes de classificar: é o valor que a tela usa

# Continuação provável: mesma franquia aproximada, ou título que estende outro, com entrada mais popular
ch = [franquia(r[1]) for r in rows]
grupos = defaultdict(list)
for i, k in enumerate(ch):
    grupos[k].append(i)
pop = {k: max(mem[j] for j in v) for k, v in grupos.items()}
cont = np.zeros(len(rows), bool)
for i, k in enumerate(ch):
    if len(k) > 2 and pop[k] > mem[i]:
        cont[i] = True
        continue
    p = k.split()
    for n in range(len(p) - 1, 0, -1):
        pre = " ".join(p[:n])
        if (n > 1 or len(pre) >= 8) and pre in pop and pop[pre] > mem[i]:
            cont[i] = True
            break
mediana, p90 = float(np.median(mem)), float(np.quantile(mem, 0.9))
pequeno, grande = mem < mediana, mem >= p90


def wilson(k, n):
    p, q = k / n, 1.96**2
    centro, meia = (p + q / (2 * n)) / (1 + q / n), 1.96 * np.sqrt(p * (1 - p) / n + q / (4 * n * n)) / (1 + q / n)
    return [round(float(centro - meia), 3), round(float(centro + meia), 3)]


resumo = {}
for t in LIMIARES:
    g, h = pequeno & (z >= t), grande & (z <= -t)
    resumo[str(t)] = {"gems": int(g.sum()), "gems_cont": int((g & cont).sum()), "ic_cont": wilson((g & cont).sum(), g.sum()),
                      "over": int(h.sum()), "over_cont": int((h & cont).sum()),
                      "taxa_cont": round(float((g & cont).sum() / (pequeno & cont).sum()), 4), "taxa_indep": round(float((g & ~cont).sum() / (pequeno & ~cont).sum()), 4)}
base = {"titulos": len(rows), "pequenos": int(pequeno.sum()), "pequenos_cont": int((pequeno & cont).sum()), "mediana": round(mediana), "p90": round(p90)}

c.execute("create table t (id int, titulo varchar, ingles varchar, formato varchar, ano int, coorte varchar, score double, votos int, membros int, esperado double, z double, cont boolean, pequeno boolean, grande boolean, generos varchar)")
c.executemany("insert into t values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [
    (r[0], r[1], r[8] if r[8] != r[1] else None, r[2], r[3], COORTES[coorte[i]], r[4], r[5], r[6], round(float(esp[i]), 2), round(float(z[i]), 2), bool(cont[i]), bool(pequeno[i]), bool(grande[i]), r[7] or "")
    for i, r in enumerate(rows)])
c.execute(f"copy t to '{(ROOT / 'src/data/d4.parquet').as_posix()}' (format parquet, compression zstd)")
generos = [g[0] for g in c.execute(f"select genero from '{STAR}/ponte_genero.parquet' where mal_id in (select id from t) group by 1 having count(*) >= 30 order by 1").fetchall()]
(ROOT / "src/data/d4.json").write_text(json.dumps({"votos_min": VOTOS_MIN, "limiares": LIMIARES, "coortes": COORTES, "base": base, "resumo": resumo, "curvas": curvas, "deslocamento": {k: round(v, 3) for k, v in desloc.items()}, "generos": generos}, ensure_ascii=False), encoding="utf-8")

assert abs(np.median(z)) < 0.15 and all(abs(np.median(res[fmt == f])) < 1e-9 for f in desloc)
for t in LIMIARES:  # o que a tela vai contar tem de bater com o resumo
    k = c.execute("select count(*) filter (where pequeno and z >= ?), count(*) filter (where pequeno and z >= ? and cont), count(*) filter (where grande and z <= ?) from t", [t, t, -t]).fetchone()
    assert k == (resumo[str(t)]["gems"], resumo[str(t)]["gems_cont"], resumo[str(t)]["over"]), (t, k)
assert all(all(a[1] <= b[1] + 1e-9 for a, b in zip(v, v[1:])) for v in curvas.values())
print(json.dumps({"base": base, "resumo": resumo, "desloc": desloc}, indent=1))
print("z por coorte", [(COORTES[k], int((coorte == k).sum()), round(float(np.median(z[coorte == k])), 2)) for k in range(5)])
for t, m, s in (("gems independentes", pequeno & (z >= 2) & ~cont, -z), ("over", grande & (z <= -2), z), ("gems cont", pequeno & (z >= 2) & cont, -z)):
    print(t, Counter(fmt[m]))
    for i in sorted(np.where(m)[0], key=lambda i: s[i])[:24]:
        print("  ", rows[i][1][:56], fmt[i], ano[i], y[i], rows[i][5], int(mem[i]), round(esp[i], 2), round(z[i], 2), "C" if cont[i] else "")
gi = pequeno & (z >= 1.5) & ~cont
print("gêneros z>=1,5 independentes", gi.sum(), [(g, sum(g in (rows[i][7] or "").split("|") for i in np.where(gi)[0]), sum(g in (rows[i][7] or "").split("|") for i in np.where(pequeno & ~cont)[0])) for g in generos])
