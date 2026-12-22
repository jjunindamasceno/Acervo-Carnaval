"""Monta os anos antigos do RJ a partir do cache do Galeria do Samba (galeria_coleta.py).
uso: python3 tools/galeria_monta.py <cache_dir> <site_dir> <ano_ini> <ano_fim>
Gera data/<ano>/index.json, data/<ano>/<escola>.json (modelo "web"), classificacao.json,
e atualiza anos.json, campeas.json e imagens.json. Baixa logos de enredo e escudos (1 req/s)."""
import datetime, json, os, re, subprocess, sys, time, unicodedata, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
import galeria_parse as G

CACHE, SITE, A0, A1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
# PREFIXO=ouro- monta a segunda divisão (Série Ouro e antecessoras) em data/ouro-AAAA
PREFIXO = os.environ.get("PREFIXO", "")
def tabela(ano): return 0 if not PREFIXO else (2 if ano == 1984 else 1)  # 1984: a 2ª tabela é o Supercampeonato
B = "https://www.galeriadosamba.com.br/"
SLUG = {"beija-flor-de-nilopolis": "beija-flor", "academicos-do-salgueiro": "salgueiro", "estacao-primeira-de-mangueira": "mangueira",
        "mocidade-independente-de-padre-miguel": "mocidade", "unidos-do-viradouro": "viradouro", "unidos-de-vila-isabel": "vila-isabel",
        "academicos-do-grande-rio": "grande-rio", "unidos-do-porto-da-pedra": "porto-da-pedra", "uniao-da-ilha-do-governador": "uniao-da-ilha"}
COR = {"azul": "#1f4fa8", "branco": "#ffffff", "branca": "#ffffff", "vermelho": "#c8102e", "vermelha": "#c8102e", "verde": "#0b7a3b",
       "rosa": "#e85a9b", "amarelo": "#f2c200", "amarela": "#f2c200", "ouro": "#c9a227", "dourado": "#c9a227", "preto": "#16140f", "preta": "#16140f",
       "grená": "#7a1f2b", "grena": "#7a1f2b", "laranja": "#f28c28", "roxo": "#6b3fa0", "lilás": "#9b6fc4", "lilas": "#9b6fc4", "prata": "#a8a8a8",
       "marrom": "#6b3e26", "anil": "#2a3f9a", "celeste": "#5aa6e0", "vinho": "#6d1a2a", "bordô": "#6d1a2a", "cinza": "#8a8a8a"}
DIAS = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"]

def baixa(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 500: return path
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"})
        r = urllib.request.urlopen(req, timeout=60)
        if "image" not in r.headers.get("Content-Type", ""): return None
        open(path, "wb").write(r.read()); time.sleep(1); return path
    except Exception as ex:
        print("   sem imagem", url, ex); return None

def pagina(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 2000: return open(path, encoding="utf-8", errors="ignore").read()
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"})
        h = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "ignore"); open(path, "w").write(h); time.sleep(1); return h
    except Exception: return ""

def webp(src, dst, maxw=1600):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(["convert", src, "-fuzz", "6%", "-trim", "+repage", "-resize", f"{maxw}x{maxw}>", "-quality", "88", dst], check=True)

def cores_de(g):
    h = pagina(f"{B}escolas-de-samba/{g}/", f"{CACHE}/esc/_{g}.html")
    L = G.linhas(h)
    for k, l in enumerate(L):
        if l.lower() == "cores" and k + 1 < len(L):
            nomes = re.findall(r"[a-záéíóúâêôãõç]+", L[k + 1].lower())
            cs = [COR[n] for n in nomes if n in COR]
            if cs: return cs[:3] if len(cs) > 1 else cs + ["#ffffff"]
    return None

def num(s):
    s = s.replace(",", ".")
    try: return float(s)
    except ValueError: return None

def fmt(v): return (f"{v:.1f}".replace(".", ",")).replace(",0", "") if v is not None else ""

im = json.load(open(f"{SITE}/data/imagens.json"))
campeas = json.load(open(f"{SITE}/data/campeas.json"))
anos = json.load(open(f"{SITE}/data/anos.json"))
escudos = {}
for a in sorted((k for k in im if re.fullmatch(r"(ouro-)?\d{4}", k)), key=lambda k: k[-4:], reverse=True):
    for s, v in im[a].items():
        if v.get("escudo") and s not in escudos: escudos[s] = v["escudo"]
os.makedirs(f"{CACHE}/img", exist_ok=True)
cores_cache = {}

for ano in range(A0, A1 + 1):
    rp = f"{CACHE}/res/{ano}.html"
    if not os.path.exists(rp): continue
    R = G.resultado(open(rp, encoding="utf-8", errors="ignore").read(), tabela(ano))
    chave = f"{PREFIXO}{ano}"
    rows = [r for r in R["rows"] if r["g"]]
    if not rows: print(ano, "sem tabela"); continue
    antes = R["antes"]
    try: base = max(i for i, l in enumerate(antes) if l in ("rankings", "premiações", "julgadores"))
    except ValueError: base = 0
    titulo = next((l for l in reversed(antes) if len(l) > 3 and l == l.upper() and re.search(r"[A-Z]", l)), "Grupo principal")
    nota = max((l for l in antes[base:] if len(l) > 150), key=len, default="")
    ddir = f"{SITE}/data/{chave}"; os.makedirs(ddir, exist_ok=True)
    escolas, classif, vistos = [], {}, set()
    for k, r in enumerate(rows):
        hp = f"{CACHE}/esc/{r['g']}-{ano}.html"
        d = G.escola(open(hp, encoding="utf-8", errors="ignore").read()) if os.path.exists(hp) else G.escola("")
        slug = SLUG.get(r["g"], r["g"])
        if slug in vistos: continue
        vistos.add(slug)
        c = d["campos"]; des = c.get("desfile", "")
        mo = re.search(r"(\d+)ª escola", des); md = re.search(r"(\d{2})/(\d{2})/(\d{2,4})", des)
        data = None
        if md:
            y = int(md.group(3)); y = y + (1900 if y > 30 else 2000) if y < 100 else y
            try: data = datetime.date(y, int(md.group(2)), int(md.group(1)))
            except ValueError: data = None
        ficha = {a.lower(): b for a, b in d["ficha"]}
        nome = r["nome"] or d["nome"]
        if slug not in cores_cache: cores_cache[slug] = cores_de(r["g"])
        cores = cores_cache[slug] or ["#8a8a8a", "#d9d9d9"]  # sem fonte: cinza neutro, não preto/branco
        url = f"{B}escolas-de-samba/{r['g']}/{ano}/"
        e = {"nome": nome, "slug": slug, "nomeLivro": nome, "presidente": ficha.get("presidente", ""), "cores": cores,
             "enredo": c.get("enredo") or r["enredo"], "carnavalesco": c.get("carnavalesco") or c.get("carnavalescos") or c.get("carnavalesca") or "",
             "capa": None, "logo": None, "paginaInicial": None, "paginaFinal": None, "paginas": {},
             "historico": [], "sinopse": d["sinopse"], "justificativa": [], "pesquisa": [], "roteiro": [], "roteiroTexto": [],
             "alegorias": [], "fantasias": [], "casais": [],
             "samba": {"ficha": [x for x in [f"Compositores: {d['samba']['compositores']}" if d['samba']['compositores'] else "",
                                             f"Intérprete: {d['samba']['interprete']}" if d['samba']['interprete'] else ""] if x],
                       "autores": d["samba"]["compositores"], "interprete": d["samba"]["interprete"], "letra": d["samba"]["letra"], "notas": [], "justificativa": []},
             "ficha": {"profissionais": [f"{a[0].upper() + a[1:]}: {b}" for a, b in d["ficha"]] +
                       ([f"Autor do enredo: {c['autor do enredo']}"] if c.get("autor do enredo") else []) + ([f"Desfile: {des}"] if des else []) +
                       ([f"Resultado: {c['resultado']}"] if c.get("resultado") else [])},
             "links": {}, "modelo": "web", "pdf": None, "_data": data.isoformat() if data else "", "_ordem": int(mo.group(1)) if mo else 900 + k,
             "web": {"escola": url, "rotulo": "Página no Galeria do Samba", "fonte": f"Galeria do Samba, Carnaval de {ano} – {nome}",
                     "fonteLetra": f"da página da escola no Galeria do Samba ({ano})",
                     "nota": "Dados reunidos pelo acervo Galeria do Samba."}}
        # imagens
        v = im.setdefault(chave, {}).setdefault(slug, {})
        if d["logo"]:
            ext = d["logo"].rsplit(".", 1)[-1]; loc = baixa(d["logo"], f"{CACHE}/img/{ano}-{slug}.{ext}")
            if loc:
                rel = f"img/{chave}/{slug}/capa-enredo.webp"; webp(loc, f"{SITE}/{rel}")
                e["capa"] = rel; v["capa"] = rel; v["capaFonte"] = f"Arte do enredo {ano} · acervo Galeria do Samba"
        if not v.get("escudo"):
            if slug in escudos: v["escudo"] = escudos[slug]
            else:
                m = re.search(r"images/logos/logo(\d+)_T\d+\.jpg", open(hp, errors="ignore").read()) if os.path.exists(hp) else None
                if m:
                    loc = baixa(f"{B}images/logos/logo{m.group(1)}.jpg", f"{CACHE}/img/escudo-{slug}.jpg")
                    if loc:
                        rel = f"fotos/acervo/{slug}/escudo.webp"; webp(loc, f"{SITE}/{rel}", 480); v["escudo"] = rel; escudos[slug] = rel
        escolas.append(e)
        p = r["pos"].replace("ª", "").replace("º", "").strip()
        if p.isdigit():
            classif[slug] = {"pos": int(p), "pontos": fmt(num(r["pontos"])) if num(r["pontos"]) is not None else r["pontos"]}
            if r["obs"]: classif[slug]["obs"] = r["obs"]
    # noites por data de desfile
    datas = sorted({e["_data"] for e in escolas if e["_data"]})
    noites = []
    for dt in datas or [""]:
        grupo = sorted([e for e in escolas if e["_data"] == dt] if dt else escolas, key=lambda e: e["_ordem"])
        if dt:
            D = datetime.date.fromisoformat(dt); nid = dt; nnome = f"{DIAS[D.weekday()]}, {D.day:02d}/{D.month:02d}/{D.year}"
        else: nid, nnome = "desfile", "Desfile"
        noites.append({"id": nid, "nome": nnome, "pdf": None, "pagina": f"{B}carnaval/{ano}/resultado/", "escolas": []})
        for i, e in enumerate(grupo, 1):
            e["noite"], e["noiteNome"], e["ordem"] = nid, nnome, i
            noites[-1]["escolas"].append({"slug": e["slug"], "nome": e["nome"], "enredo": e["enredo"], "carnavalesco": e["carnavalesco"],
                                          "cores": e["cores"], "capa": e["capa"], "ordem": i})
    sem_data = [e for e in escolas if not e["_data"]]
    if datas and sem_data:
        noites.append({"id": "outras", "nome": "Data não informada", "pdf": None, "pagina": f"{B}carnaval/{ano}/resultado/", "escolas": []})
        for i, e in enumerate(sorted(sem_data, key=lambda e: e["_ordem"]), 1):
            e["noite"], e["noiteNome"], e["ordem"] = "outras", "Data não informada", i
            noites[-1]["escolas"].append({"slug": e["slug"], "nome": e["nome"], "enredo": e["enredo"], "carnavalesco": e["carnavalesco"], "cores": e["cores"], "capa": e["capa"], "ordem": i})
    for e in escolas:
        e.pop("_data"); e.pop("_ordem")
        json.dump(e, open(f"{ddir}/{e['slug']}.json", "w"), ensure_ascii=False, indent=1)
    grupo_nome = titulo.title().replace(" De ", " de ").replace(" Do ", " do ").replace(" Da ", " da ")
    json.dump({"ano": ano, **({"competicao": "ouro"} if PREFIXO else {}), "fonte": "Galeria do Samba", "grupo": grupo_nome, "nota": nota, "noites": noites},
              open(f"{ddir}/index.json", "w"), ensure_ascii=False, indent=1)
    classif["_fonte"] = f"Classificação: Galeria do Samba, Resultado do Carnaval de {ano} ({grupo_nome})."
    json.dump(classif, open(f"{ddir}/classificacao.json", "w"), ensure_ascii=False, indent=1)
    camp = [s for s, c in classif.items() if not s.startswith("_") and c["pos"] == 1]
    if camp: campeas[chave] = camp[0] if len(camp) == 1 else camp
    if chave not in anos: anos.append(chave)
    print(ano, grupo_nome, len(escolas), "escolas,", sum(1 for e in escolas if e["sinopse"]), "com sinopse,",
          sum(1 for e in escolas if e["samba"]["letra"]), "com samba,", sum(1 for e in escolas if e["capa"]), "com arte", flush=True)

anos = sorted([a for a in anos if not a.startswith("sp-")]) + sorted(a for a in anos if a.startswith("sp-")); json.dump(anos, open(f"{SITE}/data/anos.json", "w"), ensure_ascii=False)
json.dump(dict(sorted(campeas.items())), open(f"{SITE}/data/campeas.json", "w"), ensure_ascii=False, indent=1)
json.dump(im, open(f"{SITE}/data/imagens.json", "w"), ensure_ascii=False, indent=1)
