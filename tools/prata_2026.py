"""Série Prata 2026 (ordem de desfile, enredos, carnavalescos e classificação) a partir da página da Wikipédia,
porque o Galeria do Samba ainda não publicou o ano. As notas entram depois com apuracao_wiki2.py.
uso: python3 tools/prata_2026.py <rj2026.html> <site>"""
import re, json, sys, glob, os, html
sys.path.insert(0, os.path.dirname(__file__))
from apuracao_wiki2 import secoes_grupos, linhas, norm, slug_de
PAG, SITE = sys.argv[1:3]; K = "prata-2026"; D = f"{SITE}/data/{K}"; os.makedirs(D, exist_ok=True)
sec = dict(secoes_grupos(open(PAG, encoding="utf-8").read()))["serie prata"]
tabs = [linhas(sec[m.start():sec.find("</table>", m.start())]) for m in re.finditer("<table", sec)]
limpa = lambda s: re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", s)).strip()
geral = next(t for t in tabs if any(norm(c[0]) == "desempate" for r in t for c in r))
# nome -> slug e cores pelo que o acervo já tem (o ano mais recente manda)
nomes, cores = {}, {}
for f in sorted(glob.glob(f"{SITE}/data/*/index.json"), key=lambda f: f.split("/")[-2][-4:]):
    k = f.split("/")[-2]
    if k.startswith("sp-") or k == K: continue
    for n in json.load(open(f))["noites"]:
        for e in n["escolas"]: nomes[e["slug"]] = e["nome"]; cores[e["slug"]] = e.get("cores") or cores.get(e["slug"]) or []
AP = {"fla manguaca": "flamanguaca", "mocidade unida do santa marta": "mocidade-unida-do-santa-marta", "independentes de olaria": "independentes-de-olaria"}
def slug(n):
    s = slug_de(n, "", nomes, AP)
    if not s: s = re.sub(" ", "-", norm(n)); print("nova:", n, "->", s)
    return s
E = {}; cl = {"_fonte": "Classificação: Wikipédia, \"Resultados do Carnaval do Rio de Janeiro em 2026\" (Série Prata, classificação geral)."}
for r in geral:
    c = [limpa(x[0]) for x in r]
    if len(c) < 5 or not re.fullmatch(r"\d+", c[0]): continue
    s = slug(c[1]); E[s] = dict(nome=nomes.get(s, c[1]) if s != "boca-de-siri" else c[1], enredo=re.sub(r"\s*\((Reedição[^)]*)\)", r" (reedição)", c[2]), carnavalesco=c[3], pos=int(c[0]), pontos=c[4])
    cl[s] = {"pos": int(c[0]), "pontos": c[4]}
cl["academicos-de-santa-cruz"].update(campea=True)
ordem = re.search(r"Ordem dos desfiles.*?<table(.*?)</table>", sec, re.S)[1]
cols = [[limpa(re.sub("<[^>]+>", "", html.unescape(x))) for x in re.findall(r"<li[^>]*>(.*?)</li>", td, re.S)] for td in re.findall(r"<td[^>]*>(.*?)</td>", ordem, re.S)]
cols = [c for c in cols if len(c) > 5]; assert len(cols) == 2 and sum(map(len, cols)) == len(E), [len(c) for c in cols]
noites = []; WIKI = "https://pt.wikipedia.org/wiki/Resultados_do_Carnaval_do_Rio_de_Janeiro_em_2026"
for col, (dia, nome) in zip(cols, (("15", "Domingo, 15/02/2026"), ("16", "Segunda-feira, 16/02/2026"))):
    l = []
    for i, n in enumerate(col, 1):
        s = slug(n); e = E[s]; l.append({"slug": s, "nome": e["nome"], "enredo": e["enredo"], "carnavalesco": e["carnavalesco"], "cores": cores.get(s) or ["#c9a227"], "capa": None, "ordem": i})
        json.dump({"nome": e["nome"], "slug": s, "nomeLivro": e["nome"], "presidente": "", "cores": cores.get(s) or ["#c9a227"], "enredo": e["enredo"], "carnavalesco": e["carnavalesco"], "capa": None, "logo": None,
                   "paginaInicial": None, "paginaFinal": None, "paginas": {}, "historico": [], "sinopse": [], "justificativa": [], "pesquisa": [], "roteiro": [], "roteiroTexto": [], "alegorias": [], "fantasias": [], "casais": [],
                   "samba": {"ficha": [], "autores": "", "interprete": "", "letra": [], "notas": [], "justificativa": []}, "ficha": {"profissionais": [f"Resultado: {e['pos']}º lugar, {e['pontos']} pontos"]}, "links": {}, "modelo": "web", "pdf": None,
                   "web": {"escola": WIKI, "rotulo": "Resultados do Carnaval 2026 na Wikipédia", "fonte": "Wikipédia, \"Resultados do Carnaval do Rio de Janeiro em 2026\""}, "noite": f"2026-02-{dia}", "noiteNome": nome, "ordem": i}, open(f"{D}/{s}.json", "w"), ensure_ascii=False, indent=1)
    noites.append({"id": f"2026-02-{dia}", "nome": nome, "pdf": None, "pagina": "https://pt.wikipedia.org/wiki/Resultados_do_Carnaval_do_Rio_de_Janeiro_em_2026", "escolas": l})
json.dump({"ano": 2026, "competicao": "prata", "fonte": "Wikipédia", "grupo": "Série Prata", "nota": "Terceira divisão do carnaval do Rio. A Acadêmicos de Santa Cruz subiu como campeã; a vice, São Clemente, foi convidada pela Liga RJ em abril de 2026 e também desfila na Série Ouro 2027.", "noites": noites}, open(f"{D}/index.json", "w"), ensure_ascii=False, indent=1)
json.dump(cl, open(f"{D}/classificacao.json", "w"), ensure_ascii=False, indent=1)
anos = json.load(open(f"{SITE}/data/anos.json"))
if K not in anos: anos.append(K); json.dump(anos, open(f"{SITE}/data/anos.json", "w"), ensure_ascii=False)
ca = json.load(open(f"{SITE}/data/campeas.json")); ca[K] = "academicos-de-santa-cruz"
print(ca.get("ouro-2026"), [len(n["escolas"]) for n in noites]); json.dump(ca, open(f"{SITE}/data/campeas.json", "w"), ensure_ascii=False, indent=1)
