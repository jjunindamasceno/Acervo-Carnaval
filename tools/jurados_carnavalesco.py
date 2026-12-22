#!/usr/bin/env python3
"""Monta data/<ano>/jurados.json a partir das listas de links publicadas pelo CARNAVALESCO (API pública do site),
para anos em que a página oficial não está no acervo. Uso: python3 tools/jurados_carnavalesco.py site
Os PDFs são os oficiais (LIESA, Lierj, Liga RJ); o CARNAVALESCO é só a lista de endereços."""
import html, json, os, re, sys, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
UA = {"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"}
SITE = sys.argv[1] if len(sys.argv) > 1 else "site"
# ano: (id da notícia, entidade, confere se o arquivo está no ar)
ANOS = {"2025": (163132, "LIESA", True), "ouro-2019": (28369, "Lierj", False), "ouro-2020": (56436, "Lierj", False), "ouro-2023": (113002, "Liga RJ", False)}
Q = [("Comissão de Frente", r"comiss?[aã]o"), ("Mestre-Sala e Porta-Bandeira", r"mestre"), ("Samba-Enredo", r"samba"), ("Enredo", r"enredo"), ("Harmonia", r"harmonia"),
     ("Bateria", r"bateria"), ("Alegorias e Adereços", r"alegoria"), ("Evolução", r"evolu"), ("Fantasias", r"fantasia")]
def abre(u, **h):
    return urllib.request.urlopen(urllib.request.Request(u, headers={**UA, **h}), timeout=40)
def existe(u):
    for _ in range(3):
        try:
            with abre(u, Range="bytes=0-99") as r: return r.read(5)[:4] == b"%PDF"
        except urllib.error.HTTPError as e: return False
        except Exception: pass
    return False
def nome(s):
    s = re.sub(r"^\s*\d\s*[–-]\s*", "", html.unescape(re.sub("<[^>]+>", "", s))).replace("“", "").replace("”", ""); s = re.sub(r"\s+", " ", s).strip(" –-")
    if s.isupper(): s = re.sub(r"\b(De|Da|Do|Dos|E)\b", lambda m: m.group().lower(), s.title())
    # grafia corrigida pelo nome do próprio arquivo e pelos outros anos do mesmo julgador
    return {"Verônica Tores": "Verônica Torres", "Fábio Cabelo": "Fábio Canejo", "Irene Orazen": "Irene Orazem", "Renato Vasquez": "Renato Vazquez"}.get(s, s)
for ano, (pid, ent, confere) in ANOS.items():
    p = json.load(abre(f"https://carnavalesco.com.br/wp-json/wp/v2/posts/{pid}")); c = p["content"]["rendered"]
    # percorre o texto na ordem: títulos de quesito (fora dos links) e links de PDF
    qs, cur = [], None
    for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>|>([^<>]{4,60})(?=<)', c, re.S):
        if m.group(3):
            t = html.unescape(m.group(3)).strip().lower()
            q = next((n for n, r in Q if re.match(r, t)), None)
            if q and q not in [x["nome"] for x in qs]: cur = {"nome": q, "jurados": []}; qs.append(cur)
        elif ".pdf" in m.group(1).lower() and cur is not None:
            u = re.sub(r"^https?://(www\.)?liesa\.globo\.com", "https://liesa.org.br", html.unescape(m.group(1)))
            n = nome(m.group(2))
            if n and u not in [j["pdf"] for j in cur["jurados"]]: cur["jurados"].append({"nome": n, "pdf": u})
    js = [j for q in qs for j in q["jurados"]]
    assert len(qs) == 9 and all(len(q["jurados"]) == 4 for q in qs), (ano, [(q["nome"], len(q["jurados"])) for q in qs])
    if confere:
        with ThreadPoolExecutor(6) as ex:
            for j, ok in zip(js, ex.map(lambda j: existe(j["pdf"]), js)):
                if not ok: j["indisponivel"] = "404"
    J = {"_fonte": f"{ent} – Justificativas dos julgadores. Endereços dos arquivos: CARNAVALESCO.", "entidade": ent, "pagina": p["link"], "paginaNome": "Lista no CARNAVALESCO", "quesitos": qs}
    if not confere: J["_nota"] = f"Endereços publicados pelo CARNAVALESCO em {p['date'][8:10]}/{p['date'][5:7]}/{p['date'][:4]}. Os arquivos ficam no site da {ent} e podem ter saído do ar."
    json.dump(J, open(os.path.join(SITE, "data", ano, "jurados.json"), "w"), ensure_ascii=False, indent=1)
    print(ano, len(js), "PDFs,", sum(1 for j in js if j.get("indisponivel")), "fora do ar")
