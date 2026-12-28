#!/usr/bin/env python3
"""Gera uma página estática por desfile (site/d/<ano>/<escola>/index.html) e o sitemap.

Cada página é o próprio index.html do site com título, descrição, imagem de
compartilhamento (og:image) e um resumo em texto já no HTML, para o Google e para
a prévia do WhatsApp. Ao abrir no navegador, o app assume e mostra o desfile.
Roda no deploy (GitHub Actions); os arquivos gerados não ficam no repositório.
Também gera uma página por carnaval (d/<ano>/), uma por escola (escola/<rj|sp>/<escola>/) e o índice (mapa/):
são os links comuns que levam o buscador de uma página a outra, já que o app navega por "#/".
uso: python3 tools/paginas.py site
"""
import json, os, re, sys, html
try:
    from PIL import Image
except ImportError:
    Image = None

SITE = sys.argv[1] if len(sys.argv) > 1 else "site"
URL = os.environ.get("SITE_URL", "https://acervo-carnaval.pages.dev/")
RX = re.compile(r"^(?:ouro-|prata-|sp-a[12]-|sp-)?\d{4}$")
esc = lambda s: html.escape(str(s or ""), quote=True)

def comp(k):
    if k.startswith("ouro-"): return "Rio de Janeiro", "Série Ouro"
    if k.startswith("prata-"): return "Rio de Janeiro", "Série Prata"
    m = re.match(r"sp-a(\d)-", k)
    if m: return "São Paulo", f"Acesso {m[1]}"
    if k.startswith("sp-"): return "São Paulo", "Grupo Especial"
    return "Rio de Janeiro", "Grupo Especial"

def corta(t, n):
    t = re.sub(r"\s+", " ", t).strip()
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + "…"

base = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()

def grava(pasta, titulo, desc, foto, rota, corpo, ld=None):
    """Página estática: o index.html do site com etiquetas próprias e o texto já no HTML. Devolve o endereço."""
    canon = f"{URL}{pasta}/"
    meta = f"""<title>{esc(titulo)} · Acervo Carnaval</title>
<base href="{'../' * (pasta.count('/') + 1)}">
<link rel="canonical" href="{canon}">
<meta name="description" content="{esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Acervo Carnaval">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{esc(titulo)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{URL}{esc(foto)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(titulo)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{URL}{esc(foto)}">
""" + (f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("</", "<" + chr(92) + "/")}</script>\n' if ld else "") \
        + f'<script>if(!location.hash)history.replaceState(null,"",document.baseURI+{json.dumps(rota)});</script>'
    pg = re.sub(r"<title>.*?</title>", "", base, count=1, flags=re.S)
    pg = re.sub(r'<meta name="description"[^>]*>', "", pg, count=1)
    # tira canonical e og/twitter da página inicial (cada página tem os seus)
    pg = re.sub(r'<link rel="canonical"[^>]*>\n?|<meta (property="og:|name="twitter:)[^>]*>\n?', "", pg)
    pg = pg.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + meta, 1)
    pg = pg.replace('<main id="app" tabindex="-1"></main>', f'<main id="app" tabindex="-1">{corpo}</main>', 1)
    out = os.path.join(SITE, pasta); os.makedirs(out, exist_ok=True)
    open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(pg)
    return canon

def trilha(*itens):
    """Caminho da página (dados estruturados): [(nome, endereço)]."""
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": a, "item": URL + b} for i, (a, b) in enumerate(itens)]}

def ordem_ano(k): return (int(re.sub(r"^.*-", "", k)), k)
def pagina_escola(cd, slug): return f"escola/{cd}/{slug}"
MIN_DESFILES = 3  # escolas com menos desfiles ficam sem página própria (limite de 20 mil arquivos do Cloudflare Pages)
desfiles, escolas = {}, {}  # chave do carnaval → desfiles; (cidade, escola) → desfiles
imgs = json.load(open(os.path.join(SITE, "data/imagens.json"), encoding="utf-8"))
urls = [URL, URL + "mapa/", URL + "quiz/"]
n = 0
og = {}
for k in sorted(os.listdir(os.path.join(SITE, "data"))):
    ip = os.path.join(SITE, "data", k, "index.json")
    if not RX.match(k) or not os.path.exists(ip): continue
    ano = re.sub(r"\D", "", k)
    cid, grupo = comp(k)
    try: cl = json.load(open(os.path.join(SITE, "data", k, "classificacao.json"), encoding="utf-8"))
    except Exception: cl = {}
    idx = json.load(open(ip, encoding="utf-8"))
    for noite in idx.get("noites", []):
        for es in noite.get("escolas", []):
            slug = es.get("slug")
            if not slug: continue
            try: d = json.load(open(os.path.join(SITE, "data", k, slug + ".json"), encoding="utf-8"))
            except Exception: d = es
            nome = d.get("nome") or es.get("nome") or slug
            enredo = d.get("enredo") or es.get("enredo") or ""
            carn = d.get("carnavalesco") or es.get("carnavalesco") or ""
            sin = [p for p in (d.get("sinopse") or []) if isinstance(p, str)]
            r = cl.get(slug) if isinstance(cl, dict) else None
            pos = f"{r['pos']}º lugar" if isinstance(r, dict) and r.get("pos") else ""
            titulo = f"{nome} {ano}: {enredo}" if enredo else f"{nome} {ano}"
            partes = [f"Carnaval {ano} · {cid} · {grupo}"]
            if pos: partes.append(pos)
            if carn: partes.append(f"Carnavalesco(s): {carn}")
            desc = corta(". ".join(partes) + ". " + (sin[0] if sin else "Enredo, sinopse, samba-enredo, alas, alegorias e notas, com a fonte original."), 200)
            im = (imgs.get(k) or {}).get(slug) or {}
            foto = im.get("capaM") or im.get("capa") or im.get("escudo") or "og.jpg?v=3"
            out = os.path.join(SITE, "d", k, slug)
            os.makedirs(out, exist_ok=True)
            # prévia do WhatsApp: JPEG pequeno (alguns apps não mostram WebP)
            if Image and not foto.startswith("og.jpg"):
                try:
                    # a mesma imagem (ex.: escudo da escola) serve a vários desfiles: um JPEG só, para poupar arquivos
                    if foto not in og:
                        rel = "d/og/" + re.sub(r"[^a-z0-9]+", "-", os.path.splitext(foto)[0].lower()) + ".jpg"
                        os.makedirs(os.path.join(SITE, "d/og"), exist_ok=True)
                        with Image.open(os.path.join(SITE, foto)) as im0:
                            im0 = im0.convert("RGBA"); im0.thumbnail((520, 520))
                            if im0.getextrema()[3][0] < 255:   # escudo com fundo transparente: fundo branco e folga (sem isso o JPEG sai preto)
                                f = Image.new("RGBA", (600, 600), "white"); im0.thumbnail((480, 480))
                                f.alpha_composite(im0, ((600 - im0.width) // 2, (600 - im0.height) // 2)); im0 = f
                            im0 = im0.convert("RGB")
                            im0.save(os.path.join(SITE, rel), "JPEG", quality=74, optimize=True)
                        og[foto] = rel
                    foto = og[foto]
                except Exception:
                    pass
            cd = "sp" if k.startswith("sp-") else "rj"
            v = dict(k=k, ano=ano, cid=cid, grupo=grupo, cd=cd, slug=slug, nome=nome, enredo=enredo, carn=carn, sin=sin, pos=pos,
                     npos=r.get("pos") if isinstance(r, dict) else None, titulo=titulo, desc=desc, foto=foto, samba=d.get("samba") or {})
            desfiles.setdefault(k, []).append(v); escolas.setdefault((cd, slug), []).append(v); n += 1

for l in escolas.values(): l.sort(key=lambda v: ordem_ano(v["k"]))
com_pagina = {c for c, l in escolas.items() if len(l) >= MIN_DESFILES}
def liga_desfile(v, texto): return f'<a href="d/{v["k"]}/{v["slug"]}/">{esc(texto)}</a>'
def nome_ano(k): c, g = comp(k); return f"Carnaval {re.sub(r'^.*-', '', k)} · {g} · {c}"

# uma página por desfile, com links para o ano, a escola e os desfiles vizinhos dela
for k, l in desfiles.items():
    for v in l:
        ed = escolas[v["cd"], v["slug"]]; i = ed.index(v); sb = v["samba"]
        tem = (v["cd"], v["slug"]) in com_pagina
        texto, tam = [], 0
        for p in v["sin"]:
            if tam > 3000: break
            texto.append(p); tam += len(p)
        letra = "<br>".join(esc(x).replace("\n", "<br>") for x in (sb.get("letra") or []) if isinstance(x, str))
        viz = [("Desfile anterior", ed[i - 1])] if i else []
        if i + 1 < len(ed): viz.append(("Desfile seguinte", ed[i + 1]))
        corpo = (f'<article class="pre"><p><a href="mapa/">Acervo Carnaval</a> › <a href="d/{k}/">{esc(nome_ano(k))}</a></p><h1>{esc(v["nome"])} {v["ano"]}</h1>'
                 + (f'<p><em>{esc(v["enredo"])}</em></p>' if v["enredo"] else "")
                 + (f'<p>{esc(v["pos"])}</p>' if v["pos"] else "")
                 + (f'<p>Carnavalesco(s): {esc(v["carn"])}</p>' if v["carn"] else "")
                 + ("<h2>Sinopse do enredo</h2>" + "".join(f"<p>{esc(p)}</p>" for p in texto) if texto else "")
                 + (f'<h2>Letra do samba-enredo</h2>' + (f'<p>Autores: {esc(sb["autores"])}</p>' if sb.get("autores") else "")
                    + (f'<p>Intérprete: {esc(sb["interprete"])}</p>' if sb.get("interprete") else "") + f"<p>{letra}</p>" if letra else "")
                 + "".join(f'<p>{a}: {liga_desfile(w, w["titulo"])}</p>' for a, w in viz)
                 + (f'<p><a href="{pagina_escola(v["cd"], v["slug"])}/">Todos os desfiles: {esc(v["nome"])}</a></p>' if tem else "")
                 + "</article>")
        ld = trilha((nome_ano(k), f"d/{k}/"), (v["titulo"], f'd/{k}/{v["slug"]}/'))
        urls.append(grava(f'd/{k}/{v["slug"]}', v["titulo"], v["desc"], v["foto"], f'#/{k}/{v["slug"]}', corpo, ld))

# uma página por carnaval (ano e grupo), com a lista das escolas
for k, l in desfiles.items():
    c, g = comp(k); ano = l[0]["ano"]; de = "de São Paulo" if c == "São Paulo" else "do Rio de Janeiro"
    lista = sorted(l, key=lambda v: v["npos"] if isinstance(v["npos"], int) else 999)
    corpo = (f'<article class="pre"><p><a href="mapa/">Acervo Carnaval</a></p><h1>Carnaval {ano}: {esc(g)} {de}</h1><ul>'
             + "".join(f'<li>{esc(v["pos"] + ": ") if v["pos"] else ""}{liga_desfile(v, v["titulo"])}</li>' for v in lista) + "</ul></article>")
    pri = lista[0]["npos"] == 1
    desc = corta(f"Escolas, enredos, sambas{' e classificação' if pri else ''} do {g} {de} em {ano}. "
                 + (f"Campeã: {lista[0]['nome']}. " if pri else "") + "Desfilaram: " * pri + ", ".join(v["nome"] for v in lista) + ".", 200)
    urls.append(grava(f"d/{k}", f"Carnaval {ano}: {g} {de}", desc, "og.jpg?v=3", f"#/{k}", corpo, trilha((nome_ano(k), f"d/{k}/"))))

# uma página por escola, com todos os desfiles
for (cd, slug) in sorted(com_pagina):
    l = escolas[cd, slug][::-1]; nome = l[0]["nome"]; onde = "de São Paulo" if cd == "sp" else "do Rio de Janeiro"
    corpo = (f'<article class="pre"><p><a href="mapa/">Acervo Carnaval</a></p><h1>{esc(nome)}: enredos e colocações ano a ano</h1><ul>'
             + "".join(f'<li>{liga_desfile(v, v["ano"] + (": " + v["enredo"] if v["enredo"] else ""))} ({esc(v["grupo"])}{", " + v["pos"] if v["pos"] else ""})</li>' for v in l) + "</ul></article>")
    desc = corta(f"{nome}, escola de samba {onde}: {len(l)} carnavais no acervo, de {l[-1]['ano']} a {l[0]['ano']}, com enredos, sambas, sinopses e colocações.", 200)
    p = pagina_escola(cd, slug)
    urls.append(grava(p, f"{nome}: enredos, sambas e colocações", desc, l[0]["foto"], f"#/escola/{slug}/{cd}", corpo, trilha((nome, p + "/"))))

# índice de tudo: única página sem o app, ligada no rodapé
def bloco(tit, itens): return f"<h2>{esc(tit)}</h2><p class=\"m\">" + " ".join(itens) + "</p>"
grupos = {}
for k in sorted(desfiles, key=ordem_ano, reverse=True): grupos.setdefault(comp(k), []).append(f'<a href="d/{k}/">{re.sub(r"^.*-", "", k)}</a>')
mapa = "".join(bloco(f"{g} · {c}", l) for (c, g), l in sorted(grupos.items()))
for cd, tit in (("rj", "Escolas do Rio de Janeiro"), ("sp", "Escolas de São Paulo")):
    mapa += bloco(tit, [f'<a href="{pagina_escola(cd, sl)}/">{esc(escolas[c, sl][-1]["nome"])}</a>' for c, sl in sorted(com_pagina, key=lambda x: escolas[x][-1]["nome"]) if c == cd])
ac0 = json.load(open(os.path.join(SITE, "data/academia.json"), encoding="utf-8"))
hosp = [w for w in ac0["trabalhos"] if w.get("pdf")]
if hosp: mapa += bloco("Pesquisas no acervo", [f'<a href="academia/{w["id"]}/">{esc(w["titulo"])}</a>' for w in hosp])
os.makedirs(os.path.join(SITE, "mapa"), exist_ok=True)
open(os.path.join(SITE, "mapa/index.html"), "w", encoding="utf-8").write(f"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Índice de carnavais e escolas · Acervo Carnaval</title><base href="../">
<meta name="description" content="Todos os carnavais do acervo, por ano e grupo, e todas as escolas de samba do Rio de Janeiro e de São Paulo.">
<link rel="canonical" href="{URL}mapa/"><link rel="icon" href="icon.svg" type="image/svg+xml">
<script>document.documentElement.dataset.tema=localStorage.getItem("aa.tema")||(matchMedia("(prefers-color-scheme: dark)").matches?"escuro":"claro")</script>
<link rel="stylesheet" href="styles.css">
<style>.mapa{{max-width:860px;margin:0 auto;padding:28px 20px 60px}}.mapa h1{{margin:14px 0 4px}}.mapa h2{{font-size:1.05rem;margin:30px 0 8px}}.mapa .m{{display:flex;flex-wrap:wrap;gap:6px 16px;line-height:1.9}}.mapa a{{color:inherit}}</style>
</head><body><main class="mapa"><a href="./">Voltar ao Acervo Carnaval</a> · <a href="quiz/">Quiz do carnaval</a><h1>Índice de carnavais e escolas</h1>{mapa}</main></body></html>
""")

# trabalhos da Academia que o acervo hospeda (campo "pdf"): página própria com as etiquetas citation_* que o
# Google Acadêmico lê. O PDF fica na mesma pasta da página, como ele exige.
ac = json.load(open(os.path.join(SITE, "data/academia.json"), encoding="utf-8"))
for w in ac["trabalhos"]:
    if not w.get("pdf"): continue
    u = ac["universidades"][w["uni"]]
    out = os.path.join(SITE, "academia", w["id"]); os.makedirs(out, exist_ok=True)
    canon, rota = f"{URL}academia/{w['id']}/", f"#/academia/{w['id']}"
    desc = corta(w["resumo"][0], 200)
    inst = u["nome"]
    ld = {"@context": "https://schema.org", "@type": "Thesis", "name": w["titulo"], "inSupportOf": f"{w['tipo']} em {w['curso']}",
          "author": {"@type": "Person", "name": w["autor"]}, "datePublished": str(w["ano"]), "inLanguage": "pt-BR",
          "sourceOrganization": {"@type": "CollegeOrUniversity", "name": inst}, "abstract": w["resumo"][0],
          "keywords": w.get("palavras", []), "url": canon, "encoding": {"@type": "MediaObject", "contentUrl": URL + w["pdf"], "encodingFormat": "application/pdf"}}
    meta = f"""<title>{esc(w['titulo'])} · Acervo Carnaval</title>
<base href="../../">
<link rel="canonical" href="{canon}">
<meta name="description" content="{esc(desc)}">
<meta name="citation_title" content="{esc(w['titulo'])}">
<meta name="citation_author" content="{esc(w['autorAbnt'])}">
<meta name="citation_publication_date" content="{w['ano']}">
<meta name="citation_dissertation_institution" content="{esc(inst)}">
<meta name="citation_dissertation_name" content="{esc(w['tipo'])} em {esc(w['curso'])}">
<meta name="citation_language" content="pt">
<meta name="citation_keywords" content="{esc('; '.join(w.get('palavras', [])))}">
<meta name="citation_abstract_html_url" content="{canon}">
<meta name="citation_pdf_url" content="{URL}{esc(w['pdf'])}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Acervo Carnaval">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{esc(w['titulo'])}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{URL}og.jpg?v=3">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(w['titulo'])}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{URL}og.jpg?v=3">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")}</script>
<script>if(!location.hash)history.replaceState(null,"",document.baseURI+{json.dumps(rota)});</script>"""
    corpo = (f'<article class="pre"><p>{esc(w["tipo"])} · {esc(inst)} · {w["ano"]}</p><h1>{esc(w["titulo"])}</h1>'
             f'<p>{esc(w["autor"])}</p><p>Orientação: {esc(w.get("orientador"))}</p><h2>Resumo</h2>'
             + "".join(f"<p>{esc(p)}</p>" for p in w["resumo"])
             + (f'<p>Palavras-chave: {esc("; ".join(w["palavras"]))}.</p>' if w.get("palavras") else "")
             + f'<p><a href="{esc(w["pdf"])}">Ler o trabalho completo (PDF)</a></p></article>')
    pg = re.sub(r"<title>.*?</title>", "", base, count=1, flags=re.S)
    pg = re.sub(r'<meta name="description"[^>]*>', "", pg, count=1)
    pg = re.sub(r'<link rel="canonical"[^>]*>\n?|<meta (property="og:|name="twitter:)[^>]*>\n?', "", pg)
    pg = pg.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + meta, 1)
    pg = pg.replace('<main id="app" tabindex="-1"></main>', f'<main id="app" tabindex="-1">{corpo}</main>', 1)
    open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(pg)
    urls += [canon, URL + w["pdf"]]

sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
sm += [f"<url><loc>{esc(u)}</loc></url>" for u in urls if "#" not in u]
sm.append("</urlset>")
open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(sm) + "\n")
open(os.path.join(SITE, "robots.txt"), "w", encoding="utf-8").write(f"User-agent: *\nAllow: /\nSitemap: {URL}sitemap.xml\n")
print(f"{n} páginas de desfile, sitemap com {len(urls)} endereços")
