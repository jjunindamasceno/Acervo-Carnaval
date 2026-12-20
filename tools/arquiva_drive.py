#!/usr/bin/env python3
"""Guarda no Internet Archive (Wayback Machine) uma cópia de cada Livro Abre-Alas antigo (1988–2006)
que está num Drive compartilhado por link, como já é feito com os PDFs da LIESA (tools/arquiva.py).

Uso: python3 tools/arquiva_drive.py tools/livros_antigos.tsv site/data/livros_antigos.json
O TSV tem "id do Drive<TAB>nome". O JSON de saída diz, para cada nome, o link do Drive e o da cópia
(https://web.archive.org/web/2id_/<url>, que abre a captura mais recente; acrescente #page=N).
"""
import json, os, sys, time, urllib.parse, urllib.request

UA = {"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"}
DL = "https://drive.usercontent.google.com/download?id={}&export=download&confirm=t"


def captura(u):
    q = "https://archive.org/wayback/available?url=" + urllib.parse.quote(u, safe="")
    r = json.load(urllib.request.urlopen(urllib.request.Request(q, headers=UA), timeout=60))
    s = (r.get("archived_snapshots") or {}).get("closest")
    return s["timestamp"] if s and str(s.get("status")) == "200" else None


def salva(u):
    req = urllib.request.Request("https://web.archive.org/save/" + u, headers=UA)
    with urllib.request.urlopen(req, timeout=600) as r:
        return r.status


def main():
    tsv, saida = sys.argv[1], sys.argv[2]
    out = json.load(open(saida, encoding="utf-8")) if os.path.exists(saida) else {}
    for linha in open(tsv, encoding="utf-8"):
        if not linha.strip(): continue
        fid, nome = linha.rstrip("\n").split("\t")
        u = DL.format(fid)
        e = out.setdefault(nome, {})
        e["drive"] = f"https://drive.google.com/file/d/{fid}/view"
        ts = None
        try:
            ts = captura(u)
        except Exception as x:
            print(f"? {nome}: consulta falhou ({x})")
        if not ts:
            try:
                print(f"> {nome}: pedindo cópia ({salva(u)})", flush=True)
            except Exception as x:
                print(f"! {nome}: falhou ({x})", flush=True)
            time.sleep(20)
            for _ in range(6):
                try:
                    ts = captura(u)
                except Exception:
                    ts = None
                if ts: break
                time.sleep(30)
        if ts:
            e["ia"] = "https://web.archive.org/web/2id_/" + u
            e["captura"] = ts
            print(f"= {nome}: {ts}", flush=True)
        else:
            print(f"- {nome}: ainda sem cópia", flush=True)
        json.dump(out, open(saida, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        open(saida, "a").write("\n")
        time.sleep(10)


if __name__ == "__main__":
    main()
