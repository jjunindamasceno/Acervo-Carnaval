#!/usr/bin/env python3
"""Mixagem do vídeo de divulgação: narração (um arquivo por cena: gancho.wav, numeros.wav...) sobre uma gravação de samba.
Uso: python tools/video/trilha.py <pasta_da_voz> <musica.wav> <inicio_da_musica_s> <saida.wav>   (gera tempos.json ao lado)
As trocas de cena caem na batida mais próxima da música."""
import sys, json, os, numpy as np, soundfile as sf
SR = 44100
VOZ, MUS, INI, OUT = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
CENAS = [("gancho", .05, .2), ("numeros", .25, .3), ("ler", .2, .35), ("ouvir", .2, .7), ("notas", .2, 1.0), ("escola", .2, .4), ("jogar", .2, 1.2), ("contagem", .2, .75), ("jurado", .2, .9), ("noticias", .2, .65), ("academia", .2, .5), ("gratis", .2, .6), ("fim", .25, 2.9)]  # atraso da voz e folga depois dela
def le(p):
    x, sr = sf.read(p, always_2d=True); x = x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, 1)
    if sr != SR: n = int(len(x) * SR / sr); x = np.stack([np.interp(np.arange(n) * sr / SR, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    return x
def fft(x, f):
    F = np.fft.rfft(x, axis=0); w = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * f(w)[:, None], len(x), axis=0)
mus = le(MUS)[int(INI * SR):]
# batida: autocorrelação dos ataques graves (surdo) entre 110 e 150 bpm
h = 512; q = fft(mus[: 60 * SR], lambda w: (w < 160).astype(float)).mean(1); e = np.array([np.sqrt((q[i:i + h] ** 2).mean()) for i in range(0, len(q) - h, h)]); a = np.maximum(0, np.diff(e)); a -= a.mean()
fs = SR / h; ks = np.arange(110, 150, .1); per = 60 / ks * fs
def pente(P, f): i = f + np.arange(0, len(a) - P * 2, P); return a[np.round(i).astype(int)].mean()
best = max(((pente(P, f), k, f) for k, P in zip(ks, per) for f in np.arange(0, P, 1.5)), key=lambda z: z[0]); BPM, fase = best[1], best[2] / fs; B = 60 / BPM
bat = lambda t: max(0, fase + round((t - fase) / B) * B)
voz, t, T = [], 0, []
for i, (n, at, fo) in enumerate(CENAS):
    x = le(f"{VOZ}/{n}.wav")[:, 0]; ev = np.convolve(np.abs(x), np.ones(1500) / 1500, "same") > .012
    x = x[max(0, np.argmax(ev) - 400): len(x) - int(np.argmax(ev[::-1])) + 3000]; x[-1500:] *= np.linspace(1, 0, 1500); d = len(x) / SR
    f = bat(t + at + d + fo) if i < len(CENAS) - 1 else t + at + d + fo
    voz.append((x, t + at)); T.append({"n": n, "i": t, "f": f, "v": t + at, "vd": d}); t = f
TOT = t; N = int(TOT * SR); v = np.zeros((N, 2))
for x, a0 in voz: i = int(a0 * SR); v[i:i + len(x)] += x[: N - i, None]
v = fft(v, lambda w: (1 / (1 + (80 / (w + 1)) ** 4)) * (1 + .3 * np.exp(-((w - 3500) / 1800) ** 2))); v *= .8 / np.abs(v).max()
m = mus[:N].copy(); m = np.pad(m, ((0, N - len(m)), (0, 0)))
rms = lambda x: np.sqrt((x ** 2).mean()); m *= .2 / rms(m); m = np.tanh(m * 1.2) / 1.2
en = np.convolve(np.abs(v[:, 0]), np.ones(9000) / 9000, "same"); g = 1 - float(os.environ.get("ABAIXA", .68)) * np.clip(en / .05, 0, 1); g = np.convolve(g, np.ones(9000) / 9000, "same")
pres = fft(m, lambda w: 1 - .35 * np.exp(-((w - 2500) / 1800) ** 2)); k = np.clip(en / .05, 0, 1)[:, None]; m = m * (1 - k) + pres * k  # abre espaço para a fala
m *= g[:, None]; m[-int(1.6 * SR):] *= np.linspace(1, 0, int(1.6 * SR))[:, None] ** 1.5
mix = np.tanh((m + v) * 1.05); mix *= .93 / np.abs(mix).max(); sf.write(OUT, mix, SR)
json.dump({"bpm": BPM, "total": TOT, "cenas": T}, open(os.path.join(os.path.dirname(os.path.abspath(OUT)), "tempos.json"), "w"), indent=1)
w = np.fft.rfftfreq(N, 1 / SR); H = lambda x: np.fft.irfft(np.fft.rfft(x[:, 0]) * ((w > 300) & (w < 4000)), N); fl = en > .03
print("bpm", round(BPM, 1), "total", round(TOT, 2), "voz/música na fala (300-4000 Hz):", round(20 * np.log10(H(v)[fl].std() / H(m)[fl].std()), 1), "dB")
for c in T: print(c["n"], round(c["i"], 2), round(c["f"] - c["i"], 2), "fala até", round(c["v"] - c["i"] + c["vd"], 2))
