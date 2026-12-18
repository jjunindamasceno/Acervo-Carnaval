"""Ajustes finos nos escudos recortados.
1) Devolve o branco de partes do desenho que o recorte deixou vazadas (cabeça da águia da Portela,
   pétala do Beija-Flor). O miolo das letras continua vazado.
2) Gera a versão clara (letras e traços pretos em branco) usada no tema escuro, para escudos
   cujo texto é preto e some no fundo escuro."""
import os, sys, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from recorta_escudo import rotula
SITE = os.path.join(os.path.dirname(__file__), '..', 'site')
# vazados que são desenho e não miolo de letra: escola -> caixa (y0, y1, x0, x1) onde preencher
PREENCHE = {'portela': (100, 160, 190, 250), 'beija-flor': (0, 200, 0, 9999)}
def preenche(slug, caixa):
    p = os.path.join(SITE, f'fotos/palpite/{slug}.webp'); a = np.array(Image.open(p).convert('RGBA')).astype(float); h, w = a.shape[:2]
    y0, y1, x0, x1 = caixa; m = np.zeros((h, w), bool)
    for px in rotula(a[..., 3] < 40):
        ys = [q[0] for q in px]; xs = [q[1] for q in px]
        if min(ys) == 0 or min(xs) == 0 or max(ys) == h - 1 or max(xs) == w - 1: continue
        if y0 <= min(ys) and max(ys) <= y1 and x0 <= min(xs) and max(xs) <= x1:
            for y, x in px: m[y, x] = True
    borda = np.array(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
    al = a[..., 3:] / 255; sobre = a[..., :3] * al + 255 * (1 - al)
    a[borda, :3] = sobre[borda]; a[borda, 3] = 255
    Image.fromarray(a.astype('uint8'), 'RGBA').save(p, quality=92, method=6); print(slug, int(m.sum()), 'px preenchidos')
# escola -> (arquivo, raio mínimo relativo ao centro onde o preto vira branco; 0 = imagem toda)
CLARO = {'viradouro': ('fotos/palpite/viradouro.webp', 0.36), 'vai-vai': ('fotos/acervo/vai-vai/escudo.webp', 0)}
def clareia(arq, rmin):
    p = os.path.join(SITE, arq); a = np.array(Image.open(p).convert('RGBA')).astype(float); h, w = a.shape[:2]
    rgb = a[..., :3]; mx = rgb.max(2); sat = mx - rgb.min(2)
    yy, xx = np.mgrid[:h, :w]; r = np.hypot((yy - h / 2) / h, (xx - w / 2) / w)
    escuro = (r >= rmin) & (sat < 60)
    t = np.clip((230 - mx) / 140, 0, 1) * escuro  # quanto mais preto, mais vira branco
    alvo = np.array([243, 239, 230.])
    rgb[:] = rgb * (1 - t[..., None]) + alvo * t[..., None]
    dst = p[:-5] + '-claro.webp'
    Image.fromarray(a.astype('uint8'), 'RGBA').save(dst, quality=92, method=6); print(dst)
if __name__ == '__main__':
    if 'preenche' in sys.argv:
        for s, c in PREENCHE.items(): preenche(s, c)
    for s, (f, r) in CLARO.items(): clareia(f, r)

def bola(arq, margem=0.03):
    """Escudo dentro de uma bola branca, no menor círculo que contém o desenho todo (nada fica cortado)."""
    p = os.path.join(SITE, arq); im = Image.open(p).convert('RGBA'); a = np.array(im); h, w = a.shape[:2]
    ys, xs = np.nonzero(a[..., 3] > 30)
    # centro: busca o ponto que minimiza a maior distância até o desenho
    melhor = None
    for cy in np.linspace(ys.min(), ys.max(), 41):
        for cx in np.linspace(xs.min(), xs.max(), 41):
            r = np.sqrt(((ys - cy) ** 2 + (xs - cx) ** 2).max())
            if melhor is None or r < melhor[0]: melhor = (r, cy, cx)
    r, cy, cx = melhor; R = int(np.ceil(r * (1 + margem))) + 2; S = 2 * R
    k = 2  # desenha em dobro e reduz, para a borda da bola sair lisa
    from PIL import ImageDraw
    fundo = Image.new('RGBA', (S * k, S * k), (0, 0, 0, 0)); ImageDraw.Draw(fundo).ellipse((0, 0, S * k - 1, S * k - 1), fill=(255, 255, 255, 255))
    fundo = fundo.resize((S, S), Image.LANCZOS)
    fundo.alpha_composite(im, (int(round(R - cx)), int(round(R - cy))))
    dst = p[:-5] + '-bola.webp'; fundo.save(dst, quality=92, method=6); print(dst, fundo.size)
