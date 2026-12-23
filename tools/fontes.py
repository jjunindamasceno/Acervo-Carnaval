#!/usr/bin/env python3
"""Lista todo endereço externo citado pelo site (dados + app.js) e separa em lotes de cópia.

Uso: python3 tools/fontes.py site  ->  grava tools/fontes.json
Lotes: pdf-liesa, pdf-outros (arquivos soltos); audio-sp (MP3 da SASP); paginas-galeria,
paginas-sasp, paginas-outros (páginas HTML). Ficam de fora vídeos (YouTube), Google Drive
e o próprio Internet Archive, que já é uma cópia.
"""
import glob, json, os, re, sys

FORA = ("youtube.com", "youtu.be", "drive.google.com", "docs.google.com", "web.archive.org", "archive.org", "jjunindamasceno.github.io", "acervo-carnaval.pages.dev", "tally.so", "goatcounter.com",
        "galeriadosamba.com.br")  # robots.txt proíbe robôs (Disallow: /): não copiar nem visitar por rotina


def coleta(site):
    us = set()
    def walk(x):
        if isinstance(x, dict): [walk(v) for v in x.values()]
        elif isinstance(x, list): [walk(v) for v in x]
        elif isinstance(x, str) and re.match(r"https?://", x): us.add(x.split("#")[0].strip().rstrip(".,;"))
    for f in glob.glob(os.path.join(site, "data", "**", "*.json"), recursive=True):
        if f.endswith("audio.json"): continue
        try: walk(json.load(open(f, encoding="utf-8")))
        except Exception: pass
    for f in ("app.js", "index.html"):
        for m in re.findall(r"https?://[^\s\"'`<>)\\]+", open(os.path.join(site, f), encoding="utf-8").read()):
            us.add(m.split("#")[0].rstrip(".,;"))
    return sorted(u for u in us if "${" not in u and not any(h in u.split("/")[2] for h in FORA))


def lote(u):
    h, low = u.split("/")[2], u.lower().split("?")[0]
    if low.endswith(".pdf"): return "pdf-liesa" if "liesa.org.br" in h else "pdf-outros"
    if re.search(r"\.(mp3|wma|wav|m4a|ogg)$", low): return "audio-sp"
    if "galeriadosamba" in h: return "paginas-galeria"
    if "carnavalpaulistano" in h: return "paginas-sasp"
    return "paginas-outros"


if __name__ == "__main__":
    site = sys.argv[1] if len(sys.argv) > 1 else "site"
    out = {}
    for u in coleta(site): out.setdefault(lote(u), []).append(u)
    json.dump(out, open(os.path.join(os.path.dirname(__file__), "fontes.json"), "w"), ensure_ascii=False, indent=0)
    for k, v in sorted(out.items()): print(f"{k}: {len(v)}")
