"""Apuração nota a nota do Acesso 1 de SP a partir dos PDFs de justificativas da Liga-SP publicados pela SASP.
2018, 2024 e 2025: o próprio PDF traz o mapa oficial de apuração (pág. 2 ou 3), com subtotal de cada quesito.
2017, 2022 e 2023: notas lidas nas 36 cédulas de cada escola, em ordem de torre; conferidas com o total oficial.
A ordem de leitura desses três anos é a do Grupo Especial (igual nos dois grupos em 2018, 2024, 2025 e 2026).
uso: python3 tools/apuracao_a1_cedulas.py   (GRAVA=1 para escrever)"""
import json, os
B = "site/data/"
# critério de desempate informado (Wikipédia, "Resultados do Carnaval de São Paulo em <ano>"; 2024 e 2025 conferidos com o mapa da Liga)
DT = {2022: {"estrela-do-terceiro-milenio": "Comissão de Frente", "independente-tricolor": "Comissão de Frente"},
      2023: {"vai-vai": "Mestre-sala e Porta-bandeira", "camisa-verde-e-branco": "Mestre-sala e Porta-bandeira", "nene-de-vila-matilde": "Evolução", "mocidade-unida-da-mooca": "Evolução"},
      2024: {"unidos-de-vila-maria": "Harmonia", "nene-de-vila-matilde": "Harmonia"},
      2025: {s: "Fantasia" for s in ("tom-maior", "mocidade-unida-da-mooca", "nene-de-vila-matilde", "unidos-de-vila-maria")}}
Q = dict(E="Evolução", B="Bateria", N="Enredo", S="Samba-enredo", F="Fantasia", C="Comissão de Frente", A="Alegoria", H="Harmonia", M="Mestre-sala e Porta-bandeira")
CURTO = {"Comissão de Frente": "Comissão", "Mestre-sala e Porta-bandeira": "MS & PB", "Samba-enredo": "Samba"}
# cada nota em um caractere: X = 10; 9..0 = 9,9..9,0  (ex.: X987 = 10; 9,9; 9,8; 9,7)
def L(s): return [10.0 if c == "X" else round(9 + int(c) / 10, 1) for c in s]
P = {
 2018: ("EBNSFCAHM", {
  "barroca-zona-sul": "E:XXX9 B:XXXX N:XXXX S:XXXX F:X979 C:XXXX A:9899 H:999X M:XXX8|30 30 30 30 29.8 30 29.7 29.8 30",
  "leandro-de-itaquera": "E:X799 B:X99X N:9899 S:X9X9 F:X898 C:88X8 A:8889 H:9799 M:XXXX|29.8 29.9 29.7 29.9 29.7 29.6 29.5 29.7 30",
  "nene-de-vila-matilde": "E:87X9 B:XXXX N:XXXX S:XXXX F:9789 C:XXX9 A:9889 H:X9XX M:X8XX|29.7 30 30 30 29.6 30 29.6 30 30",
  "colorado-do-bras": "E:XX9X B:XX8X N:XXX9 S:X9XX F:X9XX C:9X8X A:XXXX H:XX9X M:XXXX|30 30 30 30 30 29.9 30 30 30",
  "camisa-verde-e-branco": "E:899X B:XXX9 N:8787 S:X989 F:9798 C:3979 A:9989 H:XXXX M:XXXX|29.8 30 29.3 29.8 29.6 29.5 29.7 30 30",
  "aguia-de-ouro": "E:XXXX B:XX8X N:XXXX S:XXXX F:XXXX C:XX9X A:XXXX H:XXXX M:XXXX|30 30 30 30 30 30 30 30 30",
  "perola-negra": "E:88X9 B:XXXX N:9XX9 S:X988 F:99X9 C:9X9X A:XXX9 H:XX89 M:X8XX|29.7 30 29.9 29.7 29.8 29.9 30 29.9 30",
  "imperador-do-ipiranga": "E:88XX B:X999 N:79X9 S:XX87 F:8796 C:9X89 A:8786 H:9779 M:XXXX|29.8 29.8 29.8 29.8 29.4 29.8 29.3 29.5 30"}),
 2024: ("ECFNSBAMH", {
  "dom-bosco-de-itaquera": "E:X895 C:9987 F:XX9X N:8XX9 S:8X9X B:99XX A:X98X M:XX9X H:X8X9|29.7 29.6 30 29.9 29.9 29.9 29.9 30 29.9",
  "torcida-jovem": "E:X9X7 C:9786 F:XXXX N:99XX S:9XX8 B:XX9X A:9879 M:XXXX H:789X|29.9 29.4 30 29.9 29.9 30 29.6 30 29.7",
  "nene-de-vila-matilde": "E:XX87 C:9999 F:X9XX N:X9XX S:8998 B:XXXX A:9X8X M:998X H:X9X9|29.8 29.7 30 30 29.6 30 29.9 29.8 29.9",
  "perola-negra": "E:9796 C:9999 F:XX9X N:7978 S:XXXX B:99XX A:9789 M:99XX H:87XX|29.5 29.7 30 29.4 30 29.9 29.6 29.9 29.8",
  "colorado-do-bras": "E:9XX7 C:9X9X F:XXXX N:XXXX S:7X9X B:XXXX A:X979 M:XX9X H:9XXX|29.9 29.9 30 30 29.9 30 29.8 30 30",
  "unidos-de-vila-maria": "E:XXX9 C:9X99 F:XX9X N:XXXX S:88X9 B:X9X9 A:99X9 M:7988 H:XXXX|30 29.8 30 30 29.7 29.9 29.8 29.5 30",
  "estrela-do-terceiro-milenio": "E:XX98 C:X9XX F:X9XX N:XXXX S:XXXX B:X9XX A:XXXX M:XXX9 H:XXXX|29.9 30 30 30 30 30 30 30 30",
  "mocidade-unida-da-mooca": "E:75X5 C:X99X F:XX9X N:XX89 S:XXX9 B:XXXX A:X88X M:XXXX H:9X99|29.2 29.9 30 29.9 30 30 29.8 30 29.8"}),
 2025: ("NBSMCHAFE", {
  "unidos-de-sao-lucas": "N:XX99 B:XX8X S:XXXX M:9X99 C:99XX H:9XXX A:X98X F:X88X E:9X67|29.9 30 30 29.8 29.9 30 29.9 29.8 29.6",
  "mocidade-unida-da-mooca": "N:99XX B:9XXX S:XXX9 M:XXX9 C:XXXX H:XXXX A:XX9X F:X98X E:XX9X|29.9 30 30 30 30 30 30 29.9 30",
  "independente-tricolor": "N:XX99 B:XXXX S:X998 M:XX9X C:XXXX H:899X A:9XX8 F:XXXX E:X8X7|29.9 30 29.8 30 30 29.8 29.9 30 29.8",
  "unidos-de-vila-maria": "N:XXXX B:XXXX S:XXXX M:X99X C:XXXX H:XXXX A:9X9X F:9XXX E:XX97|30 30 30 29.9 30 30 29.9 30 29.9",
  "tom-maior": "N:9XXX B:XXXX S:XXX9 M:XXXX C:XXXX H:99XX A:XXXX F:XXXX E:X9X6|30 30 30 30 30 29.9 30 30 29.9",
  "nene-de-vila-matilde": "N:XXXX B:XXXX S:X99X M:9XX9 C:XXXX H:XXXX A:XX9X F:XXXX E:XX97|30 30 29.9 29.9 30 30 30 30 29.9",
  "x-9-paulistana": "N:XX8X B:XXXX S:XXXX M:99XX C:XXXX H:XXXX A:888X F:X99X E:X977|30 30 30 29.9 30 30 29.6 29.9 29.6",
  "dom-bosco-de-itaquera": "N:XXX8 B:XXXX S:XXXX M:9XXX C:X99X H:XXXX A:XXX8 F:X7X9 E:X987 P:-0.3|30 30 30 30 29.9 30 30 29.9 29.7"}),
 2017: ("FBCMHAENS", {
  "camisa-verde-e-branco": "F:9986 B:X4X9 C:XX99 E:998X A:8899 S:8X97 N:XX9X H:XX98 M:99XX",
  "colorado-do-bras": "S:XX88 B:X9X9 H:98XX M:8XXX N:XXXX C:X9XX E:X998 A:9989 F:XX88",
  "estrela-do-terceiro-milenio": "C:X8XX S:9X7X F:9986 E:9789 N:8799 H:888X B:8498 M:8989 A:9978",
  "imperador-do-ipiranga": "B:XXX9 E:XX8X N:X999 M:XX9X C:9889 H:X8X9 A:X97X F:7877 S:6748",
  "independente-tricolor": "M:XXX9 B:8XXX E:X99X C:XX99 N:XX98 S:X99X A:998X F:9798 H:99XX",
  "leandro-de-itaquera": "A:898X B:X7X9 E:9989 F:7988 C:9799 H:899X N:X8XX S:9989 M:798X",
  "perola-negra": "C:8897 E:988X H:98X8 N:889X S:988X M:998X A:9X9X B:XX8X F:8998",
  "x-9-paulistana": "A:9989 H:XXXX F:XXX8 C:XXXX E:X99X B:X9XX S:788X M:9XXX N:XXXX"}),
 2022: ("HMNEBFASC", {
  "camisa-verde-e-branco": "H:XXX9 A:98X9 M:X9X9 E:XXXX N:X9XX F:99XX B:99XX C:XXXX S:9XXX",
  "estrela-do-terceiro-milenio": "H:XXXX A:XXXX M:XXXX E:XXXX N:XXXX F:XXXX B:XXXX C:XXXX S:XXXX",
  "independente-tricolor": "H:XXX9 A:XXXX M:XXXX E:XXXX N:XXXX F:XXXX B:X9XX C:XXXX S:XXXX",
  "leandro-de-itaquera": "H:9X89 A:4769 M:9XXX E:XXXX N:X899 F:9699 B:XXXX S:XX9X C:8X9X",
  "mocidade-unida-da-mooca": "A:879X H:XXXX M:XXXX E:XXXX N:99XX F:9XXX B:8XXX C:XXXX S:XXXX P:-0.1",
  "morro-da-casa-verde": "H:989X A:9997 M:XXXX E:XXXX N:XXXX F:99X9 B:XX9X C:XXXX S:989X",
  "perola-negra": "H:X78X A:XX99 M:XXXX E:XX8X N:XXX9 F:X9XX B:9XXX S:X8XX C:XX9X",
  "x-9-paulistana": "H:X999 A:98X9 M:XXXX E:XXXX N:XXXX F:9999 B:9XXX C:XXX9 S:XXXX"}),
 2023: ("BSEFHCMNA", {
  "camisa-verde-e-branco": "M:9XXX C:XXXX E:XXXX S:XXXX H:XXXX B:XXXX N:XXXX A:X9XX F:XXXX",
  "colorado-do-bras": "M:7XXX C:XXXX E:99XX S:XXXX H:XXXX B:XXXX N:9X87 A:XXXX F:XXXX",
  "mocidade-unida-da-mooca": "M:XXXX C:XXXX E:7XXX S:XXXX H:XXXX B:X9XX N:XXXX A:X7X9 F:XXXX",
  "morro-da-casa-verde": "M:X998 C:98XX E:99XX S:X8XX H:X76X B:XXXX N:XXXX A:98X8 F:XXXX",
  "nene-de-vila-matilde": "M:XXXX C:XXXX E:X8XX S:XXXX H:XXXX B:X98X N:XXXX A:X9XX F:XXXX",
  "perola-negra": "M:XX8X C:XXXX E:XXXX S:X8X9 H:XXXX B:XX9X N:XXXX A:99X8 F:X897",
  "vai-vai": "M:XXXX C:XXXX E:XXXX S:XXXX H:XXXX B:XX9X N:XXXX A:XXXX F:XXXX",
  "x-9-paulistana": "M:XXXX C:XXX9 E:X8XX S:X9XX H:X999 B:XXXX N:X985 A:X79X F:X998"}),
}
for ano, (ordem, D) in sorted(P.items()):
    k = f"sp-a1-{ano}"; cl = json.load(open(f"{B}{k}/classificacao.json")); erros, esc, nomes = [], {}, {}
    ju = json.load(open(f"{B}{k}/jurados.json")); assert set(D) == {s for s in cl if s[0] != "_"}, set(D) ^ set(cl)
    for s in sorted(D, key=lambda s: cl[s]["pos"]):
        a, _, sub = D[s].partition("|"); d = dict(x.split(":") for x in a.split()); pen = float(d.pop("P", 0))
        assert sorted(d) == sorted(ordem) and all(len(v) == 4 for v in d.values()), (k, s, d)
        N = [L(d[q]) for q in ordem]; T = [round(sum(n) - min(n), 2) for n in N]
        if sub: erros += [(s, Q[ordem[i]], t, x) for i, (t, x) in enumerate(zip(T, map(float, sub.split()))) if abs(t - x) > .001]
        g = round(sum(T) + pen, 2); of = float(cl[s]["pontos"].replace(",", "."))
        if g != of: erros.append((s, "total lido", g, "oficial", of))
        esc[s] = dict(notas=N, totais=T, penalidade=pen, total=of, posicao=cl[s]["pos"]); nomes[s] = json.load(open(f"{B}{k}/{s}.json"))["nome"]
    print(k, "OK" if not erros else erros)
    mapa = ano in (2018, 2024, 2025); pri = next(iter(esc)); qs = [Q[q] for q in ordem]
    a = {"_fonte": f"Notas: Liga-SP, {'mapa oficial de apuração incluído no' if mapa else 'cédulas de votação do'} PDF de justificativas de {ano}, publicado pela SASP; totais conferidos com a classificação do acervo.",
         "mapa": ju["porEscola"][pri], "mapaNome": "Liga-SP, mapa de apuração (no PDF de justificativas)" if mapa else "Liga-SP, cédulas de votação (PDF de justificativas)",
         "quesitos": qs, "curtos": [CURTO.get(q, q) for q in qs], "desempate": [], "jurados": 4, "regra": "descarte", "escolas": esc, "nomes": nomes, "rebaixadas": []}
    if ano in DT: a["desempateTexto"] = DT[ano]
    if ano == 2022: a["nota"] = "A Mocidade Unida da Mooca perdeu 0,1 ponto de penalidade (Wikipédia, mapa de notas de 2022)."
    if os.environ.get("GRAVA"): json.dump(a, open(f"{B}{k}/apuracao.json", "w"), ensure_ascii=False, separators=(",", ":"))
