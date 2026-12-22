"""Apuração nota a nota do Acesso de SP em planilhas escaneadas da SASP (sem texto no PDF): transcrição visual
conferida quesito a quesito com o subtotal impresso (2010 e 2026) e com o total geral oficial (todos os anos).
uso: python3 tools/apuracao_a1_escaneadas.py   (GRAVA=1 para escrever)"""
import json, os
B = "site/data/"
CURTO = {"Comissão de Frente": "Comissão", "Mestre-sala e Porta-bandeira": "MS & PB", "Samba-enredo": "Samba", "Letra do Samba": "Letra"}
def L(s): return [float(x.replace(",", ".")) for x in s.split()]
P = {
 "sp-a1-2007": dict(regra="soma", nj=3, quesitos=["Enredo", "Alegoria", "Harmonia", "Melodia", "Comissão de Frente", "Bateria", "Letra do Samba", "Evolução", "Mestre-sala e Porta-bandeira", "Fantasia"], linhas={
  "gavioes-da-fiel": ("10 9,25 10 10 10 9,75 10 10 10 10 10 10 10 10 10 10 10 10 10 9,75 10 10 10 10 9,75 10 10 10 9,75 9,75", 0, 298),
  "camisa-verde-e-branco": ("9,75 9,5 9,75 9,75 10 10 9,75 10 10 10 9,5 10 10 9,5 9,75 10 10 10 10 9,75 10 10 9,75 9,25 10 10 10 9,75 10 10", 0, 295.75),
  "leandro-de-itaquera": ("9,75 10 10 9,75 10 9,75 9,5 10 10 9,5 9,5 10 10 10 10 10 10 9,75 10 9 9,75 10 9,5 10 10 10 10 9,75 9,75 10", 0, 295.25),
  "barroca-zona-sul": ("10 9 10 9,5 10 9,5 9,5 10 9,25 9 10 9,75 10 10 10 9,75 9,75 10 9,75 9,25 10 9,75 9,75 9,5 10 9,75 9,5 10 10 9,75", 0, 292),
  "dragoes-da-real": ("8,75 9 10 9,75 9,75 9,5 9,5 10 9,25 9,5 9,75 9,75 10 10 9,5 10 9,75 10 10 10 10 8,5 9,5 8,5 9,75 9,75 10 9,25 9,5 9,75", 0, 288.25),
  "academicos-do-tatuape": ("10 9,25 10 9,5 9,5 9,25 9,75 9,75 9 10 9 9 8,75 10 9,75 10 10 10 10 9,75 9,75 9,75 9,75 9 9,5 10 9,25 8,25 9,5 9,75", 0, 286.75),
  "morro-da-casa-verde": ("9,25 9,75 10 9,5 9,75 9,25 9,5 9,5 8,75 9 9,75 9,5 10 10 9,75 10 9,5 9,75 10 10 10 9,5 9 8,75 9,75 9,5 9 9 9,5 9,75", 0, 286.25),
  "unidos-de-sao-lucas": ("9,5 9 9,5 9,75 9,75 9 9,5 9,75 9,5 9 9,5 9,5 10 9,5 8,75 9,75 10 9,75 9,75 10 9,75 8,75 8,75 8,75 10 9,75 9,5 8,75 9,5 9,5", -1, 282.75),
  "imperial": ("8,5 8,5 10 9,5 8,75 9,25 9,25 9 9 9 10 10 9,75 10 10 9,25 9,75 10 8,75 10 10 8,25 8,75 8,75 10 9,5 9,75 9,25 9,5 9,75", 0, 281.75),
  "flor-de-liz": ("9 9,25 10 9,5 8,25 9 9,25 9 9 8,75 10 10 8,75 10 10 9,75 9,5 9,5 9,25 9,75 9,75 8,5 9 8,5 10 10 9,5 9,5 9 9,75", 0, 281)}),
 "sp-a1-2010": dict(regra="descarte2", nj=5, quesitos=["Comissão de Frente", "Evolução", "Harmonia", "Bateria", "Enredo", "Fantasia", "Samba-enredo", "Alegoria", "Mestre-sala e Porta-bandeira"], linhas={
  "nene-de-vila-matilde": ("10 9,75 9,75 10 10 10 9,25 10 9,75 10 10 10 10 10 10 10 10 10 10 10 10 9,25 9,75 9,5 9,75 10 10 10 10 10 10 10 10 10 9,75 9,75 10 9,75 10 10 10 10 10 10 10", 0, 268.25, "29,75 29,75 30 30 29 30 30 29,75 30"),
  "unidos-do-peruche": ("10 10 10 10 10 10 9 10 10 9,5 9,75 9,5 9,75 9,75 9,25 10 9,5 10 9,75 9,75 10 10 10 10 10 10 10 9,75 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 9 10", 0, 268, "30 29,5 29 29,5 30 30 30 30 30"),
  "dragoes-da-real": ("9,25 10 10 10 10 9,75 9,25 9,75 10 10 9,75 9,75 9,75 9,75 9,75 9,75 10 9,5 9,75 10 10 10 10 10 9,75 9,75 10 10 10 10 9,75 9,5 10 10 10 10 10 10 9,75 10 10 10 10 10 10", 0, 268, "30 29,5 29,25 29,5 30 30 29,75 30 30"),
  "camisa-verde-e-branco": ("10 10 10 9,75 9,5 10 9,25 10 9,5 9,5 10 10 10 10 10 10 10 9,75 9,75 10 9,75 9,75 9,75 9,5 9,75 10 9,75 10 10 9,75 10 10 10 10 10 10 10 10 10 10 10 10 9,75 9 10", 0, 267.25, "29,75 29 30 29,75 29,25 29,75 30 30 29,75"),
  "morro-da-casa-verde": ("10 10 9,75 10 10 9,5 7,75 10 10 10 9,5 10 9,75 9,75 10 10 10 10 10 10 9,5 9,5 8,75 9,75 9,25 9,5 10 10 9,75 9,25 10 10 10 10 10 9,5 10 10 10 9,75 10 10 9,75 10 9,5", 0, 266, "30 29,5 29,5 30 28,25 29,25 30 29,75 29,75"),
  "uirapuru-da-mooca": ("9 10 9,5 10 9 9,75 7,75 10 10 9,75 9 10 10 10 9,75 10 9,75 9,75 9,5 10 10 9,75 9,5 10 9,75 8,5 9,5 10 10 9 10 10 10 10 10 9,5 9,75 9,5 9,25 9,5 9,5 10 9,5 9,5 10", 0, 262.75, "28,5 29,5 29,75 29,5 29,5 28,5 30 28,5 29"),
  "barroca-zona-sul": ("10 10 10 10 10 9 7,75 9,75 9,75 9,25 8,75 10 9,75 9,75 9,75 10 9,75 9,5 9,75 9,75 9,75 9,25 8,75 8,75 9 9,5 9,5 9,5 10 9 9,75 9,5 10 9,5 10 8,25 9,75 9,5 9,5 9 10 10 10 9 10", 0, 259.25, "30 28 29,25 29,25 27 28,5 29,25 28 30"),
  "flor-de-liz": ("9,5 9,25 9,5 9,5 9,75 8,5 7,5 9 9,25 8,75 7 8,75 9,5 9,5 9 9 9,25 9,25 9 9,5 10 8,5 7,5 8,5 9,5 7,5 8,75 9,5 8,75 8,5 10 9,75 9,5 10 9,5 8,5 9,25 9 8 9 9,5 10 9,25 8,5 9,25", 0, 245.75, "28,5 26,25 27,25 27,5 26,5 26 29,25 26,5 28")}),
 "sp-a1-2026": dict(regra="descarte", nj=4, quesitos=["Evolução", "Samba-enredo", "Bateria", "Enredo", "Mestre-sala e Porta-bandeira", "Alegoria", "Comissão de Frente", "Harmonia", "Fantasia"], linhas={
  "academicos-do-tucuruvi": ("10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 10 9,9 10 10 9,9 10 10 10 10 10 10 9,9 10 9,9 10 9,9 10 9,9 10 10", 0, 269.9, "30 30 30 30 30 30 30 29,9 30"),
  "perola-negra": ("9,9 10 10 10 10 10 10 10 9,9 10 9,9 10 9,9 10 9,9 10 10 10 9,9 9,9 9,9 9,8 9,9 9,9 10 10 10 10 10 10 10 10 10 10 9,8 10", 0, 269.4, "30 30 29,9 29,9 29,9 29,7 30 30 30"),
  "mancha-verde": ("9,8 10 10 9,8 10 10 10 10 10 9,8 10 10 10 10 10 10 10 9,7 9,9 9,9 9,8 9,9 10 10 9,9 9,9 10 10 10 10 10 10 10 10 10 10", 0, 269.4, "29,8 30 30 30 29,8 29,9 29,9 30 30"),
  "independente-tricolor": ("10 10 10 9,9 10 10 10 10 10 9,8 10 10 10 10 9,9 10 10 9,7 10 10 10 9,9 9,9 9,9 10 9,8 9,5 10 10 9,9 10 9,9 10 10 10 10", -.2, 269.3, "30 30 30 30 30 29,8 29,8 29,9 30"),
  "unidos-de-vila-maria": ("10 10 9,9 10 10 10 10 10 10 9,8 9,9 10 9,9 9,9 9,7 9,9 10 9,7 10 10 10 10 9,9 10 9,9 10 9,9 10 10 9,9 10 9,9 9,9 9,9 10 10", 0, 269.3, "30 30 29,9 29,7 30 30 29,9 29,9 29,9"),
  "dom-bosco-de-itaquera": ("9,6 10 9,8 10 10 10 10 10 9,8 9,4 10 10 10 10 10 10 10 9,7 10 10 9,8 9,9 10 10 9,9 9,9 9,6 10 9,7 10 10 9,8 10 9,9 10 10", 0, 269.1, "29,8 30 29,8 30 30 29,9 29,8 29,8 30"),
  "nene-de-vila-matilde": ("9,8 9,9 9,9 9,9 9,7 9,9 9,9 9,9 9,9 9,9 10 10 10 10 9,8 9,8 10 10 10 10 10 10 9,9 9,9 10 10 10 10 10 9,9 10 9,9 9,9 9,8 9,9 10", 0, 268.7, "29,7 29,7 29,9 29,8 30 29,9 30 29,9 29,8"),
  "camisa-12": ("9,9 10 9,6 10 10 10 10 9,8 10 9,6 9,9 10 10 9,5 9,8 9,8 9,7 9,5 9,9 9,7 10 9,5 10 10 10 10 9,7 9,8 10 9,9 10 10 10 10 9,9 10", 0, 268.5, "29,9 30 29,9 29,6 29,3 30 29,8 30 30")}),
}
def tot(ns, r): s = sorted(ns); return round(sum(s if r == "soma" else s[1:] if r == "descarte" else s[1:-1]), 2)
for k, d in P.items():
    ano = k[-4:]; nq, nj = len(d["quesitos"]), d["nj"]; cl = json.load(open(f"{B}{k}/classificacao.json")); esc, nomes, erros = {}, {}, []
    for pos, (s, l) in enumerate(d["linhas"].items(), 1):
        v = L(l[0]); assert len(v) == nq * nj, (k, s, len(v))
        N = [v[i * nj:(i + 1) * nj] for i in range(nq)]; T = [tot(n, d["regra"]) for n in N]
        if len(l) > 3 and T != L(l[3]): erros.append((s, [(d["quesitos"][i], a, b) for i, (a, b) in enumerate(zip(T, L(l[3]))) if a != b]))
        g = round(sum(T) + l[1], 2)
        if g != l[2]: erros.append((s, "total", g, l[2]))
        c = cl.get(s)
        if not c or c["pos"] != pos or abs(float(str(c["pontos"]).replace(",", ".")) - l[2]) > .001: erros.append((s, "classificação", c))
        esc[s] = dict(notas=N, totais=T, penalidade=float(l[1]), total=float(l[2]), posicao=pos)
        f = f"{B}{k}/{s}.json"; nomes[s] = json.load(open(f))["nome"] if os.path.exists(f) else (c or {}).get("nome") or s
    print(k, len(esc), "escolas", "OK" if not erros else erros)
    url = f"http://www.carnavalpaulistano.com.br/conteudo/carnaval/{ano}/apuracao/2.pdf"
    a = {"_fonte": f"Notas: SASP – Sociedade Amantes do Samba Paulista, planilha de apuração do carnaval de {ano}; totais conferidos com a classificação do acervo.", "mapa": url, "mapaNome": "SASP, planilha de apuração", "quesitos": d["quesitos"], "curtos": [CURTO.get(q, q) for q in d["quesitos"]], "desempate": [], "jurados": nj, "regra": d["regra"], "escolas": esc, "nomes": nomes, "rebaixadas": []}
    if ano == "2010": a["desempateTexto"] = {"unidos-do-peruche": "Comissão de Frente (50,00 pts)", "dragoes-da-real": "Comissão de Frente (49,25 pts)"}
    if ano == "2026": a["desempateTexto"] = {"perola-negra": "soma de todas as notas (358,6)", "mancha-verde": "soma de todas as notas (358,4)", "independente-tricolor": "soma de todas as notas (358,1)", "unidos-de-vila-maria": "soma de todas as notas (358,0)"}
    if os.environ.get("GRAVA"): json.dump(a, open(f"{B}{k}/apuracao.json", "w"), ensure_ascii=False, separators=(",", ":"))
