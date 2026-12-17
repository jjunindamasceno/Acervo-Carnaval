#!/usr/bin/env python3
"""Esqueleto de um carnaval de SP ainda por acontecer (prévia), a partir da página do ano na SASP.

Uso: python3 sp_previa.py <cache_sasp> <site> <ano>
Depois rode sasp_monta.py <cache> <site> <ano> para ficha, samba e sinopse.
"""
import re, sys, json, os, html, glob, datetime, unicodedata

CACHE, SITE, ANO = sys.argv[1:4]
BASE = "https://www.carnavalpaulistano.com.br/"
DIAS = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"]

def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()
def txt(c): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c))).strip()

# escolas já conhecidas no acervo (nome, cores) pelo ano mais recente
conh = {}
for f in sorted(glob.glob(f"{SITE}/data/sp-*/index.json")):
    for n in json.load(open(f))["noites"]:
        for e in n["escolas"]: conh[e["slug"]] = (e["nome"], e.get("cores") or [])
pornome = {norm(v[0]): k for k, v in conh.items()}
pornome.update({"x 9 paulistana": "x-9-paulistana", "estrela do 3 milenio": "estrela-do-terceiro-milenio"})

t = html.unescape(open(os.path.join(CACHE, "ano", f"{ANO}.html"), encoding="latin-1").read())
m = re.search(r"::\.\.\s*GRUPO ESPECIAL[^<]*\.\.::", t)
n2 = re.search(r"::\.\.\s*GRUPO ", t[m.end():]); s = t[m.start(): m.end() + (n2.start() if n2 else len(t))]
noites = {}
for bloco in re.split(r"(?=\b\d{2}/\d{2}/\d{4})", s)[1:]:
    b = txt(bloco)
    g = lambda rx: (re.search(rx, b).group(1).strip() if re.search(rx, b) else "")
    nome = g(r"Ordem\s*:\s*\d+\s+(.+?)\s+Enredo:")
    if not nome: continue
    slug = pornome.get(norm(nome))
    if not slug:
        c = [sl for nn, sl in pornome.items() if norm(nome) in nn or nn in norm(nome)]
        slug = c[0] if len(c) == 1 else re.sub(r"[^a-z0-9]+", "-", norm(nome)).strip("-")
    noites.setdefault(g(r"(\d{2}/\d{2}/\d{4})"), []).append({"ordem": int(g(r"Ordem\s*:\s*(\d+)")), "slug": slug, "nomeSasp": nome,
        "enredo": g(r"Enredo:\s*(.+?)\s+Carnavalesco:"), "carnavalesco": g(r"Carnavalesco:\s*(.+?)\s+(?:pontua|\[|[\d,]+\s+pontos)")})

out = f"{SITE}/data/sp-{ANO}"; os.makedirs(out, exist_ok=True)
pag = f"{BASE}a_carnaval.asp?rg_carnaval={ANO}"
idx = {"ano": int(ANO), "cidade": "sp", "fonte": "SASP – Acervo Virtual do Carnaval SP (prévia do carnaval)", "grupo": "Grupo Especial",
       "previa": True, "nota": f"Carnaval {ANO} ainda não aconteceu: ordem, enredos e sambas vêm da SASP e da imprensa. "
       "Resultado, notas e justificativas dos jurados entram no acervo depois dos desfiles.", "noites": []}
k = 0
for dt in sorted(noites, key=lambda d: d[6:] + d[3:5] + d[:2]):
    d, mm, y = map(int, dt.split("/"))
    nid, nnome = f"{y}-{mm:02d}-{d:02d}", f"{DIAS[datetime.date(y, mm, d).weekday()]}, {dt}"
    ne = {"id": nid, "nome": nnome, "pdf": None, "pagina": pag, "escolas": []}
    for x in sorted(noites[dt], key=lambda x: x["ordem"]):
        nome, cores = conh.get(x["slug"], (x["nomeSasp"].title(), []))
        e = {"nome": nome, "slug": x["slug"], "nomeLivro": nome, "presidente": "", "cores": cores, "enredo": x["enredo"],
             "carnavalesco": x["carnavalesco"], "capa": None, "logo": None, "paginaInicial": None, "paginaFinal": None, "paginas": {},
             "historico": [], "sinopse": [], "justificativa": [], "pesquisa": [], "roteiro": [], "roteiroTexto": [], "alegorias": [],
             "fantasias": [], "casais": [], "samba": {"ficha": [], "autores": "", "interprete": "", "letra": [], "notas": [], "justificativa": []},
             "ficha": {}, "links": {}, "modelo": "web", "pdf": None,
             "web": {"escola": pag, "rotulo": "Página na SASP", "fonte": f"SASP – Acervo Virtual do Carnaval SP, {ANO}",
                     "fonteLetra": f"da página da escola no acervo da SASP ({ANO})", "nota": "Prévia do carnaval: dados publicados antes dos desfiles.",
                     "previa": True, "breve": ["jurados"], "semSinopse": "A sinopse ainda não foi publicada nas fontes consultadas (em breve)."},
             "noite": nid, "noiteNome": nnome, "ordem": x["ordem"]}
        arq = f"{out}/{x['slug']}.json"
        if os.path.exists(arq):  # preserva o que já foi completado
            old = json.load(open(arq)); old.update({k2: e[k2] for k2 in ("noite", "noiteNome", "ordem", "enredo")}); e = old
        json.dump(e, open(arq, "w"), ensure_ascii=False, indent=1)
        ne["escolas"].append({"slug": x["slug"], "nome": nome, "enredo": e["enredo"], "carnavalesco": e["carnavalesco"], "cores": cores, "capa": None, "ordem": x["ordem"]})
        print(ANO, nnome, x["ordem"], x["slug"], "|", e["enredo"])
    idx["noites"].append(ne)
json.dump(idx, open(f"{out}/index.json", "w"), ensure_ascii=False, indent=1)
anos = json.load(open(f"{SITE}/data/anos.json")); key = f"sp-{ANO}"
if key not in anos:
    json.dump([a for a in anos if a[0].isdigit()] + sorted([a for a in anos if not a[0].isdigit()] + [key]), open(f"{SITE}/data/anos.json", "w"), ensure_ascii=False)
