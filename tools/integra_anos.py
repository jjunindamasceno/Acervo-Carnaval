#!/usr/bin/env python3
"""Depois de extrair os livros: converte capas para WebP, preenche imagens.json
(capa do livro + escudo já existente da escola), campeas.json e anos.json.

Uso: python3 tools/integra_anos.py [site_dir]
"""
import json, os, sys, glob, subprocess
SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "site")
D = os.path.join(SITE, "data")
anos = sorted(a for a in os.listdir(D) if a.isdigit() and os.path.exists(os.path.join(D, a, "index.json")))
json.dump(anos, open(os.path.join(D, "anos.json"), "w"))

# escudos já existentes (qualquer ano) por escola
escudos = {}
for f in glob.glob(os.path.join(SITE, "fotos", "*", "*", "escudo.*")):
    slug = f.split(os.sep)[-2]
    escudos.setdefault(slug, os.path.relpath(f, SITE))

imgs = json.load(open(os.path.join(D, "imagens.json")))
for a in anos:
    if a == "2026": continue
    idx = json.load(open(os.path.join(D, a, "index.json")))
    bloco = imgs.setdefault(a, {})
    for n in idx["noites"]:
        for e in n["escolas"]:
            ent = bloco.setdefault(e["slug"], {})
            if e["slug"] in escudos: ent.setdefault("escudo", escudos[e["slug"]])
            src = e.get("capa")
            if src:
                full = os.path.join(SITE, src)
                webp = os.path.splitext(full)[0] + ".webp"
                if not full.endswith(".webp") and os.path.exists(full):
                    subprocess.run(["convert", full, "-quality", "93", "-define", "webp:method=6", webp], check=True)
                    if os.path.basename(full).startswith("capa."): os.remove(full)
                rel = os.path.relpath(webp, SITE)
                ent["capa"] = rel
                ent.setdefault("capaFonte", f"LIESA, Livro Abre-Alas {a}")
                # index.json e ficha da escola apontam para a versão WebP
                e["capa"] = rel
                fp = os.path.join(D, a, e["slug"] + ".json")
                d = json.load(open(fp)); d["capa"] = rel; json.dump(d, open(fp, "w"), ensure_ascii=False, indent=1)
    json.dump(idx, open(os.path.join(D, a, "index.json"), "w"), ensure_ascii=False, indent=1)
json.dump(imgs, open(os.path.join(D, "imagens.json"), "w"), ensure_ascii=False, indent=1)

# campeãs a partir de titulos.json (lista de títulos por escola); 2017 teve título dividido
tit = json.load(open(os.path.join(D, "titulos.json")))
camp = json.load(open(os.path.join(D, "campeas.json")))
por_ano = {}
for slug, lst in tit["escolas"].items():
    for t in lst:
        por_ano.setdefault(str(t["ano"]), []).append(slug)
for a in anos:
    if a in por_ano:
        v = sorted(por_ano[a], key=lambda x: (x != "portela", x))  # 2017: Portela proclamada primeiro, Mocidade depois
        camp[a] = v[0] if len(v) == 1 else v
camp["_fonte"] = camp.get("_fonte", "") .split(" Anos anteriores")[0] + \
    " Anos anteriores: Wikipédia, \"Lista de campeãs do carnaval do Rio de Janeiro\" (ver titulos.json)."
json.dump(dict(sorted(camp.items())), open(os.path.join(D, "campeas.json"), "w"), ensure_ascii=False, indent=1)
print("anos:", anos)
