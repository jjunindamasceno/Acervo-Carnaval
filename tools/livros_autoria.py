#!/usr/bin/env python3
"""Autoria do texto do enredo nos Livros Abre-Alas 1993–2006: campo "Autor(es) da sinopse" da ficha técnica.

Os nomes vêm do OCR (muitas vezes em maiúsculas e sem acento). Cada nome é conferido com as pessoas que já estão no
acervo (carnavalescos, presidentes, intérpretes): se bate, sem contar acentos e maiúsculas, ou com uma letra trocada
pelo OCR, usa a grafia do acervo; senão, só corrige as maiúsculas. Só preenche "autoriaTexto" onde está vazio e o
desfile tem o texto do livro. A página é a da ficha técnica de enredo.

uso: python3 livros_autoria.py <dir_extraidos> [--aplica]   (dir com x1993.json ... x2006.json de livros_antigos_extrai)
"""
import difflib, json, os, re, sys, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(AQUI, "..", "site", "data")
PULA = {("1995", "viradouro")}   # bloco misturado com outra escola no livro escaneado
MIN = {"de", "da", "do", "das", "dos", "e", "com", "revisão", "texto"}

def sa(s): return re.sub(r"\s+", " ", unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()).strip()

def conhecidos():
    k = {}
    for arq in ("carnavalescos.json", "presidentes.json", "interpretes.json"):
        for p in json.load(open(os.path.join(SITE, arq)))["p"].values():
            k.setdefault(sa(p["n"]), p["n"])
    return k

def cap(v):
    def p(w):
        if w.lower() in MIN: return w.lower()
        if "." in w and w.upper() == w: return w                       # siglas (G.R.E.S.)
        return w[:1].upper() + w[1:].lower() if (w.isupper() or w.islower()) else w
    return " ".join(p(w) for w in v.split())

def nome(parte, K):
    s = sa(parte)
    if s in K: return K[s]
    m = difflib.get_close_matches(s, K.keys(), n=1, cutoff=0.92)
    if m and len(s) > 8: return K[m[0]]
    return cap(parte)

def limpa(raw, K):
    raw = re.sub(r"\.\s*$", "", raw.strip()).replace(",.", ",").replace("DEPTº.", "Departamento")
    raw = re.sub(r"(?<=[A-Za-zÀ-ú]{3})\. (?=[A-ZÀ-Ú])", ", ", raw)          # "RENATO LAGE. MARCO LEAL" (OCR do ponto no lugar da vírgula)
    partes = [p.strip() for p in re.split(r",|\s+&\s+|\s+-\s+|\s+e\s+|\s+E\s+", raw) if p.strip()]
    ns = [nome(p, K) for p in partes]
    return ns[0] if len(ns) == 1 else ", ".join(ns[:-1]) + " e " + ns[-1]

def main():
    d, aplica = sys.argv[1], "--aplica" in sys.argv
    K = conhecidos(); n = 0
    for ano in range(1993, 2007):
        for slug, r in json.load(open(os.path.join(d, f"x{ano}.json"))).items():
            raw = (r.get("campos") or {}).get("autores_sinopse")
            f = os.path.join(SITE, str(ano), slug + ".json")
            if not raw or (str(ano), slug) in PULA or not os.path.exists(f): continue
            e = json.load(open(f, encoding="utf-8"))
            if e.get("autoriaTexto") or not e.get("historico"): continue
            a = limpa(raw, K)
            pag = r["secoes"].get("enredo") or (e.get("livro") or {}).get("paginaInicial") or r["paginas"][0]
            print(f"{ano} {slug:26} {raw!r:60} -> {a}  (p. {pag})"); n += 1
            if aplica:
                e["autoriaTexto"] = {"texto": f"Autor(es) da sinopse, na ficha técnica: {a}", "pagina": pag}
                json.dump(e, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(n, "desfiles", "(aplicado)" if aplica else "(prévia)")

if __name__ == "__main__":
    main()
