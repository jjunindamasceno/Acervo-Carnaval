"""Troca a arte do enredo de uma escola/ano por uma imagem enviada.
uso: python3 troca_capa.py <site> <ano> <slug> <imagem>"""
import json, sys, subprocess, os
site, ano, slug, src = sys.argv[1:5]
rel = f"img/{ano}/{slug}/capa-enredo.webp"
os.makedirs(os.path.join(site, os.path.dirname(rel)), exist_ok=True)
subprocess.run(["convert", src, "-resize", "1600x1600>", "-quality", "88", os.path.join(site, rel)], check=True)
f = os.path.join(site, f"data/{ano}/{slug}.json"); d = json.load(open(f)); d["capa"] = rel
json.dump(d, open(f, "w"), ensure_ascii=False, indent=1)
fi = os.path.join(site, "data/imagens.json"); im = json.load(open(fi))
e = im.setdefault(ano, {}).setdefault(slug, {}); e["capa"] = rel; e["capaFonte"] = "Arte oficial do enredo"
json.dump(im, open(fi, "w"), ensure_ascii=False, indent=1)
fx = os.path.join(site, f"data/{ano}/index.json"); ix = json.load(open(fx))
for n in ix["noites"]:
    for es in n["escolas"]:
        if es["slug"] == slug and "capa" in es: es["capa"] = rel
json.dump(ix, open(fx, "w"), ensure_ascii=False, indent=1)
print("ok", rel)
