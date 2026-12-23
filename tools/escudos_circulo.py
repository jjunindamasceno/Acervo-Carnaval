"""Põe em círculo branco os escudos de partes soltas (letras fora do desenho, estrelas, ramos, meia-lua),
em que o recorte rente deixava brechas ou perdia o nome da escola. Parte da imagem inteira, sem recorte.
Uso: python3 tools/escudos_circulo.py site [slug...]  -> fotos/acervo/<slug>/escudo-circulo.webp e data/imagens.json"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
SLUGS = """academicos-da-barra-da-tijuca academicos-do-dende academicos-do-tatuape colorado-do-bras imperio-de-nova-iguacu
inocentes-da-baixada leandro-de-itaquera mocidade-unida-da-mooca torcida-jovem uirapuru-da-mooca uniao-da-ilha
flor-de-maio unidos-de-vila-maria x-9-paulistana arrastao-de-cascadura independente-da-praca-da-bandeira mocidade-de-vicente-de-carvalho""".split()

def circulo(arq, sai, lado=640, folga=1.07):
    m = Image.open(arq).convert("RGBA"); b = Image.new("RGBA", m.size, "white"); b.alpha_composite(m); b = b.convert("RGB")
    a = np.array(b); tinta = a.min(2) < 236
    ys, xs = np.nonzero(tinta); b = b.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); tinta = tinta[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    linhas = np.nonzero(tinta.any(1))[0]; w, h = b.size; cx, cy = w / 2, h / 2  # basta a ponta esquerda e a direita de cada linha
    ys = np.concatenate([linhas, linhas]); xs = np.concatenate([tinta[linhas].argmax(1), w - 1 - tinta[linhas][:, ::-1].argmax(1)])
    for _ in range(400):  # menor círculo que contém o desenho (aproximação iterativa)
        d = np.hypot(xs - cx, ys - cy); i = d.argmax(); cx += (xs[i] - cx) * .01; cy += (ys[i] - cy) * .01
    r = np.hypot(xs - cx, ys - cy).max() * folga; f = lado / (2 * r)
    q = Image.new("RGB", (lado, lado), "white"); q.paste(b.resize((max(1, round(w * f)), max(1, round(h * f))), Image.LANCZOS), (round(lado / 2 - cx * f), round(lado / 2 - cy * f)))
    k = Image.new("L", (lado * 4, lado * 4), 0); ImageDraw.Draw(k).ellipse((2, 2, lado * 4 - 3, lado * 4 - 3), fill=255)
    q.putalpha(k.resize((lado, lado), Image.LANCZOS)); q.save(sai, quality=90)

def main(site, slugs):
    p = f"{site}/data/imagens.json"; d = json.load(open(p)); feito = {}
    for ano, v in d.items():
        if not isinstance(v, dict) or ano[0] == "_": continue
        for s, x in v.items():
            f = isinstance(x, dict) and x.get("escudo")
            if s not in slugs or not f or f.endswith("escudo-circulo.webp"): continue
            if f not in feito:
                novo = f"fotos/acervo/{s}/escudo-circulo.webp"; os.makedirs(f"{site}/fotos/acervo/{s}", exist_ok=True)
                base = f.replace("-sf.webp", ".webp"); base = base if os.path.exists(f"{site}/{base}") else f
                circulo(f"{site}/{base}", f"{site}/{novo}"); feito[f] = novo; print(s, f)
            x["escudo"] = feito[f]
    json.dump(d, open(p, "w"), ensure_ascii=False, indent=1); print(len(feito), "escudos em círculo branco")

if __name__ == "__main__": main(sys.argv[1], sys.argv[2:] or SLUGS)
