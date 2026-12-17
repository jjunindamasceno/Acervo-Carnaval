"""Letras de samba gravadas em CAIXA ALTA (ou Com Cada Palavra Maiúscula), como publicam várias fontes,
passam para a escrita normal: minúsculas, inicial maiúscula em cada verso e nos nomes próprios.
Os nomes próprios vêm do próprio acervo: palavras que, no meio da frase, aparecem quase sempre com inicial
maiúscula nas sinopses, enredos e letras já escritas normalmente (mínimo de 3 ocorrências), mais uma lista fixa.
uso: python3 caixa_letras.py <site> [GRAVA]"""
import json, glob, os, re, sys, collections
D = os.path.join(sys.argv[1], "data")
W = re.compile(r"[^\W\d_][^\W\d_'’-]*")
def arqs():
    for p in glob.glob(os.path.join(D, "*", "*.json")):
        if os.path.basename(p) in ("index.json", "classificacao.json", "apuracao.json", "audio.json", "jurados.json"): continue
        try: yield p, json.load(open(p))
        except Exception: pass
def gritada(l):
    ws = [w for x in l for w in W.findall(x) if len(w) > 2]
    return len(ws) >= 15 and (sum(w.isupper() for w in ws) / len(ws) > .5 or sum(w[0].isupper() for w in ws) / len(ws) > .7)
FIXOS = ("Deus Jesus Cristo Maria Brasil Janeiro Bahia África Portugal Nordeste Amazônia Iemanjá Oxalá Ogum Xangô Oxum Iansã "
         "Oxóssi Exu Omolu Obaluaê Nanã Oxumaré Ossain Logun Ewá Zumbi Palmares Salvador Recife Minas Gerais Pernambuco Maranhão Ceará Pará "
         "Guanabara Copacabana Madureira Mangueira Portela Salgueiro Tijuca Vila Isabel Beija-Flor Nilópolis Mocidade Padre Miguel Imperatriz "
         "Leopoldinense Viradouro Niterói Grande Caxias Estácio Império Serrano Serrinha Tuiuti São Paulo Paulista Paulicéia Sapucaí Anhembi "
         "Cabral Tiradentes Pixinguinha Cartola Noel Angola Congo Luanda Ilê Aiyê Olodum Orixá Orixás Oxalufã Ifá Aruanda Jurema Tupã Tupinambá").split()
contagem = collections.defaultdict(lambda: [0, 0])
for p, j in arqs():
    textos = [j.get("enredo") or ""] + [x for x in (j.get("sinopse") or []) if isinstance(x, str)]
    l = (j.get("samba") or {}).get("letra") or []
    if l and not gritada(l): textos += l
    for t in textos:
        for frase in re.split(r"[.!?:;\n\"“”]", t):
            ws = W.findall(frase)
            for w in ws[1:]:
                if len(w) < 3 or w.isupper(): continue
                c = contagem[w.lower()]; c[0] += 1; c[1] += w[0].isupper()
PROP = {k for k, (n, cap) in contagem.items() if n >= 3 and cap / n >= .8}
PROP |= {w.lower() for w in FIXOS}
# palavras comuns que só são nome próprio em certas expressões
AMBIG = {"rio", "salvador", "grande", "nossa", "senhora", "padre", "vila", "imperatriz", "império", "mocidade", "minas", "são", "santa", "santo",
         "mãe", "pai", "rei", "rainha", "princesa", "dona", "seu", "mar", "terra", "sol", "lua", "céu", "estrela", "luz", "paz", "amor", "povo",
         "samba", "carnaval", "escola", "avenida", "morro", "favela", "nação", "pátria", "baiana", "preto", "preta", "negro", "negra", "branco",
         "azul", "verde", "rosa", "ouro", "flor", "mata", "floresta", "cidade", "porto", "pedra", "ponte", "ilha", "união", "unidos", "tradição",
         "aurora", "vida", "fé", "glória", "saudade", "tempo", "senhor", "menino", "menina", "beija", "flor", "mangueira", "portela"}
PROP -= AMBIG
EXPR = [r"rio de janeiro", r"grande rio", r"nossa senhora( d[aeo]s? \w+)?", r"vila isabel", r"padre miguel", r"minas gerais", r"são paulo",
        r"(são|santa|santo) [a-záéíóúâêôãõç]+", r"salvador da bahia", r"imperatriz leopoldinense", r"império serrano", r"mocidade (independente|alegre)",
        r"beija-flor", r"estação primeira", r"terra santa", r"rio grande( do (sul|norte))?", r"rio (são francisco|negro|amazonas|tietê|paraíba)",
        r"mãe (menininha|preta|stella|beata)", r"dona (ivone|zica|neuma|santinha)", r"pai (joão|benedito)", r"zona (norte|sul|oeste|leste)", r"praça onze",
        r"cidade (maravilhosa|de deus)", r"morro da mangueira", r"seu (sete|zé)"]
EXPR_RX = re.compile(r"\b(" + "|".join(EXPR) + r")\b", re.I)
PREP = {"de", "da", "do", "das", "dos", "e"}
def expr_maius(m):
    return " ".join(w if w.lower() in PREP else "-".join(x[:1].upper() + x[1:] for x in w.split("-")) for w in m.group(0).split(" "))
GENER = {"unidos", "união", "acadêmicos", "grêmio", "escola", "estação", "primeira", "de", "do", "da", "dos", "das", "e", "gres", "independente", "sociedade", "recreativa"}
def nomes_escola(nome):
    ws = nome.split()
    out = {nome}
    k = max([i for i, w in enumerate(ws) if w.lower() in ("de", "do", "da", "dos", "das")] or [-1])
    if 0 <= k < len(ws) - 1: out.add(" ".join(ws[k + 1:]))
    if ws and ws[0].lower() not in GENER: out.add(ws[0])
    return out
def frase(l, extra=None):
    if not l.strip(): return l
    def tr(m):
        w = m.group(0); lw = w.lower()
        if lw in PROP or "-".join(x.capitalize() for x in lw.split("-")).lower() in PROP: return "-".join(x[:1].upper() + x[1:] for x in lw.split("-"))
        return lw
    s = W.sub(tr, l)
    s = EXPR_RX.sub(expr_maius, s)
    if extra: s = extra.sub(expr_maius, s)
    i = next((k for k, ch in enumerate(s) if ch.isalpha()), None)
    return s if i is None else s[:i] + s[i].upper() + s[i + 1:]
n = 0
for p, j in arqs():
    sb = j.get("samba") or {}
    l = sb.get("letra") or []
    if not l or not gritada(l): continue
    nm = [x for x in nomes_escola(j.get("nome") or "") if len(x) > 3]
    ex = re.compile(r"\b(" + "|".join(re.escape(x) for x in sorted(nm, key=len, reverse=True)) + r")\b", re.I) if nm else None
    sb["letra"] = [frase(x, ex) for x in l]; n += 1
    if len(sys.argv) > 2: open(p, "w").write(json.dumps(j, ensure_ascii=False, indent=1) + "\n")
    elif n <= 3: print(p, "\n  " + "\n  ".join(sb["letra"][:12]))
print(n, "letras convertidas;", len(PROP), "nomes próprios conhecidos")
