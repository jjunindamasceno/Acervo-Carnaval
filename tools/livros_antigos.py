"""Lê os Livros Abre-Alas antigos (1988–2006, cópias escaneadas do acervo de memória do carnaval) a partir do texto
de OCR página a página e separa o que é de cada escola.

Passo 1 (paginas): descobre a escola de cada página pelo nome que aparece no topo ("Agremiação G.R.E.S. ...",
"G.R.E.S. ..."), comparado com as escolas que desfilaram naquele ano no acervo. Páginas sem nome herdam a escola
da página anterior. Saída: tools/livros_antigos/<ano>.json  { arquivo: {escola: [páginas]} }
Passo 2 (fichas): nas páginas "FICHA TÉCNICA <quesito>" lê os campos curtos (presidente, carnavalesco,
intérprete, diretores, casal, comissão de frente...).

uso: python3 livros_antigos.py <dir_txt> <site> <ano> <arquivo> [<arquivo> ...]
     <dir_txt>/<arquivo>/p-NNN.txt
"""
import glob, json, os, re, sys, unicodedata
from collections import Counter

def norm(s):
    s = unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]+", " ", s).strip()

# formas curtas/antigas dos nomes que aparecem nos livros
APELIDOS = {
    "mocidade": ["mocidade independente", "padre miguel"], "beija-flor": ["beija flor"], "mangueira": ["mangueira"],
    "salgueiro": ["salgueiro"], "portela": ["portela"], "imperatriz-leopoldinense": ["imperatriz"],
    "vila-isabel": ["vila isabel"], "uniao-da-ilha": ["uniao da ilha"], "unidos-da-tijuca": ["unidos da tijuca"],
    "imperio-serrano": ["imperio serrano"], "estacio-de-sa": ["estacio"], "caprichosos-de-pilares": ["caprichosos"],
    "grande-rio": ["grande rio"], "viradouro": ["viradouro"], "unidos-da-ponte": ["unidos da ponte"],
    "tradicao": ["tradicao"], "sao-clemente": ["sao clemente"], "unidos-da-villa-rica": ["villa rica", "vila rica"],
    "porto-da-pedra": ["porto da pedra"], "unidos-do-cabucu": ["cabucu"], "em-cima-da-hora": ["em cima da hora"],
    "lins-imperial": ["lins imperial"], "arranco": ["arranco"], "academicos-de-santa-cruz": ["santa cruz"],
    "acadêmicos-do-cubango": ["cubango"], "jacarezinho": ["jacarezinho"], "unidos-de-vila-isabel": ["vila isabel"],
    "paraiso-do-tuiuti": ["tuiuti"], "rocinha": ["rocinha"], "academicos-da-rocinha": ["rocinha"],
    "inocentes-de-belford-roxo": ["inocentes"], "unidos-do-jacarezinho": ["jacarezinho"], "santa-cruz": ["santa cruz"],
}

def chaves(e):
    ks = {norm(e["nome"])} | set(APELIDOS.get(e["slug"], []))
    return sorted(ks, key=len, reverse=True)

def escolas_do_ano(site, ano):
    ix = json.load(open(os.path.join(site, "data", ano, "index.json")))
    return [e for n in ix["noites"] for e in n["escolas"]]

def paginas(dirtxt, arquivo, escolas):
    fs = sorted(glob.glob(os.path.join(dirtxt, arquivo, "p-*.txt")))
    atual, out = None, {}
    for f in fs:
        p = int(re.search(r"p-(\d+)", f).group(1))
        topo = norm(" ".join(l for l in open(f, errors="ignore").read().splitlines()[:14] if l.strip()))
        achou = None
        # nome após G R E S / agremiação no topo da página
        for e in escolas:
            for k in chaves(e):
                if re.search(r"(g\s?r\s?e\s?s|agremia\w*|escola de samba)\W{0,4}(\w+\W+){0,3}" + re.escape(k), topo) or (k in topo and len(k) > 9):
                    achou = e["slug"]; break
            if achou: break
        if achou: atual = achou
        if atual: out.setdefault(atual, []).append(p)
    return out

ROTULOS = [  # campo do site, padrões do rótulo na ficha
    ("presidente", r"^presidente( da (agremia|escola)\w*)?\s*:?\s*$"),
    ("vice_carnaval", r"^vice.?presidente de carnaval"),
    ("diretor_carnaval", r"^diretor.?(geral )?de carnaval"),
    ("carnavalesco", r"^carnavalesco"),
    ("autores_samba", r"^autor\W*e?s?\W*do samba"),
    ("interprete", r"^(interprete|puxador)"),
    ("diretor_bateria", r"^diretor.?geral de bateria"),
    ("diretor_harmonia", r"^diretor.?geral de harmonia"),
    ("diretor_evolucao", r"^diretor.?geral de evolu"),
    ("comissao_frente", r"^respons\w+ pela comiss"),
    ("mestre_sala", r"^1\W*\w*\s*mestre.?sala"),
    ("porta_bandeira", r"^1\W*\w*\s*porta.?bandeira"),
    ("figurinista", r"^criador\W*es?\W* das fantasias"),
    ("cenografo", r"^criador das alegorias"),
]
VAZIO = re.compile(r"^(idade|ver |nome|n\W|agremia|ficha|outras inform|\W*$)", re.I)

def fichas(dirtxt, arquivo, pags):
    res = {}
    for p in pags:
        L = [l.strip() for l in open(os.path.join(dirtxt, arquivo, f"p-{p:03d}.txt"), errors="ignore").read().splitlines() if l.strip()]
        if not any("ficha t" in norm(l) for l in L[:6]): continue
        for i, l in enumerate(L):
            n = norm(l)
            for campo, rx in ROTULOS:
                if campo in res or not re.search(rx, n): continue
                v = l.split(":", 1)[1].strip() if ":" in l and len(l.split(":", 1)[1].strip()) > 2 else (L[i + 1] if i + 1 < len(L) else "")
                if v and not VAZIO.match(norm(v)) and len(v) < 120: res[campo] = (v, p)
    return res

def main():
    dirtxt, site, ano, arquivos = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
    escolas = escolas_do_ano(site, ano)
    out = {}
    for a in arquivos:
        pg = paginas(dirtxt, a, escolas)
        out[a] = {s: {"paginas": [min(v), max(v)], "ficha": fichas(dirtxt, a, v)} for s, v in pg.items()}
    print(json.dumps(out, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main()
