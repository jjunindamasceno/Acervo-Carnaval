"""Apuração nota a nota do carnaval paulistano a partir das planilhas de apuração publicadas pela SASP
(carnavalpaulistano.com.br/conteudo/carnaval/<ano>/apuracao/<n>.pdf), convertidas com `pdftotext -layout`.
Lê dois formatos:
  - "planilha": blocos de três quesitos, com colunas 1..5 (julgadores) e TOTAL; as notas são atribuídas
    à coluna mais próxima pela posição horizontal no texto (há julgadores em branco);
  - "mapa" (2005–2007): uma linha por escola com as notas de todos os quesitos em sequência, punição e total.
Totais conferidos com data/<chave>/classificacao.json (mesmo critério de apuracao_wiki2.py).
uso: python3 apuracao_sasp.py <site> <chave>=<arquivo.txt> [...]   (GRAVA=1 para escrever)"""
import re, json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from apuracao_wiki2 import slug_de, total_q, norm

NUM = re.compile(r"(?<![\w,\-º])(\d{1,2}(?:,\d{1,2})?|\d{2,3},\d{1,2})(?![\w,])")
def tokens(l): return [(m.start(), m.end(), m.group(1)) for m in NUM.finditer(l)]
def f(s): return float(s.replace(",", "."))

def blocos_planilha(lines):
    """[(quesitos, linhas_de_escola)]; cada quesito: (nome, [(label, centro)])"""
    out = []
    for i, l in enumerate(lines):
        labs = [(m.start(), m.group(0)) for m in re.finditer(r"\bTOTAL\b|\bJurado \d\b|(?<!\S)[1-5](?!\S)", l)]
        if len(labs) < 6 or not re.search(r"TOTAL", l) or re.search(r"[a-z]{4}", re.sub(r"Jurado", "", l[:l.rfind("TOTAL")])): continue
        labs = [(x, lab) for x, lab in labs if x <= l.rfind("TOTAL")]
        cols, grupos = [], []
        for x, lab in labs:
            lab2 = "J" + lab[-1] if lab != "TOTAL" else "T"
            if lab2 == "J1" or not grupos: grupos.append([])
            c = x + len(lab) / 2
            grupos[-1].append((lab2, c))
        # nomes dos quesitos: linhas de texto logo acima (até 3), pegando o trecho mais próximo do centro de cada grupo
        cab = [lines[k] for k in range(max(0, i - 4), i) if re.search(r"[A-ZÇÃ]{3}", lines[k]) and not re.search(r"PLANILHA|DIREITOS|RETIRADO|CARNAVAL", lines[k])]
        nomes = []
        for g in grupos:
            c = (g[0][1] + g[-1][1]) / 2
            best = None
            for cl in cab:
                for m in re.finditer(r"\S+(?: \S+)*", cl):
                    d = abs((m.start() + m.end()) / 2 - c)
                    if best is None or d < best[0]: best = (d, m.group(0))
            nomes.append(best[1].strip(" *") if best else "?")
        rows, k = [], i + 1
        while k < len(lines):
            ln = lines[k]
            if re.search(r"\bTOTAL\b", ln) or (re.search(r"[A-ZÇ]{5}", ln) and not tokens(ln) and k + 1 < len(lines) and re.search(r"\bTOTAL\b", lines[k + 1])): break
            if re.search(r"\bTOTAL\b", lines[k + 1] if k + 1 < len(lines) else "") and not tokens(ln): break
            k += 1
            if not ln.strip(): continue
            tk = tokens(ln)
            nome = ln[:tk[0][0]].strip() if tk else ln.strip()
            if not tk:
                if rows and nome and not re.search(r"[A-Z]{5}", nome): rows[-1]["nome"] += " " + nome
                continue
            if not nome and rows and rows[-1].get("pend"): nome = rows[-1].pop("pend")
            rows.append({"nome": nome, "tk": tk, "linha": ln})
        out.append((list(zip(nomes, grupos)), rows))
    return out

def alinha(tks, cols):
    """associa as notas às colunas preservando a ordem (programação dinâmica: menor soma de distâncias)"""
    n, m = len(tks), len(cols); INF = 1e9
    D = [[INF] * (m + 1) for _ in range(n + 1)]; B = [[None] * (m + 1) for _ in range(n + 1)]
    for j in range(m + 1): D[0][j] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            a = D[i][j - 1]; b = D[i - 1][j - 1] + abs(tks[i - 1][0] - cols[j - 1][1])
            if b <= a: D[i][j], B[i][j] = b, "m"
            else: D[i][j], B[i][j] = a, "s"
    out, i, j = [], n, m
    while i > 0 and j > 0:
        if B[i][j] == "m": out.append((cols[j - 1][0], f(tks[i - 1][1]))); i -= 1; j -= 1
        else: j -= 1
    return out[::-1]

def le_planilha(txt):
    lines = txt.splitlines()
    esc = {}
    ordemq = []
    for ques, rows in blocos_planilha(lines):
        allc = [(qi, lab, c) for qi, (_, g) in enumerate(ques) for lab, c in g]
        xmax = max(c for _, _, c in allc) + 6
        for r in rows:
            nome = re.sub(r"\s+", " ", r["nome"]).strip()
            if not nome or re.match(r"(?i)escolas?\b", nome): continue
            tks = [((a + b) / 2, s) for a, b, s in r["tk"] if (a + b) / 2 <= xmax and a >= len(r["nome"])]
            val = {}
            for (qi, lab), v in alinha(tks, [((qi, lab), c) for qi, lab, c in allc]): val.setdefault((qi, lab), []).append(v)
            d = esc.setdefault(nome, {})
            for qi, (qn, g) in enumerate(ques):
                notas = [val[(qi, lab)][0] for lab, _ in g if lab != "T" and (qi, lab) in val]
                tots = [x for lab, _ in g if lab == "T" for x in val.get((qi, lab), [])]
                d[qn] = (notas, tots[-1] if tots else None)
                if qn not in ordemq: ordemq.append(qn)
    return ordemq, esc

def le_mapa(txt):
    """2005–2007: cabeçalho 'Escola  Fantasia  Enredo ... Punição Total' e uma linha por escola"""
    lines = txt.splitlines()
    h = next(l for l in lines if l.strip().startswith("Escola"))
    VOC = r"Samba[- ]Enredo|Letra do samba|Fantasias?|Enredo|Alegorias?|Comiss[ãa]o de Frente|M\. ?Sala e P\. ?Bandeira|Mestre[- ]sala e Porta[- ]bandeira|Melodia|Evolu[çc][ãa]o|Harmonia|Bateria|Conjunto"
    qs = re.findall(VOC, h, re.I)
    esc = {}
    for l in lines:
        tk = tokens(l)
        if len(tk) < len(qs) * 2: continue
        nome = l[:tk[0][0]].strip()
        pun_tot = re.search(r"(-?\d+(?:,\d+)?)\s+(\d{3}(?:,\d+)?)\s*$", l)
        if not pun_tot: continue
        pun, tot = f(pun_tot.group(1)), f(pun_tot.group(2))
        notas = [f(s) for a, _, s in tk if a < pun_tot.start()]
        notas = notas[:len(notas) - (len(notas) % len(qs))]
        nj = len(notas) // len(qs)
        esc[nome] = {q: (notas[k * nj:(k + 1) * nj], None) for k, q in enumerate(qs)}
        esc[nome]["__pun"] = pun; esc[nome]["__tot"] = tot
    return qs, esc

CURTO = {"fantasias": "Fantasia", "alegorias": "Alegoria", "letra do samba": "Letra", "mestre sala e porta bandeira": "MS & PB", "mspb": "MS & PB", "comissao": "Comissão", "comssao de frente": "Comissão", "comissao fr": "Comissão", "samba": "Samba", "fantasia": "Fantasia", "enredo": "Enredo", "bateria": "Bateria", "alegoria": "Alegoria", "harmonia": "Harmonia", "evolucao": "Evolução",
         "comissao de frente": "Comissão", "casal mspb": "MS & PB", "samba enredo": "Samba", "mestre sala e porta bandeira": "MS & PB", "m sala e p bandeira": "MS & PB", "melodia": "Melodia"}
NOMEQ = {"fantasias": "Fantasias", "alegorias": "Alegorias", "letra do samba": "Letra do samba", "mestre sala e porta bandeira": "Mestre-sala e Porta-bandeira", "mspb": "Mestre-sala e Porta-bandeira", "comssao de frente": "Comissão de Frente", "samba": "Samba-enredo", "casal mspb": "Mestre-sala e Porta-bandeira", "m sala e p bandeira": "Mestre-sala e Porta-bandeira", "comissao": "Comissão de Frente", "comissao de frente": "Comissão de Frente",
         "evolucao": "Evolução", "samba enredo": "Samba-enredo", "alegoria": "Alegoria", "harmonia": "Harmonia", "fantasia": "Fantasia", "enredo": "Enredo", "bateria": "Bateria", "melodia": "Melodia"}

def monta(chave, site, ordemq, bruto, url):
    D = os.path.join(site, "data", chave)
    ix = json.load(open(os.path.join(D, "index.json")))
    cl = json.load(open(os.path.join(D, "classificacao.json")))
    escs = {e["slug"]: e["nome"] for n in ix["noites"] for e in n["escolas"]}
    APEL = {norm(k): v for k, v in json.load(open(os.path.join(os.path.dirname(__file__), "apelidos_notas.json"))).items()}
    dados = {}
    for nome, d in bruto.items():
        s = slug_de(nome, "", escs, APEL)
        if not s: return None, f"não mapeada: {nome} ({list(escs)})"
        if s in dados: return None, f"repetida: {nome}"
        dados[s] = d
    if set(dados) != set(escs) and len(dados) < len(escs) - 1: return None, f"faltam escolas: {set(escs) - set(dados)}"
    qs = [q for q in ordemq if all(q in d for d in dados.values()) and not re.match(r"(?i)totai|classifica|resultado", q)]
    njs = [max(len(d[q][0]) for d in dados.values()) for q in qs]
    # regra: a que reproduz os totais por quesito publicados (quando há) ou o total oficial
    alvo = {s: float(cl[s]["pontos"].replace(",", ".")) for s in dados if s in cl and cl[s].get("pontos")}
    def soma(s, rg): return round(sum(total_q(dados[s][q][0], rg) for q in qs) + dados[s].get("__pun", 0), 2)
    regra = max(("descarte", "soma", "descarte2"), key=lambda rg: sum(abs(soma(s, rg) - alvo.get(s, -1)) < 0.051 for s in dados))
    err = {s: round(alvo[s] - soma(s, regra), 2) for s in dados if s in alvo and abs(soma(s, regra) - alvo[s]) >= 0.051}
    if len(err) > 3 or any(abs(v) > 10 for v in err.values()): return None, f"{len(err)} divergências ({regra}): {list(err.items())[:5]}"
    ordem = sorted(dados, key=lambda s: cl.get(s, {}).get("pos", 99))
    norq = [norm(q) for q in qs]
    ap = {"_fonte": f"Notas: SASP – Sociedade Amantes do Samba Paulista, planilha de apuração do carnaval de {chave[-4:]}; totais conferidos com a classificação do acervo.",
          "mapa": url, "mapaNome": "SASP, planilha de apuração",
          "quesitos": [NOMEQ.get(n, q.title()) for n, q in zip(norq, qs)], "curtos": [CURTO.get(n, q.title()[:11]) for n, q in zip(norq, qs)],
          "desempate": list(range(len(qs) - 1, -1, -1)), "jurados": max(njs), "regra": regra, "escolas": {}, "nomes": {s: escs.get(s, s) for s in ordem}}
    pun = any(d.get("__pun") for d in dados.values())
    if pun: ap["extras"] = ["Punição"]
    for s in ordem:
        d = dados[s]; tq = [total_q(d[q][0], regra) for q in qs]
        e = {"notas": [d[q][0] for q in qs], "totais": tq, "penalidade": 0.0, "total": alvo.get(s, soma(s, regra)), "posicao": cl.get(s, {}).get("pos") or 99}
        if pun: e["extras"] = [d.get("__pun", 0.0)]
        if s in err: e["ajuste"] = err[s]
        ap["escolas"][s] = e
    ap["rebaixadas"] = [s for s in ordem if cl.get(s, {}).get("rebaixada")]
    camp = [s for s in ordem if cl.get(s, {}).get("campea") or cl.get(s, {}).get("dividido")]
    if camp: ap["campeas"] = camp
    if err: ap["notaAjuste"] = "A soma das notas da planilha não fecha com o resultado oficial para " + ", ".join(escs.get(s, s) for s in err) + ". A diferença aparece na coluna “Ajuste”: pode ser penalidade não detalhada na planilha ou erro de transcrição na fonte."
    return ap, [f"ajuste {s} {v:+}" for s, v in err.items()]

if __name__ == "__main__":
    site = sys.argv[1]
    for arg in sys.argv[2:]:
        chave, arq = arg.split("=")
        txt = open(arq, encoding="utf-8", errors="ignore").read()
        try:
            ordemq, bruto = le_mapa(txt) if "MAPA DE NOTAS" in txt else le_planilha(txt)
            m = re.search(r"carnaval_(\d{4})_apuracao_(\d+)", arq)
            url = f"http://www.carnavalpaulistano.com.br/conteudo/carnaval/{m.group(1)}/apuracao/{m.group(2)}.pdf"
            ap, err = monta(chave, site, ordemq, bruto, url)
        except Exception as e:
            import traceback; traceback.print_exc(); print(chave, "ERRO", repr(e)); continue
        if not ap: print(chave, "FALHOU", err); continue
        print(chave, len(ap["escolas"]), "esc", ap["curtos"], ap["jurados"], "jur", ap["regra"], "|", err or "OK")
        if os.path.exists(os.path.join(site, "data", chave, "apuracao.json")) and not os.environ.get("SOBRESCREVE"): print("   já tem apuração; mantida"); continue
        if os.environ.get("GRAVA"): json.dump(ap, open(os.path.join(site, "data", chave, "apuracao.json"), "w"), ensure_ascii=False, indent=1)
