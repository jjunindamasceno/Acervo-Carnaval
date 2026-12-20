#!/usr/bin/env python3
"""Extrai dos Livros Abre-Alas antigos (1993–2006, escaneados; texto por OCR página a página) o conteúdo de cada
desfile, no mesmo formato dos anos 2007+ (histórico, roteiro, fantasias, alegorias, fichas, pesquisa).

Cada escola começa numa página de capa ("“ENREDO” / PRESIDENTE / Nome") e segue com as fichas técnicas
("FICHA TÉCNICA" + quesito), o "Histórico do Enredo" e o "Roteiro do Desfile". A escola de cada bloco é a que
aparece em "AGREMIAÇÃO G.R.E.S. ..." dentro dele.

uso: python3 livros_antigos_extrai.py <dir_txt> <ano> <arquivo> [<arquivo> ...]  > saida.json
     <dir_txt>/<arquivo>/p-NNN.txt   (as tabelas de fantasias, se houver, em <dir_txt>/<arquivo>/t-NNN.tsv)
"""
import glob, json, os, re, sys, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from livros_antigos import APELIDOS, chaves, escolas_do_ano  # noqa: E402

SITE = os.path.join(AQUI, "..", "site")


def norm(s):
    s = unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]+", " ", s).strip()


def ler(dirtxt, arquivo):
    out = {}
    for f in sorted(glob.glob(os.path.join(dirtxt, arquivo, "p-*.txt"))):
        p = int(re.search(r"p-(\d+)", f).group(1))
        out[p] = [l.rstrip() for l in open(f, errors="ignore").read().splitlines()]
    return out


def boa(l):
    """linha de texto de verdade (não ruído do OCR em vinhetas e bordas)"""
    t = l.strip()
    if len(t) < 2: return False
    letras = sum(c.isalpha() for c in t)
    if letras < max(2, len(t) * .55): return re.fullmatch(r"[\d\s.,:/ºª°()–-]{2,}", t) is not None and len(t) > 3
    pal = re.findall(r"[A-Za-zÀ-ÿ]{3,}", t)
    return bool(pal)


QUESITOS = [("samba", r"samba"), ("enredo", r"\benredo\b"), ("alegorias", r"alegori"), ("fantasias", r"fantasi"),
            ("bateria", r"bateria"), ("harmonia", r"harmonia"), ("evolucao", r"evolu"), ("conjunto", r"conjunto"),
            ("comissao", r"comiss"), ("casais", r"mestre|porta.?bandeira")]


def tipo_pagina(ls):
    topo = [norm(l) for l in ls if l.strip()][:9]
    t = " ".join(topo[:7])
    if any(x.startswith("mapa de horario") for x in topo): return ("fora", None)
    if not re.search(r"ficha\s*t\w*cnica", t) and any(x.split()[:1] == ["ficha"] for x in topo[:3]) and "agremia" in " ".join(topo[:6]):
        topo = [("ficha tecnica" if x.split()[:1] == ["ficha"] else x) for x in topo]; t = " ".join(topo[:7])
    if re.search(r"ficha\s*t\w*cnica", t):
        # o quesito vem logo abaixo do título, às vezes com ruído do OCR em volta
        i = next(k for k, x in enumerate(topo) if re.search(r"ficha\s*t\w*cnica", x))
        janela = " ".join(topo[i:i + 6])
        janela = janela[:janela.find("agremia")] if "agremia" in janela else janela
        for q, rx in QUESITOS:
            if re.search(rx, janela): return ("ficha", q)
        return ("ficha", None)
    if any(x.startswith(("historico", "sinopse")) and len(x) < 40 for x in topo[:3]): return ("historico", None)
    if any(x.startswith("justificativa") and len(x) < 40 for x in topo[:3]): return ("justificativa", None)
    if any(x.startswith("roteiro do desfile") for x in topo[:3]): return ("roteiro", None)
    curtas = [l for l in ls if boa(l)]
    if any(norm(l) == "presidente" for l in curtas[:8]) and len(curtas) <= 12: return ("capa", None)
    # capa sem o rótulo PRESIDENTE: "G.R.E.S. NOME / “ENREDO” / NOME DO PRESIDENTE", poucas linhas
    if curtas and re.match(r"^\W*g\s?r\s?e\s?s\b", norm(curtas[0])) and len(curtas) <= 8 and any("“" in l or '"' in l for l in curtas[:6]): return ("capa", None)
    return ("corpo", None)


def escola_do_texto(ls, escolas):
    t = norm(" ".join(ls))
    for m in re.finditer(r"(g\s?r\s?e\s?s|agremia\w*|escola de samba)\s+((\w+\s+){0,7})", t):
        trecho = m.group(2)
        for e in escolas:
            for k in chaves(e):
                if k in trecho: return e["slug"]
    return None


def blocos(pags, escolas):
    """[(slug, [páginas])] na ordem do livro"""
    tipos = {p: tipo_pagina(ls) for p, ls in pags.items()}
    inicios = [p for p in sorted(pags) if tipos[p][0] == "capa"]
    out = []
    for i, s in enumerate(inicios):
        fim = inicios[i + 1] if i + 1 < len(inicios) else max(pags) + 1
        ps = [p for p in range(s, fim) if p in pags]
        cont = {}
        cab = [l for l in pags[s] if boa(l)]
        k = next((i for i, l in enumerate(cab) if norm(l).startswith("presidente") or norm(l).startswith("presidente")), len(cab))
        topo = norm(" ".join(cab[:k]))
        for e in escolas:
            if any(c in topo for c in chaves(e)): cont[e["slug"]] = cont.get(e["slug"], 0) + 50 + len(max(chaves(e), key=len))
        for p in ps:
            sl = escola_do_texto(pags[p], escolas)
            if sl: cont[sl] = cont.get(sl, 0) + 1
        slug = max(cont, key=cont.get) if cont else None
        # capa não reconhecida no meio do bloco: outra escola aparece em 3+ páginas "G.R.E.S." seguidas -> divide
        seq = [(p, escola_do_texto(pags[p], escolas)) for p in ps]
        corte = None
        for j, (p, sl) in enumerate(seq):
            if sl and sl != slug and sum(1 for _, x in seq[j:j + 8] if x == sl) >= 3:
                antes = [q for q, x in seq[:j] if x == slug]
                corte = (antes[-1] + 1) if antes else p; novo = sl; break
        if corte and corte > ps[0]:
            out.append((slug, [p for p in ps if p < corte], tipos))
            out.append((novo, [p for p in ps if p >= corte], tipos))
        else:
            out.append((slug, ps, tipos))
    return out


def paragrafos(ls):
    ps, cur = [], ""
    for l in ls:
        t = l.strip()
        if not t:
            if cur: ps.append(cur); cur = ""
            continue
        if re.fullmatch(r"\d{1,3}", t): continue
        cur = (cur[:-1] if cur.endswith("-") else cur + " ") + t if cur else t
        if re.search(r"[.!?:”\"]$", t) and len(t) < 60:
            ps.append(cur); cur = ""
    if cur: ps.append(cur)
    return [re.sub(r"\s+", " ", p).strip() for p in ps if len(p.strip()) > 1]


def capa(ls):
    curtas = [l.strip() for l in ls if boa(l)]
    i = next((k for k, l in enumerate(curtas) if norm(l) == "presidente"), None)
    enredo = " ".join(curtas[:i]).strip(' "“”') if i else ""
    pres = curtas[i + 1] if i is not None and i + 1 < len(curtas) else ""
    return re.sub(r"\s+", " ", enredo), pres


CAMPOS = [  # rótulo na ficha -> chave
    ("carnavalesco", r"^carnavalesco"), ("autores_enredo", r"^autor\W*e?s?\W* do enredo"),
    ("autores_sinopse", r"^autor\W*e?s?\W* da sinopse"), ("roteiro_por", r"^elaborador"),
    ("figurinista", r"^criador\W*\w*\W* das fantasias"), ("cenografo", r"^criador\W*\w*\W* das alegorias"),
    ("barracao", r"^local do barrac"), ("diretor_barracao", r"^diretor respons\w+ pelo barrac"),
    ("autores_samba", r"^autor\W*e?s?\W* do samba"), ("presidente_compositores", r"^presidente da ala"),
    ("diretor_bateria", r"^diretor\W*(geral )?de bateria"), ("ritmistas", r"^(total|numero) de (componentes|ritmistas)"),
    ("diretor_harmonia", r"^diretor\W*(geral )?de harmonia"), ("interprete", r"^(puxador|interprete)"),
    ("diretor_evolucao", r"^diretor\W*(geral )?de evolu"), ("componentes", r"^(numero|total) de componentes da (agremia|escola)"),
    ("comissao_resp", r"^respons\w+ pela comiss"), ("coreografo", r"^core\w+grafo"),
    ("mestre_sala", r"^1\W*\w*\s*mestre\W*sala"), ("porta_bandeira", r"^1\W*\w*\s*porta\W*bandeira"),
    ("diretor_carnaval", r"^diretor\W*(geral )?de carnaval"), ("vice_carnaval", r"^vice\W*presidente de carnaval"),
]
NAO_VALOR = re.compile(r"^(idade|nome|n[ºo°]|agremia|ficha|outras inform|livro|autor|editora|ano|p[aá]ginas|g\.?r\.?e\.?s|outr[oa]s|total|n[uú]mero|principa|instrumentista|diretor|respons|local|criador|presidente|vice|1[ºª°]|2[ºª°])", re.I)
SEM_VALOR = re.compile(r"^(n[ãa]o (existe|h[áa]|tem|consta)|nenhum|inexistente|-+)$", re.I)


def campos_ficha(ls):
    out = {}
    ls = [l for l in ls if l.strip()]
    for i, l in enumerate(ls):
        n = norm(l)
        for k, rx in CAMPOS:
            if k in out or not re.search(rx, n): continue
            v = l.split(":", 1)[1].strip() if ":" in l and len(l.split(":", 1)[1].strip()) > 2 else ""
            if not v:
                for nx in ls[i + 1:i + 3]:
                    if any(re.search(r2, norm(nx)) for _, r2 in CAMPOS) or NAO_VALOR.match(nx.strip()): break
                    if re.fullmatch(r"[A-ZÀ-Ý0-9\s()/º]+", nx.strip()) and len(nx.strip()) > 14: break  # outro rótulo em maiúsculas
                    if boa(nx) and len(nx.strip()) < 90: v = nx.strip(); break
            if v and (NAO_VALOR.match(v) or SEM_VALOR.match(v.strip(" .")) or any(re.search(r2, norm(v)) for _, r2 in CAMPOS)): v = ""
            if v and not v.isupper() or (v and len(v) < 50):
                out[k] = re.sub(r"\s+", " ", v).strip(" |")
    return out


def bibliografia(ls):
    """linhas da tabela de livros consultados (ficha de enredo)"""
    i = next((k for k, l in enumerate(ls) if re.search(r"livro\s+autor\s+editora", norm(l))), None)
    if i is None: i = next((k for k, l in enumerate(ls) if norm(l).startswith("ano paginas")), None)
    if i is None: return []
    out = []
    for l in ls[i + 1:]:
        n = norm(l)
        if n.startswith("outras informacoes") or re.search(r"ficha\s*t\w*cnica", n): break
        t = re.sub(r"^[^A-Za-zÀ-ÿ]{0,4}\S{0,2}\s*\|\s*", "", l.strip())
        t = re.sub(r"^[a-zA-Z«&]{1,2}\s*[|)]\s*", "", t)
        t = re.sub(r"^(?:[^\wÀ-ÿ\s]{1,3}|[\wÀ-ÿ]{1,2}\W?)\s+(?=[A-ZÀ-Ý])", "", t)  # letras soltas da lombada "PESQUISA BIBLIOGRÁFICA"
        if boa(t) and len(t) > 8 and not n.startswith(("ano ", "edicao", "consultadas")): out.append(t.strip())
    return out


def roteiro_cards(ls):
    """roteiro em linhas (como roteiroTexto dos anos 2007+), sem número de página e ruído"""
    return [re.sub(r"\s+", " ", l).strip() for l in ls if boa(l) and not re.fullmatch(r"\s*\d{1,3}\s*", l)]


def fantasias_texto(ls):
    """linhas da tabela "Dados sobre as fantasias de alas": Nº | fantasia | representa | ala | responsável | ano"""
    out = []
    for l in ls:
        m = re.match(r"^\s*(\d{1,2})\s*[|I]?\s*(.+?)\s*$", l)
        if not m or len(m.group(2)) < 4: continue
        resto = m.group(2)
        ano = re.search(r"\b(19[0-9]{2})\s*$", resto)
        celulas = [c.strip() for c in re.split(r"\s*\|\s*", resto[:ano.start()] if ano else resto) if c.strip()]
        out.append({"num": int(m.group(1)), "linha": re.sub(r"\s*\|\s*", " · ", resto[:ano.start()] if ano else resto).strip(" ·"),
                    "ano": ano.group(1) if ano else None, "celulas": celulas})
    return out


def escola(slug, ps, tipos, pags):
    sec = {k: [] for k in ("historico", "roteiro", "justificativa")}
    fichas = {q: [] for q, _ in QUESITOS}
    paginas = {}
    cur = None
    enredo, presidente = capa(pags[ps[0]])
    for p in ps[1:]:
        t, q = tipos[p]
        if t == "ficha": cur = ("ficha", q or (cur[1] if cur and cur[0] == "ficha" else None))
        elif t in ("historico", "roteiro", "justificativa"): cur = (t, None)
        elif t == "capa" or t == "fora": cur = None
        if not cur: continue
        ls = pags[p]
        if cur[0] == "ficha":
            if t == "ficha":  # tira o cabeçalho (FICHA TÉCNICA / quesito / AGREMIAÇÃO / G.R.E.S. ...)
                k = next((i for i, l in enumerate(ls[:16]) if re.match(r"^\W*g\s?r\s?e\s?s\b", norm(l))), None)
                if k is None: k = next((i for i, l in enumerate(ls[:16]) if "agremia" in norm(l)), -1)
                ls = ls[k + 1:]
            if cur[1]: fichas[cur[1]] += ls; paginas.setdefault(cur[1], p)
        else:
            corpo = ls
            if t == cur[0]:  # tira o título da seção
                k = next((i for i, l in enumerate(ls) if norm(l).startswith(("historico", "sinopse", "justificativa", "roteiro do desfile")) and len(l) < 40), -1)
                corpo = ls[k + 1:]
            sec[cur[0]] += corpo; paginas.setdefault(cur[0], p)
    campos = {}
    for q in fichas: campos.update({k: v for k, v in campos_ficha(fichas[q]).items() if k not in campos})
    hist = paragrafos([l for l in sec["historico"] if boa(l) or not l.strip()])
    fant = fantasias_texto(fichas["fantasias"])
    return {"slug": slug, "paginas": [ps[0], ps[-1]], "secoes": paginas, "enredo": enredo, "presidente": presidente,
            "campos": campos, "pesquisa": bibliografia(fichas["enredo"]), "historico": hist,
            "roteiro": roteiro_cards(sec["roteiro"]), "fantasias": fant,
            "justificativa": paragrafos([l for l in sec["justificativa"] if boa(l) or not l.strip()]),
            "fichas": {q: [l.strip() for l in v if boa(l)] for q, v in fichas.items() if q not in ("enredo", "fantasias")}}


def main():
    dirtxt, ano, arquivos = sys.argv[1], sys.argv[2], sys.argv[3:]
    escolas = escolas_do_ano(SITE, ano)
    res = {}
    for a in arquivos:
        pags = ler(dirtxt, a)
        for slug, ps, tipos in blocos(pags, escolas):
            if not slug:
                print(f"{a}: bloco sem escola nas páginas {ps[0]}–{ps[-1]}", file=sys.stderr); continue
            r = escola(slug, ps, tipos, pags); r["arquivo"] = a
            res[slug] = r
    json.dump(res, sys.stdout, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
