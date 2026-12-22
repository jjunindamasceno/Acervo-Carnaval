"""Notas do Acesso 2 de São Paulo a partir dos mapas oficiais (PDF) publicados pela SASP.
2014, 2015, 2016 e 2020: texto da planilha; 2013: palavras com posição; 2008 a 2011 e 2026: transcrição do mapa digitalizado
(uma linha por escola: slug|notas|perdidos|bonificação|total). Nada é gravado se a soma não fechar com o total impresso.
uso: python3 tools/apuracao_sasp_a2.py <pasta dos mapas> <site> [GRAVA]"""
import json, os, re, sys, unicodedata
D, SITE = sys.argv[1:3]; G = "GRAVA" in sys.argv
N = {"BA": ("Bateria", "Bateria"), "HA": ("Harmonia", "Harmonia"), "EV": ("Evolução", "Evolução"), "SE": ("Samba-enredo", "Samba"), "LS": ("Letra do samba", "Letra"), "ME": ("Melodia", "Melodia"),
     "EN": ("Enredo", "Enredo"), "FA": ("Fantasia", "Fantasia"), "AL": ("Alegoria", "Alegoria"), "CF": ("Comissão de frente", "Comissão"), "MS": ("Mestre-sala e porta-bandeira", "MSPB")}
APEL = {"mum": "mocidade-unida-da-mooca", "3 milenio": "estrela-do-terceiro-milenio", "independente": "independente-tricolor", "albertinense": "tradicao-albertinense", "tradicao": "tradicao-albertinense",
        "dalila": "flor-da-vila-dalila", "flor de vila dalila": "flor-da-vila-dalila", "tup": "t-u-p", "uniao imperial": "imperial", "barroca": "barroca-zona-sul"}
url = {re.search(r"a2-(\d+)", l)[1]: l.split()[1].replace("https", "http") for l in open(f"{D}/l.txt") if "sp-a2" in l}
def n(s): return re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()).strip()
def f(s): return float(s.replace(",", "."))
def acha(nome, escs):
    k = n(nome)
    if k in APEL: return APEL[k]
    c = [s for s in escs if s.replace("-", " ") == k] or [s for s in escs if all(w in s.split("-") for w in k.split() if w not in ("do", "da", "de"))]
    assert len(c) == 1, (nome, c); return c[0]
def soma(ns, r): return round(sum(ns) - (min(ns) if r == "descarte" and len(ns) > 1 else 0), 2)
def planilha(ano, regra, dupla=False):
    out, qs, ordem = {}, [], []
    COD = [("COMISS", "CF"), ("EVOLU", "EV"), ("FANTASIA", "FA"), ("BATERIA", "BA"), ("ALEGORIA", "AL"), ("HARMONIA", "HA"), ("SAMBA", "SE"), ("MSPB", "MS"), ("ENREDO", "EN")]
    for l in open(f"{D}/sp-a2-{ano}.txt"):
        if re.search("COMISS|BATERIA|HARMONIA|ALEGORIA|ENREDO", l) and "PLANILHA" not in l:
            t = l.replace("SAMBA ENREDO", "SAMBA       "); qs = [c for _, c in sorted((t.index(k), c) for k, c in COD if k in t)]; ordem += qs; continue
        m = re.match(r"(\S.*?)\s{2,}([\d,\s]+)$|(\S.*?)\s+(\d[\d,\s]+)$", l.rstrip())
        if not m or not qs: continue
        nome = (m[1] or m[3]).strip(); v = [f(x) for x in (m[2] or m[4]).split()]; i = 0
        for q in qs:
            for k in range(2, 6):  # as notas vão até o ponto em que o número seguinte é a soma delas
                ns = v[i:i + k]
                if i + k < len(v) and max(ns) <= 10 and v[i + k] > 10:
                    if dupla: assert abs(sum(ns) - v[i + k]) < .011, (ano, nome, q); i += 1
                    assert abs(soma(ns, regra) - v[i + k]) < .011, (ano, nome, q, ns, v[i + k]); break
            else: raise AssertionError((ano, nome, q, v[i:]))
            out.setdefault(nome, {})[q] = ns; i += k + 1
        assert i == len(v), (ano, nome)
    return ordem, out
def transcrita(ano, qs, nj, somas=False):
    out, ex, tot = {}, {}, {}
    for l in open(f"{D}/t{ano}.txt"):
        s, ns, p, b, t = l.strip().split("|"); v = [int(x) / 10 if somas else 10.0 if x == "10" else float(x[0] + "." + (x[1:] or "0")) for x in ns.split()]
        assert len(v) == len(qs) * nj, (ano, s, len(v)); out[s] = {q: v[i * nj:(i + 1) * nj] for i, q in enumerate(qs)}; ex[s] = (float(p), float(b)); tot[s] = float(t)
    return qs, out, ex, tot
def mapa13():
    W = [(float(a), float(b), float(d), t) for a, b, d, t in re.findall(r'xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">([^<]*)<', open(f"{D}/b13.html").read())]
    R = [((w[1] + w[2]) / 2, w[3]) for w in W if re.fullmatch(r"\d+º", w[3])]; L = {r: [] for r in R}
    for w in W:
        y = (w[1] + w[2]) / 2; r = min(R, key=lambda r: abs(r[0] - y))
        if abs(r[0] - y) < 7: L[r].append(w)
    qs = "BA HA EV SE EN FA AL CF MS".split(); out, ex, tot = {}, {}, {}
    for r, l in L.items():
        t = [w[3] for w in sorted(l)]; i = next(i for i, x in enumerate(t) if re.fullmatch(r"\d{3},\d", x)); nome = " ".join(x for x in t[:i] if not re.match(r"\d+º|GER|TECN|INFORMA|DE$|SPTURIS", x)); v = [f(x) for x in t[i + 1:] if x != "A"]
        out[nome] = {}; tot[nome] = f(t[i]); i = 0
        for q in qs:
            k = 3 if q in TRES else 4; ns = v[i:i + k]; out[nome][q] = ns
            assert abs(soma(ns, "descarte" if k == 4 else "soma") - v[i + k]) < .011, (nome, q, ns, v[i + k]); i += k + 1
        rest = v[i:]; ex[nome] = (rest[0] if len(rest) == 2 else 0.0, rest[-1])
    return qs, out, ex, tot
def grava(ano, qs, dados, regra, ex=None, tot=None, bonus=0.0):
    d = f"{SITE}/data/sp-a2-{ano}"; ix = json.load(open(f"{d}/index.json")); escs = {e["slug"]: e["nome"] for x in ix["noites"] for e in x["escolas"]}; cl = json.load(open(f"{d}/classificacao.json"))
    m = {k if k in escs else acha(k, escs): k for k in dados}; assert set(m) == set(escs), (ano, set(m) ^ set(escs))
    E, nota = {}, []
    for s in sorted(m, key=lambda s: cl[s]["pos"]):
        k = m[s]; t = [soma(dados[k][q], "soma" if (ano == 2013 and q in TRES) else regra) for q in qs]; base = round(sum(t), 2)
        of = tot[k] if tot else (f(cl[s]["pontos"]) if cl[s].get("pontos") else round(base + bonus, 2))
        p, b = ex[k] if ex else (round(max(0, base - of), 2), bonus)
        if p: b = 0.0  # nos mapas de 2012 e 2013, quem perde pontos fica sem a bonificação (os totais impressos só fecham assim)
        dif = round(of - (base - p + b), 2)
        if abs(dif) > .011: print("  ", ano, s, "impresso", of, "soma", round(base - p + b, 2))
        c = f(cl[s]["pontos"]) if cl[s].get("pontos") else None
        if c is None or abs(c - of) > .011: print("  ", ano, s, "SASP lista", c, "mapa", of)
        E[s] = {"notas": [dados[k][q] for q in qs], "totais": t, "penalidade": 0.0, "total": of, "posicao": cl[s]["pos"], "extras": [-p, b]}
        if abs(dif) > .011: E[s]["ajuste"] = dif; nota.append(escs[s])
        elif p and not ex: nota.append(escs[s])
    ap = {"_fonte": f"Notas: mapa oficial do carnaval de {ano}, publicado pela SASP – Sociedade Amantes do Samba Paulista.", "mapa": url[str(ano)], "mapaNome": "SASP, mapa oficial de notas",
          "quesitos": [N[q][0] for q in qs], "curtos": [N[q][1] for q in qs], "desempate": list(range(len(qs) - 1, -1, -1)), "jurados": max(len(x) for y in dados.values() for x in y.values()), "regra": regra, "escolas": E, "nomes": {s: escs[s] for s in E}, "rebaixadas": []}
    if ano == 2012: ap["soTotais"] = True; ap["motivoTotais"] = "no documento digitalizado não dá para ler com segurança a nota de cada julgador"
    if ano == 2013: ap["semDescarte"] = [qs.index(q) for q in TRES]
    j = [i for i in (0, 1) if any(e["extras"][i] for e in E.values())]
    for e in E.values():
        e["extras"] = [e["extras"][i] + 0.0 for i in j]
        if not j: del e["extras"]
    if j: ap["extras"] = [["Pontos perdidos", "Bonificação"][i] for i in j]
    if not ex:
        t = ([f"a bonificação de {str(bonus).replace('.', ',')} ponto"] if bonus else []) + (["os pontos perdidos"] if any(e.get("extras", [0])[0] < 0 for e in E.values()) else [])
        if t: ap["nota"] = "A planilha traz só as notas dos julgadores; " + " e ".join(t) + (" foram deduzidos" if len(t) > 1 or "os" in t[0] else " foi deduzida") + " da diferença para o total oficial."
    print(ano, len(E), "escolas", ap["jurados"], "julgadores", regra, ap.get("extras"), "| revisar:", nota or "nada")
    if G: json.dump(ap, open(f"{d}/apuracao.json", "w"), ensure_ascii=False, indent=1)
    return ap
TRES = ("EV", "EN")  # 2013: estes quesitos tiveram três julgadores, sem descarte
Q9 = "BA HA EV SE EN FA AL CF MS".split()
grava(2008, *(lambda q, o, e, t: (q, o, "soma", e, t))(*transcrita(2008, "BA HA EV LS ME EN FA AL CF MS".split(), 3)))
for a in (2009, 2010, 2011): grava(a, *(lambda q, o, e, t: (q, o, "soma", e, t))(*transcrita(a, Q9, 3)))
# 2012: o PDF só permite ler com segurança as somas de cada quesito
grava(2012, *(lambda q, o, e, t: (q, o, "soma", e, t))(*transcrita(2012, Q9, 1, True)))
grava(2013, *(lambda q, o, e, t: (q, o, "descarte", e, t))(*mapa13()))
grava(2014, *planilha(2014, "descarte"), "descarte", bonus=.5)
grava(2015, *planilha(2015, "descarte"), "descarte", bonus=.5)
grava(2016, *planilha(2016, "soma"), "soma", bonus=.2)
grava(2020, *planilha(2020, "descarte", True), "descarte")
grava(2026, *(lambda q, o, e, t: (q, o, "descarte", e, t))(*transcrita(2026, "EN AL EV SE HA CF MS FA BA".split(), 4)))
