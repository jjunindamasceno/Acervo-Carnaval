"""Grava data/sp-<ano>/jurados.json com o link oficial das justificativas dos julgadores de cada escola
(a Liga-SP publica um PDF por escola, com todos os quesitos), a partir das páginas da Liga-SP.
uso: python3 ligasp_justificativas.py <site> <ano>=<arquivo_html>=<url_da_pagina> ..."""
import re, html, json, sys, os, unicodedata, urllib.parse

SITE = sys.argv[1]
def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()
ALIAS = {"estrela terceiro milenio": "estrela do terceiro milenio", "imperador ipiranga": "imperador do ipiranga", "3 milenio": "estrela do terceiro milenio",
         "tatuape": "academicos do tatuape", "tucuruvi": "academicos do tucuruvi", "vila maria": "unidos de vila maria", "peruche": "unidos do peruche",
         "mooca": "mocidade unida da mooca", "nene": "nene de vila matilde", "imperio": "imperio de casa verde", "camisa verde": "camisa verde e branco"}
for arg in sys.argv[2:]:
    ano, arq, pagina = arg.split("=", 2)
    D = os.path.join(SITE, "data", f"sp-{ano}")
    esc = {}
    for n in json.load(open(os.path.join(D, "index.json")))["noites"]:
        for e in n["escolas"]: esc[norm(e["nome"])] = e["slug"]
    t = open(arq, encoding="utf-8").read()
    i = t.find("theme-post-content"); t = t[i if i > 0 else 0:]
    t = t[:t.find("</article>")] if "</article>" in t else t[:60000]
    por = {}
    for href, rot in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', t, re.S):
        if not re.search(r"\.pdf|drive\.google", href): continue
        rot = norm(html.unescape(re.sub(r"<[^>]+>", " ", rot)))
        arqn = norm(re.sub(r"justi\w+|20\d\d|\.pdf", " ", urllib.parse.unquote(href.rsplit("/", 1)[-1]), flags=re.I))
        for cand in (rot, arqn):
            if not cand: continue
            cand = ALIAS.get(cand, cand)
            hit = esc.get(cand) or next((s for n, s in esc.items() if cand in n or n in cand), None)
            if hit: por.setdefault(hit, html.unescape(href)); break
    falta = [s for s in esc.values() if s not in por]
    J = {"_fonte": f"Liga-SP – Justificativas das notas, Carnaval de São Paulo {ano}", "pagina": pagina, "porEscola": por}
    json.dump(J, open(os.path.join(D, "jurados.json"), "w"), ensure_ascii=False, indent=1)
    print(ano, len(por), "escolas com justificativa", "| sem:", falta)
