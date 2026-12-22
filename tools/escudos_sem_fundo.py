"""Tira o fundo branco dos escudos (só o fundo ligado à borda; o branco de dentro do escudo fica).
Grava escudo-sf.webp ao lado do original e aponta data/imagens.json para ele.
Bandeiras e escudos em que o branco do desenho encosta no fundo ficam como estão (revisado à mão)."""
import json, os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from recorta_escudo import recorta
SITE = os.path.join(os.path.dirname(__file__), '..', 'site')
# bandeiras retangulares e casos em que o recorte estraga o desenho (pomba branca, texto serrilhado)
FICA = {'academicos-do-ipiranga', 'flor-da-vila-dalila', 'imperio-lapeano', 'lavapes', 'paulistano-da-gloria',
        'primeira-da-aclimacao', 'unidos-da-capela', 'imperio-do-cambuci', 'aprendizes-de-lucas',
        'inocentes-de-belford-roxo', 'academicos-da-rocinha', 'academicos-da-barra-da-tijuca'}
# recortes já feitos com cuidado (miolo das letras incluído) em fotos/palpite/
PRONTOS = {'uniao-de-marica', 'beija-flor', 'paraiso-do-tuiuti', 'vila-isabel', 'mocidade', 'unidos-da-tijuca', 'salgueiro',
           'imperatriz-leopoldinense', 'portela', 'viradouro', 'grande-rio', 'mangueira', 'gavioes-da-fiel'}
def fundo_branco(p):
    a = np.array(Image.open(p).convert('RGBA'))
    b = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    return ((b[:, 3] > 200) & (b[:, :3].min(1) > 228)).mean() > 0.2
def main():
    arq = os.path.join(SITE, 'data', 'imagens.json'); d = json.load(open(arq)); troca = {}
    for ano, v in d.items():
        if not isinstance(v, dict): continue
        for slug, x in v.items():
            f = (x or {}).get('escudo') or ''
            if not f or f.endswith('-sf.webp') or f.startswith('fotos/palpite/') or slug in FICA: continue
            if f in troca: x['escudo'] = troca[f]; continue
            if not os.path.exists(os.path.join(SITE, f)) or not fundo_branco(os.path.join(SITE, f)): continue
            if slug in PRONTOS and os.path.exists(os.path.join(SITE, f'fotos/palpite/{slug}.webp')):
                novo = f'fotos/palpite/{slug}.webp'
            else:
                novo = f[:-5] + '-sf.webp'; recorta(os.path.join(SITE, f), os.path.join(SITE, novo))
            troca[f] = novo; x['escudo'] = novo
    json.dump(d, open(arq, 'w'), ensure_ascii=False, indent=1)
    print(len(troca), 'escudos sem fundo')
if __name__ == '__main__': main()
