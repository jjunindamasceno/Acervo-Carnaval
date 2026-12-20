"""Monta os carnavais do Grupo Especial de São Paulo (chaves "sp-AAAA") a partir das páginas
"Resultados do Carnaval de São Paulo em <ano>" da Wikipédia: ordem dos desfiles, enredos,
carnavalescos (quando a tabela traz), classificação e mapa de notas por julgador.
uso: python3 sp_wiki.py <dir_wiki_html> <site> [anos...]
O HTML de cada ano fica em <dir>/<ano>.html (index.php?title=...&action=render)."""
import re, html, json, sys, os, unicodedata, urllib.parse

WIKI, SITE = sys.argv[1:3]
ANOS = sys.argv[3:] or [str(a) for a in range(1966, 2027) if a != 2021]
D = os.path.join(SITE, "data")

def txt(c): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<sup.*?</sup>|<style.*?</style>|<span[^>]*display:\s*none.*?</span>", "", c, flags=re.S)))).strip()
def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()
def slugify(s): return norm(s).replace(" ", "-")
def num(s):
    s = s.replace(",", ".").replace("*", "").strip()
    try: return float(s)
    except ValueError: return None

# nome canônico (título do artigo na Wikipédia, limpo) -> nome de exibição
LIMPA = [r"^Grêmio Recreativo( Cultural)?( e)?( Social)? Escola de Samba ", r"^Sociedade Recreativa( Beneficente)?( Esportiva)?( Escola de Samba)? ", r"^Escola de Samba ",
         r"^Sociedade ", r"^Associação Cultural e Social Escola de Samba ", r" \(escola de samba\)$", r" \(São Paulo\)$", r" \(escola de samba de São Paulo\)$"]
NOME = {"Nenê da Vila Matilde": "Nenê de Vila Matilde", "Vila Maria": "Unidos de Vila Maria", "X-9-Paulistana": "X-9 Paulistana", "Tatuapé": "Acadêmicos do Tatuapé", "Estrela do 3º Milênio": "Estrela do Terceiro Milênio"}
COR = {  # cores dos pavilhões (as oficiais das escolas)
    "vai-vai": ["#111111", "#ffffff"], "mocidade-alegre": ["#d0102b", "#0b7a3b"], "rosas-de-ouro": ["#1f4fa8", "#e85d9e"],
    "gavioes-da-fiel": ["#111111", "#ffffff"], "x-9-paulistana": ["#0b7a3b", "#ffffff"], "imperio-de-casa-verde": ["#1f4fa8", "#ffffff"],
    "mancha-verde": ["#0b7a3b", "#ffffff"], "academicos-do-tatuape": ["#1f4fa8", "#ffffff"], "aguia-de-ouro": ["#1f4fa8", "#d6a419"],
    "dragoes-da-real": ["#1f4fa8", "#ffffff"], "tom-maior": ["#d6a419", "#c8102e"], "unidos-de-vila-maria": ["#1f4fa8", "#ffffff"],
    "academicos-do-tucuruvi": ["#c8102e", "#1f4fa8"], "barroca-zona-sul": ["#c8102e", "#1f4fa8"], "camisa-verde-e-branco": ["#0b7a3b", "#ffffff"],
    "nene-de-vila-matilde": ["#1f4fa8", "#ffffff"], "perola-negra": ["#1f4fa8", "#ffffff"], "imperador-do-ipiranga": ["#d6a419", "#111111"],
    "leandro-de-itaquera": ["#c8102e", "#ffffff"], "unidos-do-peruche": ["#d6a419", "#1f4fa8"], "estrela-do-terceiro-milenio": ["#c8102e", "#ffffff"],
    "colorado-do-bras": ["#c8102e", "#ffffff"], "independente-tricolor": ["#c8102e", "#111111"], "morro-da-casa-verde": ["#0b7a3b", "#d6a419"],
    "unidos-de-sao-lucas": ["#1f4fa8", "#ffffff"], "acadêmicos-do-ipiranga": ["#1f4fa8", "#ffffff"], "mocidade-unida-da-mooca": ["#d6a419", "#0b7a3b"],
    "camisa-12": ["#111111", "#ffffff"], "flor-da-vila-dalila": ["#e85d9e", "#ffffff"], "primeira-de-santo-amaro": ["#1f4fa8", "#ffffff"],
    "lavapes": ["#c8102e", "#ffffff"], "brinco-da-marquesa": ["#d6a419", "#0b7a3b"], "torcida-jovem": ["#111111", "#ffffff"],
}

def limpa(n):
    n = re.sub(r"^(G\.?\s?R\.?[A-Z\.]{0,8}|S\.?\s?R\.?[A-Z\.]{0,6}|E\.?S\.?)\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])", "", n.strip())
    for p in LIMPA: n = re.sub(p, "", n)
    n = n.strip(" *†‡")
    return NOME.get(n, n)
def nome_de(cell_html, cell_txt):
    """o texto do link vale mais que o destino: há links trocados na Wikipédia (ex.: 2014)"""
    if cell_txt.strip(): return limpa(cell_txt)
    m = re.search(r'href="https://pt\.wikipedia\.org/wiki/([^"#?]+)"', cell_html)
    return limpa(urllib.parse.unquote(m.group(1)).replace("_", " ")) if m else ""

def linhas(tb):
    grade, pend = [], {}
    for r in re.findall(r"<tr[^>]*>(.*?)</tr>", tb, re.S):
        row, col = [], 0
        it = iter(re.findall(r"<t([hd])([^>]*)>(.*?)</t[hd]>", r, re.S))
        while True:
            while col in pend:
                v, n = pend[col]; row.append(v)
                if n > 1: pend[col] = (v, n - 1)
                else: del pend[col]
                col += 1
            c = next(it, None)
            if c is None: break
            _, a, h = c
            cs = int((re.search(r'colspan="?(\d+)', a) or [0, 1])[1]); rs = int((re.search(r'rowspan="?(\d+)', a) or [0, 1])[1])
            for _ in range(cs):
                if rs > 1: pend[col] = ((txt(h), h, a), rs - 1)
                row.append((txt(h), h, a)); col += 1
        grade.append(row)
    return grade

def secao(t):
    for k in ("Grupo_Especial", "Grupo_1", "Grupo_I"):
        i = t.find(f'id="{k}"')
        if i >= 0: break
    else: return None, None
    j = re.search(r'<h[23][^>]*id="(Grupo|Escolas_de_samba_mirins|Blocos|Cord|Refer|Notas_e|Desfile_das|Ver_tamb|Vaga)', t[i + 20:])
    return k.replace("_", " "), t[i:i + 20 + (j.start() if j else 300000)]

def tabelas(s): return re.findall(r"<table.*?</table>", s, re.S)

def classificacao(s):
    for tb in tabelas(s):
        g = linhas(tb)
        if not g: continue
        hk = next((k for k, r in enumerate(g[:3]) if any(re.match(r"(Col|Pos|Coloca)", c[0]) for c in r) and any("Escola" in c[0] for c in r)), None)
        if hk is None: continue
        hd = [norm(c[0]) for c in g[hk]]
        ix = lambda *ks: next((k for k, h in enumerate(hd) if any(h.startswith(x) for x in ks)), None)
        ce, cen, cca, cpt = ix("escola"), ix("enredo"), ix("carnavalesc"), ix("pontos", "total", "pts")
        cob = ix("classificacao ou", "rebaixamento", "situacao", "observ", "desempate")
        cde = cob is not None and hd[cob].startswith("desempate")
        out = []
        for r in g[hk + 1:]:
            if len(r) <= ce: continue
            p = re.match(r"(\d+)", r[0][0])
            if not p or not r[ce][0]: continue
            nm = nome_de(r[ce][1], r[ce][0])
            ob = r[cob][0] if cob is not None and cob < len(r) else ""
            linha = " ".join(c[2] for c in r)
            out.append({"pos": int(p.group(1)), "nome": nm, "enredo": r[cen][0] if cen is not None and cen < len(r) else "",
                        "carnavalesco": r[cca][0] if cca is not None and cca < len(r) else "",
                        "pontos": r[cpt][0] if cpt is not None and cpt < len(r) else "", "obs": "" if ob in ("-", "—") or cde else ob, "desempate": ob if cde and ob not in ("-", "—", "") else "",
                        "rebaixada": bool(re.search(r"rebaixad", ob, re.I))})
        if out: return out
    return []

def ordem(s, ano):
    for tb in tabelas(s):
        g = linhas(tb)
        if len(g) < 2: continue
        MES = {m: i for i, m in enumerate("janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(), 1)}
        def dt(x):
            m = re.search(r"(\w+(?:-feira)?)\s*\((\d{1,2})/(\d{1,2})/(\d{4})\)", x)
            if m: return m.groups()
            m = re.search(r"(\w+(?:-feira)?)\s*\((\d{1,2})º? de (\w+) de (\d{4})\)", x)
            if m and m.group(3).lower() in MES: return m.group(1), m.group(2), str(MES[m.group(3).lower()]), m.group(4)
        datas = [dt(c[0]) for c in g[0]]
        if not datas or not all(datas): continue
        noites = []
        for k, m in enumerate(datas):
            cel = g[1][k][1] if k < len(g[1]) else ""
            partes = [p for p in re.split(r"<br\s*/?>|</li>|</p>|\n", cel) if txt(p)]
            dia, d, mth, y = m
            noites.append({"id": f"{y}-{int(mth):02d}-{int(d):02d}", "nome": f"{dia.capitalize()}, {int(d):02d}/{int(mth):02d}/{y}",
                           "escolas": [nome_de(p, re.sub(r"^\d+\W*", "", txt(p))) for p in partes]})
        if all(n["escolas"] for n in noites): return noites
    return []

QK = {"comissao de frente": ("Comissão de Frente", "Comissão"), "bateria": ("Bateria", "Bateria"), "harmonia": ("Harmonia", "Harmonia"),
      "evolucao": ("Evolução", "Evolução"), "enredo": ("Enredo", "Enredo"), "fantasia": ("Fantasias", "Fantasias"), "alegoria": ("Alegorias", "Alegorias"),
      "samba enredo": ("Samba-enredo", "Samba"), "mestre sala": ("Mestre-sala e Porta-bandeira", "MS & PB"), "mspb": ("Mestre-sala e Porta-bandeira", "MS & PB"),
      "letra do samba": ("Letra do samba", "Letra"), "melodia": ("Melodia", "Melodia"), "conjunto": ("Conjunto", "Conjunto"), "samba": ("Samba-enredo", "Samba"),
      "evolucao e harmonia": ("Evolução", "Evolução")}
def quesito(h):
    n = norm(h)
    for k in sorted(QK, key=len, reverse=True):
        if n.startswith(k) or n == k: return QK[k]
    return None

ABREV = {"3o milenio": "Estrela do Terceiro Milênio", "3 milenio": "Estrela do Terceiro Milênio", "mocidade": "Mocidade Alegre", "mum": "Mocidade Unida da Mooca"}
def notas(s, nomes_ok):
    for tb in tabelas(s):
        if not re.search(r">\s*J1\s*<|Bateria|Harmonia", tb) or tb.count("<tr") < 6: continue
        g = linhas(tb)
        qr = next((k for k, r in enumerate(g[:4]) if sum(1 for c in r if quesito(c[0])) >= 5), None)
        if qr is None: continue
        cols = [(k, quesito(c[0])) for k, c in enumerate(g[qr]) if quesito(c[0])]
        qs = []
        for k, q in cols:
            if not qs or qs[-1][0] != q or (k > qs[-1][1][-1] + 1): qs.append([q, [k]])
            else: qs[-1][1].append(k)
        dados = {}
        for r in g[qr + 1:]:
            if not r or not r[0][0]: continue
            nm = nome_de(r[0][1], r[0][0])
            nm = ABREV.get(norm(nm), nm) if ABREV.get(norm(nm)) in nomes_ok else nm
            if nm not in nomes_ok:
                cand = [x for x in nomes_ok if norm(r[0][0]) and (norm(r[0][0]) in norm(x) or norm(x) in norm(r[0][0]))]
                if len(cand) != 1: continue
                nm = cand[0]
            ns = [[num(r[k][0]) for k in ks if k < len(r)] for _, ks in qs]
            if any(v is None for q in ns for v in q) or any(not q for q in ns): continue
            resto = [c[0] for c in r[max(k for _, ks in qs for k in ks) + 1:]]
            vals = [num(x) for x in resto]
            total = next((v for v in reversed(vals) if v is not None), None)
            pen = next((abs(v) for v in vals[:-1] if v is not None), 0.0) if len(vals) > 1 else 0.0
            dados[nm] = {"notas": ns, "total": total, "penalidade": pen}
        if len(dados) >= max(3, len(nomes_ok) - 2): return [q for q, _ in qs], dados
    return None, None

def total_por(ns, regra):
    if regra == "soma": return round(sum(ns), 2)
    if regra == "descarte": return round(sum(ns) - min(ns), 2)
    if regra == "descarte2": s = sorted(ns); return round(sum(s[1:-1]), 2)

# critério de desempate quando a fonte detalha mais que a tabela (2024: as duas escolas tiraram 30 em todos os quesitos)
DESEMPATE = {"2024": {"Mocidade Alegre": "Harmonia, pelas notas descartadas", "Dragões da Real": "Harmonia, pelas notas descartadas"}}
def fmt(v): return (f"{v:.2f}".rstrip("0").rstrip(".")).replace(".", ",")

def main():
    anos_site = json.load(open(os.path.join(D, "anos.json")))
    campeas = json.load(open(os.path.join(D, "campeas.json")))
    imagens = json.load(open(os.path.join(D, "imagens.json")))
    rj = set()
    for a in anos_site:
        if a[0].isdigit():
            for n in json.load(open(os.path.join(D, a, "index.json")))["noites"]: rj |= {e["slug"] for e in n["escolas"]}
    for ano in ANOS:
        p = os.path.join(WIKI, f"{ano}.html")
        if not os.path.exists(p): print(ano, "sem página"); continue
        t = open(p, encoding="utf-8").read()
        grupo, s = secao(t)
        if not s: print(ano, "sem seção do grupo principal"); continue
        cl = classificacao(s)
        if len(cl) < 3: print(ano, "sem classificação utilizável", len(cl)); continue
        def sl(nm):
            x = slugify(nm)
            return "sp-" + x if x in rj else x
        nomes = [c["nome"] for c in cl]
        noites = ordem(s, ano)
        # escolas da ordem que não batem com a classificação: casa por nome normalizado
        for n in noites:
            fix = []
            for nm in n["escolas"]:
                if nm in nomes: fix.append(nm); continue
                c = [x for x in nomes if norm(nm) and (norm(nm) in norm(x) or norm(x) in norm(nm))]
                fix.append(c[0] if len(c) == 1 else nm)
            n["escolas"] = fix
        if not noites or {x for n in noites for x in n["escolas"]} != set(nomes):
            noites = [{"id": f"{ano}", "nome": "Escolas (em ordem de classificação)", "escolas": nomes, "semOrdem": True}]
        qs, dados = notas(s, set(nomes))
        key = f"sp-{ano}"; os.makedirs(os.path.join(D, key), exist_ok=True)
        wiki = f"https://pt.wikipedia.org/wiki/Resultados_do_Carnaval_de_S%C3%A3o_Paulo_em_{ano}"
        por = {c["nome"]: c for c in cl}
        idx = {"ano": int(ano), "cidade": "sp", "fonte": "Wikipédia", "grupo": "Grupo Especial" if "Especial" in grupo else f"Grupo Especial (à época, {grupo})",
               "nota": "", "noites": []}
        img = imagens.setdefault(key, {})
        for n in noites:
            no = {"id": n["id"], "nome": n["nome"], "pdf": None, "pagina": wiki, "escolas": []}
            for k, nm in enumerate(n["escolas"], 1):
                c = por[nm]; s_ = sl(nm); cores = COR.get(slugify(nm), ["#3a3a3a", "#ffffff"])
                ordem_ = None if n.get("semOrdem") else k
                no["escolas"].append({"slug": s_, "nome": nm, "enredo": c["enredo"], "carnavalesco": c["carnavalesco"], "cores": cores, "capa": None, "ordem": ordem_})
                arq = os.path.join(D, key, f"{s_}.json")
                antigo = json.load(open(arq)) if os.path.exists(arq) else {}
                e = {"nome": nm, "slug": s_, "nomeLivro": nm, "presidente": "", "cores": cores, "enredo": c["enredo"], "carnavalesco": c["carnavalesco"],
                     "capa": None, "logo": None, "paginaInicial": None, "paginaFinal": None, "paginas": {}, "historico": [], "sinopse": [],
                     "justificativa": [], "pesquisa": [], "roteiro": [], "roteiroTexto": [], "alegorias": [], "fantasias": [], "casais": [],
                     "samba": {"ficha": [], "autores": "", "interprete": "", "letra": [], "notas": [], "justificativa": []},
                     "ficha": {"profissionais": [x for x in [f"Carnavalesco: {c['carnavalesco']}" if c["carnavalesco"] else "",
                               f"Resultado: {c['pos']}ª colocada no {idx['grupo']}" + (f" com {c['pontos']} pontos" if c["pontos"] else "")] if x]},
                     "links": {}, "modelo": "web", "pdf": None,
                     "web": {"escola": wiki, "rotulo": "Página na Wikipédia", "fonte": f"Wikipédia, \"Resultados do Carnaval de São Paulo em {ano}\"",
                             "fonteLetra": "", "nota": "Ordem, enredo e resultado reunidos pela Wikipédia a partir dos mapas oficiais.",
                             "semSinopse": "O texto da sinopse não foi disponibilizado pela escola nas fontes consultadas."},
                     "noite": n["id"], "noiteNome": n["nome"], "ordem": ordem_}
                for k2 in ("sinopse", "samba", "ficha", "web", "presidente", "capa", "links"):  # o que veio de outras fontes (Liga-SP etc.) fica
                    if antigo.get("_manual", {}).get(k2): e[k2] = antigo[k2]
                if antigo.get("_manual"): e["_manual"] = antigo["_manual"]
                json.dump(e, open(arq, "w"), ensure_ascii=False, indent=1)
                img.setdefault(s_, {})
                esc_ = f"fotos/acervo/{s_}/escudo.webp"
                if os.path.exists(os.path.join(SITE, esc_)): img[s_]["escudo"] = esc_
            idx["noites"].append(no)
        json.dump(idx, open(os.path.join(D, key, "index.json"), "w"), ensure_ascii=False, indent=1)
        classif = {"_fonte": f"Classificação: Wikipédia, \"Resultados do Carnaval de São Paulo em {ano}\"."}
        for c in cl:
            x = {"pos": c["pos"], "pontos": c["pontos"]}
            if c["obs"]: x["obs"] = c["obs"]
            if DESEMPATE.get(ano, {}).get(c["nome"]) or c["desempate"]: x["desempate"] = DESEMPATE.get(ano, {}).get(c["nome"]) or c["desempate"]
            if c["rebaixada"]: x["rebaixada"] = True
            classif[sl(c["nome"])] = x
        json.dump(classif, open(os.path.join(D, key, "classificacao.json"), "w"), ensure_ascii=False, indent=1)
        camp = [sl(c["nome"]) for c in cl if c["pos"] == 1]
        campeas[key] = camp[0] if len(camp) == 1 else camp
        msg = "sem mapa de notas"
        apf = os.path.join(D, key, "apuracao.json")
        if qs:
            regra, ok = None, 0
            for rg in ("soma", "descarte", "descarte2"):
                n_ok = sum(1 for d in dados.values() if d["total"] is not None and abs(sum(total_por(q, rg) for q in d["notas"]) - d["penalidade"] - d["total"]) < 0.06)
                if n_ok > ok: regra, ok = rg, n_ok
            if regra and ok >= len(dados) - 2 and len(dados) >= len(nomes) - 1:
                ap = {"_fonte": f"Notas: Wikipédia, \"Resultados do Carnaval de São Paulo em {ano}\" (mapa de notas por julgador).", "mapa": wiki,
                      "mapaNome": "Wikipédia, mapa de notas", "oficial": wiki, "quesitos": [q[0] for q in qs], "curtos": [q[1] for q in qs],
                      "desempate": list(range(len(qs) - 1, -1, -1)), "jurados": max(len(q) for d in dados.values() for q in d["notas"]), "regra": regra,
                      "escolas": {}, "nomes": {}, "rebaixadas": [sl(c["nome"]) for c in cl if c["rebaixada"]]}
                difs = []
                for nm, d in dados.items():
                    tot = [total_por(q, regra) for q in d["notas"]]
                    calc = round(sum(tot) - d["penalidade"], 2); of = num(por[nm]["pontos"]) or d["total"] or calc
                    if abs(calc - of) > 0.06: difs.append(nm)
                    ap["escolas"][sl(nm)] = {"notas": d["notas"], "totais": tot, "penalidade": d["penalidade"], "total": of, "posicao": por[nm]["pos"]}
                    ap["nomes"][sl(nm)] = nm
                    dt = DESEMPATE.get(ano, {}).get(nm) or por[nm]["desempate"]
                    if dt: ap.setdefault("desempateTexto", {})[sl(nm)] = dt
                falta = [x for x in nomes if x not in dados]
                if falta: ap["nota"] = f"Sem notas por julgador na fonte para: {', '.join(falta)}. "
                if difs: ap["nota"] = ap.get("nota", "") + f"Em {len(difs)} escola(s) ({', '.join(difs)}), a soma das notas transcritas na Wikipédia difere do total oficial; prevalece o total oficial da classificação."
                json.dump(ap, open(apf, "w"), ensure_ascii=False, indent=1)
                msg = f"notas {len(qs)} quesitos, {regra}, {ok}/{len(dados)} totais conferem"
            else:
                msg = f"mapa descartado ({ok}/{len(dados)} totais conferem)"
                if os.path.exists(apf): os.remove(apf)
        elif os.path.exists(apf): os.remove(apf)
        if key not in anos_site: anos_site.append(key)
        print(key, idx["grupo"], len(nomes), "escolas,", len(idx["noites"]), "noite(s),", sum(1 for c in cl if c["carnavalesco"]), "c/ carnavalesco |", msg, "| campeã:", campeas[key])
    anos_site.sort(key=lambda a: (a.startswith("sp-"), a))
    json.dump(anos_site, open(os.path.join(D, "anos.json"), "w"), ensure_ascii=False)
    json.dump(campeas, open(os.path.join(D, "campeas.json"), "w"), ensure_ascii=False, indent=1)
    json.dump(imagens, open(os.path.join(D, "imagens.json"), "w"), ensure_ascii=False, indent=1)

main()
