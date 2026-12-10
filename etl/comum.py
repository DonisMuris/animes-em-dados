"""Funções usadas por mais de um dashboard."""
import re


def franquia(t):
    """Chave aproximada: o título até o primeiro marcador de continuação. Erra nos dois sentidos."""
    t = t.lower()
    t = re.split(r"[:!?]|\s-\s|\(|\s(?:movie|ova|special|specials|season|part|cour)\b|\s(?:2nd|3rd|[4-9]th|ii+|iv|v)\b|\s\d", t)[0]
    return re.sub(r"[^\w ]", "", t).strip() or "?"
