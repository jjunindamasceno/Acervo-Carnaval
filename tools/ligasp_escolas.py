"""Completa os carnavais de SP com a ficha técnica e a letra do samba publicadas pela Liga-SP
nas páginas das escolas (ligasp.com.br/escolas/<escola>/), que trazem o carnaval mais recente.
uso: python3 ligasp_escolas.py <dir_html_liga> <site> <ano>
<dir_html_liga> tem uma página por escola (nome do arquivo = slug da URL + .html) e urls.txt."""
import re, html, json, sys, os, glob

DIR, SITE, ANO = sys.argv[1:4]
D = os.path.join(SITE, "data", f"sp-{ANO}")
URLS = {os.path.basename(u.strip().rstrip("/")): u.strip() for u in open(os.path.join(DIR, "urls.txt")) if u.strip()}
ALIAS = {"estrela-do-3o-milenio": "estrela-do-terceiro-milenio"}

def linhas(t):
    t = re.sub(r"<(script|style).*?</\1>", "", t, flags=re.S)
    return [re.sub(r"\s+", " ", l).strip() for l in html.unescape(re.sub(r"<br\s*/?>", "\n", re.sub(r"</?(p|div|span|h\d|li|strong|b)[^>]*>", "\n", t))).split("\n") if l.strip() and not l.strip().startswith("<")]

def parse(t):
    L = [re.sub(r"<[^>]+>", "", l).strip() for l in linhas(t)]
    L = [l for l in L if l]
    try: i = L.index("TÉCNICA")
    except ValueError: return None
    j = L.index("SAMBA-ENREDO", i) if "SAMBA-ENREDO" in L[i:] else len(L)
    ficha, k = [], i + 2
    while k < j:
        l = L[k]
        if l.endswith(":") and k + 1 < j and not L[k + 1].endswith(":"): ficha.append((l[:-1].strip(), L[k + 1].strip())); k += 2; continue
        m = re.match(r"([^:]{3,60}):\s*(.+)", l)
        if m: ficha.append((m.group(1).strip(), m.group(2).strip()))
        k += 1
    letra, comp = [], ""
    if "LETRA" in L[j:]:
        a = L.index("LETRA", j) + 1
        b = L.index("COMPOSITORES", a) if "COMPOSITORES" in L[a:] else a
        letra = L[a:b]
        if b < len(L) - 1 and b > a: comp = L[b + 1]
    return ficha, letra, comp

for f in sorted(glob.glob(os.path.join(DIR, "*.html"))):
    base = os.path.basename(f)[:-5]
    slug = ALIAS.get(base, re.sub(r"-2$", "", base))
    arq = os.path.join(D, f"{slug}.json")
    if not os.path.exists(arq): continue
    r = parse(open(f, encoding="utf-8").read())
    if not r: continue
    ficha, letra, comp = r
    e = json.load(open(arq))
    F = dict(ficha)
    enredo = next((v for k, v in ficha if k.lower().startswith(f"enredo {ANO}")), "").strip("“”\" ")
    if not enredo:  # "Enredo 2026: “...”" na mesma linha
        enredo = next((v for k, v in ficha if k.lower().startswith("enredo")), "").strip("“”\" ")
    if enredo and enredo.lower().replace(" ", "")[:15] != (e["enredo"] or "").lower().replace(" ", "")[:15]:
        print(f"  {slug}: enredo Liga-SP '{enredo}' x Wikipédia '{e['enredo']}' (fica o da Wikipédia)")
    url = URLS.get(base, f"https://ligasp.com.br/escolas/{base}/")
    prof = [f"{k}: {v}" for k, v in ficha if not k.lower().startswith(("enredo", "ordem de desfile", "endereço", "imprensa"))]
    res = [l for l in e["ficha"].get("profissionais", []) if l.startswith("Resultado:")]
    e["ficha"] = {"profissionais": prof + res}
    if F.get("Presidente"): e["presidente"] = F["Presidente"]
    if F.get("Carnavalesco") and not e["carnavalesco"]: e["carnavalesco"] = F["Carnavalesco"]
    if letra:
        inter = F.get("Intérprete", "")
        e["samba"] = {"ficha": [x for x in [f"Compositores: {comp}" if comp else "", f"Intérprete: {inter}" if inter else ""] if x],
                      "autores": comp, "interprete": inter, "letra": letra, "notas": [], "justificativa": []}
    e["web"].update({"samba": url, "ficha": url, "fonteLetra": f"da página da escola no site da Liga-SP ({ANO})"})
    e["web"]["nota"] = "Ordem, enredo e resultado: Wikipédia. Ficha técnica e letra do samba: página da escola no site da Liga-SP."
    e["_manual"] = {**e.get("_manual", {}), "samba": bool(letra), "ficha": True, "presidente": True, "web": True}
    json.dump(e, open(arq, "w"), ensure_ascii=False, indent=1)
    print(slug, len(prof), "itens de ficha,", len(letra), "versos")
