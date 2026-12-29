#!/usr/bin/env python3
"""Reproduções do Spotify a partir da lista de um álbum copiada por uma pessoa -> site/data/streaming.json

O Spotify mostra as reproduções no álbum, mas não as entrega a programas. Então alguém abre o álbum,
copia a lista e cola em Actions > "Atualizar Spotify"; este script reconhece as escolas e grava.
Aceita a lista com ou sem quebras de linha (…221.322 3:45) e também linhas simples: "Tatuapé 221.322".
Só grava uma série se vierem todas as escolas dela e nenhum número for menor que o já publicado.

Uso: LISTA="texto" python3 tools/spotify_lista.py [site]      (ou o texto pela entrada padrão)
"""
import json, os, re, sys, unicodedata
from datetime import datetime, timedelta, timezone

SERIES = {"rj": "2027", "ouro": "ouro-2027", "prata": "prata-2027", "sp": "sp-2027", "sp-a1": "sp-a1-2027", "sp-a2": "sp-a2-2027"}
ALBUNS = [["rj"], ["ouro"], ["prata"], ["sp", "sp-a1", "sp-a2"]]
# parte do nome que basta para reconhecer a escola (sem acento, espaço nem sinal)
CURTO = {"grande-rio": "granderio", "mocidade": "mocidadeindependente", "mangueira": "mangueira", "beija-flor": "beijaflor",
         "paraiso-do-tuiuti": "tuiuti", "vila-isabel": "vilaisabel", "unidos-da-tijuca": "tijuca", "salgueiro": "salgueiro",
         "imperatriz-leopoldinense": "imperatrizleopoldinense", "viradouro": "viradouro", "uniao-de-marica": "marica",
         "unidos-do-jacarezinho": "jacarezinho", "porto-da-pedra": "portodapedra", "academicos-de-vigario-geral": "vigariogeral",
         "academicos-de-niteroi": "niteroi", "uniao-da-ilha": "uniaodailha", "unidos-da-ponte": "unidosdaponte", "unidos-de-bangu": "bangu",
         "academicos-de-santa-cruz": "santacruz", "inocentes-de-belford-roxo": "inocentes", "botafogo-samba-clube": "botafogo",
         "uniao-do-parque-acari": "acari", "unidos-de-padre-miguel": "unidosdepadremiguel", "academicos-do-tatuape": "tatuape",
         "mocidade-unida-da-mooca": "mooca", "camisa-verde-e-branco": "camisaverde", "estrela-do-terceiro-milenio": "milenio",
         "academicos-do-tucuruvi": "tucuruvi", "barroca-zona-sul": "barroca", "dragoes-da-real": "dragoes", "gavioes-da-fiel": "gavioes",
         "x-9-paulistana": "x9", "unidos-de-vila-maria": "vilamaria", "independente-tricolor": "independentetricolor",
         "unidos-de-santa-barbara": "santabarbara", "brinco-da-marquesa": "marquesa", "unidos-do-peruche": "peruche",
         "nene-de-vila-matilde": "vilamatilde", "unidos-de-sao-lucas": "saolucas", "primeira-da-cidade-lider": "cidadelider",
         "imperatriz-da-pauliceia": "pauliceia", "imperador-do-ipiranga": "ipiranga",
         "uniao-do-parque-curicica": "curicica", "unidos-da-vila-santa-tereza": "santatereza", "arrastao-de-cascadura": "cascadura",
         "renascer-de-jacarepagua": "renascer", "independentes-de-olaria": "olaria", "leao-da-zona-oeste": "leaodazona",
         "sereno-de-campo-grande": "sereno", "tubarao-de-mesquita": "mesquita", "academicos-do-engenho-da-rainha": "engenhodarainha",
         "mocidade-unida-do-santa-marta": "santamarta", "boi-da-ilha-do-governador": "boidailha", "unidos-de-cosmos": "cosmos",
         "academicos-da-rocinha": "rocinha", "academicos-do-cubango": "cubango", "academicos-da-abolicao": "abolicao",
         "alegria-do-vilar": "alegriadovilar", "lins-imperial": "linsimperial"}
NUM = r"\d{1,3}(?:[.,]\d{3})+|\d+"

def chave(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "", s)

def escolas(site, serie):
    i = json.load(open(os.path.join(site, "data", SERIES[serie], "index.json")))
    return [(e["slug"], e["nome"], e.get("enredo") or "") for n in i["noites"] for e in n["escolas"]]

def faixas(texto):
    """(texto da faixa, reproduções): uma por duração m:ss; sem durações, uma por linha."""
    t = texto.replace("\u00a0", " ").replace("\u202f", " ")
    t = re.sub(r"(camisa\s*12)(?=\d)", r"\1 ", t, flags=re.I)  # nome que termina em número, colado às reproduções
    out, ini = [], 0
    # número colado ou não na duração: "221.3223:45", "221.322 3:45"
    for m in re.finditer(r"(\d{1,3}(?:[.,]\d{3})+|(?<=\s)\d{1,3}(?=\s))\s*(\d{1,2}:\d\d)", t):
        out.append((t[ini:m.start()], int(re.sub(r"\D", "", m[1])))); ini = m.end()
    if out:
        return out
    for l in t.splitlines():
        m = re.search(rf"^(.*?\S)[\s:–-]+({NUM})$", l.strip())
        if m:
            out.append((m[1], int(re.sub(r"\D", "", m[2]))))
    return out

def reconhece(fs, lista):
    """{slug: n} das escolas da lista. O nome manda; o título do enredo só serve se nenhum nome aparecer."""
    achou, dupla = {}, []
    for txt, n in fs:
        c = chave(txt)
        k = {s: CURTO.get(s, chave(nome)) for s, nome, _ in lista if CURTO.get(s, chave(nome)) in c}
        if not k:
            k = {s: chave(enr)[:14] for s, _, enr in lista if len(chave(enr)) >= 5 and chave(enr)[:14] in c}
        if len(k) == 1:
            s = next(iter(k)); achou.setdefault(s, []).append(n)
        elif k:
            dupla.append(sorted(k))
    # a mesma escola em duas faixas com números diferentes: não dá para saber qual vale
    repete = [s for s, v in achou.items() if len(set(v)) > 1]
    return {s: v[0] for s, v in achou.items() if s not in repete}, repete, dupla

def aplica(d, texto, site, hoje):
    fs = faixas(texto); print(f"- {len(fs)} faixas lidas"); gravou = []
    sp = d.setdefault("spotify", {}); datas = sp.setdefault("datas", {})
    if "rj" in sp and "rj" not in datas:
        datas["rj"] = sp.get("data")
    por = {s: escolas(site, s) for s in SERIES}
    # o álbum colado é o que mais combina com a lista
    lidos = [(reconhece(fs, [e for s in a for e in por[s]]), a) for a in ALBUNS]
    (n, repete, dupla), album = max(lidos, key=lambda x: len(x[0][0]))
    for r in repete:
        print(f"- {r}: apareceu duas vezes com números diferentes")
    for k in dupla:
        print("- faixa com mais de uma escola possível:", ", ".join(k))
    for s in album:
        tem = {e[0]: n[e[0]] for e in por[s] if e[0] in n}
        falta = [e[1] for e in por[s] if e[0] not in n]
        if falta:
            if tem:
                print(f"- {s}: NÃO gravado, faltou", ", ".join(falta))
            continue
        menor = [k for k in tem if tem[k] < sp.get(s, {}).get(k, 0)]
        if menor:
            print(f"- {s}: NÃO gravado, número menor que o publicado em", ", ".join(menor)); continue
        sp[s] = tem; datas[s] = hoje; gravou.append(s)
        sp.get("fontes", {}).pop(s, None)  # o crédito valia para os números anteriores
        if s == "rj":
            sp["data"] = hoje
        print(f"- {s}: gravado, {len(tem)} escolas, {f'{sum(tem.values()):,}'.replace(',', '.')} reproduções")
    return gravou

if __name__ == "__main__":
    site = sys.argv[1] if len(sys.argv) > 1 else "site"
    arq = os.path.join(site, "data", "streaming.json")
    d = json.load(open(arq)); hoje = (datetime.now(timezone.utc) - timedelta(hours=3)).strftime("%Y-%m-%d")
    if not aplica(d, os.environ.get("LISTA") or sys.stdin.read(), site, hoje):
        raise SystemExit("Nada foi gravado: confira se a lista veio inteira, com a coluna de reproduções.")
    json.dump(d, open(arq, "w"), ensure_ascii=False, separators=(",", ":"))
