#!/usr/bin/env python3
"""Trilha e narração do vídeo de divulgação. A percussão e o cavaquinho são sintetizados aqui (sem gravação de terceiros).
Uso: python tools/video/trilha.py <kokoro.onnx> <voices.bin> <saida.wav>   (gera também tempos.json ao lado)"""
import sys, json, os, numpy as np, soundfile as sf
SR, BPM = 44100, 132
B = 60 / BPM
CENAS = [("gancho", 6, "Sabe aquele desfile que você nunca esqueceu?"),
 ("numeros", 16, "No Acervo Carnaval são mais de três mil e setecentos desfiles, do Rio e de São Paulo, desde mil novecentos e trinta e dois."),
 ("ler", 10, "Veja a arte do enredo, leia a sinopse e cante o samba com a letra na mão."),
 ("ouvir", 8, "Cansou de ler? Aperte o play e escute."),
 ("notas", 8, "Reviva a apuração, nota a nota."),
 ("escola", 8, "Escolha a sua escola, e o site veste as cores dela."),
 ("jogar", 12, "Compare as rivais, monte o seu bolão e desafie os amigos no quiz."),
 ("jurado", 8, "E na noite do desfile, quem dá a nota é você."),
 ("gratis", 10, "É de graça, não tem anúncio e vira aplicativo no seu celular."),
 ("fim", 16, "Acervo Carnaval. A memória da avenida na palma da sua mão. Acesse agora!")]
TOTAL = sum(c[1] for c in CENAS) * B
N = int(TOTAL * SR)
rng = np.random.default_rng(11)
bus = {k: np.zeros((N + SR * 3, 2)) for k in ("perc", "grave", "harm", "voz", "fx")}

def poe(b, s, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N: return
    a = np.pi / 4 * (1 + pan); s = s[: len(bus[b]) - i]
    bus[b][i:i + len(s), 0] += s * g * np.cos(a) * 1.2; bus[b][i:i + len(s), 1] += s * g * np.sin(a) * 1.2
def env(n, d): return np.exp(-np.arange(n) / SR / d)
def ruido(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n)); w = np.fft.rfftfreq(n, 1 / SR); f *= np.exp(-(np.log((w + 1) / np.sqrt(lo * hi)) / np.log(hi / lo) * 2) ** 2)
    x = np.fft.irfft(f, n); return x / np.abs(x).max()
def tambor(f0, f1, dur, dec, bat=0.25):
    n = int(dur * SR); t = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-t / 0.03); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env(n, dec) + 0.25 * np.sin(1.59 * ph) * env(n, dec * 0.4)
    k = int(0.02 * SR); x[:k] += bat * ruido(k, 400, 3000) * env(k, 0.005); return np.tanh(1.5 * x)
SURDO1, SURDO2, SURDO3 = tambor(150, 78, .7, .20), tambor(175, 98, .5, .14), tambor(200, 124, .35, .10)
def caixa(d): n = int(.12 * SR); return ruido(n, 1800, 9000) * env(n, d) + .35 * np.sin(2 * np.pi * 210 * np.arange(n) / SR) * env(n, .02)
CX, CXA = [caixa(.018) for _ in range(6)], [caixa(.045) for _ in range(4)]
def tamb(): n = int(.09 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 820 * t * (1 + .15 * np.exp(-t / .004))) * env(n, .013) + .5 * ruido(n, 2500, 8000) * env(n, .006)
TB = [tamb() for _ in range(4)]
def agogo(f): n = int(.35 * SR); t = np.arange(n) / SR; return sum(a * np.sin(2 * np.pi * f * r * t) * env(n, d) for r, a, d in [(1, 1, .09), (1.51, .5, .06), (2.76, .35, .03)]) * .6
AG = agogo(660), agogo(880)
CH = [ruido(int(.05 * SR), 5000, 14000) * np.hanning(int(.05 * SR)) for _ in range(5)]
REP = [tambor(420, 330, .2, .05, .5), tambor(520, 420, .16, .035, .7)]
def apito(d):
    n = int(d * SR); t = np.arange(n) / SR; f = 2350 + 70 * np.sign(np.sin(2 * np.pi * 34 * t)); e = np.minimum(1, np.minimum(t / .01, (d - t) / .02)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * e * .8 + .1 * ruido(n, 2000, 5000) * e
def corda(f, d, br=.5, dec=.996):
    n = int(d * SR); p = int(SR / f); b = rng.uniform(-1, 1, p); b = np.convolve(b, [br, 1 - br], 'same'); o = np.empty(n)
    for i in range(0, n, p):
        o[i:i + p] = b[: min(p, n - i)]; b = dec * .5 * (b + np.roll(b, 1))
    return o * np.minimum(1, (n - np.arange(n)) / (.02 * SR))
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
ACO = [[74, 79, 83, 86], [74, 80, 83, 88], [76, 81, 84, 88], [74, 78, 81, 84], [74, 79, 83, 86], [74, 77, 83, 86], [76, 79, 84, 88], [74, 78, 81, 84]]  # G E7 Am D7 G G7 C D7
BAI = [43, 40, 45, 38, 43, 41, 36, 38]
SW = [0, .245, .475, .73]
S16 = lambda beat, k: (beat + SW[k]) * B
TELECO = [1,0,1,0,1,1,0,1, 0,1,0,1,1,0,1,0]
CAVA = [1,0,0,1,0,1,0,1, 0,0,1,0,1,0,1,0]
ini, p = [], 0
for n, b, _ in CENAS: ini.append(p); p += b
FIM = p; POUCO = range(0, 6)  # abertura: só chamada de repique e surdo
for b in range(FIM - 3):
    cheio = b >= 6; pausa = b in (ini[9] - 1,)
    if b < 6:
        poe("grave", SURDO1, b * B, .5 if b % 2 else .28)
        for k in range(4):
            if b >= 2 or k == 0: poe("perc", REP[(b + k) % 2], S16(b, k), .10 + .04 * b + (.06 if k == 0 else 0), .2)
        continue
    if pausa:
        for k in range(4): poe("perc", REP[k % 2], S16(b, k), .4, .15); poe("perc", CXA[k], S16(b, k), .3, -.2)
        continue
    poe("grave", SURDO1 if b % 2 else SURDO2, b * B, .95 if b % 2 else .6)
    if b % 4 == 3: poe("grave", SURDO3, S16(b, 2), .5); poe("grave", SURDO3, S16(b, 3), .42)
    for k in range(4):
        g = [.20, .09, .11, .19][k] * rng.uniform(.9, 1.1); poe("perc", (CXA if k in (0, 3) else CX)[rng.integers(4)], S16(b, k), g, -.25)
        poe("perc", CH[rng.integers(5)], S16(b, k), .10 if k % 2 == 0 else .06, .45)
        i = (b % 4) * 4 + k
        if TELECO[i]: poe("perc", TB[rng.integers(4)], S16(b, k), .20, .3)
    if b >= 22 and b % 4 in (0, 2):
        for k, a in ((0, 0), (2, 1), (3, 1)): poe("perc", AG[a], S16(b, k), .10, -.5)
        poe("perc", AG[0], S16(b + 1, 1), .10, -.5)
for b in range(6, FIM - 3):  # cavaquinho e baixaria
    ac = ACO[((b - 6) // 4) % 8]; ba = BAI[((b - 6) // 4) % 8]
    if b == ini[9] - 1: continue
    for k in range(4):
        i = (b % 4) * 4 + k
        if CAVA[i]:
            for j, m in enumerate(ac if (i % 5) else ac[::-1]): poe("harm", corda(midi(m), .22 if i % 3 else .4, .5, .992), S16(b, k) + j * .006, .10, .35)
    poe("harm", corda(midi(ba if b % 2 == 0 else ba + 7), .42, .7, .995), b * B, .42, -.2)
    if b % 4 == 3: poe("harm", corda(midi(ba + 4), .2, .7, .99), S16(b, 2), .28, -.2)
for i, b in enumerate(ini[1:], 1):  # vento na troca de cena + prato
    n = int(.42 * SR); poe("fx", ruido(n, 900, 7000) * np.linspace(0, 1, n) ** 2.5, b * B - .42, .16)
    n = int(1.1 * SR); poe("fx", ruido(n, 3500, 14000) * env(n, .28), b * B, .16 if i not in (1, 9) else .30)
for t0, d in ((ini[1] - 1, .14), (ini[1] - .5, .3), (ini[9] - 1, .12), (ini[9] - .5, .28)): poe("fx", apito(d), t0 * B, .12, .1)
f = FIM - 3  # final: três batidas e corte
for k, x in enumerate((0, .73, 1)):
    poe("grave", SURDO1, (f + x) * B, 1.0); poe("perc", CXA[k], (f + x) * B, .5); poe("perc", REP[1], (f + x) * B, .4)
for m in (55, 62, 67, 71, 74, 79, 83): poe("harm", corda(midi(m), 1.6, .5, .998), (f + 1) * B, .22, 0)
n = int(1.6 * SR); poe("fx", ruido(n, 3500, 14000) * env(n, .4), (f + 1) * B, .35)

from kokoro_onnx import Kokoro
k = Kokoro(sys.argv[1], sys.argv[2]); tempos = []
for (nome, bts, txt), i in zip(CENAS, ini):
    fon = k.tokenizer.phonemize(txt, "pt-br").replace("kˈis", "kwˈis")
    a, sr = k.create(fon, voice="pm_alex", speed=1.06, lang="pt-br", is_phonemes=True)
    e = np.abs(a) > .012; a = a[max(0, int(np.argmax(e)) - 240): len(a) - int(np.argmax(e[::-1])) + 1500]
    x = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a)
    # corpo e presença da voz: corta graves de sala, realça 3 kHz, comprime de leve
    F = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); F *= (1 / (1 + (85 / (w + 1)) ** 4)) * (1 + .55 * np.exp(-((w - 3400) / 1700) ** 2)); x = np.fft.irfft(F, len(x))
    x /= np.abs(x).max(); x = np.sign(x) * np.abs(x) ** .8
    ini_v = i * B + (.12 if nome == "gancho" else .2); poe("voz", x, ini_v, .62)
    # pausas da fala (para casar textos na tela)
    q = np.convolve(np.abs(x), np.ones(2205) / 2205, "same") > .02; tr = np.flatnonzero(np.diff(q.astype(int)) == 1) / SR
    tempos.append({"n": nome, "i": i * B, "f": (i + bts) * B, "v": ini_v, "vd": len(x) / SR, "fala": [round(float(z), 2) for z in tr]})
env_v = np.convolve(np.abs(bus["voz"]).sum(1), np.ones(6000) / 6000, "same"); duck = 1 - .72 * np.clip(env_v / .12, 0, 1); duck = np.convolve(duck, np.ones(5000) / 5000, "same")[:, None]
mus = np.tanh((bus["perc"] * 2.1 + bus["grave"] * .40 + bus["harm"] * 1.5) * 1.05)
mix = mus * duck * .62 + bus["fx"] * (.5 + .5 * duck) + bus["voz"]
mix = mix[: N]; mix[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]
mix = np.tanh(mix * 1.05) ; mix *= .93 / np.abs(mix).max()
sf.write(sys.argv[3], mix, SR); json.dump({"bpm": BPM, "total": TOTAL, "cenas": tempos}, open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[3])), "tempos.json"), "w"), indent=1)
for t in tempos: print(t["n"], round(t["i"], 2), round(t["f"], 2), "voz até", round(t["v"] + t["vd"], 2), t["fala"])
print("rms música", mus.std(), "voz", bus["voz"].std())
if os.environ.get("CONFERE"):  # confere o equilíbrio: energia por faixa e voz acima da música enquanto fala
    m = (mus * duck * .62)[:N].sum(1); v = bus["voz"][:N].sum(1); F = np.abs(np.fft.rfft(m)) ** 2; w = np.fft.rfftfreq(N, 1 / SR)
    print({f"{a}-{b}": round(float(10 * np.log10(F[(w >= a) & (w < b)].sum() / F.sum())), 1) for a, b in ((20, 60), (60, 120), (120, 300), (300, 1000), (1000, 3000), (3000, 6000), (6000, 16000))})
    fala = np.convolve(np.abs(v), np.ones(4000) / 4000, "same") > .03; H = lambda x: np.fft.irfft(np.fft.rfft(x) * ((w > 300) & (w < 4000)), N)
    print("voz/música (300-4000 Hz) na fala, dB:", 20 * np.log10(H(v)[fala].std() / H(m)[fala].std()), "| música com/sem fala:", m[fala].std(), m[~fala].std(), "voz", v[fala].std())
