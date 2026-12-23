"""Pavilhão da escola na capa da página #/escola/<slug>.

uso: python3 tools/pavilhoes.py <rj|sp> <slug> <imagem> ["fonte"] [--inteira]

Grava site/fotos/pavilhao/<cidade>-<slug>.webp (até 1200 px, sem ampliar) e a entrada em
site/data/pavilhoes.json. A capa corta a foto em 3:2; use --inteira quando o corte tira
letras ou o símbolo. A fonte aparece só no bloco "Fonte" da página.
"""
import json, os, sys
from PIL import Image, ImageOps
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")
ARQ = os.path.join(RAIZ, "data", "pavilhoes.json")

def grava(cid, slug, arq, fonte="", inteira=False, base=None):
    d = base if base is not None else json.load(open(ARQ)) if os.path.exists(ARQ) else {"rj": {}, "sp": {}}
    im = ImageOps.exif_transpose(Image.open(arq)).convert("RGB")
    im.thumbnail((1200, 1200), Image.LANCZOS)
    os.makedirs(os.path.join(RAIZ, "fotos", "pavilhao"), exist_ok=True)
    rel = f"fotos/pavilhao/{cid}-{slug}.webp"
    im.save(os.path.join(RAIZ, rel), quality=82, method=6)
    d[cid][slug] = {"i": rel, **({"f": fonte} if fonte else {}), **({"t": round(im.width / im.height, 3)} if inteira else {})}
    if base is None: salva(d)
    return d

def salva(d):
    json.dump({c: dict(sorted(d[c].items())) for c in ("rj", "sp")}, open(ARQ, "w"), ensure_ascii=False, separators=(",", ":"))

if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x != "--inteira"]
    grava(a[0], a[1], a[2], a[3] if len(a) > 3 else "", "--inteira" in sys.argv)
