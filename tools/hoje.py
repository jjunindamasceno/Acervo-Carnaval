#!/usr/bin/env python3
"""Gera site/data/hoje.json para o cartão "Hoje na história do carnaval".

Datas usadas (só as que têm fonte):
- noite de cada desfile: o próprio index.json do ano quando traz a data (anos da Galeria do Samba);
  nos anos da LIESA (2007–2026) a noite é calculada pelo calendário do carnaval (domingo = Páscoa − 49 dias),
  e 2022, adiado para abril, usa as datas reais (22 e 23 de abril).
- fundação das escolas: quadro de informações do verbete da escola na Wikipédia (cache em <dir_wiki>).

uso: python3 tools/hoje.py site tools/wiki_titulos.json <dir_wiki_html>
"""
import json, glob, os, re, sys, datetime as dt
from urllib.parse import quote
from bs4 import BeautifulSoup

SITE, TIT, WK = sys.argv[1:4]
D = os.path.join(SITE, "data")
DIAS = {"sexta": -51, "sabado": -50, "domingo": -49, "segunda": -48, "terca": -47}
REAIS = {("2022", "sexta"): "2022-04-22", ("2022", "sabado"): "2022-04-23"}
MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()


def pascoa(y):
    a, b, c = y % 19, y // 100, y % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25; g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mes = (h + l - 7 * m + 114) // 31; dia = (h + l - 7 * m + 114) % 31 + 1
    return dt.date(y, mes, dia)


def data_noite(k, n):
    i, nome = n.get("id", ""), n.get("nome", "")
    m = re.match(r"(\d{4})-(\d\d)-(\d\d)$", i)
    if m: return i
    m = re.search(r"(\d\d)/(\d\d)/(\d{4})", nome)
    if m: return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    if re.fullmatch(r"\d{4}", k) and 2007 <= int(k) <= 2026 and i in DIAS:
        if (k, i) in REAIS: return REAIS[(k, i)]
        return (pascoa(int(k)) + dt.timedelta(days=DIAS[i])).isoformat()
    return None


out = {"d": {}, "f": {}, "n": {}}
hoje_ano = dt.date.today().year
for f in sorted(glob.glob(os.path.join(D, "*", "index.json"))):
    k = f.split(os.sep)[-2]
    if not re.fullmatch(r"(sp-a[12]-|sp-|ouro-|prata-)?\d{4}", k): continue
    ix = json.load(open(f, encoding="utf-8"))
    try: cl = json.load(open(os.path.join(D, k, "classificacao.json"), encoding="utf-8"))
    except Exception: cl = {}
    for n in ix.get("noites", []):
        d = data_noite(k, n)
        if not d or int(d[:4]) >= hoje_ano: continue
        for e in n["escolas"]:
            pos = (cl.get(e["slug"]) or {}).get("pos") if isinstance(cl.get(e["slug"]), dict) else None
            out["n"].setdefault(e["slug"] + ("|sp" if k.startswith("sp") else ""), e["nome"])
            # [ano-chave, slug, colocação, enredo, ano completo]
            out["d"].setdefault(d[5:], []).append([k, e["slug"], pos or 0, e.get("enredo", "") if pos and pos <= 3 else "", int(d[:4])])

T = json.load(open(TIT, encoding="utf-8"))
for slug, t in T.items():
    p = os.path.join(WK, quote(t["titulo"], safe="") + ".html")
    if not os.path.exists(p): continue
    ib = BeautifulSoup(open(p, encoding="utf-8").read(), "lxml").find("table", class_=re.compile("infobox"))
    if not ib: continue
    for tr in ib.find_all("tr"):
        th = tr.find(["th", "td"])
        if th and re.search(r"funda", th.get_text(), re.I):
            m = re.search(r"(\d{1,2})º?\s+de\s+(" + "|".join(MESES) + r")\s+de\s+(\d{4})", tr.get_text(" ", strip=True), re.I)
            if m:
                md = f"{MESES.index(m.group(2).lower()) + 1:02d}-{int(m.group(1)):02d}"
                out["f"].setdefault(md, []).append([slug + ("|sp" if t["cid"] == "sp" else ""), int(m.group(3)), t["titulo"]])
            break
json.dump(out, open(os.path.join(D, "hoje.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("dias com desfile", len(out["d"]), "desfiles", sum(map(len, out["d"].values())), "fundações", sum(map(len, out["f"].values())))
