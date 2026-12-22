# traça o arco da Apoteose a partir da foto (pontos medidos no recorte 2x, eixo em x=752) e confere por cima da foto
import subprocess,numpy as np
ext=[(0,80),(110,92),(210,130),(310,206),(405,308),(485,408),(575,522),(660,632),(700,688)]      # contorno de fora
inn=[(632,688),(602,640),(517,520),(452,420),(382,322),(318,248),(250,192),(172,170),(118,182),(74,206),(42,246),(21,300),(11,400),(6,555)]  # vão, da base até a ponta
def cr(p):  # Catmull-Rom -> béziers
    o=[]
    for i in range(len(p)-1):
        a=p[max(i-1,0)];b=p[i];c=p[i+1];d=p[min(i+2,len(p)-1)]
        o.append(((b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6),(c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6),c))
    return o
def path(S,cx,y0,nd=1):
    f=lambda p,s:f"{round(cx+s*p[0]*S,nd):g} {round(y0+(p[1]-80)*S,nd):g}"
    d="M"+f(ext[0],1)
    for a,b,c in cr(ext): d+="C"+" ".join(f(q,1) for q in(a,b,c))
    d+="L"+f(inn[0],1)
    for a,b,c in cr(inn): d+="C"+" ".join(f(q,1) for q in(a,b,c))
    inv=inn[::-1]; d+="L"+f(inv[0],-1)
    for a,b,c in cr(inv): d+="C"+" ".join(f(q,-1) for q in(a,b,c))
    ei=ext[::-1]; d+="L"+f(ei[0],-1)
    for a,b,c in cr(ei): d+="C"+" ".join(f(q,-1) for q in(a,b,c))
    return d+"z"
if __name__=="__main__":
    import base64
    b=base64.b64encode(open('ap.png','rb').read()).decode()
    open('ov.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1480" height="880"><image href="data:image/png;base64,{b}" width="1480" height="880"/><path d="{path(1,750,80,0)}" fill="#ff2d6f55" stroke="#ff2d6f" stroke-width="3"/></svg>')
    print(path(.188,150,190)); print(path(.0312,32,19.5,2))
