"""Monta a Série Prata do Rio e as terceiras divisões que a antecederam (Grupo 3, 2A, B…) a partir do cache do
Galeria do Samba, em data/prata-AAAA. Reaproveita galeria_monta.py; nos anos em que a divisão teve dois desfiles com
classificações separadas (2020, 2023 e 2024), cada um vira uma noite e as colocações se repetem.
uso: python3 tools/divisoes_rj.py <cache> <site> <ano_ini> <ano_fim>"""
import os, re, sys
cache, site, a0, a1 = sys.argv[1:5]
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
TAB = {1984: [3], 2020: [3, 2], 2022: [4], 2023: [3, 4], 2024: [2, 3]}
import galeria_parse as G
_res = G.resultado
def resultado(h, tabs):
    R = [_res(h, i) for i in tabs]
    for k, r in enumerate(R):
        for x in r["rows"]: x["_t"] = k
    return {"antes": R[0]["antes"], "rows": [x for r in R for x in r["rows"]]}
G.resultado = resultado
f = open(os.path.join(AQUI, "galeria_monta.py")).read()
def troca(a, b):
    global f
    assert f.count(a) == 1, (a, f.count(a)); f = f.replace(a, b)
troca('def tabela(ano): return 0 if not PREFIXO else (2 if ano == 1984 else 1)', 'def tabela(ano): return _TAB.get(ano, [2])')
troca('r"(ouro-)?\\d{4}"', 'r"(ouro-|prata-)?\\d{4}"')
troca('{"competicao": "ouro"}', '{"competicao": "prata"}')
troca('"grupo": grupo_nome, "nota": nota,', '"grupo": grupo_nome, "nota": _nota(ano, grupo_nome),')
troca('anos = sorted([a for a in anos if not a.startswith("sp-")]) + sorted', 'anos = sorted([a for a in anos if not a.startswith("sp-")], key=lambda a: (not a.isdigit(), a)) + sorted')
troca('fmt(v): return (f"{v:.1f}".replace(".", ",")).replace(",0", "") if v is not None else ""', 'fmt(v): return f"{v:.2f}".rstrip("0").rstrip(".").replace(".", ",") if v is not None else ""')
troca('grupo_nome = titulo.title()', 'titulo = _NOME.get(ano, titulo); grupo_nome = titulo.title()')
NOME = {2020: "Grupo Especial da Intendente e Grupo B", **{a: "Série Prata" for a in range(2022, 2030)}}
def nota(ano, g):
    base = "Terceira divisão do carnaval do Rio" + ("" if ano >= 2022 else f", então chamada {g} (hoje, a Série Prata)") + "."
    extra = {2020: " Foram dois desfiles, com apurações separadas: o Grupo Especial da Intendente (LIESB) e o Grupo B (LIVRES). As campeãs dos dois subiram.",
             2022: " As escolas foram divididas em dois desfiles, com apurações separadas; por isso as colocações aparecem em dobro.",
             2023: " As escolas foram divididas em dois desfiles, com apurações separadas; por isso as colocações aparecem em dobro.",
             2024: " As escolas foram divididas em dois desfiles, com apurações separadas; por isso as colocações aparecem em dobro."}
    return base + extra.get(ano, "")
os.environ["PREFIXO"] = "prata-"
sys.argv = ["galeria_monta.py", cache, site, a0, a1]
exec(compile(f, os.path.join(AQUI, "galeria_monta.py"), "exec"), {"__name__": "divisoes", "__file__": os.path.join(AQUI, "galeria_monta.py"), "_TAB": TAB, "_NOME": NOME, "_nota": nota})
