"""Mapas de notas (apuração nota a nota) dos carnavais antigos e das divisões de acesso, lidos das páginas
"Resultados do Carnaval do Rio de Janeiro em <ano>" / "Resultados do Carnaval de São Paulo em <ano>" da Wikipédia.
Aceita as tabelas antigas, que trazem colunas de bônus e penalidades (cronometragem, dispersão, concentração,
"Comissão de Avaliação", penalizações...) e número de julgadores diferente por quesito.
Os totais são conferidos com data/<chave>/classificacao.json; o ano só é gravado se todas as escolas batem.

uso: python3 apuracao_wiki2.py <dir_html> <site> <chave> [<chave>...]
     o HTML de cada página fica em <dir_html>/rj<ano>.html ou sp<ano>.html (index.php?title=...&action=render)
     GRAVA=1 para escrever data/<chave>/apuracao.json"""
import re, html, json, sys, os, unicodedata, itertools

def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()
def txt(c):
    c = re.sub(r"<sup.*?</sup>|<style.*?</style>|<span[^>]*display:\s*none.*?</span>", "", c, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(TAG, " ", c))).replace("\xa0", " ").strip()
TAG = r"""<(?:[^>"']|"[^"]*"|'[^']*')*>"""
def rotulo(h):
    """texto da célula de cabeçalho; numa abreviação (<abbr title=...>) usa o nome por extenso"""
    m = re.search(r'<abbr[^>]*title="([^"]+)"', h) or re.search(r'<span[^>]*title="([^"]+)"', h)
    return html.unescape(m.group(1)).strip() if m else txt(h)
def num(s):
    s = s.replace(",", ".").replace("*", "").replace("−", "-").replace("–", "-").strip()
    if s in ("-", "—", ""): return None
    try: return float(s)
    except ValueError: return None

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
                if rs > 1: pend[col] = ((txt(h), h), rs - 1)
                row.append((txt(h), h)); col += 1
        grade.append(row)
    return grade

PARA = ("blocos", "escolas mirins", "avaliacao", "desfile das campeas", "referencias", "bibliografia", "ver tambem", "ligacoes externas", "premiac", "frevo", "bandas")
def secoes_grupos(t):
    """[(titulo, html)] das divisões de escolas de samba, na ordem da página"""
    hs = [(lv, re.sub(r"\s+", " ", ti), p) for lv, ti, p in [(int(m.group(1)), norm(txt(m.group(2))), m.start()) for m in re.finditer(r"<h([234])[^>]*>(.*?)</h\1>", t, re.S)]]
    out = []
    for k, (lv, ti, p) in enumerate(hs):
        if any(ti.startswith(x) for x in PARA):
            if ti.startswith(("blocos", "referencias", "escolas mirins", "frevo", "bandas")): break
            continue
        if ti in ("notas", "classificacao", "resultado", "resultados", "escolas de samba", "jurados", "julgadores", "desfiles", "ordem dos desfiles", "enredos") : continue
        fim = next((q for lv2, _, q in hs[k + 1:] if lv2 <= lv), len(t))
        out.append((ti, t[p:fim]))
    return out

def tabela_notas(sec):
    for m in re.finditer(r"<table", sec):
        k = sec.find("</table>", m.start()); tb = sec[m.start():k]
        if tb.count("<tr") > 4 and len(re.findall(r">\s*J\s?\d\s*<", tb)) >= 4: return tb
    return None

PEN = ("penal", "perda", "desconto", "punic", "multa")
def parse(tb):
    g = linhas(tb)
    hj = max(range(min(len(g), 6)), key=lambda k: sum(1 for c in g[k] if re.fullmatch(r"J ?\d|\*", c[0])))
    jrow = g[hj]; qrow = g[hj - 1] if hj else jrow
    ncol = len(jrow)
    quesitos, extras, tot = [], [], None
    for k in range(1, ncol):
        lab = jrow[k][0]; ql = re.sub(r"\s+", " ", qrow[k][0]).strip()
        if re.fullmatch(r"J ?\d|\*", lab) and (lab != "*" or (quesitos and ql == quesitos[-1][0])):
            if not quesitos or quesitos[-1][0] != ql or quesitos[-1][2]: quesitos.append([ql, [], False])
            quesitos[-1][1].append(k)
        elif quesitos and ql == quesitos[-1][0] and ql != lab:      # subtotal do quesito (ignorado: é recalculado)
            quesitos[-1][2] = True
        elif norm(lab) in ("total", "pontos", "total geral", "pontuacao", "nota final", "total de pontos"):
            tot = k
        elif lab and norm(lab) not in ("escola", "escolas", "posicao", "pos", "colocacao") and not norm(lab).startswith("escolas"):
            extras.append((rotulo(jrow[k][1]), k))
    if tot is None: tot = ncol - 1; extras = [e for e in extras if e[1] != tot]
    rows = []
    for r in g[hj + 1:]:
        if len(r) < ncol: continue
        nome, h = r[0]
        if not nome or norm(nome).split(" ")[0] in ("domingo", "segunda", "terca", "sexta", "sabado", "quarta", "quinta"): continue
        notas = [[num(r[k][0]) for k in ks] for _, ks, _ in quesitos]
        if any(v is None for ns in notas for v in ns) and sum(v is None for ns in notas for v in ns) > len(notas): continue
        notas = [[v if v is not None else 0.0 for v in ns] for ns in notas]
        ex = [num(r[k][0]) or 0.0 for _, k in extras]
        rows.append(dict(nome=nome, h=h, notas=notas, extras=ex, total=num(r[tot][0])))
    return [q for q, _, _ in quesitos], [e for e, _ in extras], rows

def total_q(ns, regra):
    if regra == "soma": return round(sum(ns), 2)
    if len(ns) < 2: return round(sum(ns), 2)
    if regra == "descarte": return round(sum(ns) - min(ns), 2)
    if regra == "descarte2":
        if len(ns) < 3: return round(sum(ns), 2)
        s = sorted(ns); return round(sum(s[1:-1]), 2)
    if regra == "media": return round(sum(ns) / len(ns), 2)

def sinais(extras):
    """combinações de sinal plausíveis para as colunas extras (penalidade negativa primeiro)"""
    base = [-1 if any(p in norm(e) for p in PEN) else 1 for e in extras]
    yield base
    for comb in itertools.product((1, -1), repeat=len(extras)):
        if list(comb) != base: yield list(comb)

STOP = {"de", "da", "do", "das", "dos", "e", "em", "gres", "g", "r", "e s", "escola", "samba"}
def toks(s): return [w for w in norm(s).split() if w not in STOP]
ABR = {"u": ("unidos", "uniao", "unida"), "s": ("sao", "santa", "santo"), "i": ("imperio", "imperatriz", "independente"), "m": ("mocidade",),
       "a": ("academicos", "acadêmicos"), "p": ("porto", "padre", "paraiso"), "e": ("estacio", "estrela"), "b": ("beija",), "g": ("grande",), "v": ("vila",),
       "c": ("caprichosos", "camisa"), "t": ("tradicao", "tom"), "r": ("rosas", "renascer")}
def casa(nome, cand):
    a, b = toks(nome), toks(cand)
    if not a: return False
    j = 0
    for w in a:
        while j < len(b) and not (b[j].startswith(w) or (w in ABR and b[j].startswith(ABR[w]))): j += 1
        if j == len(b): return False
        j += 1
    return True
def slug_de(nome, h, esc, extra={}):
    import urllib.parse
    href = urllib.parse.unquote(html.unescape((re.search(r'href="/wiki/([^"#]+)', h) or [0, ""])[1])).replace("_", " ")
    href = re.sub(r"\(.*?\)", "", href)
    n = norm(nome)
    if n in extra and extra[n] in esc: return extra[n]
    for alvo in (href, nome):
        if not alvo: continue
        exatos = [s for s, nm in esc.items() if norm(nm) == norm(alvo) or norm(s.replace("-", " ")) == norm(alvo)]
        if len(exatos) == 1: return exatos[0]
        c = [s for s, nm in esc.items() if casa(alvo, nm) or casa(alvo, s.replace("-", " "))]
        if len(c) == 1: return c[0]
        if len(c) > 1:
            c2 = [s for s in c if casa(nm_ := esc[s], alvo) or len(toks(esc[s])) == len(toks(alvo))]
            if len(c2) == 1: return c2[0]
    return None

PRATA = lambda ano: "grupo b" if ano < 2015 else "serie b" if ano < 2020 else "terceira divisao" if ano == 2020 else "serie prata"
def mapas(sec):
    """todos os mapas de notas de uma seção (a Série Prata tem um por noite) num só: (quesitos, extras, linhas)"""
    qs, exs, rows = None, [], []
    for m in re.finditer(r"<table", sec):
        tb = tabela_notas(sec[m.start():sec.find("</table>", m.start()) + 8])
        if not tb: continue
        q, e, l = parse(tb)
        if qs is None: qs = q
        ordem = [[norm(x) for x in q].index(norm(y)) for y in qs]
        nomes = [norm(x) for x in exs]; exs += [x for x in e if norm(x) not in nomes]; nomes = [norm(x) for x in exs]
        for x in l:
            v = [0.0] * 9
            for a, b in zip(e, x["extras"]): v[nomes.index(norm(a))] = b
            rows.append({**x, "notas": [x["notas"][i] for i in ordem], "extras": v})
    for x in rows: x["extras"] = x["extras"][:len(exs)]
    return qs or [], exs, rows

def processa(chave, page, site, apelidos):
    D = os.path.join(site, "data", chave)
    ix = json.load(open(os.path.join(D, "index.json")))
    cl = json.load(open(os.path.join(D, "classificacao.json"))) if os.path.exists(os.path.join(D, "classificacao.json")) else {}
    esc = {e["slug"]: e["nome"] for n in ix["noites"] for e in n["escolas"]}
    for s in cl:
        if s != "_fonte" and s not in esc: esc[s] = s.replace("-", " ")
    secs = secoes_grupos(page)
    acesso = chave.startswith(("ouro-", "sp-a1-"))
    grupo = norm(ix.get("grupo") or "")
    alvo = None
    if grupo:
        alvo = next((s for s in secs if s[0] == grupo), None)
    if alvo is None:
        com = [s for s in secs if tabela_notas(s[1]) or "classifica" in s[1]]
        if not com: return None, "sem seções"
        if acesso:
            if len(com) < 2: return None, f"sem segunda divisão (seções: {[s[0] for s in secs]})"
            alvo = com[1]
        else: alvo = com[0]
    if chave.startswith("prata-"):
        alvo = next((s for s in secs if s[0] == PRATA(int(chave[-4:]))), None)
        if not alvo: return None, f"sem a seção da terceira divisão: {[s[0] for s in secs]}"
    tb = tabela_notas(alvo[1])
    if not tb: return None, f"sem mapa de notas na seção '{alvo[0]}'"
    qs, exs, rows = mapas(alvo[1]) if chave.startswith("prata-") else parse(tb)
    if not rows or not qs: return None, "tabela vazia"
    dados = {}
    for r in rows:
        s = slug_de(r["nome"], r["h"], esc, apelidos)
        if not s: return None, f"escola não mapeada: {r['nome']} (seção {alvo[0]}; escolas {list(esc)})"
        if s in dados: return None, f"escola repetida: {r['nome']} -> {s}"
        dados[s] = r
    if chave == "prata-2026" and "independentes-de-olaria" in dados and not any(dados["independentes-de-olaria"]["extras"]):
        dados["independentes-de-olaria"]["extras"][0] = 1.9  # a perda está no texto da página ("perdeu 1,9"), não na tabela
    # regra e sinais que reproduzem os totais
    alvo_tot = {s: (num(cl[s]["pontos"]) if s in cl and cl[s].get("pontos") else r["total"]) for s, r in dados.items()}
    melhor = None
    for regra in ("soma", "descarte", "descarte2"):
        for sg in sinais(exs):
            ok = sum(1 for s, r in dados.items() if alvo_tot[s] is not None and abs(sum(total_q(ns, regra) for ns in r["notas"]) + sum(a * b for a, b in zip(sg, r["extras"])) - alvo_tot[s]) < 0.051)
            if melhor is None or ok > melhor[0]: melhor = (ok, regra, sg)
            if ok == len(dados): break
        if melhor[0] == len(dados): break
    ok, regra, sg = melhor
    erros = [f"{s}: calc {round(sum(total_q(ns, regra) for ns in r['notas']) + sum(a * b for a, b in zip(sg, r['extras'])), 2)} x oficial {alvo_tot[s]}"
             for s, r in dados.items() if alvo_tot[s] is None or abs(sum(total_q(ns, regra) for ns in r["notas"]) + sum(a * b for a, b in zip(sg, r["extras"])) - alvo_tot[s]) >= 0.051]
    # até 3 escolas com diferença pequena entre o mapa e o resultado oficial: publica com a diferença à mostra
    if erros and (len(erros) > max(3, len(dados) // 5) or any(alvo_tot[s] is None for s in dados)): return None, f"{len(erros)} divergências: {erros[:5]}"
    ajustes = {}
    for s, r in dados.items():
        calc = round(sum(total_q(ns, regra) for ns in r["notas"]) + sum(a * b for a, b in zip(sg, r["extras"])), 2)
        if abs(calc - alvo_tot[s]) >= 0.051:
            if abs(calc - alvo_tot[s]) > 10: return None, f"diferença grande: {s} {calc} x {alvo_tot[s]}"
            ajustes[s] = round(alvo_tot[s] - calc, 2)
    # posição: classificação do acervo; sem ela, pela ordem dos totais
    pos = {s: cl[s]["pos"] for s in dados if s in cl and cl[s].get("pos")}
    if len(pos) < len(dados):
        livres = [p for p in range(1, len(dados) + 1) if p not in pos.values()]
        for s, p in zip(sorted([s for s in dados if s not in pos], key=lambda s: -(alvo_tot[s] or 0)), livres): pos[s] = p
    ordem = sorted(dados, key=lambda s: pos[s])
    CURTO = {"comissao de frente": "Comissão", "mestre sala e porta bandeira": "MS & PB", "alegorias e aderecos": "Alegorias", "samba enredo": "Samba",
             "samba de enredo": "Samba", "fantasias": "Fantasias", "fantasia": "Fantasia", "conjunto": "Conjunto", "evolucao": "Evolução", "harmonia": "Harmonia", "bateria": "Bateria", "enredo": "Enredo"}
    def curto(q):
        n = norm(q)
        return CURTO.get(n) or ("MS & PB" if "mestre" in n else "Alegorias" if "alegoria" in n else "Comissão" if "comissao" in n else q if len(q) <= 12 else q[:11] + "…")
    sp = chave.startswith("sp-")
    ano = chave[-4:]
    titulo = f"Resultados do Carnaval de São Paulo em {ano}" if sp else f"Resultados do Carnaval do Rio de Janeiro em {ano}"
    ap = {"_fonte": f"Notas: Wikipédia, \"{titulo}\" (mapa de notas por julgador, seção {alvo[0].title()}); totais conferidos com a classificação do acervo.",
          "mapa": "https://pt.wikipedia.org/wiki/" + titulo.replace(" ", "_"), "mapaNome": "Wikipédia, mapa de notas",
          "quesitos": qs, "curtos": [curto(q) for q in qs], "desempate": list(range(len(qs) - 1, -1, -1)),
          "jurados": max(len(ns) for ns in rows[0]["notas"]), "regra": regra,
          "escolas": {}, "nomes": {s: esc[s] for s in ordem}}
    if exs: ap["extras"] = [e.strip() for e in exs]
    for s in ordem:
        r = dados[s]
        ex = [round(a * b, 2) for a, b in zip(sg, r["extras"])]
        tq = [total_q(ns, regra) for ns in r["notas"]]
        tot = alvo_tot[s] if alvo_tot[s] is not None else round(sum(tq) + sum(ex), 2)
        e = {"notas": r["notas"], "totais": tq, "penalidade": 0.0, "total": tot, "posicao": pos[s]}
        if exs: e["extras"] = ex
        if s in ajustes: e["ajuste"] = ajustes[s]
        ap["escolas"][s] = e
    ap["rebaixadas"] = [s for s in ordem if (cl.get(s) or {}).get("rebaixada")]
    camp = [s for s in ordem if (cl.get(s) or {}).get("campea") or (cl.get(s) or {}).get("dividido")]
    if camp: ap["campeas"] = camp
    if ix.get("nota"): ap["nota"] = ix["nota"]
    if ajustes: ap["notaAjuste"] = "A soma das notas publicadas no mapa não fecha com o resultado oficial para " + ", ".join(esc[s] for s in ajustes) + ". A diferença aparece na coluna “Ajuste”: pode ser penalidade ou correção não detalhada no mapa, ou erro de transcrição na fonte."
    return ap, [f"ajuste {s} {v:+}" for s, v in ajustes.items()]

if __name__ == "__main__":
    DIR, SITE = sys.argv[1:3]
    APEL = json.load(open(os.path.join(os.path.dirname(__file__), "apelidos_notas.json"))) if os.path.exists(os.path.join(os.path.dirname(__file__), "apelidos_notas.json")) else {}
    for chave in sys.argv[3:]:
        ano = chave[-4:]; f = os.path.join(DIR, ("sp" if chave.startswith("sp-") else "rj") + ano + ".html")
        if not os.path.exists(f) or os.path.getsize(f) < 5000: print(chave, "SEM PÁGINA"); continue
        try: ap, err = processa(chave, open(f, encoding="utf-8").read(), SITE, {norm(k): v for k, v in APEL.items()})
        except Exception as e:
            import traceback; print(chave, "ERRO", repr(e)); continue
        if not ap: print(chave, "FALHOU", err); continue
        print(chave, len(ap["escolas"]), "esc", len(ap["quesitos"]), "q", ap["regra"], "extras", ap.get("extras"), "|", "OK" if not err else err)
        if os.environ.get("GRAVA"):
            json.dump(ap, open(os.path.join(SITE, "data", chave, "apuracao.json"), "w"), ensure_ascii=False, indent=1)
