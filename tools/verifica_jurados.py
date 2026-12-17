"""Marca como indisponíveis os PDFs de jurados que a LIESA serve vazios (0 byte).
uso: python3 tools/verifica_jurados.py site [anos...]"""
import json, sys, glob, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
site = sys.argv[1]; anos = sys.argv[2:]
arqs = [f"{site}/data/{a}/jurados.json" for a in anos] if anos else sorted(glob.glob(f"{site}/data/*/jurados.json"))
def tamanho(u):
    for _ in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=120) as r:
                return len(r.read())
        except Exception: pass
    return -1
for f in arqs:
    d = json.load(open(f)); js = [j for q in d["quesitos"] for j in q["jurados"]]
    with ThreadPoolExecutor(8) as ex: tams = list(ex.map(lambda j: tamanho(j["pdf"]), js))
    n = 0
    for j, t in zip(js, tams):
        if t == 0: j["indisponivel"] = True; n += 1
        elif t > 0: j.pop("indisponivel", None)
    json.dump(d, open(f, "w"), ensure_ascii=False, indent=1)
    print(f, len(js), "PDFs,", n, "vazios", "(" + str(tams.count(-1)) + " sem resposta)" if -1 in tams else "")
