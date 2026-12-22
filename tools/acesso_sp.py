"""Monta o Acesso 1 de SP (a segunda divisão: Grupo 2, Grupo 1, Grupo de Acesso, Acesso 1, conforme a época)
a partir do acervo da SASP (carnavalpaulistano.com.br), em data/sp-a1-AAAA, no mesmo modelo "web" do site.
uso: python3 tools/acesso_sp.py <cache_sasp> <site> <ano_ini> <ano_fim>   (cache de acesso_coleta.py sp)"""
import datetime, glob, html, json, os, re, sys, unicodedata

CACHE, SITE, A0, A1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_argv = sys.argv; sys.argv = ["sasp_monta", CACHE, SITE, "0000"]  # só as funções; o laço do módulo não acha o ano 0000
import sasp_monta as M
from acesso_coleta import secao_sp
sys.argv = _argv
BASE = "https://www.carnavalpaulistano.com.br/"
D = os.path.join(SITE, "data")
DIAS = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"]
MIN = {"de", "da", "do", "das", "dos", "e"}

def titulo(s):
    s = s.strip()
    if not s.isupper(): return s
    w = s.lower().split()
    return " ".join(x if (i and x in MIN) else x[:1].upper() + x[1:] for i, x in enumerate(w))
def slugify(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

# escolas conhecidas (nome, cores) de todos os anos de SP já no acervo
conh = {}
for f in sorted(glob.glob(f"{D}/sp-*/index.json")):
    for n in json.load(open(f))["noites"]:
        for e in n["escolas"]:
            if e["slug"] not in conh or e.get("cores"): conh[e["slug"]] = (e["nome"], e.get("cores") or [])
pornome = {M.norm(v[0]): k for k, v in conh.items()}
pornome.update({k: v for k, v in M.APELIDO.items()})
pornome.update({"independente": "independente-tricolor", "uniao independente da zona sul": "uniao-independente-da-zona-sul", "dom bosco": "dom-bosco-de-itaquera", "imperatriz da pauliceia": "imperatriz-da-pauliceia",
                "camisa 12": "camisa-12", "uirapuru da mooca": "uirapuru-da-mooca", "brinco da marquesa": "brinco-da-marquesa"})
escudos = {}
im = json.load(open(f"{D}/imagens.json"))
for k in sorted((k for k in im if k.startswith("sp-")), key=lambda k: k[-4:], reverse=True):
    for s, v in im[k].items():
        if isinstance(v, dict) and v.get("escudo") and s not in escudos: escudos[s] = v["escudo"]
for p in glob.glob(f"{SITE}/fotos/acervo/*/escudo.webp"):
    s = p.split("/")[-2]; escudos.setdefault(s, p[len(SITE) + 1:])

def qual_slug(nome):
    n = M.norm(nome)
    if n in pornome: return pornome[n]
    c = sorted({sl for nn, sl in pornome.items() if n and len(n) > 5 and (n in nn or nn in n)})
    return c[0] if len(c) == 1 else slugify(n)

def blocos(s):
    b = re.split(r"(?<!\d)(?=\d+º\s*Lugar|Descl\.)", s)[1:]
    return b or re.split(r"(?=\b\d{2}/\d{2}/\d{4}\b)", s)[1:]  # 2011: posição vem como imagem

def num(p):
    try: return float(p.replace(".", "").replace(",", "."))
    except ValueError: return None
def fmtp(v): return (f"{v:.2f}".rstrip("0").rstrip(".")).replace(".", ",")

anos = json.load(open(f"{D}/anos.json")); campeas = json.load(open(f"{D}/campeas.json"))
for ano in range(A0, A1 + 1):
    ap = os.path.join(CACHE, "ano", f"{ano}.html")
    if not os.path.exists(ap): continue
    t = html.unescape(open(ap, encoding="latin-1").read())
    s, gnome = secao_sp(t)
    if not s: print(ano, "sem segundo grupo"); continue
    grupo = titulo(gnome.replace("GRUPO", "Grupo").strip()) if gnome.isupper() else gnome
    grupo = re.sub(r"\bDe\b", "de", grupo.title())
    ent = []
    # posição "99º" na SASP quer dizer sem classificação; "10º" não pode ser partido ao meio
    for bloco in blocos(s):
        b = M.txt(bloco)
        g = lambda rx: (re.search(rx, b).group(1).strip() if re.search(rx, b) else "")
        nome = g(r"Ordem\s*:\s*\d+\s+(.+?)\s+Enredo:") or g(r"\d{2}/\d{2}/\d{4}\s+(.+?)\s+Enredo:")
        if not nome or re.search(r"escola (de samba )?não desfilou", b, re.I): continue
        idm = re.search(r"a_escola_carnaval_dados\.asp\?rg_carnaval=(\d+)", bloco)
        just = re.search(r'href="([^"]+justificativa[^"]*\.pdf)"', bloco, re.I)
        carn = g(r"Carnavalesco:\s*(.+?)\s+(?:[\d.,]+\s+pontos|pontua|\[)")
        ent.append({"pos": int(g(r"^(\d+)º") or 0) % 99, "descl": b.startswith("Descl"), "data": g(r"(\d{2}/\d{2}/\d{4})"), "ordem": int(g(r"Ordem\s*:\s*(\d+)") or 0),
                    "nome": nome, "enredo": re.sub(r"^n[ãa]o (dispon[íi]vel|consta).*", "", g(r"Enredo:\s*(.+?)\s+Carnavalesco:"), flags=re.I), "carnavalesco": "" if re.search(r"não dispon|não consta", carn, re.I) else carn,
                    "pontos": g(r"([\d.,]+)\s+pontos"), "id": idm.group(1) if idm else None, "just": just.group(1) if just else None})
    if not ent: print(ano, grupo, "sem escolas"); continue
    if ano == 2011 and not any(x["pos"] for x in ent) and all(x["pontos"] for x in ent):  # a posição vem como imagem; a lista já está na ordem da classificação
        for i, x in enumerate(ent, 1): x["pos"] = i
    previa = all(not x["pos"] for x in ent) and not any(x["pontos"] for x in ent)
    key = f"sp-a1-{ano}"; dd = os.path.join(D, key); os.makedirs(dd, exist_ok=True)
    pag = f"{BASE}a_carnaval.asp?rg_carnaval={ano}"
    mapa = re.search(r'href="([^"]+)"[^>]*>\s*Veja o mapa geral de notas', s)
    # noites por data; dentro da noite, pela ordem de desfile
    noites, vistos = {}, set()
    for x in ent:
        x["slug"] = qual_slug(x["nome"])
        if x["slug"] in vistos: x["slug"] += "-2"
        vistos.add(x["slug"])
        noites.setdefault(x["data"] or "", []).append(x)
    idx = {"ano": ano, "cidade": "sp", "competicao": "a1", "fonte": "SASP – Acervo Virtual do Carnaval SP", "grupo": grupo,
           "nota": f"Segunda divisão do carnaval paulistano; em {ano} o grupo se chamava {grupo}." +
                   (" Carnaval ainda não aconteceu: ordem, enredos e sambas vêm da SASP; o resultado entra depois dos desfiles." if previa else ""),
           "noites": []}
    if previa: idx["previa"] = True
    classif = {}
    J = {"_fonte": f"SASP – Acervo Virtual do Carnaval SP, justificativas de {ano} ({grupo})", "pagina": pag, "porEscola": {}}
    imk = im.setdefault(key, {})
    nl = ns = 0
    for dt in sorted(noites, key=lambda d: (d[6:] + d[3:5] + d[:2]) if d else "9"):
        if dt:
            d_, m_, y_ = map(int, dt.split("/")); nid = f"{y_}-{m_:02d}-{d_:02d}"; nnome = f"{DIAS[datetime.date(y_, m_, d_).weekday()]}, {dt}"
        else: nid, nnome = "desfile", "Desfile"
        ne = {"id": nid, "nome": nnome, "pdf": None, "pagina": pag, "escolas": []}
        for i, x in enumerate(sorted(noites[dt], key=lambda x: x["ordem"] or 99), 1):
            nome, cores = conh.get(x["slug"], (titulo(x["nome"]), []))
            cores = cores or ["#8a8a8a", "#d9d9d9"]  # sem fonte: cinza neutro
            url = f"{BASE}a_escola_carnaval_dados.asp?rg_carnaval={x['id']}" if x["id"] else pag
            det = M.detalhes(x["id"]) if x["id"] else None
            e = {"nome": nome, "slug": x["slug"], "nomeLivro": nome, "presidente": "", "cores": cores, "enredo": x["enredo"],
                 "carnavalesco": x["carnavalesco"], "capa": None, "logo": None, "paginaInicial": None, "paginaFinal": None, "paginas": {},
                 "historico": [], "sinopse": [], "justificativa": [], "pesquisa": [], "roteiro": [], "roteiroTexto": [], "alegorias": [],
                 "fantasias": [], "casais": [], "samba": {"ficha": [], "autores": "", "interprete": "", "letra": [], "notas": [], "justificativa": []},
                 "ficha": {}, "links": {}, "modelo": "web", "pdf": None,
                 "web": {"escola": url, "rotulo": "Página na SASP", "fonte": f"SASP – Acervo Virtual do Carnaval SP, {ano} ({grupo}) – {nome}",
                         "fonteLetra": f"da página da escola no acervo da SASP ({ano})",
                         "nota": "Dados do acervo da SASP – Sociedade Amantes do Samba Paulista."},
                 "noite": nid, "noiteNome": nnome, "ordem": x["ordem"] or i}
            if previa: e["web"].update({"previa": True, "breve": ["jurados"]})
            if det:
                F = {k: v for k, v in det["ficha"] if v and not re.search(r"não consta|não dispon|^,$", v, re.I)}
                pular = ("data", "ordem de entrada", "enredo", "grupo", "classificação", "pontuação total")
                prof = [f"{k}: {M.fmt_nome(v)}" for k, v in F.items() if k.lower() not in pular]
                if prof: e["ficha"] = {"profissionais": prof}
                if F.get("Presidente"): e["presidente"] = M.fmt_nome(F["Presidente"])
                if det["letra"]:
                    inter = M.fmt_nome(F.get("Intérprete", ""))
                    e["samba"] = {"ficha": [z for z in [f"Compositores: {M.fmt_nome(det['compositores'])}" if det["compositores"] else "", f"Intérprete: {inter}" if inter else ""] if z],
                                  "autores": M.fmt_nome(det["compositores"]), "interprete": inter, "letra": det["letra"], "notas": [], "justificativa": []}; nl += 1
                if det["sinopse"]:
                    sin = [p for i, p in enumerate(det["sinopse"]) if not (i < 3 and re.fullmatch(r"O Gr[êe]mio Recreativo|Carnavalescos?|Sinopse( do enredo)?|Autor(es|a|as)?: *N[ãa]o Informado", p.strip(), re.I))]
                    autor = next((p for p in sin[:2] if re.match(r"(Autor(es|a|as)?|Carnavalescos?):", p) and len(p) < 160), None)  # crédito vai para a ficha
                    if autor and len(sin) > 1:
                        sin.remove(autor); e["ficha"].setdefault("profissionais", []).append("Autoria da sinopse: " + autor.split(":", 1)[1].strip())
                    e["sinopse"] = sin; ns += bool(sin)
                if det["mp3"]: e["links"]["audioSasp"] = det["mp3"][0] if det["mp3"][0].startswith("http") else BASE + det["mp3"][0].lstrip("/")
            if not e["sinopse"]: e["web"]["semSinopse"] = "A SASP não traz a sinopse deste enredo."
            if x["pos"] and not previa:
                c = {"pos": x["pos"]}
                v = num(x["pontos"]) if x["pontos"] else None
                if v is not None: c["pontos"] = fmtp(v)
                classif[x["slug"]] = c
                e["ficha"].setdefault("profissionais", []).append(f"Resultado: {x['pos']}º lugar" + (f", {c['pontos']} pontos" if "pontos" in c else ""))
            elif x["descl"] and not previa:
                classif[x["slug"]] = {"pos": 99, "obs": "desclassificada"}
            if x["just"]: J["porEscola"][x["slug"]] = x["just"] if x["just"].startswith("http") else BASE + x["just"].lstrip("/")
            esc_ = escudos.get(x["slug"])
            if esc_: imk.setdefault(x["slug"], {})["escudo"] = esc_
            json.dump(e, open(os.path.join(dd, f"{x['slug']}.json"), "w"), ensure_ascii=False, indent=1)
            ne["escolas"].append({"slug": x["slug"], "nome": nome, "enredo": e["enredo"], "carnavalesco": e["carnavalesco"], "cores": cores, "capa": None, "ordem": e["ordem"]})
        idx["noites"].append(ne)
    json.dump(idx, open(os.path.join(dd, "index.json"), "w"), ensure_ascii=False, indent=1)
    if classif:
        classif["_fonte"] = f"Classificação: SASP – Acervo Virtual do Carnaval SP, {ano} ({grupo})."
        json.dump(classif, open(os.path.join(dd, "classificacao.json"), "w"), ensure_ascii=False, indent=1)
        camp = [s_ for s_, c in classif.items() if not s_.startswith("_") and c["pos"] == 1]
        if camp: campeas[key] = camp[0] if len(camp) == 1 else camp
    if J["porEscola"]: json.dump(J, open(os.path.join(dd, "jurados.json"), "w"), ensure_ascii=False, indent=1)
    if key not in anos: anos.append(key)
    print(key, grupo, len(ent), "escolas,", nl, "letras,", ns, "sinopses,", len(J["porEscola"]), "justif.", "(prévia)" if previa else "", flush=True)

anos = sorted([a for a in anos if not a.startswith("sp-")], key=lambda a: (a.startswith("ouro-"), a)) + sorted(a for a in anos if a.startswith("sp-"))
json.dump(anos, open(f"{D}/anos.json", "w"), ensure_ascii=False)
json.dump(dict(sorted(campeas.items())), open(f"{D}/campeas.json", "w"), ensure_ascii=False, indent=1)
json.dump(im, open(f"{D}/imagens.json", "w"), ensure_ascii=False, indent=1)
