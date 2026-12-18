"""Reconstrói a divisão em estrofes das letras (linha "" entre estrofes) a partir de marcas que existem nas fontes.

Nada é inventado: só se quebra onde a fonte indica.
  1. PDF do Abre-Alas (RJ 2007+): `pdftotext -layout` preserva as linhas em branco entre estrofes e a
     palavra BIS ao lado do trecho repetido.
  2. Acervo da SASP (SP): parágrafos vazios (&nbsp;) entre estrofes no HTML da página do carnaval.
  3. Sambario Carnaval: a página da letra tem as estrofes separadas por linhas em branco.
  4. Galeria do Samba (sem linhas em branco): o trecho repetido vem marcado com ")" no fim dos versos
     e "BIS" no meio; cada grupo de versos marcados vira uma estrofe própria.
  6. Vagalume (sambas-enredo por escola e ano, enviados por usuários): linhas em branco entre
     estrofes. Como o texto de lá às vezes emenda versos, só vale quando os versos do acervo casam
     um a um com os de lá (o mesmo alinhamento das outras fontes); o texto do acervo não muda.
  5. "BIS" sozinho numa linha (texto extraído sem layout): fecha a estrofe anterior.

Em todos os casos "BIS"/")" soltos saem da letra e o trecho repetido ganha " (bis)" no último verso.

Uso: python3 tools/estrofes_letras.py site [--grava]
Caches (variáveis de ambiente): PDFS (pastas com os PDFs, separadas por ':'), SASP (cache/esc da SASP),
SAMBARIO (pasta com letras_*.json), VAGALUME (letras.json com {url: texto, "_mapa": {"ano/escola": [urls]}}).
"""
import json, os, re, sys, glob, html, difflib, subprocess, unicodedata, collections

S = "/tmp/claude-0/s/434453404736/scratchpad"
PDFS = os.environ.get("PDFS", f"{S}/liesa/pdf:{S}/dl").split(":")
SASP = os.environ.get("SASP", f"{S}/sasp/cache/esc")
SAMBARIO = os.environ.get("SAMBARIO", f"{S}/sambario")
LAY = os.environ.get("LAY", f"{S}/lay")
VAGALUME = os.environ.get("VAGALUME", f"{S}/vagalume/letras.json")

def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "", s)

BIS = re.compile(r"^\(?\s*bis\s*\)?$", re.I)
BISFIM = re.compile(r"\s{2,}\(?bis\)?\s*$", re.I)

def tok_fonte(linhas):
    """lista de ('t', texto) | ('b',) brancos | ('B',) BIS"""
    out = []
    for l in linhas:
        l = l.replace("\xa0", " ").rstrip()
        s = l.strip()
        if not s: out.append(("b",)); continue
        if BIS.match(s): out.append(("B",)); continue
        if re.search(r"(?i)\(\s*bis\s*\)\s*$", s):
            out.append(("t", re.sub(r"(?i)\s*\(\s*bis\s*\)\s*$", "", s))); out.append(("B",)); continue
        if BISFIM.search(l):
            out.append(("t", BISFIM.sub("", l).strip())); out.append(("B",)); continue
        out.append(("t", re.sub(r"\s{3,}", " ", s)))
    return out

_n = {}
def igual(a, b):
    a = _n.get(a) or _n.setdefault(a, norm(a)); b = _n.get(b) or _n.setdefault(b, norm(b))
    if abs(len(a) - len(b)) > max(len(a), len(b)) * 0.3: return False
    return a == b or (len(a) > 8 and difflib.SequenceMatcher(None, a, b).ratio() > 0.86)

def alinha(letra, fonte):
    """letra sem marcas; fonte tokenizada. Devolve letra com '' e (bis) ou None se não casar."""
    if len(letra) < 4: return None
    T = [i for i, t in enumerate(fonte) if t[0] == "t"]
    melhor = None
    for pos, i in enumerate(T):
        if not igual(fonte[i][1], letra[0]): continue
        # casa sequencialmente permitindo pular linhas estranhas da fonte (rodapé, cabeçalho)
        m, p, k = {}, pos, 0
        while k < len(letra) and p < len(T):
            if igual(fonte[T[p]][1], letra[k]): m[k] = T[p]; k += 1; p += 1
            elif p + 1 < len(T) and igual(fonte[T[p + 1]][1], letra[k]) and p + 1 - pos < len(letra) + 12: p += 1
            elif k + 1 < len(letra) and igual(fonte[T[p]][1], letra[k + 1]): k += 1
            else: break
        if melhor is None or len(m) > len(melhor): melhor = m
    if os.environ.get('DBG'): print('cob', len(melhor or {}), len(letra), sorted(melhor or {})[-1:] )
    if not melhor or len(melhor) < max(4, 0.9 * len(letra)) or 0 not in melhor or len(letra) - 1 not in melhor: return None
    out = []
    # estrofes da fonte: índice de estrofe por posição; BIS marca a estrofe
    est, e = {}, 0
    ini, fim = melhor[0], melhor[len(letra) - 1]
    bis_est = set()
    for j in range(ini, fim + 1):
        t = fonte[j]
        if t[0] == "b":
            e += 1 if j > ini and fonte[j - 1][0] != "b" else 0
        elif t[0] == "B": bis_est.add(e)
        else: est[j] = e
    # BIS logo depois do último verso da estrofe (antes da linha em branco)
    j = fim + 1
    while j < len(fonte) and fonte[j][0] == "B": bis_est.add(e); j += 1
    prev_e = None
    ult = {}
    for k in range(len(letra)):
        if k in melhor: ult[est.get(melhor[k])] = k
    for k, l in enumerate(letra):
        ek = est.get(melhor[k]) if k in melhor else prev_e
        if prev_e is not None and ek != prev_e:
            # só quebra se entre os dois versos a fonte tem branco e nenhum texto estranho
            a, b = melhor.get(k - 1), melhor.get(k)
            if a is not None and b is not None and not any(fonte[x][0] == "t" for x in range(a + 1, b)):
                out.append("")
        if ek in bis_est and ult.get(ek) == k and not re.search(r"(?i)\bbis\b", l): l = l + " (bis)"
        out.append(l); prev_e = ek
    return out

# ---------- limpeza das marcas antigas ----------
def limpa(letra):
    """tira linhas BIS, ')' de agrupamento e 'BIS' solto; devolve versos e grupos marcados"""
    versos, marc = [], []
    for l in letra:
        if not l.strip(): continue
        s = l.strip()
        if BIS.match(s):
            versos.append(None); marc.append("BIS"); continue
        m = False
        if re.search(r"\)\s*(\(?bis\)?)?\s*\.?$", s, re.I) and s.count(")") > s.count("("):
            m = True
        b = bool(re.search(r"(?i)(\)\s*|\s)bis\s*$", s)) and not re.search(r"(?i)\(bis\)\s*$", s)
        if b or m:
            s = re.sub(r"(?i)\s*\bbis\s*$", "", s)
            if s.count(")") > s.count("("): s = re.sub(r"\)\s*\.?\s*$", "", s).rstrip()
            s = re.sub(r"\)\s*\)$", ")", s)
        versos.append(s); marc.append(("M" if m else "") + ("B" if b else ""))
    return versos, marc

def so_versos(letra):
    v, _ = limpa(letra)
    return [x for x in v if x is not None]

def regra_marcas(letra):
    """fallback sem fonte externa: grupos ')' e linhas BIS"""
    versos, marc = limpa(letra)
    if not any(marc): return None
    out, i, n = [], 0, len(versos)
    while i < n:
        if versos[i] is None:  # BIS sozinho fecha a estrofe anterior
            if out and out[-1] and not re.search(r"(?i)\bbis\b", out[-1]): out[-1] += " (bis)"
            if out and out[-1] != "": out.append("")
            i += 1; continue
        if "M" in marc[i]:
            j = i
            while j < n and versos[j] is not None and "M" in marc[j]: j += 1
            grupo = versos[i:j]; tem_bis = any("B" in marc[x] for x in range(i, j)) or (j < n and versos[j] is None)
            if out and out[-1] != "": out.append("")
            out += grupo
            if tem_bis and not re.search(r"(?i)\bbis\b", out[-1]): out[-1] += " (bis)"
            out.append("")
            if j < n and versos[j] is None: j += 1
            i = j; continue
        l = versos[i]
        if "B" in marc[i]:  # BIS no fim de verso sem ')' : fecha estrofe
            out.append(l + ("" if re.search(r"(?i)\bbis\b", l) else " (bis)")); out.append(""); i += 1; continue
        out.append(l)
        if re.search(r"(?i)\(bis\)\s*$", l): out.append("")
        i += 1
    while out and out[-1] == "": out.pop()
    while out and out[0] == "": out.pop(0)
    r = []
    for l in out:
        if l == "" and r and r[-1] == "": continue
        r.append(l)
    return r

# ---------- fontes ----------
_lay = {}
def fonte_pdf(key):
    if not re.fullmatch(r"\d{4}", key): return None
    if key in _lay: return _lay[key]
    os.makedirs(LAY, exist_ok=True)
    pdfs = sorted(p for d in PDFS for p in glob.glob(f"{d}/*.pdf")
                  if re.search(rf"(^|[^0-9]){key}([^0-9]|$)", os.path.basename(p)))
    linhas = []
    for p in pdfs:
        t = os.path.join(LAY, os.path.basename(p) + ".txt")
        if not os.path.exists(t): subprocess.run(["pdftotext", "-layout", p, t])
        if not os.path.exists(t): continue
        linhas += open(t, errors="replace").read().replace("\f", "\n").split("\n")
    _lay[key] = tok_fonte(linhas) if linhas else None
    return _lay[key]

_geo = {}
def fonte_pdf_geo(key):
    """1b. Mesmo PDF, lido pela posição das linhas (PyMuPDF): em vários anos a LIESA separa as estrofes
    só com um espaço vertical um pouco maior (~7pt), que o pdftotext não transforma em linha em branco.
    Quebra onde o vão entre duas linhas passa de 2,2pt (as linhas seguidas ficam a 0–1pt); "BIS" marca a estrofe em que cai."""
    if not re.fullmatch(r"\d{4}", key): return None
    if key in _geo: return _geo[key]
    try: import pymupdf
    except ImportError: _geo[key] = None; return None
    pdfs = sorted(p for d in PDFS for p in glob.glob(f"{d}/*.pdf")
                  if re.search(rf"(^|[^0-9]){key}([^0-9]|$)", os.path.basename(p)))
    out = []
    for pth in pdfs:
        try: doc = pymupdf.open(pth)
        except Exception: continue
        for pg in doc:
            linhas, bis = [], []
            for bl in pg.get_text("dict")["blocks"]:
                for ln in bl.get("lines", []):
                    t = "".join(sp["text"] for sp in ln["spans"]).strip()
                    if not t: continue
                    x0, y0, x1, y1 = ln["bbox"]
                    if BIS.match(t): bis.append((y0 + y1) / 2); continue
                    linhas.append([y0, y1, x0, t])
            linhas.sort(key=lambda r: (round(r[0]), r[2]))
            fila = []  # junta pedaços da mesma linha visual
            for r in linhas:
                if fila and abs(r[0] - fila[-1][0]) < 2: fila[-1][3] += " " + r[3]; fila[-1][1] = max(fila[-1][1], r[1])
                else: fila.append(r)
            est = []
            for r in fila:
                h = r[1] - r[0]
                if est and r[0] - est[-1][-1][1] <= max(2.2, 0.17 * h) and r[0] >= est[-1][-1][0]: est[-1].append(r)
                else: est.append([r])
            for e in est:
                for r in e: out.append(("t", re.sub(r"\s{2,}", " ", r[3])))
                if any(e[0][0] - 2 <= y <= e[-1][1] + 2 for y in bis): out.append(("B",))
                out.append(("b",))
    _geo[key] = out or None
    return _geo[key]

def fonte_sasp(url):
    m = re.search(r"rg_carnaval=(\d+)", url or "")
    if not m: return None
    p = os.path.join(SASP, m.group(1) + ".html")
    if not os.path.exists(p): return None
    t = open(p, encoding="latin-1").read()
    a = t.find("SAMBA-DE-ENREDO"); b = t.find("SINOPSE DO ENREDO", a)
    if a < 0: return None
    t = t[a:b if b > 0 else len(t)]
    t = re.sub(r"<(script|style).*?</\1>|<!--.*?-->|<xml>.*?</xml>", "", t, flags=re.S | re.I)
    t = re.sub(r"&nbsp;|\xa0", " ", t); t = re.sub(r"\s+", " ", t)
    t = re.sub(r"<p\b[^>]*>(\s|<[^>]+>)*</p>", "\n\n", t, flags=re.I)           # parágrafo vazio
    t = re.sub(r"<br\s*/?>((\s|<(?!br)[^>]+>)*<br\s*/?>)+", "\n\n", t, flags=re.I)  # <br><br>
    t = re.sub(r"<br\s*/?>|</?(p|div|tr|td|th|li|table|h\d|center|blockquote)\b[^>]*>", "\n", t, flags=re.I)
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    L = [re.sub(r"\s+", " ", l).strip() for l in t.split("\n")]
    # a quebra é um '\n\n' explícito; '\n' de fechamento de tag não conta
    # páginas com parágrafo vazio entre todos os versos: é espaçamento; aí só conta a sequência maior de vazios
    runs, k, n = [], 0, 0
    for l in L + ["x"]:
        if not l: k += 1
        else:
            if k and n: runs.append(k)
            k = 0; n += 1
    corte = 1
    if runs and len(runs) > 0.45 * n:
        corte = min(runs) + 1
    out, k = [], 0
    for l in L:
        if not l: k += 1; continue
        if k >= corte and out: out.append("")
        k = 0; out.append(l)
    return tok_fonte(out)

_sb = None
def sambario():
    global _sb
    if _sb is not None: return _sb
    _sb = []
    sys.path.insert(0, SAMBARIO)
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location("sbap", os.path.join(SAMBARIO, "aplica_lib.py"))
    except Exception: spec = None
    for f in glob.glob(os.path.join(SAMBARIO, "letras_*.json")):
        for pag, lst in json.load(open(f)).items():
            for x in lst:
                ex = extrai_sambario(x["texto"])
                if ex and len([l for l in ex if l]) >= 8: _sb.append((pag, x["id"], ex))
    return _sb

def extrai_sambario(t):
    t = re.sub(r"[ \t]+", " ", t); L = [l.strip() for l in t.split("\n")]
    i = next((k for k, l in enumerate(L) if re.match(r"(?i)compositor", l)), None)
    if i is None: i = next((k for k, l in enumerate(L) if re.match(r"(?i)enredo\s*:", l)), None)
    if i is None: return None
    j = i + 1
    while j < len(L) and L[j] and not L[j].isupper(): j += 1
    out = []
    for l in L[j:]:
        if re.search(r"(?i)sambario|copyright|todos os direitos|voltar|www\.", l): break
        out.append(l)
    while out and not out[-1]: out.pop()
    runs, k = [], 0
    for l in out + ["x"]:
        if not l: k += 1
        else:
            if k: runs.append(k)
            k = 0
    mc = collections.Counter(runs).most_common(1)
    corte = 1 if not mc else (mc[0][0] + 1 if mc[0][1] > len([l for l in out if l]) * 0.4 else 1)
    o2, k = [], 0
    for l in out:
        if not l: k += 1; continue
        if k >= corte and o2: o2.append("")
        k = 0; o2.append(l)
    return o2

def fonte_sambario(versos):
    """devolve a letra já alinhada (ou None) e o id da página do Sambario"""
    for pag, sid, ex in sambario():
        if not any(igual(l, versos[0]) for l in ex[:12] if l): continue
        r = alinha(versos, tok_fonte(ex))
        if r: return r, sid
    return None, None

_vg = None
def fonte_vagalume(chave, versos):
    """chave 'ano/escola'; devolve a letra alinhada às estrofes do Vagalume (ou None) e a url"""
    global _vg
    if _vg is None:
        _vg = json.load(open(VAGALUME)) if os.path.exists(VAGALUME) else {}
    for url in (_vg.get("_mapa") or {}).get(chave, []):
        t = _vg.get(url) or ""
        L = [l.strip() for l in t.split("\n")]
        if sum(1 for l in L[1:] if not l) < 1: continue          # sem estrofes marcadas
        r = alinha(versos, tok_fonte(L)) or alinha_texto(versos, L)
        if r: return r, url
    return None, None

def alinha_texto(versos, linhas):
    """Quando a fonte emenda ou divide versos de outro jeito: compara o texto corrido e só
    põe a quebra de estrofe onde o fim de estrofe da fonte cai exatamente no fim de um verso do acervo."""
    if any(not v for v in versos): return None
    O, fimv = "", []
    for v in versos: O += norm(v); fimv.append(len(O))
    est = [[]]
    for l in linhas[1:]:                                   # 1ª linha do Vagalume é o título
        if not l.strip():
            if est[-1]: est.append([])
        else: est[-1].append(l)
    est = [e for e in est if e]
    if len(est) < 2: return None
    V, fime = "", []
    for e in est: V += norm(" ".join(e)); fime.append(len(V))
    sm = difflib.SequenceMatcher(None, O, V, autojunk=False)
    if sm.ratio() < 0.85: return None
    blocos = sm.get_matching_blocks()
    quebras = set()
    for fv in fime[:-1]:
        for b in blocos:
            if b.size and b.b < fv <= b.b + b.size:
                o = b.a + (fv - b.b)
                if o in fimv[:-1] and fv - b.b >= 3: quebras.add(fimv.index(o))
                break
    if not quebras: return None
    out = []
    for i, v in enumerate(versos):
        out.append(v)
        if i in quebras: out.append("")
    return out

# ---------- principal ----------
def main(site, grava):
    D = os.path.join(site, "data")
    cont = collections.Counter(); amostra = collections.defaultdict(list)
    for f in sorted(glob.glob(f"{D}/*/*.json")):
        if os.path.basename(f) in ("index.json", "classificacao.json", "apuracao.json"): continue
        key = os.path.basename(os.path.dirname(f))
        j = json.load(open(f)); sb = j.get("samba") or {}
        L = sb.get("letra") or []
        if len(L) < 4: continue
        versos = so_versos(L)
        nova, via, vurl = None, None, None
        if re.fullmatch(r"\d{4}", key) and int(key) >= 2007:
            fp = fonte_pdf(key)
            if fp: nova = alinha(versos, fp); via = "pdf" if nova else None
            if not nova or "" not in nova:
                fg = fonte_pdf_geo(key)
                if fg:
                    ng = alinha(versos, fg)
                    if ng and "" in ng: nova, via = ng, "pdf-posição"
        if not nova and "SASP" in ((j.get("web") or {}).get("fonteLetra") or ""):
            fs = fonte_sasp((j.get("web") or {}).get("samba") or (j.get("web") or {}).get("escola"))
            if fs: nova = alinha(versos, fs); via = "sasp" if nova else None
        if not nova and int(re.sub(r"\D", "", key)[-4:]) >= 2019:
            nova, sid = fonte_sambario(versos); via = "sambario" if nova else None
        if not nova:
            nova, vurl = fonte_vagalume(f"{key}/{os.path.basename(f)[:-5]}", versos); via = "vagalume" if nova else None
        if nova and "" not in nova and "(bis)" not in " ".join(nova): nova, via = None, None
        if not nova and "" in L and not any(re.search(r"\)\s*(bis)?\s*$", l, re.I) and l.count(")") > l.count("(") or BIS.match(l.strip()) for l in L):
            cont["já tinha estrofes"] += 1; continue
        if not nova:
            nova = regra_marcas(L); via = "marcas" if nova else None
        if not nova:
            cont["sem marca na fonte"] += 1; continue
        if nova == L: cont["igual"] += 1; continue
        # salvaguarda: só muda a forma, nunca o texto
        if norm(" ".join(x for x in nova)).replace("bis", "") != norm(" ".join(versos)).replace("bis", ""):
            cont["divergiu(texto)"] += 1; amostra["div"].append(f); continue
        cont[via] += 1
        if len(amostra[via]) < 4: amostra[via].append(f)
        if grava:
            sb["letra"] = nova
            if via == "vagalume": sb["estrofesFonte"] = "https://www.vagalume.com.br" + vurl
            open(f, "w").write(json.dumps(j, ensure_ascii=False, indent=1) + "\n")
    print(dict(cont))
    for k, v in amostra.items(): print(k, v[:6])

if __name__ == "__main__":
    main(sys.argv[1], "--grava" in sys.argv)
