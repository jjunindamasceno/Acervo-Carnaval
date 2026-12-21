#!/usr/bin/env python3
"""Baixa uma cópia de cada endereço de um lote de tools/fontes.json.

Uso: python3 tools/copia_fontes.py <lote> <pasta_saida> [ja_salvos.txt]
Grava os arquivos em <pasta_saida>/arquivos/ e o manifesto <pasta_saida>/<lote>.json
({url: {arquivo, bytes, sha256, tipo, status, data}}). Endereços que recusam acesso
automatizado só são anotados como falha (nada de contornar bloqueio). Para fontes que saíram do ar
(404, 410, domínio extinto), guarda a captura mais recente do Internet Archive, quando existe ("via": "wayback").
"""
import hashlib, json, os, re, sys, time, urllib.request, urllib.error, urllib.parse
from datetime import datetime, timezone

UA = {"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"}
MAX = 400 * 1024 * 1024
LOTE, OUT = sys.argv[1], sys.argv[2]
JA = set(open(sys.argv[3]).read().split()) if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else set()
urls = json.load(open(os.path.join(os.path.dirname(__file__), "fontes.json")))[LOTE][: int(os.environ.get("LIMITE", 10**9))]
os.makedirs(os.path.join(OUT, "arquivos"), exist_ok=True)


def nome(u):
    h = hashlib.sha1(u.encode()).hexdigest()[:8]
    resto = re.sub(r"^https?://", "", u)
    cauda = re.sub(r"[^A-Za-z0-9._-]+", "_", resto).strip("_")[-120:]
    if LOTE.startswith("paginas") and not re.search(r"\.(html?|php|aspx?)$", cauda, re.I): cauda += ".html"
    return f"{h}-{cauda}"


TRANSIT = (429, 500, 502, 503, 504, 520, 522, 524)
atraso = {}  # pausa por site; sobe quando o site pede calma (429)


def url_ascii(u):
    """endereços com acento ou espaço quebravam o download ('ascii' codec)"""
    p = urllib.parse.urlsplit(u)
    return urllib.parse.urlunsplit((p.scheme, p.netloc.encode("idna").decode(), urllib.parse.quote(p.path, safe="/%:@!$&'()*+,;=-._~"),
                                    urllib.parse.quote(p.query, safe="=&%/:+,;@!$'()*-._~"), ""))


def baixa(u, tentativas=4):
    """baixa com novas tentativas para falhas passageiras (site lento, conexão caída, 429, 5xx)"""
    host = u.split("/")[2]
    for t in range(1, tentativas + 1):
        espera = atraso.get(host, 1.0) - (time.time() - ult.get(host, 0))
        if espera > 0: time.sleep(espera)
        ult[host] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url_ascii(u), headers=UA), timeout=120) as r:
                dados = r.read(MAX + 1)
                if len(dados) > MAX: raise ValueError("maior que 400 MB")
                return r.status, dados, r.headers.get("Content-Type", ""), r.geturl()
        except urllib.error.HTTPError as e:
            if e.code not in TRANSIT or t == tentativas: raise
            if e.code == 429:
                atraso[host] = min(atraso.get(host, 1.0) * 2 + 2, 30)
                ra = e.headers.get("Retry-After", "")
                time.sleep(int(ra) if ra.isdigit() and int(ra) < 300 else 20 * t)
            else: time.sleep(10 * t)
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            txt = str(e)
            definitivo = any(x in txt for x in ("Name or service not known", "No address associated", "CERTIFICATE_VERIFY_FAILED"))
            if definitivo or t == tentativas: raise
            time.sleep(10 * t)


def wayback(u):
    """se a fonte saiu do ar, procura a captura mais recente no Internet Archive"""
    try:
        api = "https://archive.org/wayback/available?url=" + urllib.parse.quote(u, safe="")
        with urllib.request.urlopen(urllib.request.Request(api, headers=UA), timeout=60) as r:
            snap = json.load(r).get("archived_snapshots", {}).get("closest") or {}
        if not snap.get("available") or not str(snap.get("status", "")).startswith("2"): return None
        ts = snap["timestamp"]
        st, dados, tipo, final = baixa(f"https://web.archive.org/web/{ts}id_/{u}", 3)
        return st, dados, tipo, final, ts
    except Exception:
        return None


man, ult = {}, {}
for i, u in enumerate(urls, 1):
    arq = nome(u)
    if arq in JA:
        man[u] = {"arquivo": arq, "status": "já salvo"}; continue
    reg = {"arquivo": arq, "data": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")}
    res = None
    try:
        res = baixa(u)
    except urllib.error.HTTPError as e:
        reg.update(status=e.code, erro=str(e.reason))
    except Exception as e:
        reg.update(status="erro", erro=str(e)[:200])
    # só para fonte que saiu do ar (404, 410, domínio extinto); quem recusa robôs (403, 406, 451) fica como falha
    fora_do_ar = reg.get("status") in (404, 410) or any(x in reg.get("erro", "") for x in ("Name or service not known", "No address associated"))
    if res is None and fora_do_ar:
        wb = wayback(u)
        if wb:
            res = wb[:4]; reg.update(via="wayback", captura=wb[4], erroOriginal=reg.pop("erro", ""), statusOriginal=reg.get("status"))
    if res:
        st, dados, tipo, final = res
        open(os.path.join(OUT, "arquivos", arq), "wb").write(dados)
        reg.update(status=st, bytes=len(dados), sha256=hashlib.sha256(dados).hexdigest(), tipo=tipo, final=final)
    man[u] = reg
    if i % 100 == 0: print(f"{i}/{len(urls)}", flush=True)
json.dump(man, open(os.path.join(OUT, f"{LOTE}.json"), "w"), ensure_ascii=False, indent=1)
ok = sum(1 for v in man.values() if v.get("status") in (200, "já salvo"))
wb = sum(1 for v in man.values() if v.get("via") == "wayback")
print(f"{LOTE}: {ok}/{len(urls)} copiados ({wb} pelo Internet Archive)")
