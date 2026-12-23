"""(Depois de rodar este, rode tools/escudos_escolha.py site: ele repõe as escolhas feitas por escola.)
Ajusta os escudos para o disco branco do topo da página do desfile.

1. Corta margens vazias (transparentes ou de fundo liso) de cada escudo,
   para que a imagem real ocupe o espaço todo nas listas e no disco.
2. Mede, para cada escudo, o raio do menor círculo (centrado na imagem)
   que contém todo o desenho e grava em data/escudo-k.json o fator k:
   largura da caixa da imagem / diâmetro útil do disco. Escudo redondo
   tem k perto de 1 (ocupa o disco inteiro); escudo quadrado, perto de 0,71.
3. Escudo com fundo branco liso: o branco que encosta na borda vira transparente
   (o branco de dentro do desenho fica). Imagens largas (bandeiras) e as da lista
   MANTER_FUNDO ficam como estão.
4. Classifica o jeito de mostrar no topo (campo m):
   "l" livre: o desenho tem contorno fechado (redondo ou de escudo, sem partes
       soltas): aparece recortado, sem disco. Se as cores da borda (campo p) ou
       do desenho (campo a) se parecem com a cor do topo, o site põe um contorno
       claro fino para não sumir;
   "d" disco: desenho com partes soltas (letreiro embaixo, estrelas, ramos),
       que precisa do disco branco para ficar arrumado;
   "c" cartão: fundo próprio colorido ou foto; vai inteiro num cartão de
       cantos arredondados, sem recorte.
Idempotente: rodar de novo não corta nada que já foi cortado.
"""
import glob, json, math, os
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import ConvexHull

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

MANTER_FUNDO = set()   # (a Rocinha tinha fundo mantido; trocada em 12/2026 pelo escudo redondo recortado da bandeira na Wikipédia)
FORCAR_DISCO = {"unidos-de-manguinhos", "inocentes-da-baixada"}   # sobras cinzas ou contorno serrilhado no arquivo: o disco esconde
CARTAO = {"botafogo-samba-clube", "fio-de-ouro", "pavilhao.webp", "malungos", "estacao-invernada", "escudo-circulo"}  # fundo próprio / foto
# letreiros com miolo de letra branco opaco: (arquivo, linha a partir da qual fica o letreiro)
MIOLO_LETRAS = {"fotos/palpite/mangueira.webp": 380}

def tirar_fundo(c, im):
    a = np.array(im.convert("RGBA")).astype(int)
    if (a[[0, 0, -1, -1], [0, -1, 0, -1], 3] < 40).sum() >= 3:
        return None                                            # já é transparente
    dist = 255 * 3 - a[..., :3].sum(-1)                        # distância do branco
    lab, _ = ndimage.label(dist < 60)
    borda = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    if not borda: return None
    fundo = np.isin(lab, list(borda))
    viz = ndimage.binary_dilation(fundo) & ~fundo              # contorno suave, sem serrilhado branco
    a[..., 3] = np.where(fundo, 0, a[..., 3])
    alfa = np.clip((dist - 15) / 90, 0, 1)
    a[..., 3] = np.where(viz, (a[..., 3] * np.maximum(alfa, .35)).astype(int), a[..., 3])
    return Image.fromarray(a.astype("uint8"))

def limpar_borda(im):
    """Tira a franja clara (até 2,5 px) que sobra no contorno depois de remover o fundo
    e os pontinhos soltos minúsculos. Branco largo de verdade (anel, fundo do escudo) fica."""
    a = np.array(im.convert("RGBA")).astype(int)
    tr = a[..., 3] < 40
    rgb = a[..., :3]
    claro = (rgb.min(-1) > 190) & ((rgb.max(-1) - rgb.min(-1)) < 40) & ~tr
    d = ndimage.distance_transform_edt(~tr)
    largo = ndimage.binary_dilation(claro & (d >= 3.5) & (d <= 7), iterations=4)
    franja = claro & (d <= 2.5) & ~largo
    op = ~tr & ~franja
    lab, n = ndimage.label(op)
    tam = np.bincount(lab.ravel()); tam[0] = 0
    ilha = np.isin(lab, np.nonzero((tam > 0) & (tam < max(6, 0.00015 * op.size)))[0])
    a[..., 3] = np.where(franja | ilha, 0, a[..., 3])
    return Image.fromarray(a.astype("uint8"))

def tirar_miolo(im, y0):
    a = np.array(im.convert("RGBA")).astype(int)
    branco = (a[..., :3].min(-1) > 200) & (a[..., 3] > 128)
    branco[:y0] = False
    lab, n = ndimage.label(branco)
    for i in range(1, n + 1):
        r = lab == i
        if r.sum() < 0.002 * r.size and not (r[:, 0].any() or r[:, -1].any() or r[-1].any()):
            a[..., 3] = np.where(ndimage.binary_dilation(r), 0, a[..., 3])
    return Image.fromarray(a.astype("uint8"))

def forma(im):
    """(fração do maior pedaço, solidez): contorno fechado tem os dois altos."""
    m = np.array(im.convert("RGBA"))[..., 3] >= 128
    cheio = ndimage.binary_fill_holes(m)
    lab, n = ndimage.label(cheio)
    if n == 0: return 0, 0
    tam = np.bincount(lab.ravel())[1:]
    comp = lab == tam.argmax() + 1
    ys, xs = np.nonzero(comp)
    try: casco = ConvexHull(np.c_[xs, ys]).volume
    except Exception: casco = comp.sum()
    return tam.max() / tam.sum(), comp.sum() / max(casco, 1)

def mascara(im):
    """Pixels de desenho: opacos e diferentes da cor dos cantos."""
    im = im.convert("RGBA"); w, h = im.size; px = im.load()
    cantos = [px[0, 0], px[w-1, 0], px[0, h-1], px[w-1, h-1]]
    fundo_opaco = [c for c in cantos if c[3] > 200]
    ref = fundo_opaco[0] if len(fundo_opaco) >= 3 else None
    def eh_desenho(c):
        if c[3] < 40: return False
        if ref is not None and abs(c[0]-ref[0]) + abs(c[1]-ref[1]) + abs(c[2]-ref[2]) < 24: return False
        return True
    return im, [[eh_desenho(px[x, y]) for x in range(w)] for y in range(h)], ref

def main():
    ks = {}
    for c in arquivos():
        p = os.path.join(SITE, c)
        im = Image.open(p)
        if im.width <= im.height * 1.25 and c not in MANTER_FUNDO and not any(x in c for x in CARTAO):
            novo = tirar_fundo(c, im)
            if novo is not None:
                novo = limpar_borda(novo)
                novo.save(p, "WEBP", quality=92, method=6); im = Image.open(p); print("sem fundo", c)
        if c in MIOLO_LETRAS:
            novo = tirar_miolo(im, MIOLO_LETRAS[c]); novo.save(p, "WEBP", quality=92, method=6); im = Image.open(p)
        if im.width > im.height * 1.25:                   # imagem larga: bandeira de verdade fica como está;
            a = im.convert("RGBA")                        # logo largo sem fundo (Portela, Porto da Pedra) segue
            if sum(a.getpixel(q)[3] < 40 for q in [(0, 0), (a.width-1, 0), (0, a.height-1), (a.width-1, a.height-1)]) < 3: continue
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
        r = max((math.hypot(x + .5 - cx, y + .5 - cy) for y in range(h) for x in range(w) if m[y][x]), default=1)
        k = round(min(1.0, max(w, h) / (2 * r)), 3)
        px = im.load()
        transp = sum(px[x, y][3] < 40 for x, y in [(0, 0), (w-1, 0), (0, h-1), (w-1, h-1)]) >= 3
        branco = ref is not None and min(ref[:3]) > 225
        if transp:
            modo = "l"
            # cores da borda externa do desenho (o que encosta no fundo do topo)
            cont = {}
            for y in range(1, h - 1):
                for x in range(1, w - 1):
                    if px[x, y][3] >= 128 and min(px[x-1, y][3], px[x+1, y][3], px[x, y-1][3], px[x, y+1][3]) < 128:
                        q = tuple(min(255, (v // 32) * 32 + 16) for v in px[x, y][:3])
                        cont[q] = cont.get(q, 0) + 1
            def paleta(cont):
                tot = sum(cont.values()) or 1
                pal = sorted(cont.items(), key=lambda kv: -kv[1])[:8]
                return [["#%02x%02x%02x" % q, round(n / tot, 2)] for q, n in pal if n / tot >= .03]
            # cores do desenho inteiro (massa de cor parecida com o fundo também some)
            area = {}
            for y in range(0, h, 2):
                for x in range(0, w, 2):
                    if px[x, y][3] >= 128:
                        q = tuple(min(255, (v // 32) * 32 + 16) for v in px[x, y][:3])
                        area[q] = area.get(q, 0) + 1
            maior, sol = forma(im)
            fechado = maior >= 0.97 and sol >= 0.78 and not any(x in c for x in FORCAR_DISCO)
            ks[c] = {"k": k, "m": "l" if fechado else "d", "p": paleta(cont), "a": paleta(area)}
        else:
            ks[c] = {"k": k, "m": "c" if any(x in c for x in CARTAO) or not branco else "d"}
    json.dump(ks, open(os.path.join(SITE, "data/escudo-k.json"), "w"), separators=(",", ":"), sort_keys=True)
    print(len(ks), "escudos medidos")

if __name__ == "__main__":
    main()
