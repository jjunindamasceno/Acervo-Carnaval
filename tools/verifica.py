#!/usr/bin/env python3
"""Verificação do acervo: coerência dos dados e links externos.

Uso: python3 tools/verifica.py site [--sem-links] [--saida relatorio.md]

1. Dados: cada escola do index.json tem o seu <slug>.json; classificação e
   apuração só citam escolas do ano; imagens e áudios apontam para arquivos que existem.
2. Links: testa cada endereço externo citado nos dados (HEAD, e GET quando o
   servidor não aceita HEAD), com poucas conexões por site para não sobrecarregar ninguém.
   404/410 e falha de DNS contam como quebrados; 403/429 e tempo esgotado só como aviso,
   porque costumam ser bloqueio de robô e não página fora do ar.
"""
import collections, concurrent.futures as cf, glob, json, os, re, sys, threading, time, urllib.request, urllib.error
from urllib.parse import urlsplit

UA = "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
NAO_VISITA = ("galeriadosamba.com.br",)  # robots.txt proíbe robôs: o link é conferido só por pessoas
RX_URL = re.compile(r'https?://[^"\s\\<>]+')


def carrega(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def verifica_dados(site):
    prob = []
    for d in sorted(glob.glob(os.path.join(site, "data", "*", "index.json"))):
        pasta = os.path.dirname(d); ano = os.path.basename(pasta)
        try:
            idx = carrega(d)
        except Exception as e:
            prob.append(f"`{ano}/index.json` não abre: {e}"); continue
        slugs = [e["slug"] for n in idx.get("noites", []) for e in n.get("escolas", [])]
        for s in slugs:
            if not os.path.exists(os.path.join(pasta, f"{s}.json")):
                prob.append(f"`{ano}`: falta `{s}.json`")
            else:
                try: sa = carrega(os.path.join(pasta, f"{s}.json")).get("samba") or {}
                except Exception as e: prob.append(f"`{ano}/{s}.json` não abre: {e}"); continue
                falta = [k for k in ("ficha", "letra", "notas", "justificativa") if k not in sa]
                if falta: prob.append(f"`{ano}/{s}.json`: samba sem {', '.join(falta)}")
        for arq, chave in (("classificacao.json", None), ("apuracao.json", "escolas")):
            p = os.path.join(pasta, arq)
            if not os.path.exists(p): continue
            try:
                j = carrega(p)
            except Exception as e:
                prob.append(f"`{ano}/{arq}` não abre: {e}"); continue
            nomes = (j.get(chave) or {}) if chave else j
            if isinstance(nomes, dict):
                fora = [k for k in nomes if not k.startswith("_") and k not in slugs]
                if fora: prob.append(f"`{ano}/{arq}` cita escolas fora do index: {', '.join(fora[:6])}")
        p = os.path.join(pasta, "audio.json")
        if os.path.exists(p):
            for s, a in carrega(p).items():
                for v in (a.values() if isinstance(a, dict) else []):
                    for f in RX_LOCAL.findall(json.dumps(v)):
                        if not os.path.exists(os.path.join(site, f)): prob.append(f"`{ano}/audio.json`: arquivo ausente `{f}`")
    imgs = carrega(os.path.join(site, "data", "imagens.json"))
    faltam = []
    for ano, esc in imgs.items():
        if not isinstance(esc, dict): continue
        for s, v in esc.items():
            for k in ("escudo", "capa", "capaM"):
                f = (v or {}).get(k)
                if f and not f.startswith("http") and not os.path.exists(os.path.join(site, f)): faltam.append(f"{ano}/{s} ({k}): `{f}`")
    if faltam:
        prob.append(f"Imagens ausentes ({len(faltam)}): " + "; ".join(faltam[:15]) + (" …" if len(faltam) > 15 else ""))
    return prob


RX_LOCAL = re.compile(r'"((?:audio|fotos|img)/[^"]+)"')


def urls_dos_dados(site):
    """Só os links que o site usa: campos cujo valor inteiro é um endereço. Fica de fora a bibliografia
    reproduzida dos livros (campo "pesquisa") e endereços citados dentro de textos: são parte do documento original."""
    onde = {}
    def anda(o, f):
        if isinstance(o, dict):
            if o.get("indisponivel"): return  # já aparece no site como fora do ar
            for k, v in o.items():
                if k not in ("pesquisa", "arquivosOriginais"): anda(v, f)
        elif isinstance(o, list):
            for v in o: anda(v, f)
        elif isinstance(o, str) and re.fullmatch(r"https?://\S+", o.strip()):
            if urlsplit(o.strip()).netloc.endswith(NAO_VISITA): return
            onde.setdefault(o.strip().split("#")[0], os.path.relpath(f, site))
    for f in glob.glob(os.path.join(site, "data", "**", "*.json"), recursive=True):
        anda(json.load(open(f, encoding="utf-8")), f)
    return onde


def testa(u):
    for metodo in ("HEAD", "GET"):
        req = urllib.request.Request(u, method=metodo, headers={"User-Agent": UA, **({"Range": "bytes=0-1023"} if metodo == "GET" else {})})
        try:
            with urllib.request.urlopen(req, timeout=12) as r:
                if urlsplit(u).path.lower().endswith(".pdf") and "text/html" in (r.headers.get("Content-Type") or ""):
                    if metodo == "HEAD": continue
                    return "não é PDF"  # o endereço responde, mas com uma página (arquivo retirado ou domínio com outro dono)
                return r.status
        except urllib.error.HTTPError as e:
            if metodo == "HEAD" and e.code in (400, 403, 405, 406, 429, 500, 501, 503): continue
            return e.code
        except Exception as e:
            if metodo == "HEAD": continue
            msg = str(getattr(e, "reason", e))
            return "dns" if "Name or service not known" in msg or "nodename nor servname" in msg else "erro"
    return "erro"


def verifica_links(site, por_site=3):
    onde = urls_dos_dados(site)
    trava = collections.defaultdict(lambda: threading.Semaphore(por_site))
    def um(u):
        h = urlsplit(u).netloc
        with trava[h]:
            st = testa(u); time.sleep(0.3)
            return u, st
    res = {}
    with cf.ThreadPoolExecutor(max_workers=24) as ex:
        for u, st in ex.map(um, sorted(onde)):
            res[u] = st
    quebrados = [(u, s) for u, s in res.items() if s in (404, 410, "dns", "não é PDF")]
    avisos = [(u, s) for u, s in res.items() if s not in (404, 410, "dns", "não é PDF") and not (isinstance(s, int) and s < 400)]
    return onde, res, quebrados, avisos


def main():
    a = sys.argv[1:]
    site = a[0] if a and not a[0].startswith("-") else "site"
    saida = a[a.index("--saida") + 1] if "--saida" in a else None
    linhas = [f"# Verificação do acervo · {time.strftime('%d/%m/%Y')}", ""]
    prob = verifica_dados(site)
    linhas += ["## Dados", ""] + ([f"- {p}" for p in prob] or ["Nenhum problema nos dados."]) + [""]
    nq = 0
    if "--sem-links" not in a:
        onde, res, quebrados, avisos = verifica_links(site)
        nq = len(quebrados)
        linhas += ["## Links externos", "", f"{len(res)} endereços testados; {len(quebrados)} quebrados; {len(avisos)} com aviso (bloqueio de robô, tempo esgotado ou erro do servidor).", ""]
        if quebrados:
            linhas += ["### Quebrados (404, 410 ou site inexistente)", "", "| Status | Endereço | Citado em |", "|---|---|---|"]
            linhas += [f"| {s} | {u} | `{onde[u]}` |" for u, s in sorted(quebrados, key=lambda x: onde[x[0]])]
            linhas.append("")
        if avisos:
            por_host = collections.Counter(urlsplit(u).netloc for u, _ in avisos)
            linhas += ["### Avisos por site", ""] + [f"- {h}: {n}" for h, n in por_host.most_common(20)] + [""]
    texto = "\n".join(linhas)
    if saida:
        open(saida, "w", encoding="utf-8").write(texto)
    print(texto)
    # código de saída: 1 quando há algo para corrigir (o workflow abre uma issue)
    sys.exit(1 if prob or nq else 0)


if __name__ == "__main__":
    main()
