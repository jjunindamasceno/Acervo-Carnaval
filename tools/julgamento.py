#!/usr/bin/env python3
"""Resume, ano a ano, como foi o julgamento segundo os mapas de notas do acervo.
Gera site/data/julgamento.json: quesitos, notas por quesito, regra de contagem e escala das notas."""
import glob, json, os, sys
site = sys.argv[1] if len(sys.argv) > 1 else "site"
out = {"_fonte": "Mapas de notas reunidos no acervo (data/<ano>/apuracao.json)"}
for cid, pre in (("rj", ""), ("sp", "sp-")):
    anos = []
    for d in sorted(glob.glob(os.path.join(site, "data", f"{pre}[0-9][0-9][0-9][0-9]", "apuracao.json"))):
        a = json.load(open(d, encoding="utf-8")); chave = os.path.basename(os.path.dirname(d))
        ns = [n for e in a["escolas"].values() for q in (e.get("notas") or []) for n in (q or []) if n is not None and n > 0]
        fr = {round(n - int(n), 2) for n in ns}
        grao = None if not ns else "inteira" if fr == {0} else "meio" if fr <= {0, .5} else "decimo"
        nj = a.get("jurados") or max((len(q) for e in a["escolas"].values() for q in (e.get("notas") or []) if q), default=None)
        regra = a.get("regra") or ("descarte" if nj == 4 else None)
        anos.append({"a": int(chave[-4:]), "k": chave, "q": a["quesitos"], "j": nj, "r": regra, "g": grao, "min": min(ns) if ns else None})
    out[cid] = anos
json.dump(out, open(os.path.join(site, "data", "julgamento.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print({k: len(v) for k, v in out.items() if k != "_fonte"})
