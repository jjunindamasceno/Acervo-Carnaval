"""Aplica as escolhas de logo por escola (tools/logos_escolhidas.json).
"circulo": a logo inteira dentro de um círculo branco justo -> fotos/acervo/<slug>/escudo-circulo.webp
"livre": a logo recortada, sem fundo e sem disco no topo do desfile.
Quando existe tools/logos_nitidas/<cidade>-<slug>-logo.webp (ou -sf.webp), parte dessa versão ampliada.
Uso: python3 tools/escudos_escolha.py site"""
import json, os, re, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from escudos_circulo import circulo
AQUI = os.path.dirname(os.path.abspath(__file__)); NIT = AQUI + "/logos_nitidas/"
site = sys.argv[1]; d = json.load(open(f"{site}/data/imagens.json")); K = json.load(open(f"{site}/data/escudo-k.json"))
E = json.load(open(AQUI + "/logos_escolhidas.json")); n = {"circulo": 0, "livre": 0}
for quem, modo in E.items():
    cid, s = quem.split("/"); feito = {}
    for ano, v in d.items():
        x = v.get(s) if isinstance(v, dict) and ano[0] != "_" and ano.startswith("sp") == (cid == "sp") else None
        f = isinstance(x, dict) and x.get("escudo")
        if not f: continue
        if f not in feito:
            pasta = f"fotos/acervo/{s}"; os.makedirs(f"{site}/{pasta}", exist_ok=True); nit = f"{NIT}{cid}-{s}-{'logo' if modo == 'circulo' else 'sf'}.webp"
            if modo == "circulo":
                novo = f"{pasta}/escudo-circulo.webp"
                if os.path.exists(nit): circulo(nit, f"{site}/{novo}", folga=1.025)
                elif not f.endswith("escudo-circulo.webp"):
                    base = f.replace("-sf.webp", ".webp"); base = base if os.path.exists(f"{site}/{base}") else f
                    circulo(f"{site}/{base}", f"{site}/{novo}", folga=1.025)
                K[novo] = {"a": [["#f0f0f0", 1]], "k": 1.0, "m": "l", "p": [["#f0f0f0", 1.0]]}
            else:
                novo = f
                if os.path.exists(nit):
                    novo = f"{pasta}/escudo-nitido.webp"; m = Image.open(nit); m.thumbnail((640, 640), Image.LANCZOS); m.save(f"{site}/{novo}", quality=88)
                elif f.endswith("escudo-circulo.webp"):
                    novo = next(p for p in (f"{pasta}/escudo-sf.webp", f"{pasta}/escudo.webp") if os.path.exists(f"{site}/{p}"))
                assert Image.open(f"{site}/{novo}").mode == "RGBA", novo
                K[novo] = dict(K.get(novo) or K.get(f) or {"a": [], "p": [], "k": 1.0}, m="l")
            feito[f] = novo
        x["escudo"] = feito[f]
    if feito: n[modo] += 1
    else: print("sem escudo:", quem)
json.dump(d, open(f"{site}/data/imagens.json", "w"), ensure_ascii=False, indent=1)
json.dump(K, open(f"{site}/data/escudo-k.json", "w"), ensure_ascii=False, separators=(",", ":"), sort_keys=True); print(n)
