# poe_arte.py sel.json  -> grava capa/capaM
import json,sys,os
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; sel=json.load(open(sys.argv[1])); f=R+'site/data/imagens.json'; I=json.load(open(f))
fora=set(sys.argv[2].split(',')) if len(sys.argv)>2 else set(); n=0; b=0
for k,v in sel.items():
    if k in fora: continue
    a,s=k.split('/'); p,cx=(v if isinstance(v,list) else (v,None))
    x=Image.open(p).convert('RGB')
    if cx: x=x.crop(cx)
    d=f'site/img/{a}/{s}'; os.makedirs(R+d,exist_ok=True); L=[('capa',900,82)]
    if x.width>650: L.append(('capaM',600,78))
    for nome,w,q in L:
        y=x if x.width<=w else x.resize((w,round(x.height*w/x.width)),Image.LANCZOS)
        g=f"img/{a}/{s}/{'capa' if nome=='capa' else 'capa.m'}.webp"; y.save(R+'site/'+g,quality=q,method=6); I.setdefault(a,{}).setdefault(s,{})[nome]=g; b+=os.path.getsize(R+'site/'+g)
    n+=1
json.dump(I,open(f,'w'),ensure_ascii=False,indent=1); print(n,b//1024,'KB')
