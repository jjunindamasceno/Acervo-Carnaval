#!/usr/bin/env python3
"""Garante uma cópia de cada PDF original (Livros Abre-Alas da LIESA) no Internet Archive.

Uso: python3 tools/arquiva.py site [--forcar]

Para cada PDF citado nos dados, pergunta à Wayback Machine se já há captura;
se não houver (ou com --forcar), pede uma nova pelo "Save Page Now".
O site aponta para https://web.archive.org/web/2id_/<url>, que abre a captura mais recente.
"""
import glob, json, os, sys, time, urllib.parse, urllib.request

UA = {"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"}
FORA = ("index.json", "classificacao.json", "apuracao.json", "audio.json", "jurados.json")


def pdfs(site):
    us = set()
    for f in glob.glob(os.path.join(site, "data", "*", "*.json")):
        if f.endswith(FORA): continue
        try:
            u = (json.load(open(f, encoding="utf-8")).get("pdf") or "").split("#")[0]
        except Exception:
            continue
        if u.lower().endswith(".pdf"): us.add(u)
    return sorted(us)


def captura(u):
    q = "https://archive.org/wayback/available?url=" + urllib.parse.quote(u, safe="")
    r = json.load(urllib.request.urlopen(urllib.request.Request(q, headers=UA), timeout=60))
    s = (r.get("archived_snapshots") or {}).get("closest")
    return s["timestamp"] if s and str(s.get("status")) == "200" else None


def salva(u):
    req = urllib.request.Request("https://web.archive.org/save/" + u, headers=UA)
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.status


def main():
    site = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "site"
    forcar = "--forcar" in sys.argv
    ok = novos = falhas = 0
    for u in pdfs(site):
        try:
            ts = None if forcar else captura(u)
        except Exception as e:
            print(f"? {u}: consulta falhou ({e})"); ts = None
        if ts:
            ok += 1; print(f"✓ {ts} {u}"); time.sleep(1); continue
        try:
            st = salva(u); novos += 1; print(f"+ salvo ({st}) {u}")
        except Exception as e:
            falhas += 1; print(f"✗ {u}: {e}")
        time.sleep(20)  # o Save Page Now aceita poucos pedidos por minuto
    print(f"\n{ok} já arquivados, {novos} enviados agora, {falhas} falhas.")


if __name__ == "__main__":
    main()
