#!/usr/bin/env python3
"""Aba "Por trás do enredo". Os textos ficam em site/data/analises/<grupo>-<década>.json (ex.: rj-2010, ouro-2020) e o índice em analises-k.json.
Arquivo = {"obras": {id: {...}}, "enredos": {"<ano>/<slug>": {recorte, naoConta, repare, discutir, fontes, resumo}}}
Item = [título, texto, referência]. "discutir" sem referência = pergunta do Acervo. "fontes" vazio = leitura feita só com o texto da escola
(aí não há "naoConta" e "repare" dispensa referência). "resumo" = obras lidas só pelo resumo. Obras vêm de academia.json (mesmo id).
Uso: python3 tools/analises.py            confere e regrava tudo
     python3 tools/analises.py lote.json  junta {"<ano>/<slug>": {...}} ao que existe (não troca leitura com fonte acadêmica)"""
import json, re, sys
from pathlib import Path
D = Path(__file__).resolve().parent.parent / "site/data"
P = D / "analises"
def arquivo(k):
    a = k.split("/")[0]
    g = re.sub(r"-?\d{4}$", "", a) or "rj"
    return f"{g}-{a[-4:-1]}0"
def carrega():
    t = {}
    for f in sorted(P.glob("*.json")): t.update(json.loads(f.read_text())["enredos"])
    return t
def grava(enredos):
    ac = {x["id"]: x for x in json.loads((D / "academia.json").read_text())["trabalhos"]}
    chaves = {f"{r[0]}/{r[1]}" for r in json.loads((D / "busca.json").read_text())["d"]}
    erros, partes = [], {}
    for k, v in sorted(enredos.items()):
        f = v["fontes"]
        if k not in chaves: erros.append(f"desfile inexistente: {k}")
        if not v["recorte"] or not (v["naoConta"] or v["repare"] or v.get("critica")) or (v["naoConta"] and not f): erros.append(f"incompleto: {k}")
        for s in ("naoConta", "repare", "discutir"):
            for it in v[s]:
                if len(it) != 3 or not it[0] or not it[1] or (s != "discutir" and f and not it[2]): erros.append(f"item sem texto ou referência: {k} {it[:1]}")
        p = partes.setdefault(arquivo(k), {"obras": {}, "enredos": {}})
        p["enredos"][k] = v
        for i in f:
            if i not in ac: erros.append(f"obra fora da Academia: {i}"); continue
            p["obras"][i] = {c: ac[i][c] for c in ("autorAbnt", "titulo", "tipo", "ano", "url") if ac[i].get(c)}
    if erros: sys.exit("\n".join(erros[:40]))
    P.mkdir(exist_ok=True)
    for n, p in partes.items(): (P / f"{n}.json").write_text(json.dumps(p, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n")
    idx = {}
    for k in sorted(enredos): a, s = k.split("/"); idx.setdefault(a, []).append(s)
    (D / "analises-k.json").write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(len(enredos), "enredos,", sum(1 for v in enredos.values() if v["fontes"]), "com pesquisa,", len(partes), "arquivos")
if __name__ == "__main__":
    t = carrega()
    for a in sys.argv[1:]:
        for k, v in json.loads(Path(a).read_text()).items():
            if t.get(k, {}).get("fontes"): continue
            if t.get(k, {}).get("critica"): continue  # leitura longa (tools/critica.py) não é trocada pela curta
            t[k] = v
    grava(t)
