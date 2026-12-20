import os,re,sys,unicodedata,collections
T='/tmp/claude-0/s/434453404736/scratchpad/drive/txt'
def nz(s): return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower())
def lixo(l):
    letras=sum(c.isalpha() for c in l)
    if letras<3: return True
    ws=l.split()
    if len(l)<25 and sum(len(w)<=2 for w in ws)>=max(2,len(ws)*.6): return True
    if letras/len(l)<.55: return True
    return False
def paginas(vol,a,b,extra_hdr=()):
    pgs=[];prev=None
    for p in range(a,b+1):
        f=f'{T}/{vol}/p-{p:03d}.txt'
        if not os.path.exists(f): continue
        ls=[l.strip() for l in open(f).read().split('\n')]
        k=nz(''.join(ls))
        if k and prev and (k==prev or (len(k)>200 and k[:300]==prev[:300])): continue  # página escaneada em dobro
        prev=k; pgs.append((p,ls))
    # cabeçalhos repetidos: linhas que aparecem em >=3 páginas (ou metade) entre as 4 primeiras
    cnt=collections.Counter()
    for p,ls in pgs:
        cnt.update(set(nz(l)[:40] for l in [x for x in ls if x][:4] if len(nz(l))>3))
    hdr={k for k,v in cnt.items() if v>=max(2,len(pgs)//2) and len(pgs)>=3}
    tot=collections.Counter()
    for p,ls in pgs: tot.update(set(nz(l)[:40] for l in ls if len(nz(l))>12))
    rod={k for k,v in tot.items() if v>=3}
    hdr|={nz(h)[:40] for h in extra_hdr}
    return pgs,hdr,rod
def texto(vol,a,b,extra_hdr=(),corta=()):
    pgs,hdr,rod=paginas(vol,a,b,extra_hdr)
    linhas=[]
    for p,ls in pgs:
        for i,l in enumerate(ls):
            if not l: linhas.append(''); continue
            if nz(l)[:40] in hdr and i<6 or nz(l)[:40] in rod: continue
            if any(re.search(c,l) for c in corta): continue
            if lixo(l): continue
            l=re.sub(r'^[|!\'"“*—\-–_.,:;»«<>\s]+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9"“])','',l) if not l.startswith('-') else l
            l=re.sub(r'\s*[|]\s*$','',l).replace(' |',' ').replace('| ',' ')
            linhas.append(l)
        linhas.append('')
    # parágrafos
    pars=[];cur=''
    for l in linhas:
        if not l:
            if cur and re.search(r'[.!?:”"»)]$',cur): pars.append(cur); cur=''
            continue
        if cur.endswith('-') and l[:1].islower(): cur=cur[:-1]+l; continue
        if cur.endswith('- ') : cur=cur[:-2]+l; continue
        if cur and (len(l)<=60 and l.isupper() and not cur.isupper()):  # título no meio
            pars.append(cur); cur=l; continue
        if cur and cur.isupper() and not l.isupper() and len(cur)<70: pars.append(cur); cur=l; continue
        cur=(cur+' '+l).strip() if cur else l
    if cur: pars.append(cur)
    pars=[re.sub(r'\s+',' ',x).strip() for x in pars if len(re.sub(r'\W','',x))>2]
    return pars
if __name__=='__main__':
    vol,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
    for x in texto(vol,a,b): print('¶',x)
