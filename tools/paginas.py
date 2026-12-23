#!/usr/bin/env python3
"""Gera uma página estática por desfile (site/d/<ano>/<escola>/index.html) e o sitemap.

Cada página é o próprio index.html do site com título, descrição, imagem de
compartilhamento (og:image) e um resumo em texto já no HTML, para o Google e para
a prévia do WhatsApp. Ao abrir no navegador, o app assume e mostra o desfile.
Roda no deploy (GitHub Actions); os arquivos gerados não ficam no repositório.
uso: python3 tools/paginas.py site
"""
import json, os, re, sys, html, datetime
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
imgs = json.load(open(os.path.join(SITE, "data/imagens.json"), encoding="utf-8"))
hoje = datetime.date.today().isoformat()
urls = [URL, URL + "#/estatisticas"]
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
            foto = im.get("capaM") or im.get("capa") or im.get("escudo") or "icon-512.png"
            out = os.path.join(SITE, "d", k, slug)
            os.makedirs(out, exist_ok=True)
            # prévia do WhatsApp: JPEG pequeno (alguns apps não mostram WebP)
            if Image and foto != "icon-512.png":
                try:
                    # a mesma imagem (ex.: escudo da escola) serve a vários desfiles: um JPEG só, para poupar arquivos
                    if foto not in og:
                        rel = "d/og/" + re.sub(r"[^a-z0-9]+", "-", os.path.splitext(foto)[0].lower()) + ".jpg"
                        os.makedirs(os.path.join(SITE, "d/og"), exist_ok=True)
                        with Image.open(os.path.join(SITE, foto)) as im0:
                            im0 = im0.convert("RGB"); im0.thumbnail((520, 520))
                            im0.save(os.path.join(SITE, rel), "JPEG", quality=74, optimize=True)
                        og[foto] = rel
                    foto = og[foto]
                except Exception:
                    pass
            rota = f"#/{k}/{slug}"
            canon = f"{URL}d/{k}/{slug}/"
            meta = f"""<title>{esc(titulo)} · Acervo Carnaval</title>
<base href="../../../">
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
<script>if(!location.hash)history.replaceState(null,"",document.baseURI+{json.dumps(rota)});</script>"""
            corpo = (f'<article class="pre"><p>{esc(f"Carnaval {ano} · {cid} · {grupo}")}</p><h1>{esc(nome)}</h1>'
                     + (f"<p><em>{esc(enredo)}</em></p>" if enredo else "")
                     + (f"<p>{esc(pos)}</p>" if pos else "")
                     + (f"<p>Carnavalesco(s): {esc(carn)}</p>" if carn else "")
                     + "".join(f"<p>{esc(p)}</p>" for p in sin[:4])
                     + f'<p><a href="{rota}">Ver o desfile completo no Acervo Carnaval</a></p></article>')
            pg = re.sub(r"<title>.*?</title>", "", base, count=1, flags=re.S)
            pg = re.sub(r'<meta name="description"[^>]*>', "", pg, count=1)
            # tira canonical e og/twitter da página inicial (cada desfile tem os seus, logo abaixo)
            pg = re.sub(r'<link rel="canonical"[^>]*>\n?|<meta (property="og:|name="twitter:)[^>]*>\n?', "", pg)
            pg = pg.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + meta, 1)
            pg = pg.replace('<main id="app" tabindex="-1"></main>', f'<main id="app" tabindex="-1">{corpo}</main>', 1)
            open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(pg)
            urls.append(canon); n += 1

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
<meta property="og:image" content="{URL}og.jpg">
<meta name="twitter:card" content="summary_large_image">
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
sm += [f"<url><loc>{esc(u)}</loc><lastmod>{hoje}</lastmod></url>" for u in urls if "#" not in u]
sm.append("</urlset>")
open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(sm) + "\n")
open(os.path.join(SITE, "robots.txt"), "w", encoding="utf-8").write(f"User-agent: *\nAllow: /\nSitemap: {URL}sitemap.xml\n")
print(f"{n} páginas de desfile, sitemap com {len(urls)} endereços")
