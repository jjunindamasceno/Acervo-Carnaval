#!/usr/bin/env python3
"""Gera audiobooks (MP3) das sinopses e justificativas com Kokoro (voz pm_alex).

Uso: python gerar_audio.py <modelo.onnx> <voices.bin> <site_dir> <ano> [voz]
Saída: site/audio/<ano>/<escola>/<secao>.mp3 e site/data/<ano>/audio.json
(com o instante de início de cada parágrafo, para destacar e pular parágrafos).
Retomável: seções já geradas são puladas.

Hospedagem externa (anos anteriores, para não estourar o limite do GitHub Pages):
  AUDIO_OUT=<pasta> AUDIO_BASE=<url/> grava <ano>-<escola>-<secao>.mp3 em AUDIO_OUT
  e registra no audio.json o endereço AUDIO_BASE + nome do arquivo.
"""
import hashlib, json, os, subprocess, sys, tempfile, time
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

MODEL, VOICES, SITE, ANO = sys.argv[1:5]
VOZ = sys.argv[5] if len(sys.argv) > 5 else "pm_alex"
PAUSA = 0.55  # segundos entre parágrafos
k = Kokoro(MODEL, VOICES)
data_dir = os.path.join(SITE, "data", ANO)
manifest_path = os.path.join(data_dir, "audio.json")
manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}
OUT_DIR = os.environ.get("AUDIO_OUT"); BASE = os.environ.get("AUDIO_BASE")

def secoes(d):
    sin = d["sinopse"] or d["historico"]
    hist = d["historico"] if d["sinopse"] else []  # histórico só tem botão próprio quando há sinopse
    return [("sinopse", sin), ("justificativa", d.get("justificativa")), ("justSamba", d["samba"].get("justificativa")), ("historico", hist)]

idx = json.load(open(os.path.join(data_dir, "index.json")))
for noite in idx["noites"]:
    for e in noite["escolas"]:
        d = json.load(open(os.path.join(data_dir, e["slug"] + ".json")))
        for sec, paras in secoes(d):
            if not paras: continue
            if BASE:
                # o código do texto no nome evita que o espelho e o celular toquem a gravação de um texto antigo
                nome = f"{ANO}-{e['slug']}-{sec}-{hashlib.sha1(chr(10).join(paras).encode()).hexdigest()[:6]}.mp3"
                out_rel, out = BASE + nome, os.path.join(OUT_DIR, nome)
                feito = manifest.get(e["slug"], {}).get(sec, {})
                if feito.get("voz") == VOZ and feito.get("src") and len(feito.get("marks", [])) == len(paras): continue  # já existe (em qualquer release)
            else:
                out_rel = f"audio/{ANO}/{e['slug']}/{sec}.mp3"
                out = os.path.join(SITE, out_rel)
                if manifest.get(e["slug"], {}).get(sec, {}).get("voz") == VOZ and os.path.exists(out):
                    continue
            os.makedirs(os.path.dirname(out), exist_ok=True)
            t0 = time.time(); chunks, marks, sr, pos = [], [], 24000, 0.0
            for p in paras:
                marks.append(round(pos, 2))
                try:
                    a, sr = k.create(p, voice=VOZ, speed=1.0, lang="pt-br")
                except Exception as ex:
                    print("  falhou parágrafo:", ex, p[:60], flush=True); a = np.zeros(1, dtype=np.float32)
                sil = np.zeros(int(sr * PAUSA), dtype=np.float32)
                chunks += [a.astype(np.float32), sil]; pos += len(a) / sr + PAUSA
            audio = np.concatenate(chunks)
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                sf.write(tmp.name, audio, sr)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "48k", out], check=True)
            manifest.setdefault(e["slug"], {})[sec] = {"src": out_rel, "dur": round(pos, 1), "marks": marks, "voz": VOZ}
            json.dump(manifest, open(manifest_path, "w"), ensure_ascii=False)
            print(f"{e['slug']}/{sec}: {pos/60:.1f} min de áudio em {(time.time()-t0)/60:.1f} min", flush=True)
print("FIM", flush=True)
