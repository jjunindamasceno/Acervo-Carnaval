"""Série Prata 2027 (prévia): ordem do sorteio de 20/07/2026, enredos, equipe, apresentação do enredo e sambas já escolhidos.
Fontes: Apoteose.com (ordem e enredos), Voz das Comunidades (ordem), CARNAVALESCO e Samba na Intendente (enredos, equipe, letras, artes).
uso: python3 -I tools/prata_2027.py <posts.json do Samba na Intendente, com os htmls em sni/> <pasta das artes> <site>"""
import json, re, sys, html, glob, os
from PIL import Image
POSTS, ARTES, SITE = sys.argv[1:4]; K = "prata-2027"; D = f"{SITE}/data/{K}"; os.makedirs(D, exist_ok=True)
ORD = "https://apoteose.com/carnaval-2027/ordem-dos-desfiles/"; ENR = "https://apoteose.com/carnaval-2027/"
raw = [p for f in sorted(glob.glob(f"{os.path.dirname(POSTS)}/sni/p[123].json")) for p in json.load(open(f))]
def post(t):
    l = [p for p in raw if t.lower() in html.unescape(p["title"]["rendered"]).lower()]; assert l, t; return l[0]
def paragrafos(t, ini=None, fim=None):
    c = re.sub(r"<br\s*/?>\n?", "\n", post(t)["content"]["rendered"]); ps = [html.unescape(re.sub("<[^>]+>", "", x)).strip() for x in re.split(r"</?p[^>]*>", c)]; ps = [x for x in ps if x]
    if ini: ps = ps[next(i for i, x in enumerate(ps) if x.startswith(ini)):]
    if fim: ps = ps[:next(i for i, x in enumerate(ps) if x.startswith(fim))]
    return ps
def letra(t, ini, junto=False):
    c = re.sub(r"<br\s*/?>\n?", "\n", post(t)["content"]["rendered"])
    if junto: c = re.sub(r"</p>\s*<p[^>]*>", "\n", re.sub(r"<p[^>]*>\s*(?=<p)", "<p>\n</p>", c)) # cada verso num <p>; <p> vazio separa as estrofes
    c = html.unescape(re.sub("<[^>]+>", "", c.replace("</p>", "\n\n")))
    c = c[c.index(ini):]; L = []
    for x in (y.strip() for y in c.split("\n")):
        if x or (L and L[-1]): L.append(x)
    while L and not L[-1]: L.pop()
    return L
NOMES = "Estácio Ismael Leopoldina Luiz Tabajara Ouro Beija Flor".split()
def minusculas(L):
    r = []
    for x in L:
        y = x.lower(); y = y[:1].upper() + y[1:]
        for n in NOMES: y = re.sub(rf"\b{n.lower()}\b", n, y)
        r.append(y.replace("galo de Ouro", "Galo de Ouro"))
    return r
# slug: (nome, enredo, carnavalesco, presidente, intérprete, apresentação, arte, extra da ficha)
A = "(Texto de apresentação do enredo publicado pelo blog Samba na Intendente. Não é a sinopse completa.)"
E = {
"unidos-de-lucas": ("", "Bem no Compasso, o Galo Entoa a Mais Bela Melodia do Estácio!", "Lucas Lopes", "", "", None, None, ["Enredista: Paulo Neto"]),
"rosa-de-ouro": ("", "Salve Jorge: na Força do Santo Guerreiro, a Fé Conduz o Rosa de Ouro", "Cátia Calixto", "Nilce Fran", "Lissandra Maria", None, None, []),
"uniao-do-parque-curicica": ("", "Nzinga Mbandi: Uma Guerreira em Pele de Rainha, a Dona do Trono da Matamba", "", "", "", ("enredo da União do Parque Curicica", "Das terras", "TEXTO"), "curicica", ["Texto do enredo: Pablo Azevedo e Renato Vieitas"]),
"unidos-da-vila-santa-tereza": ("", "João de Camargo: O Preto Velho de Luz de Sorocaba", "", "", "", ("enredo da Vila Santa Tereza", None, None), "vst", []),
"arrastao-de-cascadura": ("", "Macumba", "Maicon William", "Armênio Erthal", "", None, "arrastao", ["Enredista: Claudio Rocha"]),
"renascer-de-jacarepagua": ("", "A Renascer Será a Voz Dessas Mulheres… Que Nunca Mais Serão Silenciadas", "", "Dedé Augusto", "", None, None, []),
"independentes-de-olaria": ("", "Corta a Fita, Acende a Marquise! O Filme Continua em Olaria", "Raphael Ladeira", "", "", None, "olaria", []),
"leao-da-zona-oeste": ("Leão da Zona Oeste", "Alma Cigana: O Rugir do Destino", "", "", "", None, None, []),
"sereno-de-campo-grande": ("", "De Okaranti a Campo Grande: A História do Velho Oeste Carioca", "", "André Baiacu", "", ("enredo da Sereno", None, None), "sereno", []),
"tradicao": ("", "Saravá, Velha Guarda: A Espinha Dorsal do Samba", "Leandro Valente", "Raphaela Nascimento", "", ("enredo da Tradição para", "O Condor", None), "tradicao", []),
"tubarao-de-mesquita": ("", "Santa Luzia: Fé, Luz e Devoção", "", "", "", None, None, []),
"academicos-do-engenho-da-rainha": ("", "O Fio d’Água do Quilombo", "Levi Cintra", "Paulo Henrique (PH)", "", ("Confira o logo do enredo do Engenho", "Livremente", "🤍"), "engenho", ["Pesquisa e desenvolvimento do enredo: Osmar Igbodê e Raphael Homem"]),
"imperio-da-tijuca": ("", "Anastácia", "", "Thiago Carvalho", "", None, None, []),
"mocidade-unida-do-santa-marta": ("", "Quando o Rei Pisou no Morro, a Favela Virou Pop: Somos Donos da Nossa História", "Carila Matzenbacher", "", "Raí", None, None, []),
"boi-da-ilha-do-governador": ("", "Na Voz do Povo, um Canto Chamado Elymar", "Leandro Mourão e Vitor Mourão", "", "Thiago Brito", ("enredo do Boi da Ilha para 2027", None, None), "boi", []),
"flamanguaca": ("", "A Andança do Cabra Manguaceiro pelo Nordeste Festeiro", "", "", "", None, None, []),
"unidos-de-cosmos": ("", "Zé Pilintra do Catimbó: O Mestre Curandeiro, Amigo e Protetor", "", "Souza Júnior", "", ("enredo da Unidos de Cosmos", None, None), "cosmos", []),
"imperio-da-uva": ("", "Cuida do Mar pra Mim: Um Mergulho na Busca por um Amanhã", "", "", "", None, None, []),
"academicos-da-rocinha": ("", "Sou Império, Sou Unidos e Jovem, a Borboleta a Caminho da Glória", "", "", "", None, None, []),
"academicos-do-cubango": ("", "Da Lama Nasce a Vida, da Terra Brota a Cura: A Cubango Canta a Realeza da Tia Preta", "", "Patrícia Cunha", "", None, "cubango", []),
"academicos-da-abolicao": ("", "Sikán: A Voz da Abolição Que Não Se Cala", "Plínio Santtos", "", "", None, None, []),
"alegria-do-vilar": ("", "Um Conto de Fábulas", "", "Júnior Reis", "", ("Um conto de f", None, None), "vilar", []),
"feitico-carioca": ("", "A Mãe do Bispo e Até Floriano Sentem Orgulho, Sim, da Broadway Tupiniquim: Cinelândia", "Jean Rodrigues", "", "", ("enredo do Feitiço", "A Cinelândia", None), "feitico", []),
"lins-imperial": ("", "Lalú de Ouro: Um Rei Coroado na Folia", "Agnaldo Corrêa e Lucas Abelha", "Flávio Mello", "", None, "lins", ["Enredista: Arnaldo César Roque (Kitalesi)"]),
}
SAMBA = {
"rosa-de-ouro": ("samba campeão da Rosa", "Já é alvorada", False, "Victor Rangel, Fernando Gaguinho, Herval Neto, Edson de Jesus, Gigi da Estiva, Marcello Batistta e Renne Barbosa"),
"mocidade-unida-do-santa-marta": ("Parceria de Pato Roco", "Quando o Rei pisou no morro…\n", False, "Jone Rodrigues, Basílio, Fio Cabral, Teo Dimeriti, Anderson Feife, Renatinho, Dinho Prateado e Pato Roco"),
"unidos-de-lucas": ("define samba-enredo em homenagem a Luiz", "SALVE O MEU", True, "Kaique Gigante, Lê Lima, Vinícius Ferreira, Lucas Macedo e Rafael Gigante"),
}
LINK = {"unidos-de-lucas": "define samba-enredo em homenagem a Luiz", "rosa-de-ouro": "samba campeão da Rosa", "uniao-do-parque-curicica": "enredo da União do Parque Curicica", "unidos-da-vila-santa-tereza": "enredo da Vila Santa Tereza", "arrastao-de-cascadura": "anuncia enredo “MACUMBA", "renascer-de-jacarepagua": "apresenta enredo de forte impacto", "independentes-de-olaria": "enredo da Independentes de Olaria", "sereno-de-campo-grande": "enredo da Sereno", "tradicao": "enredo da Tradição para", "academicos-do-engenho-da-rainha": "Confira o logo do enredo do Engenho", "mocidade-unida-do-santa-marta": "Parceria de Pato Roco", "boi-da-ilha-do-governador": "enredo do Boi da Ilha para 2027", "unidos-de-cosmos": "enredo da Unidos de Cosmos", "academicos-do-cubango": "Tia Preta é", "academicos-da-abolicao": "Plinio Santos", "alegria-do-vilar": "Um conto de f", "feitico-carioca": "enredo do Feitiço", "lins-imperial": "Lalú de Ouro", "imperio-da-tijuca": "Império da Tijuca reforça"}
nomes, cores = {}, {}
for f in sorted(glob.glob(f"{SITE}/data/*/index.json"), key=lambda f: f.split("/")[-2][-4:]):
    k = f.split("/")[-2]
    if k.startswith("sp-") or k == K: continue
    for n in json.load(open(f))["noites"]:
        for e in n["escolas"]: nomes[e["slug"]] = e["nome"]; cores[e["slug"]] = e.get("cores") or cores.get(e["slug"])
IM = json.load(open(f"{SITE}/data/imagens.json")); I = IM.setdefault(K, {}); CR = json.load(open("tools/creditos_imagens.json"))
def escudo(s):
    for a in sorted((a for a in IM if isinstance(IM[a], dict) and re.fullmatch(r"(ouro-|prata-)?\d{4}", a) and a != K), key=lambda a: a[-4:], reverse=True):
        if (IM[a].get(s) or {}).get("escudo"): return IM[a][s]["escudo"]
L = list(E); noites = []
for dia, nome, grupo in (("2027-02-12", "Sexta-feira, 12/02/2027", L[:12]), ("2027-02-13", "Sábado, 13/02/2027", L[12:])):
    es = []
    for i, s in enumerate(grupo, 1):
        n, enr, carn, pres, inter, ap, arte, extra = E[s]; n = n or nomes[s]; c = cores.get(s) or ["#c9a227"]
        es.append({"slug": s, "nome": n, "enredo": enr, "carnavalesco": carn, "cores": c, "capa": None, "ordem": i})
        sin = [A] + [x for p in paragrafos(*ap) for x in p.split("\n") if x.strip()] if ap else []
        sa = {"ficha": [], "autores": "", "interprete": inter, "letra": [], "notas": [], "justificativa": []}
        if s in SAMBA:
            t, ini, junto, aut = SAMBA[s]; l = letra(t, ini, junto); sa.update(autores=aut, fonteLetra="da publicação do blog Samba na Intendente", letra=minusculas(l) if junto else l)
        prof = [x for x in (pres and f"Presidente: {pres}", carn and f"Carnavalesco: {carn}", inter and f"Intérprete: {inter}") if x] + extra
        url = post(LINK[s])["link"] if s in LINK else ENR
        web = {"escola": url, "rotulo": "Publicação no Samba na Intendente" if s in LINK else "Enredos de 2027 na Apoteose", "fonte": ("Samba na Intendente e " if s in LINK else "") + "Apoteose.com, “Carnaval 2027”", "fonteLetra": "",
               "nota": "Carnaval ainda não aconteceu. Ordem de desfile: sorteio da Superliga em 20/7/2026 (Apoteose.com e Voz das Comunidades)." + (" A escola desfilou até 2026 como Leão de Quintino." if s == "leao-da-zona-oeste" else "")}
        json.dump({"nome": n, "slug": s, "nomeLivro": n, "presidente": pres, "cores": c, "enredo": enr, "carnavalesco": carn, "capa": None, "logo": None, "paginaInicial": None, "paginaFinal": None, "paginas": {}, "historico": [],
                   "sinopse": sin, "justificativa": [], "pesquisa": [], "roteiro": [], "roteiroTexto": [], "alegorias": [], "fantasias": [], "casais": [], "samba": sa, "ficha": {"profissionais": prof}, "links": {}, "modelo": "web", "pdf": None,
                   "web": web, "noite": dia, "noiteNome": nome, "ordem": i}, open(f"{D}/{s}.json", "w"), ensure_ascii=False, indent=1)
        r = {}
        if escudo(s): r["escudo"] = escudo(s)
        if arte:
            p = f"img/{K}/{s}"; os.makedirs(f"{SITE}/{p}", exist_ok=True); im = Image.open(f"{ARTES}/{arte}.bin").convert("RGB")
            for suf, mx, q in (("", 900, 84), (".m", 600, 80)):
                x = im.copy(); x.thumbnail((mx, mx * 1.5), Image.LANCZOS); x.save(f"{SITE}/{p}/capa{suf}.webp", quality=q, method=6)
            r.update(capa=f"{p}/capa.webp", capaM=f"{p}/capa.m.webp"); CR.setdefault("capas", {})[f"{K}/{s}"] = f"Divulgação da escola, em {url}"
        if r: I[s] = r
    noites.append({"id": dia, "nome": nome, "pdf": None, "pagina": ORD, "escolas": es})
json.dump({"ano": 2027, "competicao": "prata", "fonte": "Apoteose.com / Superliga", "grupo": "Série Prata", "nota": "Em breve.", "previa": True, "noites": noites}, open(f"{D}/index.json", "w"), ensure_ascii=False, indent=1)
json.dump(IM, open(f"{SITE}/data/imagens.json", "w"), ensure_ascii=False, indent=1); json.dump(CR, open("tools/creditos_imagens.json", "w"), ensure_ascii=False, indent=1)
anos = json.load(open(f"{SITE}/data/anos.json"))
if K not in anos: anos.append(K); json.dump(anos, open(f"{SITE}/data/anos.json", "w"), ensure_ascii=False)
print(len(E), sum(1 for s in I if "capa" in I[s]), [s for s in E if "escudo" not in I.get(s, {})])
