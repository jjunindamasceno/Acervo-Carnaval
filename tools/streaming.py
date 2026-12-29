#!/usr/bin/env python3
"""Sambas de 2027 mais ouvidos -> site/data/streaming.json  (roda todo dia, em noticias.yml)

YouTube: visualizações dos vídeos oficiais (clipes dos canais Rio Carnaval e Liga Carnaval SP e
faixas dos álbuns da Série Ouro, da LigaRJ, e da Série Prata, da Superliga), pela API oficial. Precisa da chave YOUTUBE_API_KEY; sem ela, os números anteriores ficam como estão.
Spotify: a API não informa reproduções. Todo dia o coletor procura um balanço novo divulgado
pelo Rio Carnaval e publicado pelo Carnavalesco; só aceita se vier com as 12 escolas e sem
nenhum número menor que o anterior. Cada plataforma guarda a própria data.

Uso: python3 tools/streaming.py [site]
"""
import html, json, os, re, sys, unicodedata, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

SITE = sys.argv[1] if len(sys.argv) > 1 else "site"
ARQ = os.path.join(SITE, "data", "streaming.json")
CLIPES = json.load(open(os.path.join(os.path.dirname(__file__), "dados", "streaming-clipes.json")))
UA = "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
HOJE = (datetime.now(timezone.utc) - timedelta(hours=3)).strftime("%Y-%m-%d")

def pega(url, **cab):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, **cab}), timeout=30) as r:
        return json.load(r)

def chave(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z]+", " ", s).strip()

NOMES = {"mangueira": "mangueira", "grande rio": "grande-rio", "beija flor": "beija-flor", "tijuca": "unidos-da-tijuca",
         "viradouro": "viradouro", "imperatriz": "imperatriz-leopoldinense", "salgueiro": "salgueiro", "vila isabel": "vila-isabel",
         "tuiuti": "paraiso-do-tuiuti", "portela": "portela", "mocidade": "mocidade", "marica": "uniao-de-marica"}

def youtube(d):
    k = os.environ.get("YOUTUBE_API_KEY", "").strip()
    if not k:
        return "YouTube: sem a chave YOUTUBE_API_KEY, números mantidos"
    ids = [v for g in CLIPES.values() for v in g.values()]
    n = {}
    for i in range(0, len(ids), 50):  # a API aceita até 50 vídeos por pedido
        q = urllib.parse.urlencode({"part": "statistics", "id": ",".join(ids[i:i + 50])})
        try:
            r = pega("https://www.googleapis.com/youtube/v3/videos?" + q, **{"X-Goog-Api-Key": k})
        except Exception as e:
            raise SystemExit(f"YouTube: a API recusou o pedido ({type(e).__name__} {getattr(e, 'code', '')})")
        n.update({x["id"]: int(x["statistics"]["viewCount"]) for x in r["items"] if "viewCount" in x.get("statistics", {})})
    falta = [v for v in ids if v not in n]
    if len(falta) > 5:
        raise SystemExit(f"YouTube: muitos vídeos sem contagem, nada foi alterado: {falta}")
    # um vídeo fora do ar mantém o último número conhecido; os outros seguem atualizados
    velho = d.get("youtube", {})
    novo = {g: {s: n.get(v, velho.get(g, {}).get(s)) for s, v in c.items()} for g, c in CLIPES.items()}
    d["youtube"] = {"data": HOJE, **{g: {s: x for s, x in c.items() if x is not None} for g, c in novo.items()}}
    if falta:
        print("- YouTube: sem contagem hoje, número anterior mantido:", falta)
    return f"YouTube: {len(ids)} vídeos atualizados"

def le_balanco(texto):
    t = html.unescape(re.sub(r"<[^>]+>", "\n", texto))
    out = {}
    for nome, num in re.findall(r"^\s*(?:\d+[.ºo)]*\s*)?([^\n:]{4,60}?)\s*[:–-]\s*(\d{1,3}(?:\.\d{3})+)\s*(?:reprodu|plays|streams|execu)", t, re.M | re.I):
        s = next((v for k, v in NOMES.items() if k in chave(nome)), None)
        if s and s not in out:
            out[s] = int(num.replace(".", ""))
    return out

def spotify(d):
    velho = d.get("spotify", {})
    q = urllib.parse.urlencode({"search": "Spotify sambas 2027", "per_page": 10, "after": "2026-10-20T00:00:00", "_fields": "date,content"})
    for p in pega("https://carnavalesco.com.br/wp-json/wp/v2/posts?" + q):
        dia = p["date"][:10]
        if dia <= velho.get("data", ""):
            continue
        n = le_balanco(p["content"]["rendered"])
        if set(n) == set(NOMES.values()) and all(n[s] >= velho.get("rj", {}).get(s, 0) for s in n):
            d["spotify"] = {**velho, "data": dia, "datas": {**velho.get("datas", {}), "rj": dia}, "rj": n,
                            "fontes": {k: v for k, v in velho.get("fontes", {}).items() if k != "rj"}}
            return f"Spotify: balanço novo de {dia}"
    return f"Spotify: sem balanço novo desde {velho.get('data')}"

if __name__ == "__main__":
    d = json.load(open(ARQ)) if os.path.exists(ARQ) else {"ano": 2027}
    antes = json.dumps(d)
    try:
        print("-", spotify(d))
    except Exception as e:
        print("- Spotify: consulta falhou hoje,", type(e).__name__)
    erro = None
    try:
        print("-", youtube(d))
    except SystemExit as e:
        erro = e
    if json.dumps(d) != antes:
        json.dump(d, open(ARQ, "w"), ensure_ascii=False, separators=(",", ":"))
    if erro:
        raise erro
