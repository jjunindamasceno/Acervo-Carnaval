#!/usr/bin/env python3
"""Extrai o conteúdo do Livro Abre-Alas (LIESA) para JSON + imagens.

Uso: python3 extract.py <dir_com_pdfs_txt_imgs> <dir_site> <ano>
Espera em <dir>: {noite}.raw.txt (pdftotext sem -layout), imgs/{noite}/i-PPP-NNN.ext
e imgs/{noite}.list (pdfimages -list).
As noites e os endereços dos PDFs de cada ano estão em tools/livros.json.
"""
import json, os, re, shutil, sys, unicodedata

SRC, SITE, ANO = sys.argv[1], sys.argv[2], sys.argv[3]
LIVROS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "livros.json")))
NOITES = [(n["id"], n["nome"]) for n in LIVROS[ANO]]
PDFS = {n["id"]: n["pdf"] for n in LIVROS[ANO]}

ESCOLAS = {  # chave: trecho do nome no livro -> (nome, slug, cores)
    "niter": ("Acadêmicos de Niterói", "academicos-de-niteroi", None),
    "imperatriz": ("Imperatriz Leopoldinense", "imperatriz-leopoldinense", ["#0b7a3b", "#d4af37"]),
    "portela": ("Portela", "portela", ["#1f5fbf", "#ffffff"]),
    "mangueira": ("Estação Primeira de Mangueira", "mangueira", ["#0f8a4b", "#e85a9b"]),
    "mocidade": ("Mocidade Independente de Padre Miguel", "mocidade", ["#0b7a3b", "#ffffff"]),
    "beija": ("Beija-Flor de Nilópolis", "beija-flor", ["#1f4fa8", "#ffffff"]),
    "viradouro": ("Unidos do Viradouro", "viradouro", ["#c8102e", "#ffffff"]),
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
    "imperio da tijuca": ("Império da Tijuca", "imperio-da-tijuca", ["#0b7a3b", "#ffffff"]),
    "padre miguel": ("Mocidade Independente de Padre Miguel", "mocidade", ["#0b7a3b", "#ffffff"]),
}
# ordem importa: "imperio da tijuca" antes de "tijuca"; "padre miguel" cobre o nome partido em 2024
ESCOLAS = dict(sorted(ESCOLAS.items(), key=lambda kv: -len(kv[0])))

META = re.compile(r"^(respons(a|á)vel|responsavel|resposavel|mestre de bateria|cria(cao|ção)|confec|nome d(a|o)|carnavalesc|equipe de cria|aderecista|projetista|figurin|escultor)")

def norm(s):
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()

def clean_lines(page):
    ls = [l.strip() for l in page.split("\n")]
    ls = [l for l in ls if l]
    # livros até 2024 repetem no topo "ABRE-ALAS  G.R.E.S. <ESCOLA>"
    if ls and norm(ls[0]).startswith("abre-alas"):
        ls.pop(0)
    while ls and re.fullmatch(r"\d{1,3}", ls[-1]):
        ls.pop()
    return ls

def classify(ls):
    """Devolve a seção que a página abre, ou None se é continuação."""
    if not ls:
        return None
    a = ls[0]; b = ls[1] if len(ls) > 1 else ""
    na, nb = norm(a), norm(b)
    if na.startswith("ficha tecnica samba"):
        return "samba"
    if na == "ficha tecnica":
        for k, v in [("fantasias", "fantasias"), ("bateria", "bateria"), ("harmonia", "harmonia"),
                     ("evolucao", "evolucao"), ("comissao de frente", "comissao"), ("mestre-sala", "casais")]:
            if nb.startswith(k):
                return v
    if na.startswith("historico do enredo"):
        if nb.startswith("sinopse"): return "sinopse"
        if nb.startswith("justificativa"): return "justificativa"
        return "historico"
    if na.startswith("sinopse"): return "sinopse"
    if na.startswith("justificativa do samba"): return "justSamba"
    if na.startswith("justificativa"): return "justificativa"
    if na in ("pesquisa", "bibliografia") or na.startswith("pesquisa"): return "pesquisa"
    if na.startswith("roteiro do desfile"): return "roteiro"
    if na.startswith("profissionais"): return "profissionais"
    return None

HEADER_STRIP = re.compile(r"^(ficha tecnica|fantasias|historico do enredo|sinopse( do enredo)?|justificativa( do enredo| do samba)?|pesquisa|roteiro do desfile|bateria|harmonia|evolucao|comissao de frente|mestre-sala e porta-bandeira)$")

def strip_headers(ls):
    out = list(ls)
    while out and HEADER_STRIP.match(norm(out[0])):
        out.pop(0)
    return out

def paragraphs(lines):
    """Reagrupa linhas quebradas pelo PDF em parágrafos."""
    if not lines: return []
    width = sorted(len(l) for l in lines)[int(len(lines) * 0.9)] if len(lines) > 3 else 100
    paras, cur = [], ""
    for l in lines:
        if not cur:
            cur = l
        elif cur.endswith("-") and not cur.endswith(" -"):
            cur = cur[:-1] + l
        else:
            cur += " " + l
        short = len(l) < 0.78 * width
        if short and re.search(r"[.!?:”\"»)…]$", l):
            paras.append(cur); cur = ""
        elif len(l) < 0.45 * width:  # título / linha curta isolada
            paras.append(cur); cur = ""
    if cur: paras.append(cur)
    return paras

# ---- imagens ----
def load_images(noite):
    objs = {}
    for l in open(os.path.join(SRC, "imgs", noite + ".list")).read().splitlines()[2:]:
        f = l.split()
        if len(f) < 12 or f[2] not in ("image",): continue
        objs.setdefault(int(f[0]), []).append((int(f[1]), int(f[3]), int(f[4]), int(f[10])))
    files = {}
    d = os.path.join(SRC, "imgs", noite)
    for fn in os.listdir(d):
        m = re.match(r"i-(\d+)-(\d+)\.(\w+)$", fn)
        if m: files[int(m.group(2))] = os.path.join(d, fn)
    return objs, files

def main():
    index = {"ano": int(ANO), "fonte": "LIESA – Livro Abre-Alas " + ANO, "noites": []}
    out_data = os.path.join(SITE, "data", ANO); os.makedirs(out_data, exist_ok=True)
    out_img = os.path.join(SITE, "img", ANO)
    if os.path.isdir(out_img): shutil.rmtree(out_img)
    for ordem_noite, (noite, nome_noite) in enumerate(NOITES):
        pages = open(os.path.join(SRC, noite + ".raw.txt")).read().split("\f")
        objs, files = load_images(noite)
        starts = [i for i, p in enumerate(pages) if is_start(p)]
        bounds = list(zip(starts, starts[1:] + [len(pages)]))
        noite_entry = {"id": noite, "nome": nome_noite, "pdf": PDFS[noite], "escolas": []}
        for pos, (s, e) in enumerate(bounds):
            esc = parse_school(pages, s, e, objs, files, noite, out_img)
            esc["noite"] = noite; esc["noiteNome"] = nome_noite; esc["ordem"] = pos + 1
            esc["pdf"] = PDFS[noite]
            json.dump(esc, open(os.path.join(out_data, esc["slug"] + ".json"), "w"), ensure_ascii=False, indent=1)
            noite_entry["escolas"].append({k: esc[k] for k in ("slug", "nome", "enredo", "carnavalesco", "cores", "capa", "ordem")}
                                          | {"nAlas": len(esc["fantasias"]), "nAlegorias": len(esc["alegorias"])})
            print(f"{noite} {pos+1} {esc['nome']}: sinopse={len(esc['sinopse'])}p just={len(esc['justificativa'])}p "
                  f"alegorias={len(esc['alegorias'])} fantasias={len(esc['fantasias'])} casais={len(esc['casais'])} "
                  f"letra={len(esc['samba']['letra'])}l roteiro={len(esc['roteiro'])}img")
        index["noites"].append(noite_entry)
    json.dump(index, open(os.path.join(out_data, "index.json"), "w"), ensure_ascii=False, indent=1)

def is_start(p):
    ls = [l.strip() for l in p.split("\n") if l.strip()]
    return bool(ls) and ls[0].startswith("G.R.E.S") and any(norm(l) == "presidente" for l in ls[1:10])

def parse_school(pages, s, e, objs, files, noite, out_img):
    first = clean_lines(pages[s])
    pi_ = next((i for i, l in enumerate(first) if norm(l) == "presidente"), None)
    nome_livro = " ".join(first[1:pi_]) if pi_ else first[1]
    presidente = first[pi_ + 1] if pi_ and pi_ + 1 < len(first) and not first[pi_ + 1].isdigit() else ""
    nl = re.sub(r"\s+", " ", norm(nome_livro)); nl_compacto = nl.replace(" ", "")
    key = next((k for k in ESCOLAS if k in nl or k.replace(" ", "") in nl_compacto), None)
    if key:
        nome, slug, cores = ESCOLAS[key]
    else:
        nome = nome_livro.title(); slug = re.sub(r"[^a-z0-9]+", "-", nl).strip("-"); cores = None
        print("  escola fora da lista:", nome_livro)
    ep = next((p for p in range(s + 1, min(s + 5, e)) if any(norm(l).startswith("carnavalesc") for l in clean_lines(pages[p]))), s + 2)
    enr = clean_lines(pages[ep])
    ci = next((i for i, l in enumerate(enr) if norm(l).startswith("carnavalesc")), len(enr))
    enredo = re.sub(r"\s+", " ", " ".join(enr[:ci])).strip(' "“”')
    carnavalesco = " ".join(enr[ci + 1:])
    img_dir = os.path.join(out_img, slug); os.makedirs(img_dir, exist_ok=True)
    seen = set()

    def page_imgs(pi, minside=40):
        res = []
        for num, w, h, oid in objs.get(pi + 1, []):
            if oid in seen or num not in files or min(w, h) < minside: continue
            seen.add(oid)
            src = files[num]; ext = os.path.splitext(src)[1]
            dst = f"p{pi+1:03d}-{num}{ext}"
            shutil.copy(src, os.path.join(img_dir, dst))
            res.append({"src": f"img/{ANO}/{slug}/{dst}", "w": w, "h": h})
        return res

    capa = page_imgs(s); logo = page_imgs(ep)
    sec = {k: [] for k in ("historico", "sinopse", "justificativa", "pesquisa", "justSamba", "bateria",
                           "harmonia", "evolucao", "comissao", "profissionais")}
    sec_pages = {}
    alegorias, fantasias, casais, roteiro = [], [], [], []
    samba_lines = []
    cur = None; card = None
    for pi in range(ep + 1, e):
        ls = clean_lines(pages[pi])
        c = classify(ls)
        if c: cur = c; card = None
        sec_pages.setdefault(cur, pi + 1)
        body = strip_headers(ls) if c else ls
        if cur is None: continue
        if cur in ("historico",):
            # sinopse embutida na mesma página
            for i, l in enumerate(body):
                if norm(l) in ("sinopse", "sinopse do enredo"):
                    sec["historico"] += body[:i]; body = body[i + 1:]; cur = "sinopse"
                    sec_pages.setdefault("sinopse", pi + 1); break
            sec[cur] += body
            continue
        if cur == "roteiro":
            if not body:
                roteiro += page_imgs(pi, 100); continue
            cur = "alegorias"; sec_pages.setdefault("alegorias", pi + 1)
        if cur in ("alegorias", "fantasias", "casais"):
            head = [norm(l) for l in body[:8]]
            r = next((i for i, l in enumerate(head) if i >= 1 and META.match(l) and len(body[i - 1]) < 90 and not body[i - 1][:1].islower() and not body[0][:1].islower()), None)
            if r is not None and r >= 1:
                meta = []
                rest = body[r:]
                while rest and META.match(norm(rest[0])) and len(rest[0]) < 160:
                    meta.append(rest.pop(0))
                card = {"titulo": " ".join(body[:r - 1]).strip(), "tipo": body[r - 1], "meta": meta,
                        "linhas": rest, "imagens": page_imgs(pi), "pagina": pi + 1}
                (fantasias if cur == "fantasias" else casais if cur == "casais" else alegorias).append(card)
            elif card is not None:
                card["linhas"] += body; card["imagens"] += page_imgs(pi)
            continue
        if cur == "samba":
            samba_lines += body; continue
        sec[cur] += body
    for lst in (alegorias, fantasias, casais):
        for cd in lst:
            cd["texto"] = paragraphs(cd.pop("linhas"))
    # samba
    meta, letra, notas = [], [], []
    if "LETRA" in [norm(l).upper() for l in samba_lines]:
        li = [norm(l).upper() for l in samba_lines].index("LETRA")
        mlines, lyr = samba_lines[:li], samba_lines[li + 1:]
    else:
        mlines, lyr = samba_lines, []
    for l in mlines:
        if ":" in l[:60] or not meta: meta.append(l)
        else: meta[-1] += " " + l
    for i, l in enumerate(lyr):
        if len(l) > 78:
            notas = lyr[i:]; break
        letra.append(l)
    autores = next((m.split(":", 1)[1].strip() for m in meta if norm(m).startswith("autor")), "")
    interp = next((m.split(":", 1)[1].strip() for m in meta if "interprete" in norm(m.split(":")[0])), "")
    # fotos/imagens soltas das seções de texto
    return {
        "nome": nome, "slug": slug, "nomeLivro": nome_livro, "presidente": presidente, "cores": cores,
        "enredo": enredo, "carnavalesco": carnavalesco,
        "capa": (capa[0]["src"] if capa else None), "logo": (logo[0]["src"] if logo else None),
        "paginaInicial": s + 1, "paginaFinal": e, "paginas": {k: v for k, v in sec_pages.items() if k},
        "historico": paragraphs(sec["historico"]), "sinopse": paragraphs(sec["sinopse"]),
        "justificativa": paragraphs(sec["justificativa"]), "pesquisa": sec["pesquisa"],
        "roteiro": roteiro, "alegorias": alegorias, "fantasias": fantasias, "casais": casais,
        "samba": {"ficha": meta, "autores": autores, "interprete": interp, "letra": letra,
                  "notas": paragraphs(notas), "justificativa": paragraphs(sec["justSamba"])},
        "ficha": {"bateria": sec["bateria"], "harmonia": sec["harmonia"], "evolucao": sec["evolucao"],
                  "comissao": paragraphs(sec["comissao"]) if False else sec["comissao"],
                  "profissionais": sec["profissionais"]},
        "links": {},
    }

main()
