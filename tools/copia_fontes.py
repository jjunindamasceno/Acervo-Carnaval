#!/usr/bin/env python3
"""Baixa uma cópia de cada endereço de um lote de tools/fontes.json.

Uso: python3 tools/copia_fontes.py <lote> <pasta_saida> [ja_salvos.txt]
Grava os arquivos em <pasta_saida>/arquivos/ e o manifesto <pasta_saida>/<lote>.json
({url: {arquivo, bytes, sha256, tipo, status, data}}). Endereços que recusam acesso
automatizado só são anotados como falha (nada de contornar bloqueio).
"""
import hashlib, json, os, re, sys, time, urllib.request, urllib.error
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


man, ult = {}, {}
for i, u in enumerate(urls, 1):
    arq = nome(u)
    if arq in JA:
        man[u] = {"arquivo": arq, "status": "já salvo"}; continue
    host = u.split("/")[2]
    espera = 1.0 - (time.time() - ult.get(host, 0))
    if espera > 0: time.sleep(espera)
    ult[host] = time.time()
    reg = {"arquivo": arq, "data": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")}
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90) as r:
            dados = r.read(MAX + 1)
            if len(dados) > MAX: raise ValueError("maior que 400 MB")
            open(os.path.join(OUT, "arquivos", arq), "wb").write(dados)
            reg.update(status=r.status, bytes=len(dados), sha256=hashlib.sha256(dados).hexdigest(),
                       tipo=r.headers.get("Content-Type", ""), final=r.geturl())
    except urllib.error.HTTPError as e:
        reg.update(status=e.code, erro=str(e.reason))
    except Exception as e:
        reg.update(status="erro", erro=str(e)[:200])
    man[u] = reg
    if i % 100 == 0: print(f"{i}/{len(urls)}", flush=True)
json.dump(man, open(os.path.join(OUT, f"{LOTE}.json"), "w"), ensure_ascii=False, indent=1)
ok = sum(1 for v in man.values() if v.get("status") in (200, "já salvo"))
print(f"{LOTE}: {ok}/{len(urls)} copiados")
