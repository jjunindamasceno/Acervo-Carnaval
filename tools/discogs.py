#!/usr/bin/env python3
"""Discogs: discos oficiais de sambas-enredo -> créditos de intérprete por faixa.

Fase 1 (busca): procura os LPs de cada ano e guarda, de cada disco, o título, o ano,
o link e as faixas com os créditos (Vocals, Lead Vocals, Intérprete...).
Saída: tools/revisao/discogs/discos.json (dados do Discogs são CC0; o link de cada
disco fica junto para citar a fonte). Nada é aplicado ao site aqui.

Precisa de DISCOGS_TOKEN no ambiente (segredo do GitHub). Roda em discogs.yml.
"""
import json, os, sys, time, urllib.parse, urllib.request

TOKEN = os.environ.get("DISCOGS_TOKEN", "")
UA = "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
OUT = "tools/revisao/discogs/discos.json"
ANOS = range(int(os.environ.get("ANO0", "1968")), int(os.environ.get("ANO1", "2000")) + 1)
CONSULTAS = ["sambas de enredo {a}", "samba enredo {a}", "sambas enredo são paulo {a}", "sambas de enredo grupo {a}", "escolas de samba {a}"]

def api(path, **q):
    q = {k: v for k, v in q.items() if v is not None}
    url = "https://api.discogs.com" + path + ("?" + urllib.parse.urlencode(q) if q else "")
    for t in range(4):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Authorization": f"Discogs token={TOKEN}"})
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                rest = int(r.headers.get("X-Discogs-Ratelimit-Remaining", "10"))
                if rest < 5: time.sleep(20)
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(30); continue
            if e.code == 404: return None
            raise
        except Exception:
            time.sleep(5)
    return None

def main():
    if not TOKEN:
        print("sem DISCOGS_TOKEN"); sys.exit(1)
    ids = {}
    for a in ANOS:
        for c in CONSULTAS:
            r = api("/database/search", q=c.format(a=a), type="release", per_page=50)
            time.sleep(1.1)
            for x in (r or {}).get("results", []):
                t = x.get("title", "").lower()
                if ("samba" in t or "enredo" in t or "carnaval" in t) and str(x.get("year", "")) in (str(a - 1), str(a)):
                    ids.setdefault(x["id"], {"busca": a, "titulo": x.get("title"), "ano": x.get("year"), "formato": x.get("format")})
        print(a, len(ids), flush=True)
    discos = []
    for i, meta in ids.items():
        d = api(f"/releases/{i}"); time.sleep(1.1)
        if not d: continue
        faixas = [{"pos": t.get("position"), "titulo": t.get("title"),
                   "creditos": [{"nome": e.get("name"), "anv": e.get("anv"), "papel": e.get("role")} for e in t.get("extraartists", [])],
                   "artistas": [e.get("name") for e in t.get("artists", [])]} for t in d.get("tracklist", [])]
        discos.append({"id": i, "titulo": d.get("title"), "ano": d.get("year"), "url": d.get("uri"),
                       "artistas": [e.get("name") for e in d.get("artists", [])], "selo": [l.get("name") for l in d.get("labels", [])],
                       "creditos": [{"nome": e.get("name"), "anv": e.get("anv"), "papel": e.get("role"), "faixas": e.get("tracks")} for e in d.get("extraartists", [])],
                       "notas": (d.get("notes") or "")[:1500], "faixas": faixas})
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(sorted(discos, key=lambda x: (x["ano"] or 0, x["id"])), open(OUT, "w"), ensure_ascii=False, indent=1)
    print(len(discos), "discos")

if __name__ == "__main__":
    main()
