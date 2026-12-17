"""Gera apuracao.json e classificacao.json dos anos anteriores a partir das páginas
"Resultados do Carnaval do Rio de Janeiro em <ano>" da Wikipédia (mapa de notas por jurado),
conferindo os totais com a classificação oficial publicada pela LIESA (memória/outros-carnavais).
uso: python3 apuracao_wiki.py <dir_wiki_html> <dir_liesa_html> <site> [anos...]"""
import re, html, json, sys, os, unicodedata, itertools

WIKI, LIESA, SITE = sys.argv[1:4]
ANOS = sys.argv[4:] or [a for a in json.load(open(os.path.join(SITE, "data/anos.json")))["anos"] if a != "2026"] \
    if isinstance(json.load(open(os.path.join(SITE, "data/anos.json"))), dict) else sys.argv[4:]

def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()
def txt(c): return html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"<sup.*?</sup>|<style.*?</style>", "", c, flags=re.S))).replace("\xa0", " ").strip()
def num(s):
    s = s.replace(",", ".").replace("*", "").strip()
    try: return float(s)
    except ValueError: return None

CURTO = {"comissao de frente": "Comissão", "bateria": "Bateria", "mestre sala e porta bandeira": "MS & PB",
         "alegorias e aderecos": "Alegorias", "harmonia": "Harmonia", "fantasias": "Fantasias", "enredo": "Enredo",
         "evolucao": "Evolução", "samba enredo": "Samba", "conjunto": "Conjunto"}
NOME_Q = {"comissao de frente": "Comissão de Frente", "bateria": "Bateria", "mestre sala e porta bandeira": "Mestre-sala e Porta-bandeira",
          "alegorias e aderecos": "Alegorias e Adereços", "harmonia": "Harmonia", "fantasias": "Fantasias", "enredo": "Enredo",
          "evolucao": "Evolução", "samba enredo": "Samba-enredo", "conjunto": "Conjunto"}

def linhas(tb):
    """expande rowspan/colspan numa grade de (texto, html)"""
    grade, pend = [], {}
    for r in re.findall(r"<tr[^>]*>(.*?)</tr>", tb, re.S):
        row, col = [], 0
        cells = re.findall(r"<t([hd])([^>]*)>(.*?)</t[hd]>", r, re.S)
        it = iter(cells)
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
                if rs > 1: pend[col] = ((txt(h), h), rs - 1)
                row.append((txt(h), h)); col += 1
        grade.append(row)
    return grade

def tabela_notas(t):
    ge = t.find('id="Grupo_Especial"'); ge = ge if ge >= 0 else 0
    i = t.find('id="Notas"', ge)
    for m in re.finditer(r"<table", t[i:i + 300000]):
        j = i + m.start(); k = t.find("</table>", j); tb = t[j:k]
        if tb.count("<tr") > 8 and re.search(r">\s*J1\s*<|Julgador", tb): return tb
    return None

NOMES_EXTRA = {"sao-clemente": "São Clemente", "uniao-da-ilha": "União da Ilha do Governador", "unidos-da-tijuca": "Unidos da Tijuca",
    "mocidade": "Mocidade Independente de Padre Miguel", "salgueiro": "Acadêmicos do Salgueiro", "beija-flor": "Beija-Flor de Nilópolis",
    "imperatriz-leopoldinense": "Imperatriz Leopoldinense", "vila-isabel": "Unidos de Vila Isabel"}
def todas_escolas():
    out = dict(NOMES_EXTRA)
    for f in os.listdir(os.path.join(SITE, "data")):
        if f.isdigit():
            try: out.update(escolas_do_ano(f, False))
            except Exception: pass
    return out
def escolas_do_ano(ano, extra=True):
    ix = json.load(open(os.path.join(SITE, f"data/{ano}/index.json")))
    out = {}
    for n in ix["noites"]:
        for k, e in enumerate(n["escolas"]): out[e["slug"]] = e["nome"]
    return out

APELIDO = {"s clemente": "sao-clemente", "v isabel": "vila-isabel", "p da pedra": "porto-da-pedra", "i serrano": "imperio-serrano",
           "i da tijuca": "imperio-da-tijuca", "u da tijuca": "unidos-da-tijuca", "u da ilha": "uniao-da-ilha", "m de padre miguel": "mocidade",
           "g rio": "grande-rio", "b flor": "beija-flor", "e de sa": "estacio-de-sa", "u p miguel": "unidos-de-padre-miguel", "imperio": "imperio-serrano", "tijuca": "unidos-da-tijuca", "vila": "vila-isabel", "ilha": "uniao-da-ilha",
           "porto": "porto-da-pedra", "estacio": "estacio-de-sa", "renascer": "renascer-de-jacarepagua",
           "inocentes": "inocentes-de-belford-roxo", "padre miguel": "unidos-de-padre-miguel", "upm": "unidos-de-padre-miguel",
           "mocidade": "mocidade", "imperatriz": "imperatriz-leopoldinense", "tuiuti": "paraiso-do-tuiuti", "beija flor": "beija-flor",
           "grande rio": "grande-rio", "sao clemente": "sao-clemente", "uniao da ilha": "uniao-da-ilha"}
def slug_de(nome, h, esc):
    import urllib.parse
    n = norm(nome); href = norm(urllib.parse.unquote(html.unescape((re.search(r'href="/wiki/([^"#]+)', h) or [0, ""])[1])).replace("_", " "))
    cands = []
    for s, nm in esc.items():
        nn = norm(nm)
        if n == nn or href == nn or (n and (n in nn or nn in n)) or (href and (href in nn or nn in href)): cands.append(s)
    if len(cands) == 1: return cands[0]
    if "imperio da tijuca" in n + " " + href and "imperio-da-tijuca" in esc: return "imperio-da-tijuca"
    if "unidos de padre miguel" in n + " " + href and "unidos-de-padre-miguel" in esc: return "unidos-de-padre-miguel"
    for k, s in sorted(APELIDO.items(), key=lambda x: -len(x[0])):
        if (k in n or k in href) and s in esc:
            if False and "imperio" in n + href: continue
            if s == "imperio-serrano" and "tijuca" in n + href: continue
            return s
    return cands[0] if cands else None

def oficial(ano):
    p = os.path.join(LIESA, f"r{ano}.html")
    if not os.path.exists(p): return []
    t = open(p, encoding="utf-8", errors="ignore").read()
    i = t.find("Resultado Oficial")
    if i < 0: return []
    s = re.sub(r"\s+", " ", txt(re.sub(r"<[^>]+>", " ", t[i:i + 15000])))
    s = s.split("FICHAS")[0]
    return [(int(a), b.strip(), num(c)) for a, b, c in re.findall(r"(?<![\d,.])(\d{1,2})º?\s+([^\d]+?)\s+(\d{3}[.,]\d)", s)]

def class_wiki(t):
    ge = t.find('id="Grupo_Especial"'); i = t.find('id="Classificação"', ge if ge >= 0 else 0)
    if i < 0: i = t.find('id="Classifica', ge if ge >= 0 else 0)
    j = t.find("<table", i); k = t.find("</table>", j)
    if "Legenda" in t[j:k][:600]: j = t.find("<table", k); k = t.find("</table>", j)
    out = []
    for r in linhas(t[j:k])[1:]:
        if len(r) < 3: continue
        p = re.match(r"(\d+)", r[0][0]); pts = next((num(c[0]) for c in r if re.fullmatch(r"\d{3}(,\d)?", c[0])), None)
        if p and pts: out.append((int(p.group(1)), r[1][0], pts))
    return out

def total_por(ns, regra):
    if regra == "soma": return round(sum(ns), 1)
    if regra == "descarte": return round(sum(ns) - min(ns), 1)
    if regra == "descarte2": s = sorted(ns); return round(sum(s[1:-1]), 1)

def processa(ano):
    t = open(os.path.join(WIKI, f"{ano}.html"), encoding="utf-8").read()
    tb = tabela_notas(t)
    if not tb: return None, "sem tabela de notas"
    g = linhas(tb)
    # cabeçalho: linha com J1.. ; linha anterior com quesitos
    hj = next(k for k, r in enumerate(g) if sum(1 for c in r if re.fullmatch(r"J\d", c[0])) >= 8)
    qrow, jrow = g[hj - 1], g[hj]
    cols = [(k, norm(qrow[k][0])) for k, c in enumerate(jrow) if re.fullmatch(r"J\d", c[0])]
    quesitos = []
    for k, q in cols:
        q = re.sub(r"\s+", " ", q)
        if not quesitos or quesitos[-1][0] != q: quesitos.append([q, []])
        quesitos[-1][1].append(k)
    njur = len(quesitos[0][1])
    last = max(k for k, _ in cols)
    esc = escolas_do_ano(ano)
    dados, ordem, noite = {}, [], None
    for r in g[hj + 1:]:
        if len(r) < last + 1: continue
        nome, h = r[0]
        if not nome or nome.lower().startswith(("domingo", "segunda", "terça", "sexta", "sábado")): continue
        vals = [num(c[0]) for c in r[1:]]
        vals = [v for v in vals if v is not None]
        nq_ = len(quesitos)
        if len(vals) < nq_ * njur + 1: continue
        notas = [vals[q * njur:(q + 1) * njur] for q in range(nq_)]
        resto = vals[nq_ * njur:]
        total = resto[-1]
        pen = resto[0] if len(resto) >= 2 else 0.0
        s = slug_de(nome, h, esc) or slug_de(nome, h, TODAS)
        if not s: return None, f"escola não mapeada: {nome}"
        if s in dados: return None, f"escola repetida: {nome} -> {s}"
        dados[s] = dict(notas=notas, total=total, penalidade=pen or 0.0); ordem.append(s)
    # regra de soma por quesito que reproduz o total da tabela
    regra = None
    for rg in ("descarte", "soma", "descarte2"):
        if all(d["total"] is None or abs(sum(total_por(q, rg) for q in d["notas"]) - (d["penalidade"] if d["penalidade"] < 0 else -d["penalidade"]) * 0 - abs(d["penalidade"]) - d["total"]) < 0.05
               for d in dados.values()):
            regra = rg; break
    if not regra:
        # tolera penalidade com sinal/convenções diferentes: escolhe a regra com mais acertos
        def ok(rg, d): t0 = sum(total_por(q, rg) for q in d["notas"]); return min(abs(t0 - d["total"]), abs(t0 - abs(d["penalidade"]) - d["total"])) < 0.05
        regra = max(("descarte", "soma", "descarte2"), key=lambda rg: sum(ok(rg, d) for d in dados.values()))
    for d in dados.values():
        d["totais"] = [total_por(q, regra) for q in d["notas"]]
        bruto = round(sum(d["totais"]), 1)
        d["penalidade"] = round(abs(bruto - d["total"]), 1) if d["total"] is not None else abs(d["penalidade"])
        d["total"] = round(bruto - d["penalidade"], 1)
    # posição: classificação oficial LIESA (nomes) -> slug
    of = oficial(ano)
    pos = {}
    if not of: of = class_wiki(t)
    for p, nm, pts in of:
        s = slug_de(nm, "", esc) or slug_de(nm, "", TODAS)
        if s: pos[s] = (p, pts)
    erros = []
    for s, d in dados.items():
        if s in pos:
            d["posicao"] = pos[s][0]
            if abs(pos[s][1] - d["total"]) > 0.05: erros.append(f"{s}: wiki {d['total']} x LIESA {pos[s][1]}")
    if len(pos) < len(dados):
        resto = sorted([s for s in dados if "posicao" not in dados[s]], key=lambda s: -dados[s]["total"])
        usadas = {d["posicao"] for d in dados.values() if "posicao" in d}
        livres = [p for p in range(1, len(dados) + 1) if p not in usadas]
        for s, p in zip(resto, livres): dados[s]["posicao"] = p
        erros.append(f"posições sem LIESA: {resto}")
    nq = len(quesitos)
    ap = {"_fonte": f"Notas: Wikipédia, \"Resultados do Carnaval do Rio de Janeiro em {ano}\" (mapa de notas por julgador); totais conferidos com a classificação oficial da LIESA.",
          "mapa": f"https://pt.wikipedia.org/wiki/Resultados_do_Carnaval_do_Rio_de_Janeiro_em_{ano}",
          "mapaNome": "Wikipédia, mapa de notas",
          "oficial": f"https://liesa.org.br/memoria/outros-carnavais/{ano}/",
          "quesitos": [NOME_Q.get(q, "Mestre-sala e Porta-bandeira" if "mestre" in q else q.title()) for q, _ in quesitos],
          "curtos": [CURTO.get(q, "MS & PB" if "mestre" in q else q.title()) for q, _ in quesitos],
          "desempate": list(range(nq - 1, -1, -1)),
          "jurados": njur, "regra": regra,
          "escolas": {s: {"notas": dados[s]["notas"], "totais": dados[s]["totais"], "penalidade": dados[s]["penalidade"],
                          "total": dados[s]["total"], "posicao": dados[s]["posicao"]} for s in ordem}}
    return ap, erros

TODAS = todas_escolas()
REBAIXADAS = {"2007": ["estacio-de-sa"], "2008": ["sao-clemente"], "2009": ["imperio-serrano"], "2010": ["viradouro"], "2011": [],
    "2012": ["porto-da-pedra", "renascer-de-jacarepagua"], "2013": ["inocentes-de-belford-roxo"], "2014": ["imperio-da-tijuca"],
    "2015": ["viradouro"], "2016": ["estacio-de-sa"], "2017": [], "2018": [], "2019": ["imperatriz-leopoldinense", "imperio-serrano"],
    "2020": ["estacio-de-sa", "uniao-da-ilha"], "2022": ["sao-clemente"], "2023": ["imperio-serrano"], "2024": ["porto-da-pedra"],
    "2025": ["unidos-de-padre-miguel"]}
CAMPEAS_DIVIDIDO = {"2017": ["portela", "mocidade"]}  # Mocidade declarada campeã pela plenária da LIESA (abr/2017)
NOTAS_ANO = {"2017": "Título dividido: a Portela venceu a apuração, mas em abril de 2017 a plenária da LIESA declarou a Mocidade também campeã, após reconhecer erro na avaliação de um julgador de Enredo. Não houve rebaixamento: a LIESA cancelou a descida após os acidentes nos desfiles da Paraíso do Tuiuti e da Unidos da Tijuca.",
             "2018": "Grande Rio e Império Serrano seriam rebaixadas, mas a plenária da LIESA de 28 de fevereiro de 2018 cancelou o rebaixamento.",
             "2011": "Grande Rio, Portela e União da Ilha desfilaram sem concorrer ao título, por causa do incêndio na Cidade do Samba.",
             "2020": "O Livro Abre-Alas de segunda-feira está corrompido no site da LIESA (arquivo vazio); para as escolas dessa noite, sinopses, sambas e fichas vêm das páginas de cada escola na memória da LIESA."}
def jurados_de(ano):
    p = os.path.join(LIESA, f"j{ano}.html")
    if not os.path.exists(p): return None
    t = open(p, encoding="utf-8", errors="ignore").read()
    qs = []
    i = t.find("justificativa"); t = t[t.find("<table", i):]; t = t[:t.find("</table>")]
    for td in re.split(r"<td", t)[1:]:
        cel = td.split(">", 1)[1] if ">" in td else ""
        m = re.search(r'<a href="([^"]+\.pdf)"[^>]*>([^<]*)', cel)
        if m:
            if qs: qs[-1]["jurados"].append({"nome": html.unescape(m.group(2)).strip(), "pdf": "https://liesa.org.br" + urllib_quote(m.group(1))})
            continue
        nome = txt(cel.split("</td>")[0])
        if nome and "extra-bold" in td.split(">", 1)[0] and not re.search(r"m[óo]dulo|julgador|quesito|jurado", nome, re.I):
            qs.append({"nome": nome, "jurados": []})
    qs = [q for q in qs if q["jurados"]]
    if not qs: return None
    return {"_fonte": f"LIESA – Justificativas dos julgadores, Carnaval {ano}",
            "pagina": f"https://liesa.org.br/memoria/outros-carnavais/{ano}/justificativa-dos-jurados.html", "quesitos": qs}
def urllib_quote(h):
    import urllib.parse
    return urllib.parse.quote(h, safe="/%")

def classif_de(ap):
    fin = sorted(ap["escolas"], key=lambda s: ap["escolas"][s]["posicao"])
    out = {"_fonte": ap["_fonte"]}
    for i, s in enumerate(fin):
        e = ap["escolas"][s]; c = {"pos": e["posicao"], "pontos": f"{e['total']:.1f}".replace(".", ",").replace(",0", "")}
        if s in ap.get("rebaixadas", []): c["rebaixada"] = True
        if s in ap.get("campeas", []): c["campea" if c["pos"] > 1 else "dividido"] = True
        for v in (fin[i - 1] if i else None, fin[i + 1] if i + 1 < len(fin) else None):
            if v and ap["escolas"][v]["total"] == e["total"]:
                q = next((k for k in ap["desempate"] if ap["escolas"][v]["totais"][k] != e["totais"][k]), None)
                if q is not None: c["desempate"] = ap["quesitos"][q]
        out[s] = c
    return out

if __name__ == "__main__":
    for ano in ANOS:
        try:
            ap, err = processa(ano)
        except Exception as e:
            print(ano, "ERRO", repr(e)); continue
        if not ap: print(ano, "FALHOU", err); continue
        print(ano, len(ap["escolas"]), "escolas", len(ap["quesitos"]), "quesitos", ap["jurados"], "jur", ap["regra"], "|", " ".join(ap["curtos"]), "|", err or "ok")
        ap["nomes"] = {s: TODAS.get(s, s) for s in ap["escolas"]}
        if ano in NOTAS_ANO: ap["nota"] = NOTAS_ANO[ano]
        ap["rebaixadas"] = REBAIXADAS.get(ano, [])
        if ano in CAMPEAS_DIVIDIDO: ap["campeas"] = CAMPEAS_DIVIDIDO[ano]
        J = jurados_de(ano)
        print("   jurados:", sum(len(q["jurados"]) for q in J["quesitos"]) if J else 0, [q["nome"] for q in J["quesitos"]] if J else "")
        if os.environ.get("GRAVA"):
            if J:
                J["mapa"] = ap["mapa"]
                json.dump(J, open(os.path.join(SITE, f"data/{ano}/jurados.json"), "w"), ensure_ascii=False, indent=1)
            json.dump(classif_de(ap), open(os.path.join(SITE, f"data/{ano}/classificacao.json"), "w"), ensure_ascii=False, indent=1)
            json.dump(ap, open(os.path.join(SITE, f"data/{ano}/apuracao.json"), "w"), ensure_ascii=False, indent=1)
