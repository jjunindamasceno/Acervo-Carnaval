"""Completa os carnavais de SP (data/sp-AAAA) com o acervo da SASP (carnavalpaulistano.com.br):
data e ordem de desfile, carnavalesco, ficha técnica, letra do samba, sinopse e justificativas.
uso: python3 sasp_monta.py <cache> <site> [anos...]   (cache gerado por sasp_coleta.py)"""
import re, html, json, sys, os, unicodedata

CACHE, SITE = sys.argv[1:3]
D = os.path.join(SITE, "data")
ANOS = sys.argv[3:] or sorted(a[3:] for a in json.load(open(os.path.join(D, "anos.json"))) if a.startswith("sp-"))
BASE = "https://www.carnavalpaulistano.com.br/"

def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"^(g\s?r\s?[a-z\s]{0,10}?\s|s\s?r\s?[a-z\s]{0,8}?\s|e\s?s\s)", "", re.sub(r"[.]", " ", s).strip())
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()
def txt(c): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c))).strip()
def linhas(t):
    """quebra só em elementos de bloco e <br>; tags de estilo no meio das palavras (texto colado do Word) somem"""
    t = re.sub(r"<(script|style).*?</\1>|<!--.*?-->|<xml>.*?</xml>", "", t, flags=re.S | re.I)
    t = re.sub(r"\s+", " ", t)
    t = re.sub(r"<br\s*/?>|</?(p|div|tr|td|th|li|ul|ol|table|h\d|center|blockquote)\b[^>]*>", "\n", t, flags=re.I)
    t = re.sub(r"<[^>]+>", "", t)
    return [re.sub(r"\s+", " ", l).strip() for l in html.unescape(t).split("\n") if l.strip()]

APELIDO = {"x 9 paulistana": "x-9-paulistana", "estrela do terceiro milenio": "estrela-do-terceiro-milenio", "estrela do 3 milenio": "estrela-do-terceiro-milenio",
           "tatuape": "academicos-do-tatuape", "mocidade unida da mooca": "mocidade-unida-da-mooca", "nene da vila matilde": "nene-de-vila-matilde"}

def entradas(ano):
    p = os.path.join(CACHE, "ano", f"{ano}.html")
    if not os.path.exists(p): return [], ""
    t = html.unescape(open(p, encoding="latin-1").read())
    m = re.search(r"::\.\.\s*GRUPO (ESPECIAL|1|I|PRIMEIRO)\b[^<]*\.\.::", t)
    if not m: return [], ""
    n = re.search(r"::\.\.\s*GRUPO ", t[m.end():]); s = t[m.start(): m.end() + (n.start() if n else len(t))]
    mapa = re.search(r'href="([^"]+)"[^>]*>\s*Veja o mapa geral de notas', t)
    out = []
    blocos = re.split(r"(?<!\d)(?=\d+º\s*Lugar)", s)[1:] or re.split(r"(?=\d{2}/\d{2}/\d{4})", s)[1:]  # 2011: posição vem como imagem
    for bloco in blocos:
        b = txt(bloco)
        g = lambda rx: next((x for x in (re.search(rx, b) or re.match("(.*)", "")).groups() if x), "").strip() if re.search(rx, b) else ""
        idm = re.search(r"a_escola_carnaval_dados\.asp\?rg_carnaval=(\d+)", bloco)
        just = re.search(r'href="([^"]+justificativa[^"]*\.pdf)"', bloco, re.I)
        nome = g(r"Ordem\s*:\s*\d+\s+(.+?)\s+Enredo:") or g(r"\d{2}/\d{2}/\d{4}\s+(.+?)\s+Enredo:")
        out.append({"pos": int(g(r"^(\d+)º") or 0), "data": g(r"(\d{2}/\d{2}/\d{4})"), "ordem": int(g(r"Ordem\s*:\s*(\d+)") or 0),
                    "nome": nome, "enredo": g(r"Enredo:\s*(.+?)\s+Carnavalesco:"), "carnavalesco": g(r"Carnavalesco:\s*(.+?)\s+(?:[\d,]+\s+pontos|\[)")
                    , "id": idm.group(1) if idm else None, "just": just.group(1) if just else None})
    return out, (mapa.group(1) if mapa else "")

JUNK = re.compile(r"^(\d+([.,]\d+)?|Normal|Clean|false|true|PT-BR|X-NONE|MicrosoftInternetExplorer\d|\d{4}-\d\d-\d\dT[\d:]+Z|>|-->|Samba Enredo|TEIPOINT)$", re.I)
def detalhes(i):
    p = os.path.join(CACHE, "esc", f"{i}.html")
    if not os.path.exists(p): return None
    raw = open(p, encoding="latin-1").read()
    L = linhas(raw)
    try: a = L.index("FICHA TÉCNICA")
    except ValueError: return None
    b = next((k for k in range(a, len(L)) if L[k].startswith("SAMBA-DE-ENREDO")), len(L))
    ficha, k = [], a + 1
    while k < b - 1:
        if L[k].endswith(":"):
            v = L[k + 1] if not L[k + 1].endswith(":") else ""
            ficha.append((L[k][:-1].strip(), v.strip())); k += 2 if v else 1
        else: k += 1
    c = next((k for k in range(b, len(L)) if L[k].startswith("SINOPSE DO ENREDO")), len(L))
    f = next((k for k in range(c, len(L)) if L[k].startswith("FANTASIAS") or L[k].startswith("MAIS INFORMA")), len(L))
    corpo = L[b + 1:c]
    comp = ""
    eh_comp = lambda l: re.match(r"compositor(es|a|as)?\b", l, re.I)
    if any(eh_comp(l) for l in corpo):
        j = next(k for k, l in enumerate(corpo) if eh_comp(l))
        resto = corpo[j].split(":", 1)[1].strip() if ":" in corpo[j] else ""
        if resto: comp, letra = resto, corpo[j + 1:]
        else: comp, letra = (corpo[j + 1] if j + 1 < len(corpo) else ""), corpo[j + 2:]
    else:
        letra = corpo
    letra = [l for l in letra if not JUNK.match(l) and l not in ("VERSÃO ESTÚDIO", "AO VIVO DA AVENIDA") and not re.fullmatch(r"[a-z]+", l)]
    if letra and re.search(r"não há conteúdo", " ".join(letra[:2]), re.I): letra = []
    if "text-transform:uppercase" in raw.replace(" ", "").lower(): letra = [l.upper() for l in letra]
    sin = [l for l in L[c + 1:f] if not re.search(r"não há conteúdo para este tópico", l, re.I)]
    mp3 = list(dict.fromkeys(re.findall(r'(?:href|src|value)="([^"]+\.mp3)"', raw)))
    return {"ficha": ficha, "compositores": re.sub(r"\s+", " ", comp).strip(), "letra": letra, "sinopse": sin, "mp3": mp3}

def fmt_nome(s):
    """letra em caixa alta vira 'Título' só nos nomes da ficha; o resto mantém o original"""
    return s if not s.isupper() else s.title().replace(" De ", " de ").replace(" Da ", " da ").replace(" Do ", " do ").replace(" E ", " e ").replace(" Dos ", " dos ").replace(" Das ", " das ")

for ano in ANOS:
    key = f"sp-{ano}"; dd = os.path.join(D, key)
    if not os.path.exists(os.path.join(dd, "index.json")): continue
    ent, mapa = entradas(ano)
    if not ent: print(key, "sem dados na SASP"); continue
    idx = json.load(open(os.path.join(dd, "index.json")))
    escolas = {e["slug"]: e for n in idx["noites"] for e in n["escolas"]}
    porn = {norm(e["nome"]): s for s, e in escolas.items()}
    casou, falta = {}, []
    for x in ent:
        if not x["nome"]: continue
        n = norm(x["nome"])
        s = porn.get(n) or APELIDO.get(n) if (porn.get(n) or APELIDO.get(n)) in escolas else None
        if not s:
            c = [sl for nn, sl in porn.items() if n and (n in nn or nn in n)]
            s = c[0] if len(c) == 1 else None
        if s: casou[s] = x
        else: falta.append(x["nome"])
    # ordem de desfile: refaz as noites pela SASP quando a Wikipédia não trouxe e a SASP tem data e ordem de todas
    sem = len(idx["noites"]) == 1 and not idx["noites"][0]["escolas"][0].get("ordem")
    if sem and len(casou) == len(escolas) and all(x["data"] and x["ordem"] for x in casou.values()):
        noites = {}
        for s, x in casou.items(): noites.setdefault(x["data"], []).append((x["ordem"], s))
        DIAS = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"]
        import datetime
        novas = []
        for dt in sorted(noites, key=lambda d: d[6:] + d[3:5] + d[:2]):
            d, m_, y = map(int, dt.split("/")); dia = DIAS[datetime.date(y, m_, d).weekday()]
            ls = sorted(noites[dt])
            novas.append({"id": f"{y}-{m_:02d}-{d:02d}", "nome": f"{dia}, {dt}", "pdf": None, "pagina": idx["noites"][0]["pagina"],
                          "escolas": [{**escolas[s], "ordem": o} for o, s in ls]})
        idx["noites"] = novas
        for n in novas:
            for e in n["escolas"]:
                arq = os.path.join(dd, f"{e['slug']}.json"); j = json.load(open(arq))
                j.update({"noite": n["id"], "noiteNome": n["nome"], "ordem": e["ordem"]}); json.dump(j, open(arq, "w"), ensure_ascii=False, indent=1)
    nd = ns = nl = 0
    jur = os.path.join(dd, "jurados.json")
    J = json.load(open(jur)) if os.path.exists(jur) else {"_fonte": f"SASP – Acervo Virtual do Carnaval SP, justificativas de {ano}", "pagina": f"{BASE}a_carnaval.asp?rg_carnaval={ano}", "porEscola": {}}
    for s, x in casou.items():
        arq = os.path.join(dd, f"{s}.json"); e = json.load(open(arq))
        man = e.get("_manual", {})
        url = f"{BASE}a_escola_carnaval_dados.asp?rg_carnaval={x['id']}" if x["id"] else None
        if x["carnavalesco"] and not re.search(r"não dispon|não consta", x["carnavalesco"], re.I) and not e["carnavalesco"]:
            e["carnavalesco"] = x["carnavalesco"]; escolas[s]["carnavalesco"] = x["carnavalesco"]
        if x["just"] and s not in J["porEscola"]: J["porEscola"][s] = x["just"]
        det = detalhes(x["id"]) if x["id"] else None
        if det:
            nd += 1
            F = {k: v for k, v in det["ficha"] if v and not re.search(r"não consta|não dispon|^,$", v, re.I)}
            pular = ("data", "ordem de entrada", "enredo", "grupo", "classificação", "pontuação total")
            prof = [f"{k}: {fmt_nome(v)}" for k, v in F.items() if k.lower() not in pular]
            res = [l for l in e["ficha"].get("profissionais", []) if l.startswith("Resultado:")]
            if not man.get("ficha") and prof:
                e["ficha"] = {"profissionais": prof + res}
                if F.get("Presidente") and not man.get("presidente"): e["presidente"] = fmt_nome(F["Presidente"])
                e["web"]["ficha"] = url
            if det["letra"] and not man.get("samba"):
                inter = fmt_nome(F.get("Intérprete", ""))
                e["samba"] = {"ficha": [z for z in [f"Compositores: {fmt_nome(det['compositores'])}" if det["compositores"] else "", f"Intérprete: {inter}" if inter else ""] if z],
                              "autores": fmt_nome(det["compositores"]), "interprete": inter, "letra": det["letra"], "notas": [], "justificativa": []}
                e["web"]["samba"] = url; e["web"]["fonteLetra"] = f"da página da escola no acervo da SASP ({ano})"; nl += 1
            if det["sinopse"] and not man.get("sinopse"):
                e["sinopse"] = det["sinopse"]; e["web"]["sinopse"] = url; ns += 1
            if det["mp3"]: e["links"]["audioSasp"] = det["mp3"][0] if det["mp3"][0].startswith("http") else BASE + det["mp3"][0].lstrip("/")
            fontes = ["Ordem, enredo e resultado: Wikipédia"]
            if e["web"].get("ficha") == url or e["web"].get("samba") == url or e["web"].get("sinopse") == url:
                fontes.append("ficha técnica, samba e sinopse (quando há): acervo da SASP – Sociedade Amantes do Samba Paulista")
            if man.get("samba"): fontes.append("ficha e samba deste ano: Liga-SP")
            e["web"]["nota"] = "; ".join(fontes) + "."
        json.dump(e, open(arq, "w"), ensure_ascii=False, indent=1)
    for n in idx["noites"]:
        for e in n["escolas"]: e["carnavalesco"] = escolas[e["slug"]]["carnavalesco"]
    json.dump(idx, open(os.path.join(dd, "index.json"), "w"), ensure_ascii=False, indent=1)
    if J["porEscola"]: json.dump(J, open(jur, "w"), ensure_ascii=False, indent=1)
    print(key, f"{len(casou)}/{len(escolas)} casadas,", nd, "detalhes,", nl, "letras,", ns, "sinopses,", len(J["porEscola"]), "justif.", "| não casadas:", falta if falta else "-", "| noites refeitas" if sem and len(idx["noites"]) > 1 else "")
