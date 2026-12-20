#!/usr/bin/env python3
"""Extrai os Livros Abre-Alas da LIESA no modelo antigo de ficha (2007 a 2024).

Nesses livros cada escola tem: capa (G.R.E.S. + presidente), página do enredo,
"Histórico do enredo", "Justificativa do enredo", "Roteiro do desfile" e as
fichas técnicas em tabela (Enredo, Alegorias, Fantasias, Samba-Enredo, Bateria,
Harmonia, Evolução, Conjunto, Comissão de Frente, Mestre-Sala e Porta-Bandeira).
As tabelas de alegorias e fantasias são lidas pelas células do PDF (pdfplumber).

Uso: python3 extract_ficha.py <dir_pdfs> <dir_site> <ano>
Espera <dir_pdfs>/<ano>-<noite>.pdf para cada noite de tools/livros.json.
Gera site/data/<ano>/<escola>.json, index.json e as capas em site/img/<ano>/.
"""
import json, os, re, shutil, subprocess, sys, tempfile, unicodedata
import pdfplumber

PDFDIR, SITE, ANO = sys.argv[1], sys.argv[2], sys.argv[3]
AQUI = os.path.dirname(os.path.abspath(__file__))
LIVROS = json.load(open(os.path.join(AQUI, "livros.json")))[ANO]

ESCOLAS = {
    "niter": ("Acadêmicos de Niterói", "academicos-de-niteroi", None),
    "imperatriz": ("Imperatriz Leopoldinense", "imperatriz-leopoldinense", ["#0b7a3b", "#d4af37"]),
    "portela": ("Portela", "portela", ["#1f5fbf", "#ffffff"]),
    "mangueira": ("Estação Primeira de Mangueira", "mangueira", ["#0f8a4b", "#e85a9b"]),
    "padre miguel": ("Mocidade Independente de Padre Miguel", "mocidade", ["#0b7a3b", "#ffffff"]),
    "mocidade": ("Mocidade Independente de Padre Miguel", "mocidade", ["#0b7a3b", "#ffffff"]),
    "beija": ("Beija-Flor de Nilópolis", "beija-flor", ["#1f4fa8", "#ffffff"]),
    "viradouro": ("Unidos do Viradouro", "viradouro", ["#c8102e", "#ffffff"]),
    "imperio da tijuca": ("Império da Tijuca", "imperio-da-tijuca", ["#0b7a3b", "#ffffff"]),
    "tijuca": ("Unidos da Tijuca", "unidos-da-tijuca", ["#1b6fa8", "#e8b60c"]),
    "tuiuti": ("Paraíso do Tuiuti", "paraiso-do-tuiuti", ["#1f4fa8", "#f2c200"]),
    "vila isabel": ("Unidos de Vila Isabel", "vila-isabel", ["#1f4fa8", "#ffffff"]),
    "grande rio": ("Acadêmicos do Grande Rio", "grande-rio", ["#0b7a3b", "#c8102e"]),
    "salgueiro": ("Acadêmicos do Salgueiro", "salgueiro", ["#c8102e", "#ffffff"]),
    "unidos de padre miguel": ("Unidos de Padre Miguel", "unidos-de-padre-miguel", ["#c8102e", "#ffffff"]),
    "estacio": ("Estácio de Sá", "estacio-de-sa", ["#c8102e", "#ffffff"]),
    "imperio serrano": ("Império Serrano", "imperio-serrano", ["#0b7a3b", "#ffffff"]),
    "porto da pedra": ("Unidos do Porto da Pedra", "porto-da-pedra", ["#c8102e", "#ffffff"]),
    "sao clemente": ("São Clemente", "sao-clemente", ["#e8b60c", "#000000"]),
    "uniao da ilha": ("União da Ilha do Governador", "uniao-da-ilha", ["#1f4fa8", "#c8102e"]),
    "renascer": ("Renascer de Jacarepaguá", "renascer-de-jacarepagua", ["#1f4fa8", "#ffffff"]),
    "inocentes": ("Inocentes de Belford Roxo", "inocentes-de-belford-roxo", ["#1f4fa8", "#c8102e"]),
}
ESCOLAS = dict(sorted(ESCOLAS.items(), key=lambda kv: -len(kv[0])))

FICHAS = {"enredo": "pesquisa", "alegorias": "alegorias", "fantasias": "fantasias", "samba-enredo": "samba",
          "samba enredo": "samba", "bateria": "bateria", "harmonia": "harmonia", "evolucao": "evolucao",
          "conjunto": "conjunto", "comissao de frente": "comissao", "mestre-sala e porta-bandeira": "casais",
          "mestre sala e porta bandeira": "casais", "informacoes complementares": "complementares"}

def norm(s):
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower().strip()

def linhas(page_txt):
    ls = [l.strip() for l in page_txt.split("\n") if l.strip()]
    if ls and norm(ls[0]).startswith("abre-alas"):
        ls.pop(0)
    while ls and re.fullmatch(r"\d{1,3}", ls[-1]):
        ls.pop()
    return ls

def paragrafos(lines):
    """Reagrupa linhas quebradas pelo PDF em parágrafos."""
    if not lines: return []
    width = sorted(len(l) for l in lines)[int(len(lines) * 0.9)] if len(lines) > 3 else 100
    paras, cur = [], ""
    for l in lines:
        if not cur: cur = l
        elif cur.endswith("-") and not cur.endswith(" -"): cur = cur[:-1] + l
        else: cur += " " + l
        short = len(l) < 0.78 * width
        if short and re.search(r"[.!?:”\"»)…]$", l):
            paras.append(cur); cur = ""
        elif len(l) < 0.45 * width:
            paras.append(cur); cur = ""
    if cur: paras.append(cur)
    return [re.sub(r"\s+", " ", p).strip() for p in paras if p.strip()]

def junta(ws):
    """Junta palavras (pdfplumber) em linhas, na ordem de leitura."""
    ws = sorted(ws, key=lambda w: (round(w["top"] / 3), w["x0"]))
    out, cur, top = [], [], None
    for w in ws:
        if top is not None and abs(w["top"] - top) > 3:
            out.append(" ".join(cur)); cur = []
        cur.append(w["text"]); top = w["top"]
    if cur: out.append(" ".join(cur))
    return out

AVISO = re.compile(r"(\*?\s*(Est[ea] é apenas|Ess[ea] imagem|Esta imagem|Imagem meramente|Croqui meramente|As ilustrações|As imagens|Ilustração meramente|\* ?Imagem|Os desenhos|O desenho).*)$", re.I | re.S)
CONT = re.compile(r"\s*\(?\s*continua[çc][ãa]o\s*\)?\s*$", re.I)
# depois da tabela de itens vêm outras (destaques, barracão, equipes): o que começa com isto encerra a leitura
FIM_TABELA = ("nomes dos principais", "local do barracao", "local do atelier", "diretor responsavel",
              "outros profissionais", "outras informacoes julgadas")

def tabela(page, tipo, estado):
    """Lê uma página de tabela (alegorias/fantasias). estado guarda colunas e o item aberto."""
    if estado.get("fim"): return
    words = page.extract_words(keep_blank_chars=False, use_text_flow=False, x_tolerance=1.5)
    cols = None
    for t in page.find_tables():
        for r in t.rows:
            cells = [c for c in r.cells]
            txts = []
            for c in cells:
                if c is None: txts.append(""); continue
                txts.append(norm(" ".join(w["text"] for w in words if c[0] <= (w["x0"] + w["x1"]) / 2 <= c[2] and c[1] <= w["top"] <= c[3])))
            if txts and txts[0].startswith("n") and len(txts[0]) <= 3 and any("nome" in x for x in txts[1:]):
                cols = [(c[0], c[2]) if c else None for c in cells]
                estado["cols"] = cols; estado["nomes_col"] = txts
                topo = r.bbox[3]
                break
        if cols: break
    if not cols:
        cols = estado.get("cols")
        if not cols: return
        # continuação: corpo começa depois do cabeçalho "FICHA TÉCNICA / Fantasias / Criador…"
        topo = max([w["bottom"] for w in words if norm(w["text"]) in ("alegorias", "fantasias", "tecnica")] + [0])
    rodape = page.height - 40
    # só conta frase que começa antes da coluna "O que representa" (texto corrido daquela coluna não encerra)
    nomes = estado.get("nomes_col") or []
    ir = next((i for i, n in enumerate(nomes) if "representa" in n), None)
    lim_x = (cols[ir][0] - 3) if ir is not None and cols[ir] else page.width * 0.4
    for w in words:
        primeira = not any(abs(x["top"] - w["top"]) < 2 and x["x0"] < w["x0"] - 1 for x in words)
        if w["top"] > topo - 60 and primeira and w["x0"] < lim_x:
            frase = norm(" ".join(x["text"] for x in sorted(words, key=lambda x: x["x0"]) if abs(x["top"] - w["top"]) < 2 and x["x0"] >= w["x0"]))
            if frase.startswith(FIM_TABELA) or re.search(r"chefes? de equipe", frase):
                rodape = min(rodape, w["top"] - 2); estado["fim"] = True
    corpo = [w for w in words if topo < w["top"] < rodape]
    def col_de(w):
        xc = (w["x0"] + w["x1"]) / 2
        for i, c in enumerate(cols):
            if c and c[0] - 2 <= xc <= c[1] + 2: return i
        return None
    porcol = {}
    for w in corpo:
        i = col_de(w)
        if i is not None: porcol.setdefault(i, []).append(w)
    marcos = sorted([w for w in porcol.get(0, []) if re.fullmatch(r"\*|\d{1,2}[A-Za-z]?|[A-Z]?\d{1,2}", w["text"])], key=lambda w: w["top"])
    # cortes verticais: cada item vai do seu número até o próximo
    cortes = [w["top"] - 2 for w in marcos] + [rodape]
    if not marcos or cortes[0] > topo + 30:
        # trecho antes do primeiro número continua o item da página anterior
        ini = topo; fim = cortes[0] if marcos else rodape
        item = estado.get("aberto")
        if item:
            for i, ws in porcol.items():
                if i == 0: continue
                seg = [w for w in ws if ini <= w["top"] < fim]
                if seg: item["cols"].setdefault(i, []).extend(junta(seg))
    for k, m in enumerate(marcos):
        ini, fim = cortes[k], cortes[k + 1]
        item = {"num": m["text"], "pagina": page.page_number, "cols": {}}
        for i, ws in porcol.items():
            if i == 0: continue
            seg = [w for w in ws if ini <= w["top"] < fim]
            if seg: item["cols"][i] = junta(seg)
        estado["itens"].append(item); estado["aberto"] = item

def cards_de(estado, tipo):
    nomes = estado.get("nomes_col") or []
    def idx(chave):
        return next((i for i, n in enumerate(nomes) if chave in n), None)
    i_nome, i_rep = idx("nome da"), idx("representa")
    i_ala, i_resp, i_ano = idx("nome da ala"), idx("respons"), idx("ano")
    if i_ala == i_nome: i_nome = next((i for i, n in enumerate(nomes) if "nome da" in n and "ala" not in n), i_nome)
    out = []
    for it in estado["itens"]:
        c = it["cols"]
        titulo = re.sub(r"\s+", " ", " ".join(c.get(i_nome, []))).strip()
        titulo = AVISO.sub("", titulo).strip(" *")
        texto = [p for p in paragrafos(c.get(i_rep, [])) if not re.fullmatch(r"\d{1,3}", p)]
        texto = [AVISO.sub("", p).strip() for p in texto]; texto = [p for p in texto if p]
        if not titulo and not texto: continue
        num = it["num"]
        # "(Continuação)": mesmo item, página seguinte
        if CONT.search(titulo) and out and out[-1]["_num"] == num:
            out[-1]["texto"] += texto; continue
        titulo = CONT.sub("", titulo)
        if tipo == "alegorias":
            t = "Tripé" if num == "*" or "tripe" in norm(titulo)[:6] else f"Alegoria {num.zfill(2)}"
            card = {"titulo": titulo, "tipo": t, "meta": [], "texto": texto, "imagens": [], "pagina": it["pagina"], "_num": num}
        else:
            ala = re.sub(r"\s+", " ", " ".join(c.get(i_ala, []))).strip(" *") if i_ala is not None else ""
            meta = []
            if i_resp is not None and c.get(i_resp): meta.append("Responsável: " + re.sub(r"\s+", " ", " ".join(c[i_resp])))
            if i_ano is not None and c.get(i_ano): meta.append("Criada em " + " ".join(c[i_ano]))
            rot = f"Ala {num.zfill(2)}" if num[:1].isdigit() else ""
            card = {"titulo": titulo, "tipo": " – ".join(x for x in (rot, ala) if x) or "Ala", "meta": meta,
                    "texto": texto, "imagens": [], "pagina": it["pagina"], "_num": num}
        out.append(card)
    for cd in out: cd.pop("_num")
    return out

def samba_de(lines):
    rot = {"autor(es) do samba-enredo", "autor(es)", "do", "samba-", "enredo", "autor(es) do samba enredo"}
    autores, letra, notas, meta = [], [], [], []
    try: ip = next(i for i, l in enumerate(lines) if norm(l).startswith("presidente da ala"))
    except StopIteration: ip = 0
    for l in lines[:ip]:
        if norm(l) in rot: continue
        autores.append(re.sub(r"^(Autor\(es\)( do)?( Samba-?)?( Enredo)?|Samba-)\s*", "", l))
    if ip and ip + 1 < len(lines): meta.append("Presidente da Ala dos Compositores: " + lines[ip + 1])
    try: io = next(i for i, l in enumerate(lines) if norm(l).startswith("outras informacoes"))
    except StopIteration: io = None
    if io is not None:
        resto = [l for l in lines[io + 1:] if norm(l) not in rot and not re.fullmatch(r"\d+\.\s*letra.*", norm(l)) and norm(l) != "letra oficial do samba-enredo"]
        for i, l in enumerate(resto):
            if len(l) > 85: notas = resto[i:]; break
            letra.append(l)
    aut = re.sub(r"\s+", " ", " ".join(autores)).strip()
    aut = re.sub(r"^(Enredo\s*)?[:\-–]?\s*", "", aut)
    return {"ficha": ([f"Autores: {aut}"] if aut else []) + meta, "autores": aut, "interprete": "", "letra": letra,
            "notas": paragrafos(notas), "justificativa": []}

def interprete_de(harmonia):
    """intérprete oficial: na seção "Puxador(es) do Samba-Enredo" (linha "Intérprete oficial – Fulano" ou a primeira
    linha da seção); fora dela, só uma linha curta "Intérprete: Fulano". O texto corrido que cita intérpretes não serve."""
    i = next((k for k, l in enumerate(harmonia) if norm(l).startswith("puxador")), None)
    if i is not None:
        bloco = []
        for l in harmonia[i + 1:i + 8]:
            if re.match(r"(instrumentista|outras informa|diretor)", norm(l)): break
            bloco.append(l)
        for l in bloco:
            m = re.match(r"^\s*int[ée]rpretes?(\s+oficia(l|is)|\s+principal)?\s*[–\-:]\s*(.+)$", l, re.I)
            if m and len(m.group(3)) < 80: return re.sub(r"\s*\((int[ée]rprete|cantor|puxador)[^)]*\)", "", m.group(3), flags=re.I).strip(" .;")
        if bloco and len(bloco[0]) < 80 and bloco[0][:1].isupper() and not re.search(r"[–:]", bloco[0]): return bloco[0].strip(" .;,")
    for l in harmonia:
        m = re.match(r"^\s*int[ée]rpretes?(\s+oficia(l|is))?\s*[–:]\s*(.+)$", l, re.I)
        if m and len(m.group(3)) < 60 and m.group(3)[:1].isupper(): return m.group(3).strip(" .;")
    return ""

def imagens_da_pagina(pdf, pnum, destino, rel, minimo=120):
    """Salva a maior imagem de uma página (capa do enredo) em JPG/PNG."""
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["pdfimages", "-all", "-f", str(pnum), "-l", str(pnum), pdf, os.path.join(d, "i")], check=False)
        fs = [os.path.join(d, f) for f in os.listdir(d)]
        fs = [f for f in fs if os.path.splitext(f)[1] in (".jpg", ".png", ".jpx", ".jp2")]
        if not fs: return None
        f = max(fs, key=os.path.getsize)
        if os.path.getsize(f) < minimo * 100: return None
        ext = os.path.splitext(f)[1]
        if ext in (".jpx", ".jp2"):
            out = destino + ".jpg"; subprocess.run(["convert", f, out], check=False)
        else:
            out = destino + ext; shutil.copy(f, out)
        return rel + os.path.basename(out) if os.path.exists(out) else None

def main():
    out_data = os.path.join(SITE, "data", ANO); os.makedirs(out_data, exist_ok=True)
    out_img = os.path.join(SITE, "img", ANO)
    if os.path.isdir(out_img): shutil.rmtree(out_img)
    index = {"ano": int(ANO), "fonte": "LIESA – Livro Abre-Alas " + ANO, "noites": []}
    for nt in LIVROS:
        pdf_path = os.path.join(PDFDIR, f"{ANO}-{nt['id']}.pdf")
        if not os.path.exists(pdf_path) or os.path.getsize(pdf_path) == 0:
            print("  sem PDF:", pdf_path); continue
        txt = subprocess.run(["pdftotext", pdf_path, "-"], capture_output=True, text=True).stdout
        pages = txt.split("\f")
        starts = []
        for i, p in enumerate(pages):
            ls = [l.strip() for l in p.split("\n") if l.strip()]
            if ls and ls[0].startswith("G.R.E.S") and any(norm(l) == "presidente" for l in ls[1:10]):
                starts.append(i)
        bounds = list(zip(starts, starts[1:] + [len(pages)]))
        entry = {"id": nt["id"], "nome": nt["nome"], "pdf": nt["pdf"], "escolas": []}
        with pdfplumber.open(pdf_path) as pdf:
            for pos, (s, e) in enumerate(bounds):
                esc = escola(pages, s, e, pdf, pdf_path, out_img)
                esc.update({"noite": nt["id"], "noiteNome": nt["nome"], "ordem": pos + 1, "pdf": nt["pdf"]})
                json.dump(esc, open(os.path.join(out_data, esc["slug"] + ".json"), "w"), ensure_ascii=False, indent=1)
                entry["escolas"].append({k: esc[k] for k in ("slug", "nome", "enredo", "carnavalesco", "cores", "capa", "ordem")}
                                        | {"nAlas": len(esc["fantasias"]), "nAlegorias": len(esc["alegorias"])})
                print(f"{nt['id']} {pos+1} {esc['nome']}: hist={len(esc['historico'])}p just={len(esc['justificativa'])}p "
                      f"aleg={len(esc['alegorias'])} fant={len(esc['fantasias'])} letra={len(esc['samba']['letra'])}l "
                      f"interp={esc['samba']['interprete'][:30]!r} capa={'s' if esc['capa'] else 'n'}", flush=True)
        index["noites"].append(entry)
    json.dump(index, open(os.path.join(out_data, "index.json"), "w"), ensure_ascii=False, indent=1)

def escola(pages, s, e, pdf, pdf_path, out_img):
    first = linhas(pages[s])
    pi_ = next((i for i, l in enumerate(first) if norm(l) == "presidente"), None)
    if pi_ is not None and (pi_ + 1 >= len(first) or first[pi_ + 1].isdigit()):
        # rótulo depois do nome (ex.: Mangueira 2024): "... MANGUEIRA / GUANAYRA FIRMINO / PRESIDENTE"
        presidente = first[pi_ - 1]; nome_livro = re.sub(r"\s+", " ", " ".join(first[1:pi_ - 1]))
    else:
        presidente = first[pi_ + 1] if pi_ is not None else ""
        nome_livro = re.sub(r"\s+", " ", " ".join(first[1:pi_]))
    nl = re.sub(r"\s+", " ", norm(nome_livro)); compacto = nl.replace(" ", "")
    key = next((k for k in ESCOLAS if k in nl or k.replace(" ", "") in compacto), None)
    if key: nome, slug, cores = ESCOLAS[key]
    else:
        nome, slug, cores = nome_livro.title(), re.sub(r"[^a-z0-9]+", "-", nl).strip("-"), None
        print("  escola fora da lista:", nome_livro)
    ROT = re.compile(r"^(carnavalesc|departamento de carnaval|comissao de carnaval|comissao de criacao)")
    ep = next((p for p in range(s + 1, min(s + 5, e)) if any(ROT.match(norm(l)) for l in linhas(pages[p]))), s + 2)
    enr = [l for l in linhas(pages[ep]) if not re.fullmatch(r"\d{1,3}", l)]
    ci = next((i for i, l in enumerate(enr) if ROT.match(norm(l))), len(enr))
    if ci == len(enr) - 1 and ci >= 2 and norm(enr[ci]).startswith("carnavalesc"):
        # rótulo depois dos nomes: "“ENREDO” / NOMES / Carnavalescos"
        carnavalesco = enr[ci - 1]; enredo_l = enr[:ci - 1]
    else:
        carnavalesco = re.sub(r"\s+", " ", " ".join(enr[ci + 1:])); enredo_l = enr[:ci]
    enredo = re.sub(r"\s+", " ", " ".join(enredo_l)).strip(' "“”')
    enredo = re.sub(r"^nome do enredo:?\s*", "", enredo, flags=re.I)
    if carnavalesco.isupper(): carnavalesco = titulo_nome(carnavalesco)
    if presidente.isupper(): presidente = titulo_nome(presidente)
    os.makedirs(os.path.join(out_img, slug), exist_ok=True)
    rel = f"img/{ANO}/{slug}/"
    capa = imagens_da_pagina(pdf_path, ep + 1, os.path.join(out_img, slug, "capa"), rel) or \
           imagens_da_pagina(pdf_path, s + 1, os.path.join(out_img, slug, "capa"), rel)

    sec = {k: [] for k in ("historico", "justificativa", "roteiro", "pesquisa", "samba", "bateria", "harmonia",
                           "evolucao", "conjunto", "comissao", "casais", "complementares")}
    paginas = {}
    est = {"alegorias": {"itens": []}, "fantasias": {"itens": []}}
    cur = None
    for pi in range(ep + 1, e):
        ls = linhas(pages[pi])
        if not ls: continue
        a = norm(ls[0])
        corpo = ls
        if a == "ficha tecnica" and len(ls) > 1:
            cur = FICHAS.get(norm(ls[1]), cur); corpo = ls[2:]
        elif a.startswith("historico do enredo"): cur = "historico"; corpo = ls[1:]
        elif a.startswith("justificativa"): cur = "justificativa"; corpo = ls[1:]
        elif a.startswith("roteiro do desfile"): cur = "roteiro"; corpo = ls[1:]
        elif a.startswith("sinopse") and cur in (None, "historico"): cur = "historico"; corpo = ls[1:]
        if cur is None: continue
        paginas.setdefault(cur, pi + 1)
        if cur in ("alegorias", "fantasias"):
            tabela(pdf.pages[pi], cur, est[cur])
        else:
            sec[cur] += corpo
    alegorias = cards_de(est["alegorias"], "alegorias")
    fantasias = cards_de(est["fantasias"], "fantasias")
    samba = samba_de(sec["samba"])
    samba["interprete"] = interprete_de(sec["harmonia"])
    paginas["sinopse"] = paginas.get("historico")
    return {
        "nome": nome, "slug": slug, "nomeLivro": nome_livro, "presidente": presidente, "cores": cores,
        "enredo": enredo, "carnavalesco": carnavalesco, "capa": capa, "logo": None,
        "paginaInicial": s + 1, "paginaFinal": e, "paginas": {k: v for k, v in paginas.items() if v},
        "historico": paragrafos(sec["historico"]), "sinopse": [],
        "justificativa": paragrafos(sec["justificativa"]), "pesquisa": sec["pesquisa"],
        "roteiro": [], "roteiroTexto": sec["roteiro"],
        "alegorias": alegorias, "fantasias": fantasias, "casais": [],
        "samba": samba,
        "ficha": {"bateria": sec["bateria"], "harmonia": sec["harmonia"], "evolucao": sec["evolucao"],
                  "conjunto": sec["conjunto"], "comissao": sec["comissao"], "casais": sec["casais"],
                  "complementares": sec["complementares"], "profissionais": []},
        "links": {}, "modelo": "ficha",
    }

MINUSC = {"de", "da", "do", "das", "dos", "e"}
def titulo_nome(s):
    return " ".join(w.lower() if w.lower() in MINUSC and i else w.capitalize() for i, w in enumerate(s.lower().split()))

main()
