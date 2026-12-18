#!/usr/bin/env python3
"""Guarda no próprio site os primeiros segundos de cada narração hospedada fora (releases do GitHub).

Uso: python3 tools/intro_audio.py site [segundos]
Para cada entrada de data/*/audio.json cujo "src" é um endereço externo, baixa só o começo do MP3,
recorta os primeiros segundos (32 kbps, mono) em site/audio/intro/<nome>.mp3 e anota no audio.json
"intro" e "introDur". O site toca esse trecho na hora e passa para o arquivo completo quando ele chega.
"""
import glob, json, os, subprocess, sys, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor

SITE = sys.argv[1] if len(sys.argv) > 1 else "site"
SEG = float(sys.argv[2]) if len(sys.argv) > 2 else 30
UA = {"User-Agent": "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"}
PASTA = os.path.join(SITE, "audio", "intro")
os.makedirs(PASTA, exist_ok=True)


def dur(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True)
    return round(float(r.stdout.strip()), 2)


def faz(item):
    src, rel = item
    out = os.path.join(SITE, rel)
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        return rel, dur(out)
    req = urllib.request.Request(src, headers={**UA, "Range": f"bytes=0-{int(SEG * 48000 / 8 * 1.6)}"})
    with tempfile.NamedTemporaryFile(suffix=".mp3") as tmp:
        tmp.write(urllib.request.urlopen(req, timeout=60).read()); tmp.flush()
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-t", str(SEG), "-ac", "1", "-ar", "24000",
                        "-codec:a", "libmp3lame", "-b:a", "32k", out], check=True)
    return rel, dur(out)


def seguro(t):
    try: return faz(t)
    except Exception as e:
        print("falhou", t[0], e, flush=True); return None


def main():
    tarefas, onde = [], []
    for f in sorted(glob.glob(os.path.join(SITE, "data", "*", "audio.json"))):
        m = json.load(open(f, encoding="utf-8"))
        for slug, secs in m.items():
            for sec, e in secs.items():
                if not str(e.get("src", "")).startswith("http"): continue
                rel = "audio/intro/" + e["src"].rsplit("/", 1)[-1]
                if e.get("intro") == rel and os.path.exists(os.path.join(SITE, rel)): continue
                tarefas.append((e["src"], rel)); onde.append((f, slug, sec))
    print(len(tarefas), "trechos a gerar", flush=True)
    res = {}
    with ThreadPoolExecutor(8) as ex:
        for (f, slug, sec), r in zip(onde, ex.map(seguro, tarefas)):
            if r: res[(f, slug, sec)] = r
    por_arquivo = {}
    for (f, slug, sec), (rel, d) in res.items():
        por_arquivo.setdefault(f, []).append((slug, sec, rel, d))
    for f, itens in por_arquivo.items():
        m = json.load(open(f, encoding="utf-8"))
        for slug, sec, rel, d in itens:
            m[slug][sec]["intro"] = rel; m[slug][sec]["introDur"] = d
        json.dump(m, open(f, "w", encoding="utf-8"), ensure_ascii=False)
    print("feito:", len(res))


if __name__ == "__main__":
    main()
