import math,base64
from arco import cr,path,ext
# banda superior (a espessura do arco, mais escura na foto)
def banda(S,cx,y0,nd=1):
    b=[(690,690),(645,632),(560,522),(470,408),(392,308),(300,212),(205,146),(110,112),(0,104)]
    f=lambda p,s:f"{round(cx+s*p[0]*S,nd):g} {round(y0+(p[1]-80)*S,nd):g}"
    d="M"+f(ext[0],1)
    for a,q,c in cr(ext): d+="C"+" ".join(f(z,1) for z in(a,q,c))
    d+="L"+f(b[0],1)
    for a,q,c in cr(b): d+="C"+" ".join(f(z,1) for z in(a,q,c))
    r=b[::-1]
    for a,q,c in cr(r): d+="C"+" ".join(f(z,-1) for z in(a,q,c))
    e=ext[::-1]; d+="L"+f(e[0],-1)
    for a,q,c in cr(e): d+="C"+" ".join(f(z,-1) for z in(a,q,c))
    return d+"z"
# poste curvo do Anhembi, lado direito, em volta do ponto de fuga (590,545) da foto; base -> refletor
P=[(353,-102),(338,-128),(300,-178),(245,-213),(190,-229),(150,-234)]
W=[15,14,12,10.5,9,8]
def poste(S,nd=1):
    n=len(P);A=[];B=[]
    for i,p in enumerate(P):
        a=P[max(i-1,0)];b=P[min(i+1,n-1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy);nx,ny=-dy/l,dx/l
        A.append((p[0]+nx*W[i]/2,p[1]+ny*W[i]/2));B.append((p[0]-nx*W[i]/2,p[1]-ny*W[i]/2))
    f=lambda p:f"{round(p[0]*S,nd):g} {round(p[1]*S,nd):g}"
    d="M"+f(A[0])
    for a,b,c in cr(A): d+="C"+" ".join(map(f,(a,b,c)))
    B=B[::-1];d+="L"+f(B[0])
    for a,b,c in cr(B): d+="C"+" ".join(map(f,(a,b,c)))
    return d+"z"
if __name__=="__main__":
    b=base64.b64encode(open('/root/.claude/uploads/322a85bb-322a-5074-b209-9d9980f22102/dffe904c-image.jpg','rb').read()).decode()
    g=''.join(f'<path transform="translate(590 545) scale({s*k} {k})" d="{poste(1)}" fill="#ff2d6f88" stroke="#ff2d6f" stroke-width="1"/>' for k in(1.89,1,.66,.48,.37,.28) for s in(1,-1))
    open('ov.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="761"><image href="data:image/jpeg;base64,{b}" width="1200" height="761"/>{g}</svg>')
    print(banda(.188,150,190));print(poste(.3,2));print(poste(.062,2))
