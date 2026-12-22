"""Gera data/carnavalescos.json, data/presidentes.json e data/interpretes.json: todos os carnavais de cada carnavalesco e de cada
presidente de escola no acervo, lidos de data/<chave>/index.json, data/<chave>/<escola>.json (presidente) e
classificacao.json. Rodado na publicação (pages.yml).
  p: { slug: { n: nome, l: [[chave, escola, nome da escola, enredo, colocação ou 0, marcas, [parceiros]]] } }
     marcas: "c" campeã, "r" rebaixada, "v" prévia (ainda não desfilou)
  x: { slug de outra grafia: slug principal }
O slug é o nome sem acentos, sem o que vem entre parênteses e sem letras dobradas ("Julio Mattos" e
"Júlio Matos" viram julio-matos); o site calcula o mesmo slug (slugCarnav em app.js).
uso: python3 carnavalescos.py <site>"""
import json, os, re, sys, unicodedata
from collections import Counter, defaultdict

D = os.path.join(sys.argv[1] if len(sys.argv) > 1 else "site", "data")

# grafias diferentes do mesmo nome nos livros e nas fontes antigas (variante -> forma usada no acervo).
# Só entram casos de erro de digitação ou de grafia; nomes parecidos de pessoas diferentes ficam separados.
GRAFIAS = {
    "Gabriel Nascimento": "Gabriel do Nascimento", "Joãsinho Trinta": "Joãosinho Trinta", "Joãozinho Trinta": "Joãosinho Trinta",
    "Joãozinho de Deus": "Joãosinho de Deus", "Geraldo Sobreiro": "Geraldo Sobreira", "Geraldo Cavalcanti": "Geraldo Cavalcante",
    "Sylvio Cunha": "Sílvio Cunha", "Wany Araújo": "Wani Araújo", "Luís Orlando": "Luiz Orlando",
    "Carlinhos D'Andrade": "Carlinhos de Andrade", "Carlinhos D’Andrade": "Carlinhos de Andrade",
    "Chico Espinosa": "Chico Spinoza", "Chico Spinosa": "Chico Spinoza", "Alexandre Lousada": "Alexandre Louzada",
    "Caê Rodrigues": "Cahê Rodrigues", "Amarildo Mello": "Amarildo de Mello", "Fran-sérgio": "Fran Sérgio",
    "Arnaldo Pederneira": "Arnaldo Pederneiras", "Odail Leocádio": "Odair Leocádio (Capixaba)", "John Ruben Ide": "John Rubens Ide",
    "Wilaon Paixão": "Wilson Paixão", "Ricardo Aquino": "Ricardo de Aquino", "Ney Roris": "Ney Roriz",
    "José Eugênio Silva": "José Eugênio da Silva", "Jaime Cesário": "Jaime Cezário", "Sérgio Kauzman": "Sérgio Kautzman",
    "Leandro Barbosa": "Leandro Barboza", "Jorge de Freitas": "Jorge Freitas", "Alex de Sousa": "Alex de Souza",
    "Paulo Meneses": "Paulo Menezes", "Edgley Cunha": "Edigley Cunha", "João Victor Araújo": "João Vitor Araújo",
    "Marcos Antônio Falleiros": "Marco Antônio Falleiros", "Marcos Antonio Faleiros": "Marco Antônio Falleiros",
    "Carlo Negri": "Carlos Negri", "Pedro Luiz Pinotti": "Pedro Luis Pinotti", "Pedro Luiz Pinoti": "Pedro Luis Pinotti",
    "Luis Fernando Reis": "Luiz Fernando Reis", "Vaniria Nejelski": "Vaníria Nejelschi", "Virgíio Ramos": "Virgílio Ramos",
    "Paulo Fuhror": "Paulo Fuhro", "Delmo de Moraes": "Delmo Moraes", "Troy Oliveri": "Troy Olivieri", "Bety Trindade": "Beth Trindade",
    "José Maria Zolesi": "José Maria Zolezi", "Hernane Siqueira": "Hernani Siqueira", "Oswaldo Luís": "Oswaldo Luiz (Deco)",
}
GRAFIAS_PRES = {
    "Farid Abrão David": "Farid Abrahão David", "Ovo Paes de Aguiar": "Ivo Paes de Aguiar", "Luiz Carlos Magalhães": "Luis Carlos Magalhães",
    "Marcelo Caliu Petrus Filho": "Marcelo Calil Petrus Filho", "Giovane Riente": "Giovanni Riente", "Ney Filard": "Ney Filardi",
    "Sidnei Carriuolo Antônio": "Sidnei Carrioulo Antonio", "Rivadávia Maya": "Rivadávia Maia", "José Lima Galvão": "José de Lima Galvão",
    "Eduardo Santos Teixeira": "Eduardo dos Santos Teixeira", "Padre Rosalvino Morán Viñayo": 'Rosalvino Moran Viñayo - "Padre Rosalvino"',
    "Moysés Antônio Coutinho Filho (Zezo)": "Moysés Antônio Coutinho (Zezo)",
}
# intérpretes: grafias do mesmo nome nos livros (variante -> forma usada no acervo)
GRAFIAS_INT = {"Nego": "Nêgo", "Zé Paulo": "Zé Paulo Sierra", "José Paulo Sierra": "Zé Paulo Sierra", "Ciganerei": "Ciganerey", "Cigareney": "Ciganerey",
               "Marquinho Art'Samba": "Marquinhos Art'Samba", "Marquinhos Art’Samba": "Marquinhos Art'Samba", "Pixuléh": "Pixulé",
               "Igor Viana": "Igor Vianna", "Ninno": "Nino do Milênio", "Nino": "Nino do Milênio", "Rhychahs": "Rixxah", "Rychahs": "Rixxah",
               "Celsinho Moddy": "Celsinho Mody", "Davi do Pandeiro": "David do Pandeiro", "Thiago Britto": "Thiago Brito"}
# o que não é uma pessoa (o site mostra como texto, sem link)
NAO_PESSOA = re.compile(r"^(comiss[ãa]o de carnaval|departamento|diretoria|de carnaval$|a turma|n[ãa]o informad|pastoras|coro\b|ala musical|equipe|diversos|v[áa]rios)", re.I)


def partes(t):
    """separa os nomes por vírgula, "e", "&" ou "/" fora de parênteses (o mesmo que linkCarnav em app.js)"""
    out, prof, ini, i = [], 0, 0, 0
    while i < len(t):
        ch = t[i]
        if ch == "(": prof += 1
        elif ch == ")": prof = max(0, prof - 1)
        elif not prof:
            m = re.match(r"(\s*[,;]\s*|\s+e\s+|\s*&\s*|\s*/\s*)", t[i:])
            if m:
                out.append(t[ini:i]); i += len(m.group(1)); ini = i; continue
        i += 1
    out.append(t[ini:])
    return [p.strip() for p in out if p.strip()]


def nomes(t):
    r = []
    for p in partes(t or ""):
        m = re.match(r"^Comiss[ãa]o de Carnaval\s*\((.*)\)\s*$", p, re.I)
        if m: r += nomes(m.group(1)); continue
        if NAO_PESSOA.match(p): continue
        r.append(re.sub(r"\s*\(in memori(am|an)\)", "", p, flags=re.I).strip())
    return r


def slug(n):
    n = re.sub(r"\(.*?\)", "", n)
    n = re.sub(r"\s*-?\s*[\"“][^\"”]*[\"”]", "", n)  # apelido entre aspas: Leandro Alves Martins - "Seu Leandro"
    n = unicodedata.normalize("NFD", n).encode("ascii", "ignore").decode().lower()
    n = re.sub(r"[^a-z ]", "", n)
    n = re.sub(r"(.)\1", r"\1", n)
    return "-".join(n.split())


def palavras(n):
    """todas as palavras do nome, incluindo o apelido entre parênteses ou aspas"""
    n = unicodedata.normalize("NFD", n).encode("ascii", "ignore").decode().lower()
    return set(re.sub(r"(.)\1", r"\1", w) for w in re.findall(r"[a-z]+", n)) - {"de", "da", "do", "dos", "das", "e", "seu", "jr", "filho"}


def juntar_apelidos(P, grafias, alias):
    """presidente registrado só pelo apelido ou com o nome incompleto ("Tomate", "Renato Remondini") vira a mesma pessoa
    do nome completo ("Renato Remondini Rodrigues - "Tomate"") quando os dois presidiram a mesma escola e só um nome serve"""
    pal = {s: set().union(*(palavras(g) for g in grafias[s])) for s in P}
    escolas = {s: {r[1] for r in l} for s, l in P.items()}
    mudou = True
    while mudou:  # de novo até nada mudar: juntar "Renato Remondini" ao nome completo libera "Tomate"
      mudou = False
      for s in sorted(P, key=lambda x: -len(pal[x])):
        if s not in P: continue
        cand = [c for c in P if c != s and escolas[s] & escolas[c] and pal[s] < pal[c]]
        # entre candidatos em que um contém o outro, fica o mais completo
        cand = [c for c in cand if not any(pal[c] < pal[d] for d in cand)]
        if len(cand) != 1: continue
        mudou = True
        c = cand[0]
        P[c] = sorted(P[c] + P.pop(s), key=lambda r: r[0])
        grafias[c].update({k: 0 for k in grafias.pop(s)})
        escolas[c] |= escolas[s]; pal[c] |= pal[s]; alias[s] = c
        for k, v in alias.items():
            if v == s: alias[k] = c


def gerar(campo, grafias_, saida):
    P, grafias, alias = defaultdict(list), defaultdict(Counter), {}
    for a in anos:
        ix = json.load(open(os.path.join(D, a, "index.json")))
        p = os.path.join(D, a, "classificacao.json")
        cl = json.load(open(p)) if os.path.exists(p) else {}
        for n in ix["noites"]:
            for e in n["escolas"]:
                txt = e.get(campo)
                if campo in ("presidente", "interprete"):
                    f = os.path.join(D, a, e["slug"] + ".json")
                    dd = json.load(open(f)) if os.path.exists(f) else {}
                    txt = dd.get("presidente") if campo == "presidente" else (dd.get("samba") or {}).get("interprete")
                    if txt: txt = re.sub(r"\s*\((participa[çc][ãa]o especial|int[ée]rprete|cantor|puxador)[^)]*\)", "", txt, flags=re.I)
                ns = nomes(txt)
                if not ns: continue
                c = cl.get(e["slug"]) or {}
                marcas = ("c" if c.get("pos") == 1 or c.get("campea") or c.get("dividido") else "") + ("r" if c.get("rebaixada") else "") + ("v" if ix.get("previa") else "")
                sl = []
                for nm in ns:
                    certo = grafias_.get(nm, nm)
                    s = slug(certo)
                    if not s: continue
                    if slug(nm) != s: alias[slug(nm)] = s
                    grafias[s][certo] += 1
                    sl.append(s)
                for s in dict.fromkeys(sl):
                    P[s].append([a, e["slug"], e["nome"], e.get("enredo") or "", c.get("pos") or 0, marcas, [x for x in dict.fromkeys(sl) if x != s]])
    if campo in ("presidente", "interprete"): juntar_apelidos(P, grafias, alias)
    # nome exibido: a grafia mais usada; no empate, a com mais acentos
    nome = {s: max(g.items(), key=lambda kv: (kv[1], sum(ch != unicodedata.normalize("NFD", ch)[0] for ch in kv[0])))[0] for s, g in grafias.items()}
    nome = {s: re.sub(r'\s+-\s+[\"“]([^\"”]+)[\"”]', r" (\1)", n) for s, n in nome.items()}  # Fulano - "Apelido" vira Fulano (Apelido)
    out = {"p": {s: {"n": nome[s], "l": l} for s, l in sorted(P.items())}, "x": dict(sorted(alias.items()))}
    json.dump(out, open(os.path.join(D, saida), "w"), ensure_ascii=False, separators=(",", ":"))
    print(saida, len(P), "pessoas,", sum(len(l) for l in P.values()), "carnavais,", len(alias), "grafias unificadas")


anos = json.load(open(os.path.join(D, "anos.json")))
gerar("carnavalesco", GRAFIAS, "carnavalescos.json")
gerar("presidente", GRAFIAS_PRES, "presidentes.json")
gerar("interprete", GRAFIAS_INT, "interpretes.json")
