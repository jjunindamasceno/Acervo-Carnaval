"""Aplica tools/correcoes.json aos JSON das escolas e aos index.json.
uso: python3 tools/aplica_correcoes.py site"""
import json, os, sys
site = sys.argv[1]; C = json.load(open(os.path.join(os.path.dirname(__file__), "correcoes.json")))
for chave, campos in C.items():
    if chave.startswith("_"): continue
    ano, slug = chave.split("/"); campos = {k: v for k, v in campos.items() if not k.startswith("_")}
    f = f"{site}/data/{ano}/{slug}.json"; d = json.load(open(f)); d.update(campos)
    json.dump(d, open(f, "w"), ensure_ascii=False, indent=1)
    fi = f"{site}/data/{ano}/index.json"; ix = json.load(open(fi))
    for n in ix["noites"]:
        for e in n["escolas"]:
            if e["slug"] == slug: e.update({k: v for k, v in campos.items() if k in e})
    json.dump(ix, open(fi, "w"), ensure_ascii=False, indent=1)
    print("ok", chave, list(campos))
