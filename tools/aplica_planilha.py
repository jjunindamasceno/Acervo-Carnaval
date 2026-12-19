#!/usr/bin/env python3
"""Aplica no acervo o que foi preenchido à mão na planilha de pendências (docs/pendencias-acervo.xlsx).

Uso: python3 tools/aplica_planilha.py <planilha_preenchida.xlsx> <planilha_original.xlsx> [site]
Compara as duas planilhas linha a linha (pela página no acervo) e grava cada valor novo no JSON do desfile:
Intérprete, Presidente, Autores do samba, Carnavalesco e Colocação "hors-concours".
Valores que não são dados ("em anexo", "no comentário") ficam listados para tratar à parte.
"""
import json, os, re, sys
from openpyxl import load_workbook

NOVA, VELHA = sys.argv[1], sys.argv[2]
SITE = sys.argv[3] if len(sys.argv) > 3 else "site"


def linhas(f):
    ws = load_workbook(f)["Pendências"]
    hdr = [c.value for c in ws[1]]
    out = {}
    for row in ws.iter_rows(min_row=2):
        v = {h: c.value for h, c in zip(hdr, row)}
        v["_coment"] = {h: c.comment.text for h, c in zip(hdr, row) if c.comment}
        url = v.get("Página no acervo") or ""
        m = re.search(r"#/([^/]+)/([^/?#]+)", url)
        if m: out[(m.group(1), m.group(2))] = v
    return out


def limpa(s):
    return re.sub(r"\s+", " ", str(s)).strip()


nova, velha = linhas(NOVA), linhas(VELHA)
mexidos, pendentes = {}, []
for (k, slug), v in nova.items():
    o = velha.get((k, slug)) or {}
    for campo in ("Intérprete", "Presidente", "Autores do samba", "Carnavalesco", "Colocação", "Arte do enredo", "Estrofes"):
        val = v.get(campo)
        if val in (None, "", "OK", "Falta", "—", "Gerando") or val == o.get(campo): continue
        val = limpa(val)
        if re.search(r"anexo|coment", val, re.I):
            pendentes.append((k, slug, campo, val, v["_coment"].get(campo, ""))); continue
        f = os.path.join(SITE, "data", k, slug + ".json")
        d = mexidos.get(f) or json.load(open(f, encoding="utf-8"))
        if campo == "Intérprete": d.setdefault("samba", {})["interprete"] = val
        elif campo == "Presidente": d["presidente"] = val
        elif campo == "Autores do samba": d.setdefault("samba", {})["autores"] = re.sub(r"^Composição:\s*", "", val).rstrip(".").strip()
        elif campo == "Carnavalesco": d["carnavalesco"] = val
        elif campo == "Colocação" and re.search(r"hors", val, re.I): d["horsConcours"] = True
        else:
            pendentes.append((k, slug, campo, val, "")); continue
        d.setdefault("_manual", {})[{"Intérprete": "samba", "Autores do samba": "samba"}.get(campo, campo.lower())] = True
        mexidos[f] = d
for f, d in mexidos.items():
    json.dump(d, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # o índice do ano repete o carnavalesco
    k, slug = f.split(os.sep)[-2], os.path.basename(f)[:-5]
    fi = os.path.join(SITE, "data", k, "index.json"); ix = json.load(open(fi, encoding="utf-8")); mud = False
    for n in ix["noites"]:
        for e in n["escolas"]:
            if e["slug"] == slug and d.get("carnavalesco") and e.get("carnavalesco") != d["carnavalesco"]:
                e["carnavalesco"] = d["carnavalesco"]; mud = True
    if mud: json.dump(ix, open(fi, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(mexidos)} desfiles atualizados")
for p in pendentes: print("PENDENTE", p[:4], (p[4][:80] + "…") if p[4] else "")
