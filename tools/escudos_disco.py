"""Ajusta os escudos para o disco branco do topo da página do desfile.

1. Corta margens vazias (transparentes ou de fundo liso) de cada escudo,
   para que a imagem real ocupe o espaço todo nas listas e no disco.
2. Mede, para cada escudo, o raio do menor círculo (centrado na imagem)
   que contém todo o desenho e grava em data/escudo-k.json o fator k:
   largura da caixa da imagem / diâmetro útil do disco. Escudo redondo
   tem k perto de 1 (ocupa o disco inteiro); escudo quadrado, perto de 0,71.
Idempotente: rodar de novo não corta nada que já foi cortado.
"""
import glob, json, math, os
from PIL import Image

SITE = os.path.join(os.path.dirname(__file__), "..", "site")

def arquivos():
    caminhos = set()
    img = json.load(open(os.path.join(SITE, "data/imagens.json")))
    def anda(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k == "escudo" and isinstance(v, str): caminhos.add(v)
                else: anda(v)
    anda(img)
    for p in glob.glob(os.path.join(SITE, "fotos/acervo/*/escudo*")) + glob.glob(os.path.join(SITE, "fotos/palpite/*.webp")):
        caminhos.add(os.path.relpath(p, SITE))
    return sorted(c for c in caminhos if "bola" not in c and os.path.exists(os.path.join(SITE, c)))

def mascara(im):
    """Pixels de desenho: opacos e diferentes da cor dos cantos."""
    im = im.convert("RGBA"); w, h = im.size; px = im.load()
    cantos = [px[0, 0], px[w-1, 0], px[0, h-1], px[w-1, h-1]]
    fundo_opaco = [c for c in cantos if c[3] > 200]
    ref = fundo_opaco[0] if len(fundo_opaco) >= 3 else None
    def eh_desenho(c):
        if c[3] < 40: return False
        if ref is not None and abs(c[0]-ref[0]) + abs(c[1]-ref[1]) + abs(c[2]-ref[2]) < 45: return False
        return True
    return im, [[eh_desenho(px[x, y]) for x in range(w)] for y in range(h)], ref

def main():
    ks = {}
    for c in arquivos():
        p = os.path.join(SITE, c)
        im = Image.open(p)
        if im.width > im.height * 1.25: continue          # bandeira: fica como está
        im, m, ref = mascara(im)
        w, h = im.size
        ys = [y for y in range(h) if any(m[y])]
        xs = [x for x in range(w) if any(m[y][x] for y in range(h))]
        if not xs: continue
        x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
        folga = max(2, round(0.01 * max(w, h)))
        x0, y0 = max(0, x0 - folga), max(0, y0 - folga)
        x1, y1 = min(w, x1 + folga), min(h, y1 + folga)
        if (x1 - x0) * (y1 - y0) < 0.93 * w * h:           # só corta se sobra margem de verdade
            im = im.crop((x0, y0, x1, y1))
            m = [linha[x0:x1] for linha in m[y0:y1]]
            w, h = im.size
            im.save(p, "WEBP", quality=90, method=6) if p.endswith(".webp") else im.save(p)
            print("cortado", c, f"{x1-x0}x{y1-y0}")
        cx, cy = w / 2, h / 2
        r = max((math.hypot(x + .5 - cx, y + .5 - cy) for y in range(0, h, 2) for x in range(0, w, 2) if m[y][x]), default=1)
        ks[c] = round(min(1.0, max(w, h) / (2 * r)), 3)
    json.dump(ks, open(os.path.join(SITE, "data/escudo-k.json"), "w"), separators=(",", ":"), sort_keys=True)
    print(len(ks), "escudos medidos")

if __name__ == "__main__":
    main()
