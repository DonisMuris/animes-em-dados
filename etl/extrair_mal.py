"""Extrai contagens por status da API oficial do MAL v2, uma chamada por título, com cache e retomada.

Uso:
  python etl/extrair_mal.py --seco        mostra o que faltaria baixar, sem rede
  python etl/extrair_mal.py --limite 5    teste curto
  python etl/extrair_mal.py               extração completa (cerca de 3 h)

O Client ID vem só da variável de ambiente MAL_CLIENT_ID. Ele vai no cabeçalho, nunca em URL, log ou arquivo.
"""
import argparse, json, os, random, sys, time
import urllib.error, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data/raw/mal_api"
API = "https://api.myanimelist.net/v2/anime"
CAMPOS = "id,title,num_episodes,mean,num_list_users,num_scoring_users,related_anime,statistics"
STATUS = ("watching", "completed", "on_hold", "dropped", "plan_to_watch")
INTERVALO, TENTATIVAS, FALHAS_SEGUIDAS = 1.1, 5, 5


class Parar(Exception):
    """Erro que não adianta repetir: credencial, bloqueio ou falha persistente."""


class SemRedirecionar(urllib.request.HTTPRedirectHandler):
    # Seguir um redirecionamento levaria o cabeçalho com o Client ID para outro endereço.
    def redirect_request(self, *a, **k):
        return None


ABRIR = urllib.request.build_opener(SemRedirecionar).open


def normalizar(d, agora):
    """Guarda só o necessário. A API devolve as contagens como texto."""
    s = (d.get("statistics") or {}).get("status")
    if not s or any(k not in s for k in STATUS):
        raise ValueError("resposta sem statistics.status completo")
    return {"id": d["id"], "coletado_em": agora, "num_episodes": d.get("num_episodes"), "mean": d.get("mean"),
            "num_list_users": d.get("num_list_users"), "num_scoring_users": d.get("num_scoring_users"),
            "status": {k: int(s[k]) for k in STATUS},
            "relacionados": [{"id": r["node"]["id"], "tipo": r.get("relation_type")} for r in d.get("related_anime") or []]}


def espera(tentativa, retry_after=None):
    """Backoff exponencial com jitter; Retry-After manda quando vier em segundos."""
    if retry_after and str(retry_after).strip().isdigit():
        return min(600.0, float(retry_after)) + random.random()
    return min(120.0, 2.0**tentativa) * (0.5 + random.random())


def buscar(mal_id, client_id, base=API, dormir=time.sleep, abrir=ABRIR):
    """Devolve o registro, ou None se o título não existe mais (404)."""
    req = urllib.request.Request(f"{base}/{mal_id}?fields={CAMPOS}&nsfw=true", headers={"X-MAL-CLIENT-ID": client_id, "User-Agent": "mal-dashboards/1.0"})
    erro = "?"
    for t in range(TENTATIVAS):
        ra = None
        try:
            with abrir(req, timeout=30) as r:
                return normalizar(json.load(r), datetime.now(timezone.utc).isoformat(timespec="seconds"))
        except urllib.error.HTTPError as e:
            e.close()
            if e.code == 404:
                return None
            if e.code in (400, 401):
                raise Parar(f"HTTP {e.code}: confira o MAL_CLIENT_ID")
            if e.code == 403:
                raise Parar("HTTP 403: o MAL bloqueou o acesso. Espere antes de tentar de novo; não vou insistir")
            if 300 <= e.code < 400:
                raise Parar(f"HTTP {e.code}: redirecionamento inesperado, não seguido")
            erro, ra = f"HTTP {e.code}", e.headers.get("Retry-After")
        except (urllib.error.URLError, TimeoutError, ConnectionError, ValueError) as e:
            erro = type(e).__name__
        if t < TENTATIVAS - 1:
            dormir(espera(t, ra))
    raise RuntimeError(erro)


def gravar(destino, obj):
    """Escreve em temporário e renomeia, para uma interrupção não deixar cache pela metade."""
    tmp = destino.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False), encoding="utf-8")
    tmp.replace(destino)


def extrair(ids, client_id, cache=CACHE, base=API, dormir=time.sleep, abrir=ABRIR, log=print):
    cache.mkdir(parents=True, exist_ok=True)
    faltam = [i for i in ids if not (cache / f"{i}.json").exists()]
    feitos = ausentes = falhos = seguidas = 0
    for n, i in enumerate(faltam, 1):
        try:
            r = buscar(i, client_id, base, dormir, abrir)
            gravar(cache / f"{i}.json", r or {"id": i, "ausente": True})
            feitos, ausentes, seguidas = feitos + bool(r), ausentes + (not r), 0
        except RuntimeError as e:
            falhos, seguidas = falhos + 1, seguidas + 1
            log(f"{i}: {e}")
            if seguidas >= FALHAS_SEGUIDAS:
                raise Parar(f"{seguidas} falhas seguidas ({e}); rode de novo mais tarde, o cache retoma")
        if n % 250 == 0:
            log(f"{n}/{len(faltam)}")
        dormir(INTERVALO)
    return {"baixados": feitos, "ausentes": ausentes, "falhos": falhos, "ja_no_cache": len(ids) - len(faltam)}


def alvos():
    """Mesmo recorte do D4: narrativos, finalizados, com 1.000 votos ou mais."""
    import duckdb
    return [r[0] for r in duckdb.sql(f"""select mal_id from '{(ROOT / 'data/star/fato_anime.parquet').as_posix()}'
      where not rx and status = 'Finished Airing' and ano between 1960 and 2025 and score is not null and scored_by >= 1000
        and formato in ('TV', 'ONA', 'Movie', 'OVA', 'Special', 'TV Special') order by members desc""").fetchall()]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    p = argparse.ArgumentParser()
    p.add_argument("--limite", type=int)
    p.add_argument("--seco", action="store_true")
    a = p.parse_args()
    ids = alvos()[: a.limite]
    faltam = sum(not (CACHE / f"{i}.json").exists() for i in ids)
    print(f"{len(ids)} títulos, {faltam} a baixar, no mínimo {faltam * INTERVALO / 3600:.1f} h")
    if a.seco:
        sys.exit()
    cid = os.environ.get("MAL_CLIENT_ID", "").strip()
    if not cid:
        sys.exit("Defina MAL_CLIENT_ID (veja docs/dados.md)")
    try:
        print(extrair(ids, cid))
    except Parar as e:
        sys.exit(f"Parado: {e}")
    except KeyboardInterrupt:
        sys.exit("Interrompido; rode de novo para retomar do cache")
