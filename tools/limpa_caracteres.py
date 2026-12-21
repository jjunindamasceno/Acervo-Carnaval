"""Limpa caracteres quebrados (cp1252 mal decodificado, marcadores de PDF,
espaços invisíveis) em todos os textos de site/data. Uso: python3 tools/limpa_caracteres.py [--aplica]"""
import json, glob, re, sys, unicodedata, collections
FIX = [("ï\x80\x81", "fi"), ("ï\x80\x82", "fl"), ("â\x80\x8b", ""),
       ("\x91", "‘"), ("\x92", "’"), ("\x96", "–"), ("\x97", "—"),
       ("\u200b", ""), ("\u200c", ""), ("\u200d", ""), ("\ufeff", ""), ("\xa0", " "),
       ("\uf0b7", "•"), ("\uf0a7", "•"), ("\uf0fc", "•"), ("\uf02d", "–")]
def aspas(s):
    if "\x93" not in s and "\x94" not in s: return s
    out = []; aberta = False
    for i, ch in enumerate(s):
        if ch in "\x93\x94":
            antes = s[i-1] if i else " "; depois = s[i+1] if i+1 < len(s) else " "
            if ch == "\x93" or (not aberta and (antes.isspace() or antes in "([/—–-") and not depois.isspace()):
                out.append("“"); aberta = True
            else:
                out.append("”"); aberta = False
        else: out.append(ch)
    return "".join(out)
def limpa(s):
    o = s
    for a, b in FIX: s = s.replace(a, b)
    s = aspas(s)
    if "―" in s and "‖" in s: s = s.replace("―", "“").replace("‖", "”")
    s = s.replace("´´", "“").replace("``", "”")
    s = re.sub(r"(?<=\w)[´`](?=\w)", "’", s)
    s = re.sub(r"•(?=\S)", "• ", s)
    s = unicodedata.normalize("NFC", s)
    return s
mud = collections.Counter(); ex = {}
def walk(o, f):
    if isinstance(o, str):
        n = limpa(o)
        if n != o: mud[f] += 1; ex.setdefault(f, (o[:90], n[:90]))
        return n
    if isinstance(o, list):
        r = [walk(x, f) for x in o]
        return [x for x in r if x not in ("[12:01, 23/12/2025] Eliomar:", "•")]
    if isinstance(o, dict): return {k: walk(v, f) for k, v in o.items()}
    return o
for f in sorted(glob.glob("site/data/*/*.json") + glob.glob("site/data/*.json")):
    raw = open(f, encoding="utf-8").read()
    try: d = json.loads(raw)
    except Exception: continue
    n = walk(d, f)
    if n != d and "--aplica" in sys.argv:
        r = raw.strip()
        if "\n" in r:
            l = r.split("\n")[1]; ind = len(l) - len(l.lstrip(" ")) or 1
            out = json.dumps(n, ensure_ascii=False, indent=ind) + ("\n" if raw.endswith("\n") else "")
        elif '": ' in r[:300]: out = json.dumps(n, ensure_ascii=False)
        else: out = json.dumps(n, ensure_ascii=False, separators=(",", ":"))
        open(f, "w", encoding="utf-8").write(out)
print(len(mud), "arquivos,", sum(mud.values()), "textos")
for f, (a, b) in list(ex.items())[:12]: print(f, "\n  ", repr(a), "\n  ", repr(b))
