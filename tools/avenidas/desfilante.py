"""Desenhos dos selos de desfilante (caixa 64x64). Uso: python3 tools/avenidas/desfilante.py  -> reescreve as 4 linhas em site/app.js"""
import math, re, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from arco import path
from arco2 import poste
def fig(y, plumas):
    f = lambda a, b: f'{round(32+a,1):g} {round(y+b,1):g}'
    o = ''
    if plumas:  # costeiro: leque de plumas atrás da cabeça
        d = ''
        for g in (-66, -44, -22, 0, 22, 44, 66):
            r = math.radians(g); s, c = math.sin(r), math.cos(r)
            d += f'M{f(s*4.6, 1.6-c*4.6)}L{f(s*10, 1.6-c*10)}'
        o += f'<path d="{d}" stroke-width="2.4"/>'
    else:       # chapéu de ala
        o += f'<path d="M{f(-4,-1.8)}h8M{f(-1.9,-3)}v-1.6h3.8v1.6z" fill="#fff" stroke-width="1.6"/>'
    o += f'<circle cx="32" cy="{y+.8:g}" r="2.3" fill="#fff" stroke="none"/>'
    # tronco e saiote cheios, braços abertos para cima, pernas em passo
    o += f'<path d="M{f(-2.6,4.6)}h5.2l-1 4.2 2.6 3.6h-8.4l2.6-3.6z" fill="#fff" stroke-width="1"/>'
    o += f'<path d="M{f(-2.4,5)}L{f(-6.6,6.6)}l-2.4-3.4M{f(2.4,5)}L{f(6.6,6.6)}l2.4-3.4" stroke-width="1.9"/>'
    o += f'<path d="M{f(-1.8,12.8)}l-1 5.4h-1.8M{f(1.8,12.8)}l2.4 2.4-1 3.2" stroke-width="2"/>'
    return o
arco = lambda y: f'<path d="{path(.0262,32,y)}" fill="#fff" stroke-width=".4"/>'
ps = poste(.066, 1)
post = ''.join(f'<path transform="translate(32 34.5) scale({g}{k} {k})" d="{ps}" fill="#fff" stroke-width=".7"/>' for k in (.95,) for g in ('', '-')) + ''.join(f'<circle cx="{32+g*9.9*.95:.1f}" cy="{34.5-15.6*.95:.1f}" r="1.9" fill="#fff" stroke="none"/>' for g in (1, -1))
D = dict(desfRio=arco(11.5)+fig(32, True), desfSP=post+fig(31.5, True), desfOuro=arco(11.5)+fig(32, False), desfAcesso=post+fig(31.5, False))
p = os.path.join(os.path.dirname(__file__), '../../site/app.js'); s = open(p).read()
for k, v in D.items():
    s, n = re.subn(rf'^  {k}: `.*`,$', lambda m: f'  {k}: `{v}`,', s, flags=re.M); assert n == 1, k
open(p, 'w').write(s)
