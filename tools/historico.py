"""Gera data/historico-rj.json e data/historico-sp.json: todos os carnavais de cada escola no acervo
(chave do ano, grupo, colocação, pontos, enredo, campeã/rebaixada), lidos de data/<chave>/index.json
e classificacao.json. uso: python3 historico.py <site>"""
import json, os, sys
D = os.path.join(sys.argv[1] if len(sys.argv) > 1 else "site", "data")
anos = json.load(open(os.path.join(D, "anos.json")))
for cid, pref in (("rj", lambda a: not a.startswith("sp-")), ("sp", lambda a: a.startswith("sp-"))):
    H = {}
    for a in filter(pref, anos):
        ix = json.load(open(os.path.join(D, a, "index.json")))
        p = os.path.join(D, a, "classificacao.json")
        cl = json.load(open(p)) if os.path.exists(p) else {}
        for n in ix["noites"]:
            for e in n["escolas"]:
                c = cl.get(e["slug"]) or {}
                r = {"a": a, "g": ix.get("grupo") or "", "e": e.get("enredo") or ""}
                if c.get("pos"): r["p"] = c["pos"]
                if c.get("pontos"): r["pt"] = c["pontos"]
                if c.get("pos") == 1 or c.get("campea") or c.get("dividido"): r["c"] = 1
                if c.get("rebaixada"): r["r"] = 1
                if ix.get("previa"): r["pv"] = 1
                h = H.setdefault(e["slug"], {"n": e["nome"], "l": []})
                h["l"].append(r)
                # nome e cores do carnaval mais recente (a tela de estatísticas usa sem abrir o índice de cada ano)
                ano = int(a.split("-")[-1])
                if ano >= h.get("_a", 0):
                    h["_a"] = ano; h["n"] = e["nome"]
                    if e.get("cores"): h["co"] = e["cores"]
    for h in H.values(): h.pop("_a", None)
    json.dump(H, open(os.path.join(D, f"historico-{cid}.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(cid, len(H), "escolas", sum(len(v["l"]) for v in H.values()), "participações")
