#!/usr/bin/env python3
"""Mede o que falta no acervo, campo a campo, por liga e por ano.
Uso: python3 tools/auditoria_completude.py [site] -> imprime o resumo e grava tools/revisao/completude.json"""
import json, os, sys, collections, glob
SITE = sys.argv[1] if len(sys.argv) > 1 else "site"
D = os.path.join(SITE, "data")
img = json.load(open(os.path.join(D, "imagens.json")))
anos = json.load(open(os.path.join(D, "anos.json")))
def liga(a): return "SP Acesso" if a.startswith("sp-a1-") else "Divisões de base" if a.startswith(("prata-", "sp-a2-")) else "SP Especial" if a.startswith("sp-") else "RJ Série Ouro" if a.startswith("ouro-") else "RJ Especial"
def ano(a): return int(a.split("-")[-1])
def vazio(v): return not v or (isinstance(v, str) and (not v.strip() or v.strip().lower() in ("-", "—", "não informado", "?")))
CAMPOS = ["enredo", "carnavalesco", "presidente", "interprete", "compositores", "letra", "sinopse", "escudo/pavilhão", "arte do enredo", "colocação", "pontos", "notas por quesito", "notas por jurado"]
falta = collections.defaultdict(list); tot = collections.Counter(); por = collections.defaultdict(collections.Counter)
for a in anos:
    if not os.path.exists(os.path.join(D, a, "index.json")): continue
    if ano(a) > 2026: continue
    ix = json.load(open(os.path.join(D, a, "index.json")))
    cl = json.load(open(os.path.join(D, a, "classificacao.json"))) if os.path.exists(os.path.join(D, a, "classificacao.json")) else {}
    ap = json.load(open(os.path.join(D, a, "apuracao.json"))) if os.path.exists(os.path.join(D, a, "apuracao.json")) else {}
    ape = ap.get("escolas", {}) if isinstance(ap, dict) else {}
    im = img.get(a, {})
    for n in ix.get("noites", []):
        for s in n["escolas"]:
            f = os.path.join(D, a, s["slug"] + ".json")
            if not os.path.exists(f): continue
            e = json.load(open(f)); sm = e.get("samba") or {}; i = im.get(s["slug"], {})
            c = cl.get(s["slug"], {}) if isinstance(cl, dict) else {}
            hc = bool(e.get("horsConcours")) or (isinstance(c, dict) and str(c.get("pos", "")).lower().startswith("h"))
            reg = {
                "enredo": e.get("enredo"), "carnavalesco": e.get("carnavalesco"), "presidente": e.get("presidente"),
                "interprete": sm.get("interprete"), "compositores": sm.get("autores"), "letra": sm.get("letra"),
                "sinopse": e.get("sinopse") or e.get("historico"),
                "escudo/pavilhão": i.get("escudo") or i.get("pavilhao") or e.get("logo"),
                "arte do enredo": i.get("capa") or e.get("capa"),
                "colocação": (c.get("pos") if isinstance(c, dict) else None) or hc,
                "pontos": (c.get("pontos") if isinstance(c, dict) else None) or hc,
                "notas por quesito": ape.get(s["slug"], {}).get("totais") or ape.get(s["slug"], {}).get("notas") or hc,
                "notas por jurado": (ape.get(s["slug"], {}).get("notas") and isinstance(ape[s["slug"]]["notas"][0], list)) or hc,
            }
            L = liga(a); tot[L] += 1
            for k in CAMPOS:
                if vazio(reg[k]):
                    falta[k].append(f"{a}/{s['slug']}"); por[(L, k)][ano(a) // 10 * 10] += 1
res = {"total": tot, "falta": {k: len(v) for k, v in falta.items()}, "lista": falta}
os.makedirs("tools/revisao", exist_ok=True)
json.dump(res, open("tools/revisao/completude.json", "w"), ensure_ascii=False, indent=1)
print("desfiles:", dict(tot))
for L in tot:
    print(f"\n== {L} ({tot[L]} desfiles)")
    for k in CAMPOS:
        d = por[(L, k)]
        if d: print(f"  {k:18} faltam {sum(d.values()):4}  por década: " + ", ".join(f"{dec}s:{n}" for dec, n in sorted(d.items())))
