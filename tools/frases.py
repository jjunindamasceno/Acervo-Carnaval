#!/usr/bin/env python3
"""Frase de efeito que fecha cada leitura curta de "Por trás do enredo".

tools/dados/frases.json: {"<ano>/<slug>": "frase"}. Frase entre “ ” é citação e precisa
existir, palavra por palavra, no samba, na sinopse ou na justificativa; criada vai sem aspas.
As leituras longas têm a própria frase (tools/critica.py).   Uso: python3 tools/frases.py
"""
import json
from pathlib import Path
import analises, critica

F = json.loads((Path(__file__).parent / "dados/frases.json").read_text())
t = analises.carrega()
for k, v in t.items():
    if v.get("critica") or k not in F:
        v.pop("frase", None); continue
    critica.confere(k, F[k]); v["frase"] = F[k]
analises.grava(t)
print(sum("frase" in v for v in t.values()), "frases nas leituras curtas")
