#!/usr/bin/env python3
"""Leituras críticas longas da aba "Por trás do enredo". Texto em tools/dados/critica/*.txt, um bloco por desfile:
@ano/slug · r: recorte em uma frase · a: abertura · ## título + parágrafo · + ponto alto · - ponto de atenção · ! frase de efeito (entre “ ” só se for da sinopse ou do samba, conferida aqui) · f: base consultada
As linhas "f:" ficam só aqui no repositório (não aparecem no site), para poder conferir cada fato depois.
Uso: python3 tools/critica.py   grava tudo em site/data/analises (campo "critica")"""
import json, re, sys, unicodedata
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import analises
def le(txt, nome):
    out, k, c, tit = {}, None, None, None
    for n, l in enumerate(txt.splitlines(), 1):
        l = l.strip()
        if not l: continue
        if l[0] == "@":
            k = l[1:].strip(); assert k not in out, f"{nome}:{n} repetido {k}"
            c = out[k] = {"r": "", "abre": "", "partes": [], "forte": "", "atencao": "", "frase": "", "f": []}; tit = None
        elif l.startswith("## "): tit = l[3:].strip()
        elif l.startswith("r: "): c["r"] = l[3:]
        elif l.startswith("a: "): c["abre"] = l[3:]
        elif l.startswith("f: "): c["f"].append(l[3:])
        elif l.startswith("+ "): c["forte"] = l[2:]; tit = None
        elif l.startswith("- "): c["atencao"] = l[2:]; tit = None
        elif l.startswith("! "): c["frase"] = l[2:]; tit = None
        elif tit: c["partes"].append([tit, l]); tit = ""
        elif tit == "": c["partes"][-1].append(l)
        else: sys.exit(f"{nome}:{n} linha solta: {l[:60]}")
    for k, c in out.items():
        falta = [x for x in ("r", "abre", "forte", "atencao", "frase", "f") if not c[x]]
        if falta or len(c["partes"]) < 3: sys.exit(f"{nome} {k}: falta {falta or 'partes'}")
    return out
def nu(s): return re.sub(r"\W+", " ", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()).strip()
def confere(k, frase):
    """frase entre aspas tem de estar, palavra por palavra, no texto ou no samba da escola"""
    if frase[0] != "“": return
    d = json.loads((Path(__file__).parent.parent / f"site/data/{k}.json").read_text())
    alvo = nu(" ".join((d.get("sinopse") or []) + (d.get("justificativa") or []) + ((d.get("samba") or {}).get("letra") or [])))
    if nu(frase) not in alvo: sys.exit(f"{k}: frase não está na sinopse nem no samba: {frase}")
def main():
    t = analises.carrega(); n = 0
    for f in sorted((Path(__file__).parent / "dados/critica").glob("*.txt")):
        for k, c in le(f.read_text(), f.name).items():
            confere(k, c["frase"])
            v = t.setdefault(k, {"recorte": "", "naoConta": [], "repare": [], "discutir": [], "fontes": []})
            v["recorte"] = c.pop("r"); c.pop("f"); v["critica"] = c
            if not v["fontes"]: v["naoConta"], v["repare"], v["discutir"] = [], [], []
            n += 1
    analises.grava(t); print(n, "leituras longas")
if __name__ == "__main__": main()
