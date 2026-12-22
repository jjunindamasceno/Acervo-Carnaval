#!/usr/bin/env python3
"""Mapas de notas da Wikipédia que fogem da regra geral do apuracao_wiki2.py (pesos por quesito, bônus não detalhado,
apuração interrompida, tabela só com a soma do quesito, dois dias julgados em separado). Cada caso está descrito em CASOS.
Só grava se a conta fechar com a classificação do acervo (diferenças permitidas vão listadas em 'ajuste').
uso: python3 tools/apuracao_casos.py <dir_html> <site> [chave...]   (GRAVA=1 para escrever)"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__)); import apuracao_wiki2 as A
DIR, SITE = sys.argv[1:3]
RJ = "Resultados do Carnaval do Rio de Janeiro em "; SP = "Resultados do Carnaval de São Paulo em "
CASOS = {
 "1988": dict(sec=["grupo 1"], regra="descarte2", fixo=("Diferença não detalhada", 15), nota="O resultado oficial de todas as escolas está exatamente 15 pontos acima da soma das notas, bonificações e penalidades do mapa. A fonte não explica essa parcela; como é igual para todas, não muda a classificação."),
 "1990": dict(sec=["grupo especial"], regra="descarte", pesos={"Mestre-Sala e Porta-Bandeira": 2, "Comissão de Frente": 2}, peso=3, fixo=("Diferença não detalhada", -5), nota="Em 1990 cada quesito tinha peso: depois do descarte da menor nota, a soma das outras duas era multiplicada por 3 (por 2 em Comissão de Frente e em Mestre-Sala e Porta-Bandeira). A coluna “Soma” já traz o peso. O resultado oficial de todas as escolas está 5 pontos abaixo da conta do mapa; a fonte não explica essa parcela, que é igual para todas e não muda a classificação."),
 "1984": dict(sec=["desfile de domingo", "desfile de segunda feira"], regra="soma", max_aj=2, por_dia=["portela", "mangueira"], nota="Em 1984 cada dia teve julgamento e campeã próprios: Portela no domingo e Mangueira na segunda-feira. Por isso as colocações aparecem em dobro."),
 "ouro-1984": dict(sec=["grupo 1 b"], max_aj=3),
 "ouro-1986": dict(sec=["grupo 1 b"], regra="soma"),
 "ouro-1991": dict(sec=["grupo 1"], regra="descarte2", fixo=("Diferença entre fontes", 5), dt={"academicos-do-engenho-da-rainha": "Bateria e Samba-Enredo", "arranco": "Bateria e Samba-Enredo", "imperio-da-tijuca": "Bateria"}, nota="A Galeria do Samba, usada na classificação do acervo, registra 5 pontos a mais do que o mapa da Wikipédia para todas as escolas. A diferença é igual para todas e não muda a classificação."),
 "ouro-1992": dict(sec=["grupo 1"], regra="soma", max_aj=3, maximos={"Alegorias e Adereços": 21}),
 "ouro-1993": dict(sec=["grupo 1"], regra="soma", dt={k: "Bateria" for k in ("unidos-do-cabucu", "academicos-de-santa-cruz", "imperio-da-tijuca", "lins-imperial", "arranco", "arrastao-de-cascadura")}, nomes={"mocidade de jacarepagua": "mocidade-unida-da-cidade-de-deus"}, maximos={"Alegorias e Adereços": 21, "Ala das Baianas": 21}),
 "ouro-1999": dict(sec=["grupo a"], max_aj=3, so_totais=20, nota="A fonte só publica a soma de cada quesito, sem a nota de cada julgador."),
 "sp-2012": dict(sec=["grupo especial"], regra="descarte", quesitos=8, nota="A apuração de 2012 foi interrompida por uma invasão quando começava a leitura de Comissão de Frente, o último quesito. A Liga-SP e as escolas decidiram manter o resultado acumulado até ali: valem os oito quesitos já lidos, que são os mostrados aqui."),
 "sp-a1-2019": dict(sec=["grupo de acesso 1"], regra="descarte", sem_j=4, max_aj=2, nomes={"mum": "mocidade-unida-da-mooca"}),
}
def so_total(tb):
    """tabela com uma coluna por quesito (já somada), penalidade e total"""
    g = A.linhas(tb); cab = g[1]; n = len(cab)
    qs = [cab[k][0] for k in range(1, n - 2)]
    return qs, ["Penalizações"], [dict(nome=r[0][0], h=r[0][1], notas=[[A.num(r[k][0])] for k in range(1, n - 2)], extras=[A.num(r[n - 2][0]) or 0.0], total=A.num(r[n - 1][0])) for r in g[2:] if len(r) >= n and A.num(r[n - 1][0]) is not None]
def sem_j(tb, nj):
    """mapa sem a linha J1..J4: o nome do quesito se repete nj vezes no cabeçalho"""
    g = A.linhas(tb); cab = g[0]; qs = []
    for k in range(1, len(cab) - 2):
        if not qs or qs[-1][0] != cab[k][0]: qs.append((cab[k][0], []))
        qs[-1][1].append(k)
    assert all(len(ks) == nj for _, ks in qs), qs
    rows = [dict(nome=r[0][0], h=r[0][1], notas=[[A.num(r[k][0]) for k in ks] for _, ks in qs], extras=[A.num(r[len(cab) - 2][0]) or 0.0], total=A.num(r[len(cab) - 1][0])) for r in g[1:] if len(r) >= len(cab)]
    nomes = {"SAMBA-ENREDO": "Samba-Enredo", "COMISSÃO DE FRENTE": "Comissão de Frente", "ALEGORIAS E ADEREÇOS": "Alegorias e Adereços"}
    return ["Mestre-Sala e Porta-Bandeira" if q.startswith("MESTRE") else nomes.get(q, q.capitalize()) for q, _ in qs], ["Penalizações"], rows
CURTO = {"comissao de frente": "Comissão", "alegorias e aderecos": "Alegorias", "samba enredo": "Samba", "ala das baianas": "Baianas"}
def curto(q):
    n = A.norm(q); return CURTO.get(n) or ("MS & PB" if "mestre" in n else "Alegorias" if "alegoria" in n else q)
for chave in sys.argv[3:] or list(CASOS):
    c = CASOS[chave]; ano = chave[-4:]; sp = chave.startswith("sp-"); D = f"{SITE}/data/{chave}/"
    page = open(f"{DIR}/{'sp' if sp else 'rj'}{ano}.html", encoding="utf-8").read(); secs = A.secoes_grupos(page)
    cl = json.load(open(D + "classificacao.json")); ix = json.load(open(D + "index.json")); esc = {e["slug"]: e["nome"] for n in ix["noites"] for e in n["escolas"]}
    dados = {}; qs = None
    for sec in c["sec"]:
        s = next(x for x in secs if x[0] == sec)[1]; i = max(s.find(">Notas<"), 0)
        if c.get("so_totais") or c.get("sem_j"):
            tb = next(s[m.start():s.find("</table>", m.start())] for m in re.finditer("<table", s[:]) if m.start() > i and s[m.start():s.find("</table>", m.start())].count("<tr") > 5)
            q, ex, rows = so_total(tb) if c.get("so_totais") else sem_j(tb, c["sem_j"])
        else: q, ex, rows = A.parse(A.tabela_notas(s))
        assert qs in (None, q), (qs, q); qs = q
        for r in rows:
            sl = c.get("nomes", {}).get(A.norm(r["nome"])) or A.slug_de(r["nome"], r["h"], esc)
            assert sl and sl not in dados, (chave, r["nome"], sl); dados[sl] = r
    nq = c.get("quesitos", len(qs)); qs = qs[:nq]
    of = {s: A.num(cl[s]["pontos"]) if cl.get(s, {}).get("pontos") else r["total"] for s, r in dados.items()}
    faltam = [s for s in cl if s[0] != "_" and s not in dados]
    pesos = [c.get("pesos", {}).get(q, c.get("peso", 1)) for q in qs]
    melhor = None
    for regra in [c["regra"]] if c.get("regra") else ["soma"] if c.get("so_totais") else ["soma", "descarte", "descarte2"]:
        for sg in A.sinais(ex):
            calc = {s: round(sum(A.total_q(ns, regra) * p for ns, p in zip(r["notas"][:nq], pesos)) + sum(a * b for a, b in zip(sg, r["extras"])) + c.get("fixo", ("", 0))[1], 2) for s, r in dados.items()}
            dif = {s: round(of[s] - calc[s], 2) for s in dados if abs(of[s] - calc[s]) > .011}
            if melhor is None or len(dif) < len(melhor[3]): melhor = (regra, sg, calc, dif)
    regra, sg, calc, dif = melhor
    print(chave, len(dados), "escolas", nq, "q", regra, "faltam", faltam, "dif", dif, "| página:", {s: r["total"] for s, r in dados.items() if r["total"] != of[s]})
    if len(dif) > c.get("max_aj", 0) or not os.environ.get("GRAVA"): continue
    titulo = (SP if sp else RJ) + ano; ordem = sorted(dados, key=lambda s: (cl[s]["pos"], -of[s])); nj = max(len(ns) for r in dados.values() for ns in r["notas"][:nq])
    ap = {"_fonte": f"Notas: Wikipédia, \"{titulo}\" (mapa de notas); totais conferidos com a classificação do acervo.", "mapa": "https://pt.wikipedia.org/wiki/" + titulo.replace(" ", "_"), "mapaNome": "Wikipédia, mapa de notas",
          "quesitos": qs, "curtos": [curto(q) for q in qs], "desempate": [], "jurados": nj, "regra": regra, "escolas": {}, "nomes": {s: esc[s] for s in ordem}}
    if c.get("so_totais"): ap["soTotais"] = True
    conta = nj if regra == "soma" else nj - 1 if regra == "descarte" else nj - 2
    mx = [c.get("maximos", {}).get(q, c.get("so_totais") or conta * 10 * p) for q, p in zip(qs, pesos)]
    if any(m != conta * 10 for m in mx): ap["maximos"] = mx
    if any(p != 1 for p in pesos): ap["pesos"] = pesos
    exn = [e.strip() for e in ex] + ([c["fixo"][0]] if c.get("fixo") else [])
    exv = {s: [round(a * b, 2) for a, b in zip(sg, r["extras"])] + ([c["fixo"][1]] if c.get("fixo") else []) for s, r in dados.items()}
    manter = [k for k in range(len(exn)) if any(v[k] for v in exv.values())]
    if manter: ap["extras"] = [exn[k] for k in manter]
    for s in ordem:
        r = dados[s]; e = {"notas": r["notas"][:nq], "totais": [round(A.total_q(ns, regra) * p, 2) for ns, p in zip(r["notas"][:nq], pesos)], "penalidade": 0.0, "total": of[s], "posicao": cl[s]["pos"]}
        if manter: e["extras"] = [exv[s][k] for k in manter]
        if s in dif: e["ajuste"] = dif[s]
        ap["escolas"][s] = e
    ap["rebaixadas"] = [s for s in ordem if cl[s].get("rebaixada")]
    camp = [s for s in ordem if cl[s].get("campea") or cl[s].get("dividido")]
    if c.get("por_dia"): ap["porDia"] = True; camp = c["por_dia"]
    if camp: ap["campeas"] = camp
    dt = c.get("dt") or {s: cl[s]["desempate"] for s in ordem if cl[s].get("desempate")}
    if dt: ap["desempateTexto"] = dt
    if c.get("nota"): ap["nota"] = c["nota"]
    if dif: ap["notaAjuste"] = "A soma das notas publicadas no mapa não fecha com o resultado oficial para " + ", ".join(esc[s] for s in dif) + ". A diferença aparece na coluna “Ajuste”: pode ser penalidade ou correção não detalhada no mapa, ou erro de transcrição na fonte."
    json.dump(ap, open(D + "apuracao.json", "w"), ensure_ascii=False, indent=1); print("   gravado")
