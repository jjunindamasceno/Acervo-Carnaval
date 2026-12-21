#!/usr/bin/env python3
"""Cruza os créditos do Discogs (tools/revisao/discogs/discos.json) com o acervo.

Para cada faixa: a escola (artista da faixa), o carnaval (pelo título do disco ou o ano
de lançamento + 1) e o intérprete (crédito Lead Vocals / Solo Vocal / Intérprete).
Só aceita quando a escola existe naquele carnaval E o nome do samba bate com o enredo
do acervo. Escreve o relatório; com --aplica grava samba.interprete onde está vazio.

Uso: python3 tools/discogs_cruza.py [--aplica]
"""
import json, os, re, sys, unicodedata, glob

D = "site/data"
APLICA = "--aplica" in sys.argv
# Conferidos à mão e deixados de fora: "As Gatas" é coro feminino citado em vários discos de 1976 (não é o intérprete
# oficial de cada escola), "Coro da Escola" não é nome de intérprete, e o samba do Império do Cambuci 1978 não bate com o enredo.
EXCLUI = {("ouro-1976", "imperio-do-maranga"), ("ouro-1976", "independentes-do-zumbi"), ("ouro-1976", "unidos-da-tijuca"),
          ("ouro-1978", "sao-clemente"), ("sp-1978", "imperio-do-cambuci")}

def sa(s):
    return "".join(c for c in unicodedata.normalize("NFD", s or "") if unicodedata.category(c) != "Mn").lower()

PREF = r"^(?:(?:g\.?\s*r\.?\s*(?:c\.?\s*)?(?:e\.?\s*)?(?:s\.?\s*)?(?:e\.?\s*)?(?:c\.?\s*)?|e\.?\s*s\.?|s\.?\s*r\.?\s*c\.?|sociedade(?: rosas)?|gremio recreativo(?: cultural)?(?: escola de samba)?|escola de samba|bloco|clube|associacao)\s*)+"
def nome_esc(s):
    s = sa(s)
    s = re.sub(r"\(\d+\)$", "", s).strip()
    s = re.sub(PREF, "", s).strip(" .-")
    s = re.sub(r"^(?:sociedade|escola de samba)\s+", "", s)
    s = re.sub(r"\bacademicos do samba do\b", "academicos do", s)
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def pal(s):
    return {w for w in re.findall(r"[a-z]{4,}", sa(s)) if w not in {"para", "pelo", "pela", "como", "samba", "enredo", "uma", "isso", "esta", "esse"}}

def sim(a, b):
    A, B = pal(a), pal(b)
    return len(A & B) / max(1, min(len(A), len(B))) if A and B else 0

VOZ = re.compile(r"vocal|int[ée]rprete|puxador|cantor", re.I)
NAOVOZ = re.compile(r"backing|coro|choir|chorus|harmony", re.I)

def carnaval(disco):
    t = sa(disco["titulo"])
    m = re.search(r"carnava[l]?\s*(?:de\s*)?'?(\d{4}|\d{2})\b", t) or re.search(r"\b(19\d\d|20\d\d)\b", t)
    if m:
        y = int(m.group(1)); return y + 1900 if y < 100 else y
    return (disco["ano"] or 0) + 1 if disco["ano"] else None

# acervo: por carnaval, as escolas com nome, enredo e intérprete
def carrega():
    out = {}
    for f in glob.glob(f"{D}/*/index.json"):
        a = f.split("/")[2]
        if not re.fullmatch(r"(sp-|ouro-|sp-a1-)?\d{4}", a): continue
        try: idx = json.load(open(f))
        except Exception: continue
        for n in idx.get("noites", []):
            for e in n.get("escolas", []):
                p = f"{D}/{a}/{e['slug']}.json"
                if not os.path.exists(p): continue
                out.setdefault(a, {})[e["slug"]] = {"nome": e.get("nome", ""), "enredo": e.get("enredo", ""), "arq": p}
    return out

def main():
    discos = json.load(open("tools/revisao/discogs/discos.json"))
    AC = carrega()
    # apelidos por slug (nome normalizado)
    nomes = {}
    for a, es in AC.items():
        for s, e in es.items():
            nomes.setdefault(nome_esc(e["nome"]), set()).add(s)
    achados, vistos = {}, set()
    for d in discos:
        y = carnaval(d)
        if not y: continue
        tt = sa(d["titulo"] + " " + d.get("notas", ""))
        # discos de outras cidades (Pelotas, Brasília, Santos...) têm escolas com nomes iguais aos do Rio e de SP
        if re.search(r"pelotas|brasilia|porto alegre|santos|vitoria|uruguaiana|florianopolis|manaus|corumba|guaratingueta|eixao", sa(d["titulo"])): continue
        sp_disco = "sao paulo" in tt
        for fx in d["faixas"]:
            vozes = [c for c in fx["creditos"] if VOZ.search(c["papel"] or "") and not NAOVOZ.search(c["papel"] or "")]
            if not vozes or not fx["artistas"]: continue
            ne = nome_esc(fx["artistas"][0])
            cands = [s for n, ss in nomes.items() for s in ss if n and (n == ne or (len(n) > 7 and (n in ne or ne in n)))]
            alvo = None
            for pref in (["sp-", "sp-a1-"] if sp_disco else ["", "ouro-", "sp-", "sp-a1-"]):
                a = f"{pref}{y}"
                for s in cands:
                    if s in AC.get(a, {}):
                        alvo = (a, s); break
                if alvo: break
            if not alvo: continue
            a, s = alvo
            e = AC[a][s]
            sc = sim(fx["titulo"], e["enredo"])
            nome = " e ".join(dict.fromkeys(re.sub(r"\s*\(\d+\)", "", c.get("anv") or c["nome"]).strip() for c in vozes))
            k = (a, s)
            r = {"a": a, "s": s, "escola": e["nome"], "enredo": e["enredo"], "faixa": fx["titulo"], "interprete": nome,
                 "sim": round(sc, 2), "disco": d["titulo"], "url": d["url"]}
            if k not in achados or sc > achados[k]["sim"]:
                achados[k] = r
    linhas, aplicar = [], []
    for k, r in sorted(achados.items(), key=lambda x: (x[0][0][-4:], x[0][0], x[0][1])):
        dd = json.load(open(AC[r["a"]][r["s"]]["arq"]))
        atual = (dd.get("samba") or {}).get("interprete") or ""
        ok = r["sim"] >= 0.34
        st = "OK" if ok and not atual else ("igual" if sa(atual) == sa(r["interprete"]) else ("já tem: " + atual if atual else "DUVIDA (samba não bate com o enredo)"))
        linhas.append(f"{r['a']:12} {r['s']:34} {r['interprete']:40} sim={r['sim']:.2f} {st}\n    acervo: {r['enredo'][:90]}\n    disco:  {r['faixa'][:90]}  [{r['disco'][:70]}] {r['url']}")
        if ok and not atual and (r["a"], r["s"]) not in EXCLUI: aplicar.append(r)
    os.makedirs("tools/revisao/discogs", exist_ok=True)
    open("tools/revisao/discogs/cruzamento.txt", "w").write("\n".join(linhas) + "\n")
    print(len(achados), "faixas ligadas a desfiles;", len(aplicar), "intérpretes novos aplicáveis")
    if APLICA:
        for r in aplicar:
            p = AC[r["a"]][r["s"]]["arq"]; dd = json.load(open(p))
            dd.setdefault("samba", {})["interprete"] = r["interprete"]
            dd.setdefault("fontesCampo", {})["interprete"] = {"fonte": f"Discogs: {r['disco']}", "url": r["url"]}
            json.dump(dd, open(p, "w"), ensure_ascii=False, indent=1)
        print("aplicados", len(aplicar))

if __name__ == "__main__":
    main()
