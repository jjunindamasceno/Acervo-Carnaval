#!/usr/bin/env python3
"""Logotipos (capas) de enredo das escolas de SP a partir de matérias do SRZD.

Uso: python3 srzd_capas_sp.py <dir_paginas_html> <site> --listar|--baixar <dir_img_cache>
Lê páginas salvas, procura imagens cuja legenda (alt) fala em logo/logotipo do enredo,
identifica escola e ano e grava site/img/sp-AAAA/<slug>/capa.webp + imagens.json.
"""
import re, sys, json, glob, os, html, unicodedata, subprocess
RJ = os.environ.get("CIDADE") == "rj"  # CIDADE=rj: carnavais do Rio (data/AAAA)
PRE = os.environ.get("PRE", "" if RJ else "sp-")  # PRE=ouro- (Série Ouro) ou sp-a1- (Acesso 1 SP)
ACESSO = PRE in ("ouro-", "sp-a1-")

def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

# apelidos usados nas legendas
APELIDO = {
    "tatuape": "academicos-do-tatuape", "tucuruvi": "academicos-do-tucuruvi",
    "gavioes": "gavioes-da-fiel", "dragoes": "dragoes-da-real", "mancha": "mancha-verde",
    "vila maria": "unidos-de-vila-maria", "peruche": "unidos-do-peruche", "nene": "nene-de-vila-matilde",
    "x 9": "x-9-paulistana", "x9": "x-9-paulistana", "terceiro milenio": "estrela-do-terceiro-milenio",
    "3o milenio": "estrela-do-terceiro-milenio", "mum": "mocidade-unida-da-mooca",
    "mocidade unida": "mocidade-unida-da-mooca", "camisa verde": "camisa-verde-e-branco",
    "imperio de casa verde": "imperio-de-casa-verde", "icv": "imperio-de-casa-verde",
    "colorado": "colorado-do-bras", "barroca": "barroca-zona-sul", "rosas de ouro": "rosas-de-ouro",
    "aguia de ouro": "aguia-de-ouro", "tom maior": "tom-maior", "perola negra": "perola-negra",
    "vai vai": "vai-vai", "mocidade alegre": "mocidade-alegre", "independente tricolor": "independente-tricolor",
    "imperador do ipiranga": "imperador-do-ipiranga", "leandro de itaquera": "leandro-de-itaquera",
    "morro da casa verde": "morro-da-casa-verde", "sao lucas": "unidos-de-sao-lucas",
}
if RJ:
    APELIDO = {"tuiuti": "paraiso-do-tuiuti", "imperatriz": "imperatriz-leopoldinense", "tijuca": "unidos-da-tijuca", "marica": "uniao-de-marica",
               "grande rio": "grande-rio", "vila isabel": "vila-isabel", "mocidade": "mocidade", "beija flor": "beija-flor", "viradouro": "viradouro",
               "mangueira": "mangueira", "salgueiro": "salgueiro", "portela": "portela", "niteroi": "academicos-de-niteroi"}
    if ACESSO:
        APELIDO.update({"cubango": "academicos-do-cubango", "santa cruz": "academicos-de-santa-cruz", "sossego": "academicos-do-sossego",
            "vigario geral": "academicos-de-vigario-geral", "jacarezinho": "unidos-do-jacarezinho", "bangu": "unidos-de-bangu",
            "unidos da ponte": "unidos-da-ponte", "padre miguel": "unidos-de-padre-miguel", "upm": "unidos-de-padre-miguel",
            "acari": "uniao-do-parque-acari", "inocentes": "inocentes-de-belford-roxo", "porto da pedra": "porto-da-pedra",
            "imperio serrano": "imperio-serrano", "estacio": "estacio-de-sa", "uniao da ilha": "uniao-da-ilha", "ilha": "uniao-da-ilha",
            "sao clemente": "sao-clemente", "em cima da hora": "em-cima-da-hora", "lins imperial": "lins-imperial", "tradicao": "tradicao",
            "arranco": "arranco", "botafogo": "botafogo-samba-clube", "imperio da tijuca": "imperio-da-tijuca", "rocinha": "academicos-da-rocinha",
            "caprichosos": "caprichosos-de-pilares", "sereno": "sereno-de-campo-grande", "campo grande": "sereno-de-campo-grande",
            "alegria da zona sul": "alegria-da-zona-sul", "renascer": "renascer-de-jacarepagua", "vila isabel": "vila-isabel",
            "viradouro": "viradouro", "tuiuti": "paraiso-do-tuiuti", "marica": "uniao-de-marica", "santa marta": "unidos-de-santa-marta"})

def escolas(site):
    d = {}
    for f in glob.glob(f"{site}/data/{PRE}[0-9]*/index.json"):
        j = json.load(open(f))
        a = j["ano"] if "ano" in j else int(re.search(r"(\d{4})", f).group(1))
        for n in j["noites"]:
            for e in n["escolas"]:
                d.setdefault(int(a), {})[e["slug"]] = e["nome"]
    return d

def acha_escola(txt, slugs_ano):
    t = " " + norm(txt) + " "
    best = None
    for slug in slugs_ano:
        nm = norm(slugs_ano[slug])
        if f" {nm} " in t: return slug
    for ap, slug in sorted(APELIDO.items(), key=lambda x: -len(x[0])):
        if slug in slugs_ano and f" {ap} " in t: return slug
    return best

def meta(s, prop):
    m = re.search(r'<meta[^>]+(?:property|name)="%s"[^>]+content="([^"]*)"' % re.escape(prop), s)
    return html.unescape(m.group(1)) if m else ""

def imagens(s):
    for m in re.finditer(r"<img\b[^>]*>", s):
        tag = m.group(0)
        alt = re.search(r'alt="([^"]*)"', tag)
        alt = html.unescape(alt.group(1)) if alt else ""
        src = None
        wid = re.search(r"wp-image-(\d+)", tag)
        if wid and "placeholder-image" in tag:
            yield alt, f"https://srzd.com/?attachment_id={wid.group(1)}"
            continue
        for at in ("data-lazy-src", "src"):
            x = re.search(r'%s="(https?://[^"]+)"' % at, tag)
            if x and not x.group(1).startswith("data:"): src = x.group(1); break
        if src and "/uploads/" in src and "placeholder-image" not in src:
            src = re.sub(r"^https?://(www\.)?srzd\.com/(dashboard/)?", "https://srzd.com/", src)
            yield alt, src

LOGO = re.compile(r"\b(logo|logotipo|logomarca|arte do enredo|identidade visual)\b", re.I)

def main():
    pgdir, site, modo = sys.argv[1], sys.argv[2], sys.argv[3]
    esc = escolas(site)
    achados = {}  # (ano, slug) -> (src, alt, url, data)
    for f in sorted(glob.glob(pgdir + "/*.html")):
        s = open(f, errors="ignore").read()
        url = meta(s, "og:url"); tit = meta(s, "og:title"); pub = meta(s, "article:published_time")[:10]
        for alt, src in imagens(s):
            if not LOGO.search(alt) or "enredo" not in alt.lower(): continue
            if re.search(r"acesso|grupo de acesso|ouro\b.*serie", alt, re.I) and False: pass
            anos = [int(x) for x in re.findall(r"\b(19[5-9]\d|20[0-3]\d)\b", alt)]
            if not anos:
                anos = [int(x) for x in re.findall(r"\b(19[5-9]\d|20[0-3]\d)\b", tit)]
            if not anos and pub:
                y, mth = int(pub[:4]), int(pub[5:7])
                anos = [y + 1 if mth >= 3 else y]
            if not anos: continue
            ano = anos[0]
            if ano not in esc: continue
            if RJ and re.search(r"paulic|mocidade alegre|mooca|s[aã]o paulo|\bSP\b", alt, re.I): continue
            slug = acha_escola(alt, esc[ano])
            if not slug: continue
            k = (ano, slug)
            # preferir legenda com ano explícito
            explic = bool(re.search(r"\b%d\b" % ano, alt))
            if k not in achados or (explic and not achados[k][4]):
                achados[k] = (src, alt, url, pub, explic)
    # 2ª passada: matérias antigas cujo título anuncia o logo, sem legenda descritiva na imagem
    FOTO = re.compile(r"foto|desfile|ensaio|campe|claudio|cláudio|bigmen|mask-group|logo-srzd|avatar", re.I)
    for f in sorted(glob.glob(pgdir + "/*.html")):
        s = open(f, errors="ignore").read()
        tit = meta(s, "og:title"); pub = meta(s, "article:published_time")[:10]; url = meta(s, "og:url")
        if not pub or not re.search(r"\b(logo|logotipo|logomarca|arte do enredo)\b", tit, re.I): continue
        if RJ and re.search(r"paulic|mocidade alegre|mooca|s[aã]o paulo|\bSP\b", tit, re.I): continue
        if re.search(r"concurso|liga|santista|carnaval de s[aã]o paulo 20\d\d\b.*logomarca", tit, re.I): continue
        anos = [int(x) for x in re.findall(r"\b(20[0-3]\d)\b", tit)]
        y, mth = int(pub[:4]), int(pub[5:7])
        ano = anos[0] if anos else (y + 1 if mth >= 3 else y)
        if ano not in esc: continue
        slug = acha_escola(tit, esc[ano])
        if not slug or (ano, slug) in achados: continue
        ini = s.find("<article"); corpo = s[ini:] if ini > 0 else s
        rel = corpo.find("Notícias Relacionadas")
        if rel > 0: corpo = corpo[:rel]
        cand = []
        for alt, src in imagens(corpo):
            if "attachment_id" in src and not FOTO.search(alt):
                cand.insert(0, src); break
        for alt, src in imagens(corpo):
            m = re.search(r"/uploads/(\d{4})/(\d{2})/", src)
            if not m: continue
            uy, um = int(m.group(1)), int(m.group(2))
            if not (0 <= (y * 12 + mth) - (uy * 12 + um) <= 2): continue
            if FOTO.search(src.rsplit("/", 1)[-1]) or FOTO.search(alt): continue
            cand.append(re.sub(r"-\d{2,4}x\d{2,4}(\.\w+)$", r"\1", src))
        og = re.sub(r"^https?://(www\.)?srzd\.com/(dashboard/)?", "https://srzd.com/", meta(s, "og:image"))
        if og and not FOTO.search(og.rsplit("/", 1)[-1]):
            m = re.search(r"/uploads/(\d{4})/(\d{2})/", og)
            if m and 0 <= (y * 12 + mth) - (int(m.group(1)) * 12 + int(m.group(2))) <= 2:
                cand.insert(1 if cand and "attachment_id" in cand[0] else 0, re.sub(r"-\d{2,4}x\d{2,4}(\.\w+)$", r"\1", og))
        if cand:
            achados[(ano, slug)] = (cand[0], "[título] " + tit, url, pub, False)
    # revisão visual (17/12/2026): imagens que não são o logotipo do enredo
    BLOQ = {(2019, "colorado-do-bras"), (2019, "mocidade-alegre"), (2019, "tom-maior"),  # só o texto "Lançamento de enredo"
            (2026, "estrela-do-terceiro-milenio")}  # arte de outro ano
    for k in BLOQ: achados.pop(k, None)
    # legenda errada no SRZD ("2024"), mas é a arte de 2025 (Afoxé Filhos de Gandhy)
    if not RJ and not ACESSO: achados[(2025, "colorado-do-bras")] = ("https://srzd.com/wp-content/uploads/2024/04/WhatsApp-Image-2024-04-10-at-19.02.52.jpeg",
        "Logotipo do enredo da Colorado do Brás (Carnaval 2025)",
        "https://srzd.com/blog/carnaval/sao-paulo/afoxe-filhos-degandhy-logotipo-do-enredo-colorado-do-bras/", "2024-05-15", True)
    if RJ and not ACESSO:
        achados = {k: v for k, v in achados.items() if k[0] >= 2027}  # anos até 2026 têm a arte do Livro Abre-Alas
        achados.pop((2027, "vila-isabel"), None)  # só um detalhe da arte
        for sl, src, u in [("grande-rio", "https://srzd.com/wp-content/uploads/2026/06/HLlbsPMW4AAHnUH.jpg", "https://srzd.com/blog/carnaval/rio-de-janeiro/carnaval-2027-grande-rio-finalmente-revela-seu-enredo/"),
                           ("imperatriz-leopoldinense", "https://srzd.com/wp-content/uploads/2026/05/ar.png", "https://srzd.com/blog/carnaval/rio-de-janeiro/imperatriz-leopoldinense-enredo-carnaval-2027/")]:
            achados[(2027, sl)] = (src, "arte do enredo 2027", u, "2026", True)
    elif not ACESSO:
        achados.pop((2027, "mocidade-unida-da-mooca"), None)  # quadro de vídeo, não a arte
    if ACESSO:  # legendas que citam outra escola homônima ou arte de outro ano (conferido em 17/12/2026)
        for k in [(2019, "mocidade-unida-da-mooca"), (2024, "colorado-do-bras"), (2024, "mocidade-unida-da-mooca"), (2026, "academicos-do-tucuruvi"),
                  (2019, "camisa-verde-e-branco"), (2024, "nene-de-vila-matilde"), (2025, "nene-de-vila-matilde"), (2018, "unidos-de-bangu"), (2019, "unidos-de-padre-miguel"), (2024, "em-cima-da-hora"), (2025, "tradicao")]:
            # Nenê 2025: a arte certa ("Um quê de poesia") veio na matéria marcada como 2024; foi movida à mão
            if PRE == ("sp-a1-" if k[1] in ("mocidade-unida-da-mooca", "colorado-do-bras", "academicos-do-tucuruvi", "camisa-verde-e-branco", "nene-de-vila-matilde") else "ouro-"): achados.pop(k, None)
    if os.environ.get("SO_ANO"):
        achados = {k: v for k, v in achados.items() if k[0] == int(os.environ["SO_ANO"])}
    if modo == "--listar":
        for (a, sl), v in sorted(achados.items()):
            print(a, sl, "|", v[1][:90], "|", v[0])
        print(len(achados), "capas")
        return
    cache = sys.argv[4]; os.makedirs(cache, exist_ok=True)
    imgs = json.load(open(f"{site}/data/imagens.json"))
    n = 0
    for (a, sl), (src, alt, url, pub, ex) in sorted(achados.items()):
        key = f"{PRE}{a}"
        cur = imgs.setdefault(key, {}).setdefault(sl, {})
        if cur.get("capa") and not cur.get("capaFonte", "").startswith("SRZD"): continue
        raw = os.path.join(cache, f"{a}-{sl}.img")
        if not os.path.exists(raw):
            r = subprocess.run(["curl", "-sL", "-m", "60", "-A", "Mozilla/5.0", "-o", raw, src])
            if r.returncode or os.path.getsize(raw) < 2000:
                if os.path.exists(raw): os.remove(raw)
                print("falhou", a, sl, src); continue
        dst = f"{site}/img/{PRE}{a}/{sl}/capa.webp"; os.makedirs(os.path.dirname(dst), exist_ok=True)
        r = subprocess.run(["convert", raw + "[0]", "-auto-orient", "-colorspace", "sRGB", "-strip", "-resize", "2400x2400>", "-quality", "93", "-define", "webp:method=6", dst])
        if r.returncode: print("convert falhou", raw); continue
        cur["capa"] = f"img/{PRE}{a}/{sl}/capa.webp"
        cur["capaFonte"] = "SRZD (divulgação da escola)"
        cur["capaLink"] = url
        n += 1
    json.dump(imgs, open(f"{site}/data/imagens.json", "w"), ensure_ascii=False, indent=1)
    print(n, "capas gravadas")

main()
