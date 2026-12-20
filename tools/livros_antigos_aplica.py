#!/usr/bin/env python3
"""Passa para os desfiles do acervo o que foi extraído dos Livros Abre-Alas antigos (livros_antigos_extrai.py).

Regras: só preenche campos vazios; o que já existe e diverge vai para a lista de revisão (não é sobrescrito).
Cada desfile ganha "livro" (link do volume e páginas), para o site citar "Livro Abre-Alas <ano>, p. N".

uso: python3 livros_antigos_aplica.py <extraido.json> <ano> [links.json]  > revisao.txt
     links.json = site/data/livros_antigos.json (cópia no Internet Archive e link do Drive de cada volume)
"""
import json, os, re, sys, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(AQUI, "..", "site")


def norm(s):
    s = unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]+", " ", s).strip()


ROT = {  # campo extraído -> rótulo em "Profissionais da escola"
    "vice_carnaval": "Vice-presidente de carnaval", "diretor_carnaval": "Diretor de carnaval",
    "autores_enredo": "Autor do enredo", "autores_sinopse": "Autor da sinopse", "roteiro_por": "Roteiro do desfile",
    "figurinista": "Figurinista", "cenografo": "Criador das alegorias", "barracao": "Barracão",
    "diretor_barracao": "Diretor do barracão", "presidente_compositores": "Presidente da ala de compositores",
    "diretor_bateria": "Direção de bateria", "diretor_harmonia": "Direção de harmonia",
    "diretor_evolucao": "Direção de evolução", "comissao_resp": "Responsável pela comissão de frente",
    "coreografo": "Coreografia da comissão de frente", "mestre_sala": "1º mestre-sala", "porta_bandeira": "1ª porta-bandeira",
}
MESMO = {  # rótulos já usados pelo acervo (Galeria do Samba) que equivalem
    "diretor_bateria": ["direcao de bateria", "diretor de bateria"], "comissao_resp": ["responsavel pela comissao", "coreografo"],
    "autores_enredo": ["autor do enredo"], "mestre_sala": ["1 casal", "mestre sala"], "porta_bandeira": ["1 casal", "porta bandeira"],
    "diretor_harmonia": ["direcao de harmonia", "diretor de harmonia"], "diretor_carnaval": ["diretor de carnaval"],
}


def limpa_nome(v):
    v = re.sub(r"\s+\d{1,2}\s*(anos)?$", "", v).strip(" .;|")  # idade no fim (casal)
    return v


PART = {"de", "da", "do", "das", "dos", "e", "anos", "a", "o", "em", "na", "no", "com", "por", "para"}
RX_ROTULO = re.compile(r"^(diretor|diretora|outros|outras|total|respons|core[oó]graf|[0-9]+.{0,3}(mestre|porta|casal)|mestre|porta|componentes|n[uú]mero|idade|nome|ala |quantidade|informa)", re.I)


def caixa(l):
    """linha toda em maiúsculas: rótulo ou frase vira frase; nome próprio vira Nome Próprio (partículas minúsculas)"""
    if RX_ROTULO.search(l) or len(l.split()) >= 9 or re.search(r"[.;:]\s+\w", l):
        return l[:1] + l[1:].lower()
    out = []
    for i, w in enumerate(l.lower().split(" ")):
        out.append(w if (w in PART and i) else re.sub(r"(^|[(\-'’])(\w)", lambda m: m.group(1) + m.group(2).upper(), w))
    return " ".join(out)


def bonita(ls):
    """rótulos em maiúsculas viram frase ("DIRETOR GERAL DE BATERIA" -> "Diretor geral de bateria"); tira o rodapé vazio"""
    out = []
    INSTR = {"marcacao", "repinique", "caixa", "tarol", "tamborim", "chocalho", "prato", "agogo", "cuica", "pandeiro",
             "ganza", "reco", "tan", "surdo", "frigideira", "1", "2", "3"}
    for l in ls:
        ws = norm(l).split()
        # a tabela de instrumentos sai embaralhada no OCR: linhas só com nomes de instrumentos e números ficam de fora
        if ws and (sum(w in INSTR for w in ws) >= 2 and all(w in INSTR or len(w) <= 3 or w.isdigit() for w in ws) or all(w.isdigit() for w in ws)): continue
        if l.isupper() and len(l) > 6: l = caixa(l)
        out.append(l)
    while out and norm(out[-1]).startswith("outras informacoes"): out.pop()
    return out


def parecidos(a, b):
    """mesma pessoa? compara palavras (com apelidos entre parênteses) com tolerância a grafia: Luisinho ~ Luizinho"""
    import difflib
    pa, pb = [w for w in norm(a).split() if len(w) > 2], [w for w in norm(b).split() if len(w) > 2]
    if not pa or not pb: return True
    perto = lambda w, ws: any(difflib.SequenceMatcher(None, w, x).ratio() >= .8 for x in ws)
    return sum(perto(w, pb) for w in pa) >= 1 and (sum(perto(w, pb) for w in pa) >= min(len(pa), len(pb)) * .5 or any(perto(w, pb) for w in pa if len(w) > 4))


def main():
    ext, ano = json.load(open(sys.argv[1])), sys.argv[2]
    links = json.load(open(sys.argv[3])) if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else {}
    for l in open(os.path.join(AQUI, "livros_antigos.tsv"), encoding="utf-8"):  # sem a cópia no Internet Archive: link do Drive
        if "\t" in l:
            fid, nome = l.rstrip("\n").split("\t"); links.setdefault(nome, {}).setdefault("drive", f"https://drive.google.com/file/d/{fid}/view")
    rev = []
    for slug, r in ext.items():
        f = os.path.join(SITE, "data", ano, slug + ".json")
        if not os.path.exists(f): rev.append(f"{slug}: desfile não está no acervo"); continue
        e = json.load(open(f, encoding="utf-8"))
        mud = []
        lk = links.get(r["arquivo"], {})
        e["livro"] = {"arquivo": r["arquivo"], "url": lk.get("ia") or lk.get("drive"), "drive": lk.get("drive"),
                      "paginaInicial": r["paginas"][0], "paginaFinal": r["paginas"][1],
                      "nota": "Transcrição automática (OCR) do livro escaneado; pode conter erros de leitura."}
        e.setdefault("paginas", {})
        sec = r["secoes"]
        if not e.get("historico") and len(r["historico"]) >= 2:
            e["historico"] = r["historico"]; e["paginas"]["historico"] = e["paginas"]["sinopse"] = sec.get("historico"); mud.append("histórico")
        if not e.get("justificativa") and len(r.get("justificativa") or []) >= 2:
            e["justificativa"] = r["justificativa"]; e["paginas"]["justificativa"] = sec.get("justificativa"); mud.append("justificativa")
        if not e.get("roteiroTexto") and not e.get("roteiro") and len(r["roteiro"]) >= 5:
            e["roteiroTexto"] = r["roteiro"]; e["paginas"]["roteiro"] = sec.get("roteiro"); mud.append("roteiro")
        if not e.get("pesquisa") and len(r["pesquisa"]) >= 2:
            e["pesquisa"] = r["pesquisa"]; e["paginas"]["pesquisa"] = sec.get("enredo"); mud.append("pesquisa")
        fi = e.setdefault("ficha", {})
        for q in ("bateria", "harmonia", "evolucao", "conjunto", "comissao", "casais"):
            ls = r["fichas"].get(q) or []
            if not fi.get(q) and len(ls) >= 3:
                fi[q] = bonita(ls); mud.append(q)
        if any(r["fichas"].get(q) for q in ("bateria", "harmonia", "evolucao", "conjunto")):
            e["paginas"]["bateria"] = sec.get("bateria") or sec.get("harmonia") or sec.get("evolucao")
        # campos curtos: os que faltam entram em "Profissionais da escola"; os que divergem vão para revisão
        prof = fi.setdefault("profissionais", [])
        tem = " | ".join(norm(p) for p in prof)
        c = r["campos"]
        for k, rot in ROT.items():
            v = c.get(k)
            if not v or len(v) < 3 or v.isupper() and len(v) > 25: continue
            v = limpa_nome(v)
            if v.isupper(): v = " ".join(w.lower() if w.lower() in ("de", "da", "do", "das", "dos", "e") else w.capitalize() for w in v.split())
            chaves = [norm(rot)] + MESMO.get(k, [])
            linha = next((p for p in prof if any(norm(p.split(":")[0]).startswith(x) or x in norm(p.split(":")[0]) for x in chaves)), None)
            if linha:
                if not parecidos(linha.split(":", 1)[-1], v): rev.append(f"{slug}: {rot} — acervo «{linha}», livro «{v}» (p. {r['paginas'][0]}–{r['paginas'][1]})")
                continue
            prof.append(f"{rot}: {v}"); mud.append(rot.lower())
        for k, campo in (("presidente", "presidente"), ("carnavalesco", "carnavalesco")):
            v = r.get(k) if k == "presidente" else c.get(k)
            if not v: continue
            if not e.get(campo): e[campo] = v; mud.append(campo)
            elif not parecidos(e[campo], v): rev.append(f"{slug}: {campo} — acervo «{e[campo]}», livro «{v}»")
        v = c.get("interprete"); s = e.get("samba") or {}
        if v and s.get("interprete") and not parecidos(s["interprete"], v): rev.append(f"{slug}: intérprete — acervo «{s['interprete']}», livro «{v}»")
        elif v and not s.get("interprete"): s["interprete"] = v; e["samba"] = s; mud.append("intérprete")
        if not e.get("paginaInicial"): e["paginaInicial"] = r["paginas"][0]
        ind = 1 if open(f, encoding="utf-8").read(3).startswith("{\n ") else None
        json.dump(e, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=ind)
        open(f, "a").write("\n")
        print(f"{slug}: {', '.join(mud) or 'nada novo'}", file=sys.stderr)
    print("\n".join(rev))


if __name__ == "__main__":
    main()
