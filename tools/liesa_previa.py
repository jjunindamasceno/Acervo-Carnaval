#!/usr/bin/env python3
"""Monta um carnaval do Rio ainda por acontecer (prévia) a partir do site da LIESA.

Uso: python3 liesa_previa.py <dir_html> <site> <ano>
<dir_html> tem, para cada escola da LIESA, <s>-index.html, <s>-enredo.html e <s>-samba-enredo.html
(baixados de https://liesa.org.br/carnaval/escolas/<s>/...).
Grava site/data/<ano>/ (index.json + uma ficha por escola) no "modelo web", com previa=true:
resultado, jurados e Livro Abre-Alas aparecem como "em breve".
"""
import re, sys, json, os, html, glob

D, SITE, ANO = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = "https://liesa.org.br/carnaval/escolas/"
SLUG = {"imperatriz": "imperatriz-leopoldinense", "marica": "uniao-de-marica"}
CURTO = {"U. de Maricá": "marica", "Beija-Flor": "beija-flor", "P. do Tuiuti": "paraiso-do-tuiuti", "Vila Isabel": "vila-isabel",
         "Mocidade": "mocidade", "U. da Tijuca": "unidos-da-tijuca", "Salgueiro": "salgueiro", "Imperatriz": "imperatriz",
         "Portela": "portela", "Viradouro": "viradouro", "Grande Rio": "grande-rio", "Mangueira": "mangueira"}
NOVAS = {"uniao-de-marica": ("União de Maricá", ["#c8102e", "#d4a017"])}
DIAS = {"Domingo": "Domingo", "Segunda-feira": "Segunda-feira", "Terça-feira": "Terça-feira"}

def txt(h):
    h = re.sub(r"<!--.*?-->", "", h, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()

def paras(h):
    h = re.sub(r"<!--.*?-->|-->", "", h, flags=re.S)
    h = re.sub(r"<br\s*/?>\s*<br\s*/?>|</p>|<p[^>]*>", "\n\n", h)
    h = re.sub(r"<br\s*/?>", "\n", h)
    h = html.unescape(re.sub(r"<[^>]+>", "", h))
    out = []
    for p in re.split(r"\n\s*\n", h):
        p = re.sub(r"[ \t\r\f\v]+", " ", p); p = "\n".join(x.strip() for x in p.split("\n") if x.strip())
        if p: out.append(p)
    return out

def bloco(t):
    i = t.find("</ul>", t.find("Samba-enredo</a>"))
    i = t.find("<article", i); j = t.find("</article>", i)
    return t[i:j]

def anterior(slug):
    """Nome e cores da escola no carnaval mais recente do acervo."""
    for f in sorted(glob.glob(f"{SITE}/data/[0-9]*/{slug}.json"), reverse=True):
        d = json.load(open(f)); return d["nome"], d.get("cores") or []
    return NOVAS.get(slug, (slug, []))

# ordem e noites (rodapé de qualquer página de escola)
pag = open(f"{D}/portela-index.html").read()
rod = pag[pag.find("Veja também"):]
noites = []
for m in re.finditer(r"(Domingo|Segunda-feira|Terça-feira)\s+(\d{2})/(\d{2})/(\d{4})", rod):
    fim = re.search(r"(Domingo|Segunda-feira|Terça-feira)\s+\d{2}/\d{2}/\d{4}|<figure", rod[m.end():])
    trecho = txt(rod[m.end(): m.end() + (fim.start() if fim else 3000)])
    nomes = [c for c in sorted(CURTO, key=lambda c: trecho.find(c)) if c in trecho]
    noites.append({"id": f"{m.group(4)}-{m.group(3)}-{m.group(2)}", "nome": f"{m.group(1)}, {m.group(2)}/{m.group(3)}/{m.group(4)}",
                   "data": f"{m.group(2)}/{m.group(3)}/{m.group(4)}", "liesa": [CURTO[c] for c in nomes]})

out = f"{SITE}/data/{ANO}"; os.makedirs(out, exist_ok=True)
idx = {"ano": int(ANO), "cidade": "rj", "fonte": "LIESA – site oficial (prévia do carnaval)", "grupo": "Grupo Especial",
       "previa": True, "nota": f"Carnaval {ANO} ainda não aconteceu: ordem, enredos, sinopses, sambas e fichas vêm do site da LIESA. "
       "Resultado, notas, justificativas dos jurados e o Livro Abre-Alas entram no acervo depois dos desfiles.", "noites": []}
ordem = 0
for n in noites:
    ne = {"id": n["id"], "nome": n["nome"], "pdf": None, "pagina": BASE[:-9] + "escolas.html", "escolas": []}
    for s in n["liesa"]:
        ordem += 1
        slug = SLUG.get(s, s)
        ih = open(f"{D}/{s}-index.html").read(); eh = open(f"{D}/{s}-enredo.html").read(); sh = open(f"{D}/{s}-samba-enredo.html").read()
        rows = [(txt(a), txt(b)) for a, b in re.findall(r"<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>", ih, re.S)]
        f = dict(rows)
        nome, cores = anterior(slug)
        enredo = f.get(f"Enredo {ANO}", "")
        corta = re.compile(r"^(Quadra|Telefone|Barracão|Site|E-?mail|Imprensa)")
        ficha = [f"{a}: {b}" for a, b in rows if b and not corta.match(a)]
        # sinopse: parágrafos do texto do enredo (o 1º é o título em maiúsculas)
        sp = paras(bloco(eh))
        if sp and txt(sp[0]).upper() == txt(sp[0]) and len(sp[0]) < 200: sp = sp[1:]
        # samba
        sb = paras(bloco(sh)); autores = interp = ""; letra = []; ini = 0
        lns = [ln for p in sb for ln in p.split("\n") + [""]]
        for k, ln in enumerate(lns):
            if re.match(r"Autores?:", ln): autores = ln.split(":", 1)[1].strip(); ini = k + 1
            elif re.match(r"Int[ée]rpretes?:", ln, re.I): interp = ln.split(":", 1)[1].strip(); ini = k + 1
        letra = lns[ini:]
        letra = re.sub(r"\n{3,}", "\n\n", "\n".join(letra)).strip()
        d = {"nome": nome, "slug": slug, "nomeLivro": nome, "presidente": f.get("Presidente", ""), "cores": cores,
             "enredo": enredo, "carnavalesco": f.get("Carnavalesco", ""), "capa": None, "logo": None,
             "paginaInicial": None, "paginaFinal": None, "paginas": {}, "historico": [], "sinopse": sp, "justificativa": [],
             "pesquisa": [], "roteiro": [], "roteiroTexto": [], "alegorias": [], "fantasias": [], "casais": [],
             "samba": {"ficha": ([f"Autores do samba: {autores}"] if autores else []), "autores": autores,
                       "interprete": interp or f.get("Intérpretes", ""), "letra": [x for x in letra.split("\n\n") if x.strip()], "notas": [], "justificativa": []},
             "ficha": {"profissionais": ficha}, "links": {}, "modelo": "web", "pdf": None,
             "web": {"escola": BASE + s + "/", "sinopse": BASE + s + "/enredo.html", "samba": BASE + s + "/samba-enredo.html",
                     "rotulo": "Página na LIESA", "fonte": f"LIESA, site oficial – Carnaval {ANO}, {nome}",
                     "fonteLetra": f"da página da escola no site da LIESA ({ANO})",
                     "nota": "Prévia do carnaval: textos publicados pela LIESA antes dos desfiles.",
                     "previa": True, "breve": ["justificativa", "alas", "alegorias", "casais", "jurados"],
                     "semSinopse": "A sinopse ainda não foi publicada (em breve)."},
             "noite": n["id"], "noiteNome": n["nome"], "ordem": ordem}
        json.dump(d, open(f"{out}/{slug}.json", "w"), ensure_ascii=False, indent=1)
        ne["escolas"].append({"slug": slug, "nome": nome, "enredo": enredo, "carnavalesco": d["carnavalesco"], "cores": cores, "capa": None, "ordem": ordem})
        print(ANO, ordem, slug, "|", enredo, "| sinopse", len(sp), "| letra", len(letra.split("\n")) if letra else 0, "| ficha", len(ficha))
    idx["noites"].append(ne)
json.dump(idx, open(f"{out}/index.json", "w"), ensure_ascii=False, indent=1)
anos = json.load(open(f"{SITE}/data/anos.json"))
if ANO not in anos:
    rj = [a for a in anos if a[0].isdigit()] + [ANO]; sp = [a for a in anos if not a[0].isdigit()]
    json.dump(sorted(rj) + sp, open(f"{SITE}/data/anos.json", "w"), ensure_ascii=False)
