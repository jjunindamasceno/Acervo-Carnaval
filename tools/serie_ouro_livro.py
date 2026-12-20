#!/usr/bin/env python3
"""Livro Abre-Alas da Série Ouro (LIGA RJ, "Série Avenida Oficial") -> desfiles de site/data/ouro-<ano>.

O livro tem texto digital (não é escaneado). Cada escola começa com capa (nome/presidente), página do logo e a página
"ENREDO: ... CARNAVALESCO: ... AUTOR(ES) DO ENREDO ...". As seções seguem títulos fixos no topo da página.

Regras do acervo: o livro é a fonte principal — sinopse, justificativa, pesquisa, roteiro, fichas e letra do samba
saem dele e substituem o que veio da web; enredo/carnavalesco/presidente divergentes vão para a revisão (stdout).

uso: pdftotext sexta.pdf sexta.txt; pdftotext sabado.pdf sabado.txt
     python3 serie_ouro_livro.py <ano> <noite>=<arquivo.txt>=<id_drive> ... > revisao.txt
"""
import json, os, re, sys, unicodedata, difflib

AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(AQUI, "..", "site")


def n(s):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().upper()).strip()


def linhas(p):
    ls = [l.strip() for l in p.split("\n")]
    while ls and not ls[-1]: ls.pop()
    while ls and re.fullmatch(r"\d{1,3}", ls[-1]): ls.pop()  # número da página
    while ls and not ls[-1]: ls.pop()
    while ls and not ls[0]: ls.pop(0)
    return ls


FICHAS = (("ALEGORIA", "alegorias"), ("FANTASIA", "fantasias"), ("SAMBA", "samba"), ("BATERIA", "bateria"),
          ("DIRECAO DE CARNAVAL", "direcao"), ("HARMONIA", "harmonia"), ("EVOLUCAO", "evolucao"),
          ("COMISSAO", "comissao"), ("MESTRE", "casais"), ("COMPLEMENTO", "complementos"), ("CONJUNTO", "conjunto"))


def titulo(l, prox, cur):
    """a linha é título de seção? devolve (seção, linhas a pular) — o título pode estar no meio da página"""
    a, b = n(l).rstrip(":").strip(), n(prox).rstrip(":").strip()
    if a == "FICHA TECNICA":
        if b.startswith("LETRA DO SAMBA"): return "samba", 1
        for k, v in FICHAS:
            if b.startswith(k): return v, 2
        if b.startswith(("ABRE-ALAS", "SEGUNDA ALEGORIA", "TERCEIRA ALEGORIA", "QUARTA ALEGORIA", "ELEMENTO")): return "alegorias", 1
        if b.startswith(("ALA ", "• ALA", "DESTAQUE", "MUSA")): return "fantasias", 1
        return "ficha", 1
    m = re.match(r"^FICHA TECNICA\s*[-–]\s*(.+)$", a)
    if m:
        for k, v in FICHAS:
            if m.group(1).startswith(k): return v, 1
    if a.startswith(("BIBLIOGRAFIA CONSULTADA", "REFERENCIAS BIBLIOGRAFICAS", "BIBLIOGRAFIA")): return "pesquisa", 1
    if a == "SINOPSE" and cur in (None, "pesquisa", "ficha"): return "sinopse", 1
    if a in ("HISTORICO - SINOPSE DO ENREDO", "HISTORICO DO ENREDO", "SINOPSE DO ENREDO", "HISTORICO E SINOPSE DO ENREDO", "SETORES DE DESFILE") \
            or re.fullmatch(r"HISTORICO\s*[-–]?\s*SINOPSE.*", a): return "sinopse", 1
    if a == "JUSTIFICATIVA DO ENREDO": return "justificativa", 1
    if a in ("JUSTIFICATIVA DO SAMBA-ENREDO", "JUSTIFICATIVA DO SAMBA") or a == "JUSTIFICATIVA" and cur == "samba": return "justSamba", 1
    if a.startswith("ROTEIRO DO DESFILE"): return "roteiro", 1
    if a == "BARRACAO DE ALEGORIAS": return "alegorias", 1
    if a == "ATELIER DE FANTASIAS": return "fantasias", 1
    if a == "ERRATA": return "errata", 1
    return None, 0


def paragrafos(ls):
    """junta as linhas quebradas pelo PDF; linha em branco, marcador (•) ou frase terminada em linha curta fecham o parágrafo"""
    cheias = [l for l in ls if l]
    if not cheias: return []
    larg = sorted(len(l) for l in cheias)[int(len(cheias) * .9)] if len(cheias) > 3 else 90
    out, cur = [], ""
    for l in ls:
        if l == "\f": continue
        l = l.replace("\uf0b7", "•").strip()
        if not l:
            if cur: out.append(cur); cur = ""
            continue
        if l == "•": 
            if cur: out.append(cur); cur = ""
            continue
        if l.startswith("•") and cur: out.append(cur); cur = ""
        l = l.lstrip("• ").strip()
        if not cur: cur = l
        elif cur.endswith("-") and not cur.endswith(" -"): cur = cur[:-1] + l
        else: cur += " " + l
        if len(l) < .72 * larg and re.search(r"[.!?:”\"»)…]$", l) or len(l) < .4 * larg:
            out.append(cur); cur = ""
    if cur: out.append(cur)
    res = []
    for p in (re.sub(r"\s+", " ", p).strip() for p in out):
        if not p or re.fullmatch(r"\d{1,2}", p): continue  # número de nota de rodapé solto
        # frase partida no meio (linha curta do PDF): continua o parágrafo anterior
        if res and p[:1].islower() and not re.search(r"[.!?…]$", res[-1]):
            res[-1] += " " + p
        else:
            res.append(p)
    return res


def campos(ls):
    """'RÓTULO:' seguido do valor (na mesma linha ou nas seguintes) -> {rótulo normalizado: valor}"""
    out, k = {}, None
    for l in ls:
        if not l: continue
        m = re.match(r"^([A-ZÀ-Ü(][A-ZÀ-Ü ()\-]{3,70}):\s*(.*)$", l)
        if m and m.group(1).upper() == m.group(1):
            k = n(m.group(1)).replace(" ", "")
            out[k] = m.group(2).strip()
        elif re.match(r"^[^:]{3,40}:", l):  # outro rótulo (ex.: "Histórico Carnavalesco:") encerra o campo
            k = None
        elif k:
            out[k] = (out[k] + " " + l).strip()
    return {a: re.sub(r"\s+", " ", b).strip(' "“”') for a, b in out.items()}


def ficha_ls(ls):
    """ficha técnica: linhas de 'Rótulo: valor', juntando continuações; 'XX' (sem informação) e linhas vazias saem"""
    out = []
    for l in ls:
        l = re.sub(r"^([^:]{2,70}):(?=\S)", r"\1: ", l.replace("\uf0b7", "•").strip())
        if not l or l in ("•", "\f") or re.fullmatch(r"X{1,3}", l): continue
        rot = re.match(r"^[•\-]?\s*[^:]{2,70}:", l) or re.match(r"^\d+[ºoª°a]?\s", l) or l.startswith("•") or (l.isupper() and len(l) > 12)
        if out and not rot and not out[-1].endswith(":") and (out[-1][-1:] not in ".!?" or l[:1].islower()):
            out[-1] += (" " if not out[-1].endswith("-") else "") + l
        else:
            out.append(l.lstrip("• ").strip())
    # tabela de instrumentos: "Caixa" / "80" vira "Caixa: 80"
    res = []
    for l in out:
        if re.fullmatch(r"\d{1,3}", l) and res and len(res[-1]) < 40 and ":" not in res[-1]:
            res[-1] += f": {l}"
        else:
            res.append(l)
    return res


def letra_samba(ls):
    """letra entre 'LETRA DO SAMBA-ENREDO' e 'Outras informações...'; só a linha em branco do livro separa estrofes"""
    i = next((k for k, l in enumerate(ls) if n(l).startswith("LETRA DO SAMBA")), None)
    if i is None: return [], ls, []
    FIM = ("OUTRAS INFORMACOES", "DEFESA DO SAMBA", "JUSTIFICATIVA", "INFORMACOES COMPLEMENTARES")
    fim = next((k for k in range(i + 1, len(ls)) if n(ls[k]).startswith(FIM)), len(ls))
    corpo = [l for l in ls[i + 1:fim]]
    meta_extra = []
    # alguns livros põem "Autor (es) do Samba-Enredo: ..." logo depois do título da letra: vai para a ficha
    while corpo and (re.match(r"^[^:]{3,60}:", corpo[0]) or (meta_extra and not meta_extra[-1].rstrip().endswith("."))):
        if corpo[0] not in ("", "\f"): meta_extra.append(corpo[0])
        corpo.pop(0)
    letra = []
    for l in corpo:
        if l == "\f": continue
        if not l:
            if letra and letra[-1] != "": letra.append("")
        else:
            letra.append(l)
    while letra and letra[-1] == "": letra.pop()
    while letra and letra[0] == "": letra.pop(0)
    return letra, ls[:i] + meta_extra, ls[fim:]


def parecidos(a, b):
    pa, pb = [w for w in n(a).split() if len(w) > 2], [w for w in n(b).split() if len(w) > 2]
    if not pa or not pb: return True
    perto = lambda w, ws: any(difflib.SequenceMatcher(None, w, x).ratio() >= .8 for x in ws)
    return sum(perto(w, pb) for w in pa) >= max(1, min(len(pa), len(pb)) * .5)


def escola(P, s, e, idx):
    cab = [l for l in linhas(P[s + 2]) if l]
    c = campos(cab)
    texto = n(" ".join(sum(([l for l in linhas(P[i]) if l] for i in (s, s + 1, s + 2)), [])))
    slug = max(idx, key=lambda k: (n(idx[k]) in texto, len(idx[k])) if n(idx[k]) in texto else (False, -difflib.SequenceMatcher(None, n(idx[k]), texto[:200]).ratio()))
    pres_ls = [l for l in linhas(P[s]) if l]
    pi = next((k for k, l in enumerate(pres_ls) if n(l) == "PRESIDENTE"), None)
    presidente = " ".join(pres_ls[pi + 1:pi + 2]) if pi is not None else ""
    fundada = next((re.sub(r"(?i)^fundad[ao] em\s*", "", l) for l in pres_ls if n(l).startswith("FUNDAD")), "")
    sec, pag, cur = {}, {}, None
    for i in range(s + 2, e):  # a bibliografia às vezes começa na própria página do cabeçalho
        ls = linhas(P[i]) + ["\f"]  # \f: virada de página (não é fim de parágrafo nem de estrofe)
        k_ = 0
        while k_ < len(ls):
            l = ls[k_]
            prox = next((x for x in ls[k_ + 1:] if x), "")
            nova, pula = titulo(l, prox, cur) if l and l != "\f" else (None, 0)
            if nova:
                cur = nova; pag.setdefault(cur, i + 1); k_ += pula; continue
            if cur: sec.setdefault(cur, []).append(l); pag.setdefault(cur, i + 1)
            k_ += 1
    return slug, {"cabecalho": c, "presidente": presidente, "fundada": fundada, "sec": sec, "pag": pag, "paginas": [s + 1, e]}


def corta_outras(ls):
    """separa 'Outras informações julgadas necessárias' do corpo da ficha"""
    i = next((k for k, l in enumerate(ls) if n(l).startswith("OUTRAS INFORMACOES")), None)
    return (ls, []) if i is None else (ls[:i], ls[i + 1:])


def titulo_caixa(v):
    if v and v.isupper() and len(v) > 4:
        v = v.capitalize()
    return v


def main():
    ano = sys.argv[1]
    pasta = os.path.join(SITE, "data", f"ouro-{ano}")
    index = json.load(open(os.path.join(pasta, "index.json"), encoding="utf-8"))
    idx = {x["slug"]: x["nome"] for no in index["noites"] for x in no["escolas"]}
    rev = []
    for arg in sys.argv[2:]:
        noite, arq, fid = arg.split("=")
        P = open(arq, encoding="utf-8").read().split("\f")
        ens = [i for i, p in enumerate(P) if any(n(l).startswith("ENREDO:") for l in linhas(p)[:8]) and any(n(l).startswith("CARNAVALESC") for l in linhas(p)[:14])]
        starts = [x - 2 for x in ens]
        for s, e in zip(starts, starts[1:] + [len(P)]):
            slug, r = escola(P, s, e, idx)
            f = os.path.join(pasta, slug + ".json")
            d = json.load(open(f, encoding="utf-8"))
            sec, pag, c = r["sec"], r["pag"], r["cabecalho"]
            mud = []
            d["livro"] = {"arquivo": f"Série Avenida Oficial – {noite}", "titulo": f"Livro Abre-Alas da Série Ouro {ano} (Série Avenida Oficial)",
                          "editor": "LIGA RJ", "digital": True,
                          "url": f"https://drive.google.com/file/d/{fid}/view", "drive": f"https://drive.google.com/file/d/{fid}/view",
                          "paginaInicial": r["paginas"][0], "paginaFinal": r["paginas"][1],
                          "nota": "Texto copiado do livro digital da LIGA RJ."}
            d["paginaInicial"] = r["paginas"][0]
            pg = d.setdefault("paginas", {})
            fs = d.setdefault("fontesCampos", {})
            # cabeçalho: enredo, carnavalesco, presidente
            enredo = c.get("ENREDO", "")
            carn = next((v for k, v in c.items() if k.startswith("CARNAVALESC")), "")
            for campo, v in (("enredo", enredo), ("carnavalesco", carn), ("presidente", r["presidente"])):
                v = v.strip(" .")
                if not v: continue
                if campo != "enredo" and v.isupper():
                    v = " ".join(w.capitalize() if w.lower() not in ("de", "da", "do", "dos", "das", "e") else w.lower() for w in v.split())
                if campo == "enredo" and v.isupper(): v = v.capitalize()
                if not d.get(campo): d[campo] = v; mud.append(campo)
                elif not parecidos(d[campo], v):
                    rev.append(f"{slug}: {campo} — acervo «{d[campo]}» trocado pelo do livro «{v}» (p. {r['paginas'][0]+2})")
                    d[campo] = v; fs[campo] = "livro"; mud.append(campo)
                    if campo == "presidente":
                        prof0 = d.setdefault("ficha", {}).setdefault("profissionais", [])
                        for i_, p_ in enumerate(prof0):
                            if n(p_).startswith("PRESIDENTE:"): prof0[i_] = f"Presidente: {v}"
            # textos: o livro vence
            for k in ("sinopse", "justificativa"):
                ps = paragrafos(sec.get(k, []))
                if len(ps) >= 2:
                    d[k] = ps; pg[k] = pag[k]; fs[k] = "livro"; mud.append(k)
            pesq = sec.get("pesquisa", [])
            corpo, outras = corta_outras(pesq)
            ps = paragrafos(corpo)
            if outras: ps += ["Outras informações julgadas necessárias"] + paragrafos(outras)
            if len(ps) >= 2: d["pesquisa"] = ps; pg["pesquisa"] = pag["pesquisa"]; mud.append("pesquisa")
            rot = [l.replace("\uf0b7", "•").lstrip("• ").strip() for l in sec.get("roteiro", []) if l.strip() and l.strip() not in ("•", "\f")]
            if len(rot) >= 5:
                d["roteiroTexto"] = rot; pg["roteiro"] = pag["roteiro"]; mud.append("roteiro")
            # fichas
            fi = d.setdefault("ficha", {})
            for k, alvo in (("bateria", "bateria"), ("harmonia", "harmonia"), ("evolucao", "evolucao"), ("comissao", "comissao"),
                            ("casais", "casais"), ("conjunto", "conjunto")):
                ls = ficha_ls(sec.get(k, []))
                if len(ls) >= 2: fi[alvo] = ls; mud.append(k)
            comp = []
            for k, rot_ in (("direcao", "Direção de carnaval"), ("complementos", "Complementos")):
                ls = ficha_ls(sec.get(k, []))
                if ls: comp += [rot_] + ls
            if comp: fi["complementares"] = comp; mud.append("complementos")
            if any(sec.get(k) for k in ("bateria", "harmonia", "evolucao")):
                pg["bateria"] = pag.get("bateria") or pag.get("harmonia") or pag.get("evolucao")
            # profissionais: autores do enredo/sinopse/roteiro do cabeçalho
            # profissionais: o livro substitui as linhas que vieram da web (ficam só a ordem do desfile e o resultado)
            prof = [f"Presidente: {d['presidente']}"] if d.get("presidente") else []
            prof += [p_ for p_ in fi.get("profissionais", []) if re.match(r"^(Desfile|Resultado):", p_)]
            fi["profissionais"] = prof
            for chave, rot_ in (("AUTOR(ES)DOENREDO", "Autor(es) do enredo"), ("AUTORESDOENREDO", "Autor(es) do enredo"),
                                ("AUTOR(ES)DASINOPSEDOENREDO", "Autor(es) da sinopse"), ("COLABORADORDASINOPSEDOENREDO", "Colaborador da sinopse"),
                                ("ELABORADOR(ES)DOROTEIRODODESFILE", "Roteiro do desfile")):
                v = c.get(chave)
                if v and not any(p.startswith(rot_ + ":") for p in prof):
                    prof.append(f"{rot_}: {v}"); mud.append(rot_.lower())
            if r["fundada"] and not any(p.startswith("Fundação") for p in prof):
                prof.append(f"Fundação: {r['fundada']}")
            # samba
            sm = d.setdefault("samba", {})
            letra, meta, depois = letra_samba(sec.get("samba", []))
            meta = ficha_ls(meta)
            if meta:
                sm["ficha"] = meta
                aut = next((m.split(":", 1)[1].strip(" .") for m in meta if n(m).startswith("AUTOR")), "")
                if aut: sm["autores"] = re.sub(r"\s*/\s*", ", ", aut)
            h = ficha_ls(sec.get("harmonia", []))
            pux = next((m.split(":", 1)[1].strip(" .") for m in h if n(m).startswith("PUXADOR") or n(m).startswith("INTERPRETE")), "")
            if pux:
                if sm.get("interprete") and not parecidos(sm["interprete"], pux): rev.append(f"{slug}: intérprete — acervo «{sm['interprete']}» trocado pelo do livro «{pux}» (puxador na ficha de harmonia)")
                sm["interprete"] = pux; fs["interprete"] = "livro"
            if len([l for l in letra if l]) >= 8:
                antes = " ".join(l for l in (sm.get("letra") or []) if l)
                if antes and difflib.SequenceMatcher(None, n(antes), n(" ".join(letra))).ratio() < .85:
                    rev.append(f"{slug}: letra do samba diferente da que estava no acervo (ficou a do livro)")
                sm["letra"] = letra; fs["letra"] = "livro"; pg["samba"] = pag.get("samba"); mud.append("letra")
                sm["fonteLetra"] = f"do Livro Abre-Alas da Série Ouro {ano} (LIGA RJ), p. {pag.get('samba')}; estrofes como no livro"
                sm.pop("estrofesFonte", None); sm.pop("estrofesNota", None)
            if sec.get("justSamba"):
                ps = paragrafos(sec["justSamba"])
                if ps: sm["justificativa"] = ps
            elif depois:
                _, defesa = corta_outras(depois) if n(depois[0]).startswith("OUTRAS") else ([], depois)
                ps = paragrafos(defesa)
                if ps: sm["justificativa"] = ps
            ind = 1 if open(f, encoding="utf-8").read(3).startswith("{\n ") else None
            json.dump(d, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=ind)
            open(f, "a").write("\n")
            print(f"{noite} p.{r['paginas'][0]}–{r['paginas'][1]} {slug}: {', '.join(mud)}", file=sys.stderr)
        # resumo da noite no index.json acompanha o desfile
    for no in index["noites"]:
        for x in no["escolas"]:
            d = json.load(open(os.path.join(pasta, x["slug"] + ".json"), encoding="utf-8"))
            for k in ("enredo", "carnavalesco"):
                if k in x and d.get(k): x[k] = d[k]
    json.dump(index, open(os.path.join(pasta, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(pasta, "index.json"), "a").write("\n")
    print("\n".join(rev))


if __name__ == "__main__":
    main()
