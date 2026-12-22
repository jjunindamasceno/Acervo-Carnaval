"""Monta a 3ª divisão paulistana (hoje, o Acesso 2 da Liga-SP; com 3, a 4ª divisão, que não está no site) a partir
do acervo da SASP, em data/sp-a2-AAAA. Reaproveita acesso_sp.py trocando só o trecho do grupo.
uso: python3 tools/divisoes_sp.py <cache_sasp> <site> <2|3> <ano_ini> <ano_fim>"""
import os, re, sys
cache, site, div, a0, a1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
HD = re.compile(r"::\.\.\s*((?:GRUPO|ACESSO|SELE|PLEITO|UESP|AFOX|BLOCO|VAGA)[^<]*?)\s*\.\.::")
def alvo(y):
    if y <= 1987: return ["GRUPO 3"] if div == 2 else ["GRUPO 4"]
    if y <= 1997: return ["GRUPO 2"] if div == 2 else ["GRUPO 3"]
    if y <= 2004: return ["GRUPO 1A"] if div == 2 else ["GRUPO 2 - LESTE", "GRUPO 2 - OESTE"] if y == 2002 else ["GRUPO 2"]
    if y <= 2017: return ["GRUPO 1"] if div == 2 else ["GRUPO 2"]
    return ["GRUPO DE ACESSO 2"] if div == 2 else ["GRUPO ESPECIAL DE BAIRROS"]
def secao(t, y):
    H = [(m.start(), re.sub(r"\s+", " ", m[1]).strip()) for m in HD.finditer(t)] + [(len(t), "")]
    s = "".join(t[a:H[i + 1][0]] for al in alvo(y) for i, (a, h) in enumerate(H[:-1]) if h == al)
    return s, ("GRUPO 2 (Leste e Oeste)" if y == 2002 and div == 3 else alvo(y)[0]) if s else ""
f = open(os.path.join(AQUI, "acesso_sp.py")).read()
ORD = {2: "Terceira", 3: "Quarta"}[div]; HOJE = {2: "hoje, o Acesso 2", 3: "hoje, o Grupo Especial de Bairros, da UESP"}[div]
def troca(a, b, n=1):
    global f
    assert f.count(a) >= 1, a; f = f.replace(a, b)
troca("s, gnome = secao_sp(t)", "s, gnome = _secao(t, ano)")
troca('key = f"sp-a1-{ano}"', f'key = f"sp-a{div}-{{ano}}"')
troca('"competicao": "a1"', f'"competicao": "a{div}"')
troca('"nota": f"Segunda divisão do carnaval paulistano; em {ano} o grupo se chamava {grupo}."',
      f'"nota": f"{ORD} divisão do carnaval paulistano" + ("" if ano >= 2018 else f", então chamada {{grupo}} ({HOJE})") + "."')
troca('x["slug"] = qual_slug(x["nome"])', 'x["slug"] = _slug(x["nome"], ano, qual_slug); _LOG.append((x["nome"], x["slug"], ano))')
_LOG = []
# escolas diferentes na SASP (rg_escola próprio) que a comparação de nomes juntaria com a Independente Tricolor, de 2010
FIXO = {"MOCIDADE INDEPENDENTE DO LAUZANE PAULISTA": "mocidade-independente-do-lauzane-paulista",
        "MOCIDADE INDEPENDENTE DA ZONA NORTE": "mocidade-independente-da-zona-norte", "INDEPENDENTES DO JARDIM MIRIAM": "independentes-do-jardim-miriam"}
def _slug(nome, ano, padrao): return FIXO.get(nome.strip().upper()) or padrao(nome)
troca('grupo = re.sub(r"\\bDe\\b", "de", grupo.title())', 'grupo = re.sub(r"\\b(De|E)\\b", lambda m: m[0].lower(), grupo.title())')
sys.argv = ["acesso_sp.py", cache, site, str(a0), str(a1)]
exec(compile(f, os.path.join(AQUI, "acesso_sp.py"), "exec"), {"__name__": "divisoes", "__file__": os.path.join(AQUI, "acesso_sp.py"), "_secao": secao, "_slug": _slug, "_LOG": _LOG})
if os.environ.get("LOG"): print("\n".join(f"LOG\t{n}\t{s}\t{a}" for n, s, a in _LOG))
