"""Completa presidente, intérprete e carnavalesco que faltam nos desfiles, a partir
das tabelas dos verbetes das escolas na Wikipédia em português (seções
"Presidentes", "Intérpretes", "Carnavalescos" e a tabela "Carnavais").

Só preenche campo vazio: nunca troca um dado que já veio do livro oficial, do
site da liga ou da planilha revisada à mão. Cada valor preenchido guarda a fonte
em `fontesCampos`, que o site mostra ao lado do nome.

uso: python3 tools/completa_wiki.py <site> <tools/wiki_titulos.json> <dir_cache_html>
"""
import io, json, os, re, sys, time, glob, warnings
import requests
import pandas as pd
from bs4 import BeautifulSoup
from urllib.parse import quote

warnings.filterwarnings("ignore")
SITE, TITULOS, CACHE = sys.argv[1:4]
ANO_MAX = 2027
S = requests.Session()
S.headers["User-Agent"] = "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"


def baixa(titulo):
    f = os.path.join(CACHE, quote(titulo, safe="") + ".html")
    if os.path.exists(f):
        return open(f, encoding="utf-8").read()
    for i in range(10):
        r = S.get("https://pt.wikipedia.org/w/api.php", timeout=90, params={
            "action": "parse", "page": titulo, "prop": "text", "format": "json", "redirects": 1, "disableeditsection": 1})
        if r.status_code == 200 and "parse" in r.json():
            h = r.json()["parse"]["text"]["*"]
            open(f, "w", encoding="utf-8").write(h)
            time.sleep(2)
            return h
        time.sleep(int(r.headers.get("Retry-After", 15)) if r.status_code == 429 else 5)
    return ""


def anos(txt):
    t = re.sub(r"\[.*?\]", "", str(txt)).replace("–", "-").replace("—", "-")
    t = re.sub(r"(\d{4})\s*-\s*(atual|presente|hoje|atualmente|\s*$)", lambda m: f"{m.group(1)}-{ANO_MAX}", t, flags=re.I)
    r = set()
    for m in re.finditer(r"(?<!\d)(\d{4})(?:\s*[-/]\s*(\d{4}|\d{2})(?!\d))?", t):
        a, b = int(m.group(1)), m.group(2)
        b = (int(b) if len(b) == 4 else int(str(a)[:2] + b)) if b else a
        if 1920 <= a <= b <= ANO_MAX and b - a < 60:
            r.update(range(a, b + 1))
    return sorted(r)


def limpa(n):
    n = re.sub(r"\[.*?\]|\((interin[oa]|interinamente)\)", "", str(n))
    n = re.sub(r"\s+", " ", n).strip(" *;,.")
    n = re.sub(r',\s*o\s+"([^"]+)"$', r" (\1)", n)          # Fulano, o "Apelido" -> Fulano (Apelido)
    n = re.sub(r'\s*-?\s*\(?"([^"]+)"?\)?$', r" (\1)", n)   # Fulano "Apelido" / ("Apelido") -> Fulano (Apelido)
    n = re.sub(r'\s*"([^"]+)$', r" (\1)", n)                   # aspas sem fechar
    n = re.sub(r"\(\s+|\s+\)", lambda m: m.group(0).strip(), n)
    if re.search(r"n[ãa]o desfilou|n[ãa]o houve|licenciad|sem desfile", n, re.I):
        return ""
    if n.lower() in ("nan", "", "—", "-", "?", "sem informação", "desconhecido", "não houve", "n/d") or not re.search(r"[A-Za-zÀ-ú]", n):
        return ""
    return n


CATS = [("presidente", r"presid"), ("interprete", r"int[ée]rpret|puxador"), ("carnavalesco", r"carnavalesc")]


def tabelas(h):
    soup = BeautifulSoup(h, "lxml"); sec = []; out = []
    for el in soup.find_all(["h2", "h3", "h4", "table"]):
        if el.name != "table":
            lv = int(el.name[1]); sec = [s for s in sec if s[0] < lv] + [(lv, el.get_text(" ", strip=True))]; continue
        if "wikitable" not in (el.get("class") or []):
            continue
        try:
            df = pd.read_html(io.StringIO(str(el)))[0]
        except Exception:
            continue
        out.append(([s[1] for s in sec], df))
    return out


def extrai(h):
    """{campo: {ano: [(nome, tipo, inicio, fim)]}}"""
    res = {c: {} for c, _ in CATS}
    for secs, df in tabelas(h):
        cols = [str(c[-1]) if isinstance(c, tuple) else str(c) for c in df.columns]
        low = [c.lower().strip() for c in cols]
        ult = (secs[-1] if secs else "").lower()
        iano = next((i for i, c in enumerate(low) if re.fullmatch(r"(ano|carnaval)", c)), None)
        if iano is not None:  # tabela "Carnavais": uma linha por ano
            for cat, pat in CATS:
                ic = next((i for i, c in enumerate(low) if re.search(pat, c)), None)
                if ic is None:
                    continue
                for _, row in df.iterrows():
                    a = anos(row.iloc[iano]); n = limpa(row.iloc[ic])
                    if len(a) == 1 and n:
                        res[cat].setdefault(a[0], []).append((n, "carnavais", a[0], a[0]))
            continue
        for cat, pat in CATS:
            if not re.search(pat, ult) or re.search(r"honra|vice|mirim", ult):
                continue
            icol = next((i for i, c in enumerate(low) if re.search(r"mandato|per[ií]odo|carnava|^anos?$|gest", c)), None)
            inome = next((i for i, c in enumerate(low) if re.search(pat, c) and i != icol), None)
            if inome is None:
                inome = next((i for i in range(len(cols)) if i != icol and not re.search(r"ref|vice", low[i])), None)
            if icol is None or inome is None:
                continue
            for _, row in df.iterrows():
                a = anos(row.iloc[icol]); n = limpa(row.iloc[inome])
                if n and a:
                    for y in a:
                        res[cat].setdefault(y, []).append((n, "lista", a[0], a[-1]))
    return res


def escolhe(cat, cands, y):
    if not cands:
        return None
    nomes = list(dict.fromkeys(c[0] for c in cands))
    if len(nomes) == 1:
        return nomes[0]
    if cat == "presidente":
        # o desfile é em fevereiro/março: vale quem já estava no cargo no começo do ano
        antes = [c for c in cands if c[2] < y]
        if antes:
            return max(antes, key=lambda c: c[2])[0]
        # troca no próprio ano: quem saiu e quem entrou naquele ano, os dois
        return junta(nomes)
    # intérprete/carnavalesco: a linha mais específica (período mais curto);
    # empate = dividiram o carnaval, entram todos
    m = min(c[3] - c[2] for c in cands)
    esp = list(dict.fromkeys(c[0] for c in cands if c[3] - c[2] == m))
    return junta(esp) if len(esp) <= 3 else None


def junta(n):
    return n[0] if len(n) == 1 else ", ".join(n[:-1]) + " e " + n[-1]


def main():
    titulos = json.load(open(TITULOS, encoding="utf-8"))
    os.makedirs(CACHE, exist_ok=True)
    dados = {}
    for slug, t in titulos.items():
        # o verbete tem de ser o de uma escola de samba da mesma cidade
        for tit in ([t["titulo"]] if t.get("titulo") else t.get("cands", [])):
            h = baixa(tit)
            ini = BeautifulSoup(h, "lxml").get_text(" ")[:6000].lower() if h else ""
            cidade = ("são paulo",) if t["cid"] == "sp" else ("rio de janeiro", "niterói", "são gonçalo", "nova iguaçu", "baixada", "duque de caxias", "belford roxo", "mesquita")
            if "escola de samba" in ini and any(c in ini for c in cidade):
                t["titulo"] = tit; dados[slug] = extrai(h); break
    json.dump({s: {"titulo": v["titulo"], "cid": v["cid"]} for s, v in titulos.items() if v.get("titulo")},
              open(TITULOS, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    cont = {c: 0 for c, _ in CATS}; mexidos = 0
    for f in sorted(glob.glob(os.path.join(SITE, "data", "*", "*.json"))):
        k = f.split(os.sep)[-2]; slug = os.path.basename(f)[:-5]
        if slug == "index" or not re.match(r"^(\d{4}|ouro-\d{4}|sp-\d{4}|sp-a1-\d{4})$", k):
            continue
        cid = "sp" if k.startswith("sp") else "rj"
        if slug not in dados or titulos[slug]["cid"] != cid or not titulos[slug].get("titulo"):
            continue
        d = json.load(open(f, encoding="utf-8")); y = int(k[-4:]); mud = False
        t = titulos[slug]["titulo"]
        fonte = {"url": "https://pt.wikipedia.org/wiki/" + quote(t.replace(" ", "_")), "rotulo": "Wikipédia",
                 "nome": f"Wikipédia, verbete \"{t}\""}
        for cat, _ in CATS:
            atual = (d.get("samba") or {}).get("interprete") if cat == "interprete" else d.get(cat)
            if atual:
                continue
            v = escolhe(cat, dados[slug][cat].get(y, []), y)
            if not v:
                continue
            if cat == "interprete":
                d.setdefault("samba", {})["interprete"] = v
            else:
                d[cat] = v
            d.setdefault("fontesCampos", {})[cat] = fonte
            cont[cat] += 1; mud = True
        if mud:
            mexidos += 1
            json.dump(d, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            if d.get("carnavalesco"):
                fi = os.path.join(SITE, "data", k, "index.json"); ix = json.load(open(fi, encoding="utf-8")); m2 = False
                for n in ix["noites"]:
                    for e in n["escolas"]:
                        if e["slug"] == slug and not e.get("carnavalesco"):
                            e["carnavalesco"] = d["carnavalesco"]; m2 = True
                if m2:
                    json.dump(ix, open(fi, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(mexidos, "desfiles completados:", cont)


if __name__ == "__main__":
    main()
