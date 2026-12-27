#!/usr/bin/env python3
"""Aba "Por trás do enredo": confere site/data/analises.json e regrava o índice analises-k.json.
analises.json = {"obras": {id: {...}}, "enredos": {"<ano>/<slug>": {recorte, naoConta, repare, discutir, fontes, resumo}}}
Item = [título, texto, referência]. Em "discutir", referência vazia = pergunta do próprio Acervo.
"resumo" = obras lidas só pelo resumo. As obras são copiadas de academia.json (mesmo id)."""
import json, sys
from pathlib import Path
D = Path(__file__).resolve().parent.parent / "site/data"
def obras_academia():
    a = json.loads((D / "academia.json").read_text())
    l = a if isinstance(a, list) else next(v for v in a.values() if isinstance(v, list) and v and "autorAbnt" in v[0])
    return {x["id"]: x for x in l}
def grava(enredos):
    ac, erros = obras_academia(), []
    chaves = {f"{r[0]}/{r[1]}" for r in json.loads((D / "busca.json").read_text())["d"]}
    obras = {}
    for k, v in enredos.items():
        if k not in chaves: erros.append(f"desfile inexistente: {k}")
        if not v["recorte"] or not v["fontes"] or not (v["naoConta"] or v["repare"]): erros.append(f"incompleto: {k}")
        for s in ("naoConta", "repare", "discutir"):
            for it in v[s]:
                if len(it) != 3 or not it[0] or not it[1] or (s != "discutir" and not it[2]): erros.append(f"item sem texto ou referência: {k} {it[:1]}")
        for i in v["fontes"]:
            if i not in ac: erros.append(f"obra fora da Academia: {i}"); continue
            x = ac[i]
            obras[i] = {c: x[c] for c in ("autorAbnt", "titulo", "tipo", "ano", "url") if x.get(c)}
    if erros: sys.exit("\n".join(erros))
    ordem = dict(sorted(enredos.items()))
    (D / "analises.json").write_text(json.dumps({"obras": dict(sorted(obras.items())), "enredos": ordem}, ensure_ascii=False, indent=1) + "\n")
    (D / "analises-k.json").write_text(json.dumps(list(ordem), ensure_ascii=False, separators=(",", ":")) + "\n")
    print(len(ordem), "enredos,", len(obras), "obras")
if __name__ == "__main__":
    grava(json.loads((D / "analises.json").read_text())["enredos"])
