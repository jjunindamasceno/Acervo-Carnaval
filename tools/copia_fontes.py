#!/usr/bin/env python3
"""Baixa uma cópia de cada endereço de um lote de tools/fontes.json.

Uso: python3 tools/copia_fontes.py <lote> <pasta_saida> [ja_salvos.txt]
Grava os arquivos em <pasta_saida>/arquivos/ e o manifesto <pasta_saida>/<lote>.json
({url: {arquivo, bytes, sha256, tipo, status, data}}). Endereços que recusam acesso
automatizado só são anotados como falha (nada de contornar bloqueio). Para fontes que saíram do ar
(404, 410, domínio extinto) ou que o próprio site passou a servir vazias (0 byte), guarda a melhor captura
do Internet Archive, quando existe ("via": "wayback").
Continua de onde parou: o que já está em <pasta_saida>/arquivos/ e no manifesto anterior (docs/copias/<lote>.json)
não é baixado de novo. TEMPO (minutos) limita a rodada, para dar tempo de enviar o que foi copiado.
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


def valido(u, dados):
    """arquivo vazio não é cópia; endereço .pdf tem de trazer um PDF"""
    if not dados.strip(): return False
    return not u.lower().split("?")[0].endswith(".pdf") or b"%PDF" in dados[:1024]


def wayback(u):
    """se a fonte saiu do ar, procura no Internet Archive a captura mais recente que não esteja vazia"""
    try:
        api = "https://web.archive.org/cdx/search/cdx?output=json&filter=statuscode:200&fl=timestamp,length&collapse=digest&limit=-15&url=" + urllib.parse.quote(u, safe="")
        _, corpo, _, _ = baixa(api, 3)
        caps = [c for c in json.loads(corpo or b"[]")[1:] if c[1].isdigit()]
    except Exception:
        return None
    for ts, _ in sorted(caps, key=lambda c: (int(c[1]) > 1500, c[0]), reverse=True)[:4]:
        try:
            st, dados, tipo, final = baixa(f"https://web.archive.org/web/{ts}id_/{u}", 3)
            if valido(u, dados): return st, dados, tipo, final, ts
        except Exception:
            continue
    return None


PERDIDOS = {"lierj.com.br", "www.lierj.com.br"}  # domínio extinto da Lierj, hoje um blog alheio que responde 200 a qualquer endereço
man, ult = {}, {}
ANT = os.path.join(os.path.dirname(__file__), "..", "docs", "copias", f"{LOTE}.json")
antes = json.load(open(ANT)) if os.path.exists(ANT) else {}
FIM = time.time() + 60 * float(os.environ.get("TEMPO", 10**6))
seguidas = {}  # falhas passageiras seguidas por site: depois de 8, o site fica para a próxima rodada
for i, u in enumerate(urls, 1):
    arq = nome(u); a = antes.get(u, {})
    cam = os.path.join(OUT, "arquivos", arq)
    falso = u.split("/")[2] in PERDIDOS and a.get("via") != "wayback"  # a "cópia" guardada era a página do dono novo do domínio
    if arq in JA and not falso:
        man[u] = a if a.get("bytes") else {"arquivo": arq, "status": "já salvo"}; continue
    if a.get("status") == 200 and a.get("bytes") and os.path.exists(cam) and os.path.getsize(cam) == a["bytes"]:
        man[u] = a; continue
    host = u.split("/")[2]
    if time.time() > FIM or seguidas.get(host, 0) >= 8:
        man[u] = {"arquivo": arq, "status": a.get("status") if a.get("erro") else "adiado", "erro": a.get("erro") or "ficou para a próxima rodada"}; continue
    reg = {"arquivo": arq, "data": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")}
    res = None
    try:
        res = baixa(u, 2 if seguidas.get(host, 0) else 4); seguidas[host] = 0
        if not res[1].strip(): res = None; reg.update(status="vazio", erro="o site devolve um arquivo vazio")
        elif host in PERDIDOS and not valido(u, res[1]): res = None; reg.update(status="vazio", erro="o domínio mudou de dono e já não serve o arquivo")
    except urllib.error.HTTPError as e:
        reg.update(status=e.code, erro=str(e.reason))
        if e.code in TRANSIT: seguidas[host] = seguidas.get(host, 0) + 1
    except Exception as e:
        reg.update(status="erro", erro=str(e)[:200])
        if "Name or service" not in str(e): seguidas[host] = seguidas.get(host, 0) + 1
    # só para fonte que saiu do ar (404, 410, domínio extinto); quem recusa robôs (403, 406, 451) fica como falha
    fora_do_ar = reg.get("status") in (404, 410, "vazio") or any(x in reg.get("erro", "") for x in ("Name or service not known", "No address associated"))
    if res is None and fora_do_ar:
        wb = wayback(u)
        if wb:
            res = wb[:4]; reg.update(via="wayback", captura=wb[4], erroOriginal=reg.pop("erro", ""), statusOriginal=reg.get("status"))
    if res:
        st, dados, tipo, final = res
        open(cam, "wb").write(dados)
        reg.update(status=st, bytes=len(dados), sha256=hashlib.sha256(dados).hexdigest(), tipo=tipo, final=final)
    man[u] = reg
    if i % 100 == 0: print(f"{i}/{len(urls)}", flush=True)
json.dump(man, open(os.path.join(OUT, f"{LOTE}.json"), "w"), ensure_ascii=False, indent=1)
ok = sum(1 for v in man.values() if v.get("status") in (200, "já salvo"))
wb = sum(1 for v in man.values() if v.get("via") == "wayback")
print(f"{LOTE}: {ok}/{len(urls)} copiados ({wb} pelo Internet Archive)")
