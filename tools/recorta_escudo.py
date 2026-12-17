"""Recorta o fundo branco dos escudos: tira o fundo ligado à borda e os miolos brancos das letras (O, P, R, A),
e desfaz o contorno esbranquiçado com 'cor para alfa' (branco) numa faixa de 3 px em volta do que saiu."""
import sys, numpy as np
from PIL import Image, ImageFilter
from collections import deque
def rotula(m):
    h,w=m.shape; lab=np.zeros((h,w),np.int32); comps=[]; n=0
    for y0 in range(h):
        row=m[y0]
        for x0 in np.nonzero(row & (lab[y0]==0))[0]:
            if lab[y0,x0]: continue
            n+=1; q=deque([(y0,x0)]); lab[y0,x0]=n; px=[]
            while q:
                y,x=q.popleft(); px.append((y,x))
                for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                    ny,nx=y+dy,x+dx
                    if 0<=ny<h and 0<=nx<w and m[ny,nx] and not lab[ny,nx]: lab[ny,nx]=n; q.append((ny,nx))
            comps.append(px)
    return comps
def recorta(src, dst, furos=False, lim=228, furo=0.012):
    im=Image.open(src).convert('RGBA'); a=np.array(im).astype(float); h,w=a.shape[:2]
    rgb=a[...,:3]; white=rgb.min(axis=2)>lim
    comps=rotula(white); fora=np.zeros((h,w),bool)
    resto=[]
    for px in comps:
        ys=[p[0] for p in px]; xs=[p[1] for p in px]
        if min(ys)==0 or min(xs)==0 or max(ys)==h-1 or max(xs)==w-1:
            for y,x in px: fora[y,x]=True
        else: resto.append((px,ys,xs))
    if furos:  # miolo das letras: pequeno e colado ao fundo (a no máximo ~12 px)
        perto=np.array(Image.fromarray((fora*255).astype('uint8')).filter(ImageFilter.MaxFilter(25)))>0
        for px,ys,xs in resto:
            if len(px)<furo*w*h and (max(ys)-min(ys))<0.12*h and (max(xs)-min(xs))<0.12*w and any(perto[y,x] for y,x in px[::3]):
                for y,x in px: fora[y,x]=True
    alpha=np.where(fora,0.,255.)
    faixa=np.array(Image.fromarray((fora*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)))>0
    faixa&=~fora
    c=rgb[faixa]; al=np.clip((255-c).max(axis=1)/255*1.25,0,1)  # quanto o pixel difere do branco
    al_s=np.maximum(al,1e-3)[:,None]
    rgb[faixa]=np.clip(255-(255-c)/al_s,0,255)
    alpha[faixa]=al*255
    a[...,:3]=rgb; a[...,3]=np.minimum(a[...,3],alpha)
    o=Image.fromarray(a.astype('uint8'),'RGBA'); o=o.crop(o.getbbox()); o.save(dst,quality=92,method=6)

