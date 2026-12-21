#!/usr/bin/env python3
"""Roteiro descritivo (ala por ala, carro por carro) de um Livro Abre-Alas escaneado → cartões das abas Alas e Alegorias.

Usado onde o livro não traz sinopse, só a descrição do desfile (ex.: Unidos do Jacarezinho 1989).
Corta o texto pelos títulos (ALA…, CARRO…, COMISSÃO…, casais, bateria) e descarta linhas de lixo do OCR.

uso: python3 livros_roteiro_cartoes.py <dir_txt_do_volume> <pag_ini> <pag_fim> <ano> <slug>
"""
import collections, json, os, re, sys

TIT = re.compile(r"^(ALA\b|CARRO\b|TRIP[EÉ]\b|COMISS[AÃ]O DE FRENTE|(PRIMEIRO|SEGUNDO|TERCEIRO) CASAL|BATERIA$|SA[IÍ]DA DA BATERIA|(PRIMEIRO|SEGUNDO) DRAG[AÃ]O|APRESENTA[CÇ][AÃ]O DO DESFILE)")
PARTE = re.compile(r"^((PRIMEIRA|SEGUNDA|TERCEIRA|QUARTA) PARTE DO ENREDO|O? ?ELEMENTO (FOGO|AR|TERRA|[AÁ]GUA))")
NOTA = "Transcrição automática (OCR) do livro escaneado; pode conter erros de leitura."


def vocab(d):
    c = collections.Counter()
    for v in os.listdir(os.path.dirname(d)):
        for f in os.listdir(os.path.join(os.path.dirname(d), v)):
            c.update(re.findall(r"[a-záéíóúâêôãõçà]+", open(os.path.join(os.path.dirname(d), v, f), errors="ignore").read().lower()))
    return c


def boa(l, voc):
    ws = re.findall(r"[A-Za-zÀ-ÿ]+", l)
    if len(l.strip()) < 4 or not ws: return False
    if l.strip().isupper() and len(ws) <= 4: return True  # nome de destaque
    ok = sum(voc[w.lower()] >= 2 and len(w) > 1 for w in ws)
    return ok / len(ws) >= .5 and len(re.findall(r"[^\w\s.,;:!?()\"“”'-]", l)) <= 2


def tipo(t):
    t = t.upper()
    for k, v in (("CARRO", "Carro"), ("TRIP", "Tripé"), ("COMISS", "Comissão de frente"), ("CASAL", "Casal de mestre-sala e porta-bandeira"),
                 ("BATERIA", "Bateria"), ("DRAG", "Dragão"), ("APRESENTA", "Abertura")):
        if k in t: return v
    return "Ala"


FIX = {"Fede-Passagem": "Pede-Passagem", "Fovos Barilônicos": "Povos Babilônicos", "Earilonia": "Babilônia", "Fpassistas": "Passistas",
       "Forta-Bandeira": "Porta-Bandeira", "Escorfião": "Escorpião", "Leão Ti": "Leão II", "—-": "—", "Egipcios": "Egípcios",
       "Helenistica": "Helenística", "Africa": "África", "Astrologos": "Astrólogos", "Unicornios": "Unicórnios", "Sagitario": "Sagitário",
       "Gemeos": "Gêmeos", "Aquario": "Aquário", "Capricornio": "Capricórnio", "Cancer": "Câncer", "Agua": "Água", "Saida": "Saída"}


def titulo(l):
    t = l.rstrip(".").title()
    for a, b in FIX.items(): t = t.replace(a, b)
    t = re.sub(r"\b(Da|De|Do|Das|Dos|E|Ao|Na)\b", lambda m: m.group(1).lower(), t)
    return t[0].upper() + t[1:]


def main():
    d, ini, fim, ano, slug = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
    voc = vocab(d); cards = []; parte = ""
    for p in range(ini, fim + 1):
        for l in open(os.path.join(d, f"p-{p:03d}.txt"), errors="ignore"):
            l = l.strip()
            if re.fullmatch(r"\d{1,3}", l): continue
            if re.match(r"T[ií]tulo\s*:", l): break
            if PARTE.match(l): parte = l.title(); continue
            if TIT.match(l):
                cards.append({"titulo": titulo(l), "tipo": tipo(l), "meta": [parte.replace("Do Enredo", "do enredo")] if parte else [], "texto": [], "imagens": [], "pagina": p}); continue
            if cards and boa(l, voc): cards[-1]["texto"].append(l)
    for c in cards:  # junta linhas em parágrafos
        out = []; cur = ""
        for l in c["texto"]:
            cur = (cur[:-1] + l) if cur.endswith("-") else (cur + " " + l).strip()
            if re.search(r"[.!:]$", l): out.append(cur); cur = ""
        if cur: out.append(cur)
        c["texto"] = out or ["(sem descrição legível no livro)"]
    f = os.path.join(os.path.dirname(__file__), "..", "site", "data", ano, slug + ".json")
    e = json.load(open(f, encoding="utf-8"))
    al = [c for c in cards if c["tipo"] in ("Carro", "Tripé", "Dragão")]
    fa = [c for c in cards if c not in al]
    if not e.get("fantasias"): e["fantasias"] = fa; e.setdefault("paginas", {})["fantasias"] = fa[0]["pagina"] if fa else ini
    if not e.get("alegorias"): e["alegorias"] = al; e.setdefault("paginas", {})["alegorias"] = al[0]["pagina"] if al else ini
    e["paginas"].setdefault("roteiro", ini)
    json.dump(e, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(fa), "cartões em Alas;", len(al), "em Alegorias")
    for c in cards: print(" ", c["pagina"], c["tipo"], "|", c["titulo"], "|", len(" ".join(c["texto"])))


if __name__ == "__main__":
    main()
