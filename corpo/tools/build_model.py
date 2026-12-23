"""Gera model/{m,f}.bin e as texturas a partir dos dados CC0 do MakeHuman.
uso: python3 tools/build_model.py <makehuman/data> <makehuman-data(npm)/public/data>"""
import sys,json,gzip,struct
import numpy as np
from PIL import Image
MH,NP=sys.argv[1:3]; OUT='model/'
V=[];VT=[];G={};g=None
for l in open(MH+'/3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f': G.setdefault(g,[]).append([tuple(int(i)-1 for i in q.split('/')[:2]) for q in p[1:]])
V=np.array(V);VT=np.array(VT);N=len(V)
def target(f):
    d=np.zeros((N,3))
    for l in open(f'{MH}/targets/{f}.target'):
        p=l.split()
        if len(p)==4 and p[0][0]!='#': d[int(p[0])]=[float(x) for x in p[1:]]
    return d
wts=json.load(open(MH+'/rigs/default_weights.mhw'))['weights'];sk=json.load(open(MH+'/rigs/default.mhskel'))
def group(pred):
    w=np.zeros(N)
    for b,l in wts.items():
        if pred(b):
            for i,x in l: w[i]+=x
    return w
def chain(root):
    s={root};ch=True
    while ch:
        ch=False
        for b,d in sk['bones'].items():
            if d['parent'] in s and b not in s: s.add(b);ch=True
    return s
total=group(lambda b:True);total[total==0]=1
ARM={s:chain('upperarm01.'+s) for s in 'LR'};FORE={s:chain('lowerarm01.'+s) for s in 'LR'}
wa={s:group(lambda b:b in ARM[s])/total for s in 'LR'};wf={s:group(lambda b:b in FORE[s])/total for s in 'LR'}
leg=group(lambda b:'leg' in b or 'foot' in b or 'toe' in b)/total;shin=group(lambda b:'lowerleg' in b or 'foot' in b or 'toe' in b)/total
LEG={s:chain('upperleg01.'+s) for s in 'LR'};lw={s:group(lambda b:b in LEG[s])/total for s in 'LR'}
head=group(lambda b:b in chain('neck03'))/total
def rot(ax,a):
    c,s=np.cos(a),np.sin(a)
    return np.array([[1,0,0],[0,c,-s],[0,s,c]]) if ax=='x' else np.array([[c,-s,0],[s,c,0],[0,0,1]])
def joint(P,n): return P[sk['joints'][n]].mean(0)
# as vértices auxiliares (roupa) não têm pesos: herdam do vértice de pele mais próximo
bodyv=np.unique([v for f in G['body'] for v,_ in f]);tv=np.unique([v for f in G['helper-tights'] for v,_ in f])
near=np.array([bodyv[np.argmin(((V[bodyv]-V[i])**2).sum(1))] for i in tv])
for w in [*wa.values(),*wf.values(),*lw.values(),leg,shin,head]: w[tv]=w[near]
def pose(P,ang):
    """abaixa os braços até `ang` graus da vertical; devolve função para posições e para deslocamentos"""
    M=np.tile(np.eye(3),(N,1,1));T=np.zeros((N,3))
    for s,sg in (('L',1),('R',-1)):
        a=joint(P,f'upperarm01.{s}____head');e=joint(P,f'lowerarm01.{s}____head');d=e-a
        cur=np.degrees(np.arctan2(abs(d[0]),-d[1]));R=rot('z',-sg*np.radians(cur-ang))
        e2=R@(e-a)+a;t=np.array([sg*np.sin(np.radians(ang*.45)),-1,.16]);t/=np.linalg.norm(t);q=R@(joint(P,f'wrist.{s}____head')-e);q/=np.linalg.norm(q)
        c=np.cross(q,t);K_=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);F=np.eye(3)+K_+K_@K_/(1+q@t)
        MA=R;TA=a-R@a;MF=F@R;TF=F@(TA-e2)+e2
        u=wa[s]-wf[s];f=wf[s]
        M+=u[:,None,None]*(MA-np.eye(3))+f[:,None,None]*(MF-np.eye(3));T+=u[:,None]*TA+f[:,None]*TF
    for s,sg in (('L',1),('R',-1)):
        h=joint(P,f'upperleg01.{s}____head');R=rot('z',-sg*np.radians(4.2));w=lw[s]
        M+=w[:,None,None]*(R-np.eye(3));T+=w[:,None]*(h-R@h)
    return (lambda X:np.einsum('nij,nj->ni',M,X)+T),(lambda D:np.einsum('nij,nj->ni',M,D))
def proxy(path):
    d=json.load(open(f'{NP}/proxies/{path}.json'));o=np.array(d['metadata']['offsets'] if 'offsets' in d['metadata'] else d['offsets'],float).reshape(-1,3)
    r=np.array(d.get('ref_vIdxs')or d['metadata']['ref_vIdxs']).reshape(len(o),-1);w=np.array(d.get('weights')or d['metadata']['weights'],float).reshape(len(o),-1)
    F=d['faces'];uv=np.array(d['uvs'][0]).reshape(-1,2);i=0;fs=[]
    while i<len(F):
        t=F[i];n=4 if t&1 else 3;i+=1;v=F[i:i+n];i+=n
        if t&2:i+=1
        if t&4:i+=1
        q=None
        if t&8:q=F[i:i+n];i+=n
        if t&16:i+=1
        if t&32:i+=n
        if t&64:i+=1
        if t&128:i+=n
        fs.append(list(zip(v,q)))
    return r,w,o,fs,uv
def hull_len(p):
    p=sorted(map(tuple,p))
    def half(q):
        h=[]
        for a in q:
            while len(h)>1 and (h[-1][0]-h[-2][0])*(a[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(a[0]-h[-2][0])<=0:h.pop()
            h.append(a)
        return h
    h=half(p)[:-1]+half(p[::-1])[:-1];return sum(np.hypot(h[i][0]-h[i-1][0],h[i][1]-h[i-1][1]) for i in range(len(h)))
edges=np.unique([tuple(sorted((f[i][0],f[(i+1)%len(f)][0]))) for f in G['body'] for i in range(len(f))],axis=0)
for sex,name in (('male','m'),('female','f')):
    B=V+sum(target(f'macrodetails/{e}-{sex}-young') for e in('caucasian','african','asian'))/3
    U=lambda w:target(f'macrodetails/universal-{sex}-young-averagemuscle-{w}weight')
    av=U('average');B=B+av
    D={'w+':U('max')-av,'w-':U('min')-av}
    for m in('neck','waist','hips','bust','upperarm','thigh','calf'):
        for a,b in(('+','incr'),('-','decr')):D[m+a]=target(f'measure/measure-{m}-circ-{b}')
    
    y0=B[bodyv,1].min();B[:,1]-=y0
    pos,lin=pose(B,11);pos2,_=pose(B,25);P=pos(B);H=P[bodyv,1].max()
    D={k:lin(d) for k,d in D.items()};D['arms']=pos2(B)-P
    # barriga: volume suave em torno do umbigo, cheio na frente, parcial nos flancos e quase nada nas costas
    arm=wa['L']+wa['R'];hh=P[:,1]/H;g=np.where(hh>.585,np.exp(-((hh-.585)/.075)**2),np.exp(-((hh-.585)/.05)**2))
    zc=-.1;x,z=P[:,0],P[:,2]-zc;rr=np.hypot(x,z)+1e-9;fr=np.clip((z/rr+.45)/1.45,0,1);fr=fr*fr*(3-2*fr)
    by=np.zeros((N,3));k=g*fr*np.clip(1-arm*2.5,0,1)*.16;by[:,0]=x*k*.8;by[:,2]=z*k*1.25;by[:,1]=-.12*k*rr
    D['belly+']=by;D['belly-']=-by
    # ---- laços de medida: arestas cortadas por um plano no corpo base
    arm=wa['L']+wa['R']
    def cut(o,n,ok):
        s=(P-o)@n;a,b=edges.T;k=(s[a]*s[b]<0)&ok[a]&ok[b];a,b=a[k],b[k];t=s[a]/(s[a]-s[b])
        u=np.cross(n,[0,0,1.]);u/=np.linalg.norm(u);v=np.cross(n,u);return a,b,t,u,v
    def length(c):a,b,t,u,v=c;q=P[a]*(1-t)[:,None]+P[b]*t[:,None];return hull_len(np.c_[q@u,q@v])
    up=np.array([0,1.,0]);tor=(arm<.35)&(head<.9);hz=lambda y,ok:cut(np.array([0,y*H,0]),up,ok)
    best=lambda ys,ok,f:f((hz(y,ok) for y in ys),key=length)
    side=P[:,0]>.02
    a=joint(P,'upperarm01.L____head');e=joint(P,'lowerarm01.L____head');ax=(e-a)/np.linalg.norm(e-a)
    M={'pescoco':best(np.linspace(.835,.875,9),(arm<.2)&(P[:,2]<9),min),'torax':best(np.linspace(.71,.75,7),tor,max),
       'cintura':best(np.linspace(.61,.65,7),tor,min),'abdomen':hz(.592,tor),'quadril':best(np.linspace(.485,.54,8),arm<.35,max),
       'coxa':best(np.linspace(.42,.45,4),side&(arm<.3),max),'panturrilha':best(np.linspace(.18,.25,8),side,max),
       'braco':cut(a+ax*np.linalg.norm(e-a)*.5,ax,(wa['L']>.5)&side)}
    print(name,'altura',round(H*10,1),{k:round(length(c)*10,1) for k,c in M.items()})
    # ---- partes: tabela única de pontos (linhas = combinação de vértices + deslocamento)
    keep=list(bodyv);idx={v:i for i,v in enumerate(keep)};K=list(D)
    pts=[P[keep]];dl={k:[D[k][keep]] for k in K};parts=[];cnt=[len(keep)]
    def part(nm,faces,uvs):
        m={};src=[];uv=[];tri=[]
        for f in faces:
            r=[]
            for v,t in f:
                if (v,t) not in m:m[v,t]=len(src);src.append(v);uv.append(uvs[t])
                r.append(m[v,t])
            for i in range(1,len(r)-1):tri+=[r[0],r[i],r[i+1]]
        parts.append((nm,np.array(src),np.array(uv),np.array(tri)))
    hy=P[:,1]/H;shorts=lambda v:min(.548-hy[v]+.012*(P[v,2]<0),hy[v]-.385) if arm[v]<.3 else -1
    def top(v):
        x=abs(P[v,0])/H;return min((.6-arm[v])*.08,hy[v]-.665,.83-hy[v],.105-x+max(0,.76-hy[v])*3,hy[v]<.76 and .3 or (x-.04)+(.775-hy[v])*.9)
    hid=lambda v:shorts(v)> .001 or (name=='f' and top(v)> .001)
    part('skin',[[(idx[v],t) for v,t in f] for f in G['body'] if not all(hid(v) for v,_ in f)],VT)
    # roupa: recorta a malha auxiliar por uma função f>0 (barras limpas)
    mesh_={'shorts':G['body'],'top':G['helper-tights']};nrm=np.zeros((N,3))
    for f in G['body']+G['helper-tights']:
        i=[v for v,_ in f];nrm[i]+=np.cross(P[i[1]]-P[i[0]],P[i[2]]-P[i[0]])
    nrm/=np.maximum(np.linalg.norm(nrm,axis=1,keepdims=True),1e-9)
    def cloth(nm,fn,off):
        global_pts={};rows=[];faces=[]
        def vid(a,b,t):
            k=(a,b,round(t,5))
            if k not in global_pts:global_pts[k]=len(rows);rows.append((a,b,t))
            return global_pts[k]
        for f in mesh_[nm]:
            vs=[(v,v,0.) for v,_ in f];val=[fn(v) for v,_ in f];r=[]
            for i in range(len(vs)):
                j=(i+1)%len(vs);a,b=vs[i][0],vs[j][0]
                if val[i]>=0:r.append((a,a,0.))
                if (val[i]>=0)!=(val[j]>=0):
                    t=val[i]/(val[i]-val[j]);r.append((a,b,t) if a<b else (b,a,1-t))
            if len(r)>2:faces.append([(vid(*q),0) for q in r])
        a=np.array([r[0] for r in rows]);b=np.array([r[1] for r in rows]);t=np.array([r[2] for r in rows])[:,None]
        L=lambda X:X[a]*(1-t)+X[b]*t
        # alisa o tecido (operador linear, vale também para as deformações) mantendo as barras
        n=len(rows);nb=[set() for _ in range(n)];ec={}
        for f in faces:
            for i in range(len(f)):
                p,q=f[i][0],f[(i+1)%len(f)][0];nb[p].add(q);nb[q].add(p);e=(min(p,q),max(p,q));ec[e]=ec.get(e,0)+1
        edge={i for e,c in ec.items() if c==1 for i in e};W=np.zeros((n,n),'f4')
        for i in range(n):
            if i in edge:W[i,i]=1
            else:W[i,i]=.4;W[i,list(nb[i])]=.6/len(nb[i])
        W=np.linalg.matrix_power(W,4 if nm=='top' else 3)
        return W@L(P)+W@L(nrm)*off,{k:W@L(D[k]) for k in K},faces
    def push(nm,c):
        q,d,fs=c;o=cnt[0];pts.append(q);[dl[k].append(d[k]) for k in K];cnt[0]+=len(q)
        part(nm,[[(v+o,t) for v,t in f] for f in fs],np.zeros((1,2)))
    push('cloth',cloth('shorts',shorts,.1))
    if name=='f':
        push('cloth',cloth('top',top,.06))
    for nm,pth in(('eye','eyes/Low-Poly/Low-Poly'),('brow','eyebrows/eyebrow001/eyebrow001'),('hair','hair/short02/short02' if name=='m' else 'hair/ponytail01/ponytail01')):
        r,w,o,fs,uv=proxy(pth);L=lambda X:(X[r]*w[...,None]).sum(1)
        c=cnt[0];pts.append(L(P)+o);[dl[k].append(L(D[k])) for k in K];cnt[0]=c+len(o)
        part(nm,[[(v+c,t) for v,t in f] for f in fs],uv)
    Q=np.concatenate(pts);n=len(Q)
    # ---- binário: cabeçalho JSON + blocos
    hd={'n':n,'scale':10/1700,'morphs':[],'parts':[],'loops':{},'H':H*10}
    def put(arr):
        b=arr.tobytes();b+=b'\0'*(-len(b)%4);o=len(BL[0]);BL[0]+=b;return [o,arr.size]
    BL=[b''];q16=lambda x:np.round(x*1700).clip(-32767,32767).astype('<i2')
    hd['pos']=put(q16(Q))
    for k in K:
        d=np.concatenate(dl[k]);i=np.where(np.abs(d).max(1)>.0007)[0];hd['morphs'].append({'k':k,'i':put(i.astype('<u2')),'d':put(q16(d[i]))})
    for nm,s,uv,t in parts:hd['parts'].append({'k':nm,'s':put(s.astype('<u2')),'uv':put(uv.astype('<f4')),'t':put(t.astype('<u2'))})
    for k,(a,b,t,u,v) in M.items():hd['loops'][k]={'a':[idx[i] for i in a],'b':[idx[i] for i in b],'t':[round(float(x),4) for x in t],'u':u.tolist(),'v':v.tolist()}
    msk=np.zeros(n);msk[:len(keep)]=((1-np.clip(arm*2.5,0,1))*(1-np.clip(head*2,0,1))*(1-np.clip(shin*1.5,0,1)))[keep]
    hd['mask']=put((msk*255).astype('u1'))
    j=json.dumps(hd,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    z=gzip.compress(struct.pack('<I',len(j))+j+BL[0],9,mtime=0);open(f'{OUT}{name}.bin','wb').write(z);print(name,n,len(z)//1024,'KB')
im=lambda p:Image.open(NP+'/'+p)
for s,n in(('male','m'),('female','f')):
    a=im(f'skins/young_caucasian_{s}/textures/young_lightskinned_{s}_diffuse.png').convert('RGB');b=im(f'skins/young_african_{s}/textures/young_darkskinned_{s}_diffuse.png').convert('RGB')
    for i,x in enumerate((a,Image.blend(a,b,.45),b)):x.save(f'{OUT}skin-{n}{i}.webp',quality=90)
im('proxies/eyes/Low-Poly/textures/brown_eye.png').resize((256,256)).save(OUT+'eye.webp',quality=88)
im('proxies/eyebrows/eyebrow001/textures/eyebrow001.png').save(OUT+'brow.webp',quality=85)
im('proxies/hair/short02/textures/short02_diffuse.png').save(OUT+'hair-m.webp',quality=85);im('proxies/hair/ponytail01/textures/ponytail01_diffuse.png').save(OUT+'hair-f.webp',quality=85)
