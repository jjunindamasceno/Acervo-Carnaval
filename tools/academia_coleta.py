#!/usr/bin/env python3
"""Procura no Oasisbr (IBICT) teses, dissertações, TCCs e artigos sobre escolas de samba que ainda não estão
na Academia. Uso: python3 tools/academia_coleta.py <saida.json>
Grava candidatos com os metadados brutos (título, autores, orientador, data, instituição, resumo, links)."""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
UA = {"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"}
API = "https://oasisbr.ibict.br/vufind/api/v1/"
CONSULTAS = ['"escola de samba"', '"escolas de samba"', '"samba-enredo"', '"samba enredo"', '"sambas-enredo"', "carnavalesco desfile",
             '"Marquês de Sapucaí"', "sambódromo", '"mestre-sala"', '"porta-bandeira"', '"carnaval carioca"', '"carnaval paulistano"',
             '"desfile das escolas"', "LIESA carnaval", '"bateria de escola"', '"Cidade do Samba"', '"grêmio recreativo escola de samba"']
FORMATOS = {"doctoralThesis": "D", "masterThesis": "M", "bachelorThesis": "G", "article": "A"}
def n(s): return re.sub(r"[^a-z0-9 ]", "", unicodedata.normalize("NFD", (s or "").lower()).encode("ascii", "ignore").decode())
REL = re.compile(r"escolas? de samba|samba.?enredo|sapucai|sambodromo|carnavalesc|mestre.?sala|porta.?bandeira|cidade do samba|desfiles? (das escolas|carnaval)|\bliesa\b|gres\b|carnaval (carioca|paulistano|do rio|de sao paulo)")
def get(path, **q):
    url = API + path + "?" + urllib.parse.urlencode(q, doseq=True)
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r: return json.load(r)
        except Exception as e:
            time.sleep(5 * (t + 1)); err = e
    raise err
ja = {n(w["titulo"])[:80] for w in json.load(open("site/data/academia.json"))["trabalhos"]}
achados = {}
for c in CONSULTAS:
    for fmt in FORMATOS:
        pg = 1
        while pg <= 10:
            d = get("search", lookfor=c, type="AllFields", limit=100, page=pg, **{"filter[]": f'format:"{fmt}"', "field[]": ["id", "title", "subjects", "formats"]})
            recs = d.get("records", [])
            for r in recs:
                texto = n(r["title"] + " " + " ".join(" ".join(s) for s in r.get("subjects", [])))
                if REL.search(texto) and n(r["title"])[:80] not in ja: achados.setdefault(r["id"], fmt)
            if len(recs) < 100: break
            pg += 1; time.sleep(0.5)
        time.sleep(0.5)
    print(c, len(achados), flush=True)
json.dump(achados, open(sys.argv[1] + ".achados", "w"), ensure_ascii=False)
PARCIAL = sys.argv[1] + ".parcial"   # grava aos poucos: se cair, a próxima rodada continua
saida = json.load(open(PARCIAL)) if os.path.exists(PARCIAL) else []
feitos = {r["id"] for r in saida}
for i, (rid, fmt) in enumerate(achados.items()):
    if rid in feitos: continue
    try: raw = get("record", id=rid, **{"field[]": "rawData"})["records"][0]["rawData"]
    except Exception as e: print("falhou", rid, e); continue
    def f(*ks):
        for k in ks:
            v = raw.get(k)
            if v: return v
        return None
    saida.append({"id": rid, "nivel": FORMATOS[fmt], "titulo": raw.get("title"), "autores": raw.get("author") or [],
                  "orientador": f("dc.contributor.advisor1.fl_str_mv", "dc.contributor.advisor.fl_str_mv", "dc.contributor.advisor-co1.fl_str_mv"),
                  "data": (raw.get("publishDate") or [None])[0], "inst": raw.get("instname_str"), "sigla": raw.get("instacron_str"),
                  "repo": raw.get("reponame_str"), "programa": f("dc.publisher.program.fl_str_mv", "dc.publisher.department.fl_str_mv", "dc.publisher.course.fl_str_mv"),
                  "resumo": f("dc.description.abstract.por.fl_txt_mv", "dc.description.abstract.fl_txt_mv", "description"),
                  "fonte": raw.get("dc.source.none.fl_str_mv"), "url": (raw.get("url") or [None])[0],
                  "assuntos": raw.get("topic") or raw.get("dc.subject.por.fl_str_mv") or []})
    if i % 25 == 0: print(i, len(achados), flush=True); json.dump(saida, open(PARCIAL, "w"), ensure_ascii=False)
    time.sleep(0.3)
json.dump(saida, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
print("candidatos:", len(saida))
