"""Confere as apurações do RJ (1977-2006) com os mapas do livro "Da Candelária à Apoteose" (Pérsio Gomyde Brasil),
publicados pelo Sambario: corrige erros de transcrição da Wikipédia, marca as rebaixadas e escreve as notas do ano
(empates na época das notas inteiras, anos sem rebaixamento). uso: python3 tools/apuracao_confere_livro.py"""
import json, os, glob
D = "site/data/"; ler = lambda p: json.load(open(D + p)); LINK = "http://www.sambariocarnaval.com/index.php?sambando=mapa%d"
def grava(p, d): json.dump(d, open(D + p, "w"), ensure_ascii=False, indent=1)
def nomes(a): return {e["slug"]: e["nome"] for n in ler(a + "/index.json")["noites"] for e in n["escolas"]} if os.path.exists(D + a + "/index.json") else {}
fmt = lambda v: f"{v:g}".replace(".", ",")
lista = lambda L: L[0] if len(L) == 1 else ", ".join(L[:-1]) + " e " + L[-1]
CURTO = {"Mocidade Independente de Padre Miguel": "Mocidade", "Estação Primeira de Mangueira": "Mangueira", "Beija-Flor de Nilópolis": "Beija-Flor", "União da Ilha do Governador": "União da Ilha", "Acadêmicos do Salgueiro": "Salgueiro", "Imperatriz Leopoldinense": "Imperatriz", "Unidos de Vila Isabel": "Vila Isabel"}
# ano: escola: {quesito: notas}, "x": pontos extras, "t": total impresso
C = {1977: {"beija-flor": {"Bateria": [5, 4]}, "estacio-de-sa": {"Bateria": [5, 5], "MS & PB": [4, 4]}},
 1984: {"unidos-da-tijuca": {"t": 147}},
 1985: {s: {"x1": 10} for s in ("portela", "caprichosos-de-pilares", "uniao-da-ilha")},
 1986: {"uniao-da-ilha": {"t": 205}, "salgueiro": {"t": 204}},
 1994: {"unidos-da-ponte": {"MS & PB": [10, 8, 9], "Enredo": [9, 9.5, 9], "Bateria": [9, 9, 9], "t": 269},
        "imperio-serrano": {"MS & PB": [9.5, 9, 9], "Comissão": [9.5, 9.5, 9], "Evolução": [9, 8, 9.5], "Samba": [9.5, 10, 10], "x1": -5}},
 1995: {"caprichosos-de-pilares": {"t": 290}}, 2001: {"portela": {"Harmonia": [9, 9, 9]}}}
CONF = (1977, 1978, 1979, 1984, 1985, 1986, 1989, 1993, 1994, 1995, 1998, 2001, 2006)
for y in range(1977, 2007):
    p = f"{y}/apuracao.json"
    if not os.path.exists(D + p): continue
    a = ler(p); cl = ler(f"{y}/classificacao.json"); N = nomes(str(y)); prox, ac = nomes(str(y + 1)), nomes(f"ouro-{y+1}")
    for s, m in C.get(y, {}).items():
        e = a["escolas"][s]
        for k, v in m.items():
            if k == "t": e["total"] = float(v); cl[s]["pontos"] = fmt(v)
            elif k == "x1": e["extras"][1] = float(v)
            else:
                q = a["curtos"].index(k); e["notas"][q] = [float(x) for x in v]; e["totais"][q] = float(sum(v))
        aj = round(e["total"] - sum(e["totais"]) - sum(e.get("extras") or []) + (e.get("penalidade") or 0), 3)
        print(y, s, "total", e["total"], "ajuste", e.get("ajuste"), "->", aj); e["ajuste"] = aj
    if y in CONF: a["conferido"] = LINK % y
    # rebaixadas: últimas colocadas que no ano seguinte estão no grupo de baixo
    E = a["escolas"]; fora = {s for s in E if s not in prox}; reb = [s for s in sorted(E, key=lambda s: E[s]["posicao"]) if s in fora and s in ac]
    if prox and ac: 
        a["rebaixadas"] = reb
        ult = set(sorted(E, key=lambda s: -E[s]["posicao"])[:len(reb)])
        if set(reb) != ult or fora - set(reb): print("  conferir", y, "reb", reb, "últimas", ult, "sumiram", fora - set(reb))
    nota = [] if y not in (1984, 1988, 1990) else [a.get("_nota0") or a.get("nota")]
    if nota and nota[0]: a["_nota0"] = nota[0]
    if prox and not fora: nota.append(f"Nenhuma escola caiu: as {len(E)} de {y} voltaram ao grupo principal em {y+1}, que teve {len(prox)}.")
    if y <= 1988 and y != 1984:
        g = {}
        for s in sorted(E, key=lambda s: E[s]["posicao"]): g.setdefault(E[s]["total"], []).append(CURTO.get(N[s], N[s]))
        g = [f"{lista(v)} empataram com {fmt(k)} pontos" for k, v in g.items() if len(v) > 1]
        if g: nota.append("; ".join(g) + ". As notas eram dadas em números inteiros, o que tornava os empates comuns.")
    if any(nota): a["nota"] = " ".join(nota)
    grava(p, a); grava(f"{y}/classificacao.json", cl)
for f in glob.glob(D + "*/apuracao.json"):
    a = json.load(open(f)); y = f.split("/")[-2]
    if not a.get("notaAjuste") or "impressas" in a["notaAjuste"]: continue
    N = nomes(y); L = [N[s] for s, e in a["escolas"].items() if e.get("ajuste")]
    if L: a["notaAjuste"] = f"Em {lista(L)}, a soma das notas não dá o total publicado; a diferença está na coluna “Ajuste”."
    else: del a["notaAjuste"]
    json.dump(a, open(f, "w"), ensure_ascii=False, indent=1)
p = "2011/apuracao.json"; a = ler(p)
a["nota"] = "Não houve rebaixamento: um mês antes do desfile, um incêndio na Cidade do Samba destruiu fantasias e alegorias de Portela, União da Ilha e Grande Rio, que desfilaram sem ser julgadas."
grava(p, a)
