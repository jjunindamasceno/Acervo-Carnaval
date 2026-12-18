# Uso: copie para uma pasta de cache (ex.: $SCRATCH/vagalume) e rode lá; depois VAGALUME=<pasta>/letras.json python3 tools/estrofes_letras.py site --grava
"""Baixa do Vagalume a letra de cada samba do acervo que ainda está sem divisão de estrofes."""
import json,os,re,subprocess,time,unicodedata,glob,html
UA="AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
D=os.path.dirname(os.path.abspath(__file__)); C=os.path.join(D,'art'); L=os.path.join(D,'letras'); os.makedirs(L,exist_ok=True)
def norm(s): return re.sub(r'[^a-z0-9]+','',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower())
PREF=re.compile(r'^(grcses|grcees|gres|grcse|sres|acesm|grbc|gremiorecreativoescoladesamba|escoladesamba|sociedaderecreativa)')
art={}
for f in glob.glob(C+'/*.json'):
    t=open(f).read()
    if not t.startswith('{'): continue
    a=json.loads(t)['artist']
    if not any('Samba' in g['name'] for g in a.get('genre') or []): continue
    art[os.path.basename(f)[:-5]]=a
print(len(art),'artistas de samba')
def artista(nome,slug):
    alvo=[norm(nome),norm(slug.replace('-',' '))]
    best=None
    for u,a in art.items():
        n=PREF.sub('',norm(a['desc']))
        if n in alvo or PREF.sub('',norm(u)) in alvo: return u,a
    return None,None
def get(u):
    return subprocess.run(['curl','-s','-A',UA,'https://www.vagalume.com.br'+u],capture_output=True).stdout.decode('utf-8','replace')
pend=[]
for f in sorted(glob.glob('/home/user/abre-alas/site/data/*/*.json')):
    k=f.split('/')[-2]
    if not re.search(r'\d{4}',k): continue
    try: e=json.load(open(f))
    except: continue
    if not isinstance(e,dict) or not isinstance(e.get('samba'),dict): continue
    Lt=e['samba'].get('letra') or []
    if not Lt or any('\n' in x for x in Lt) or any(not x.strip() for x in Lt): continue
    pend.append((k,os.path.basename(f)[:-5],e.get('nome','')))
print(len(pend),'sambas sem estrofes')
ok=sem_art=sem_ano=0;cache={}
cf=os.path.join(D,'letras.json')
if os.path.exists(cf): cache=json.load(open(cf))
for k,s,n in pend:
    ano=re.search(r'\d{4}',k).group()
    u,a=artista(n,s)
    if not a: sem_art+=1; continue
    its=[x for x in (a.get('lyrics') or {}).get('item',[]) if re.search(rf'\b{ano}\b',x['desc'])]
    if not its: sem_ano+=1; continue
    for x in its[:3]:
        url=x['url'].replace('\\','')
        if url in cache: continue
        t=get(url); time.sleep(0.35)
        m=re.search(r'<div id=lyrics[^>]*>(.*?)</div>',t,re.S)
        cache[url]=html.unescape(re.sub(r'<(?!br)[^>]+>','',re.sub(r'<br\s*/?>','\n',m.group(1)))) if m else ''
    cache.setdefault('_mapa',{})[f'{k}/{s}']=[x['url'].replace('\\','') for x in its[:3]]
    ok+=1
    if ok%50==0: json.dump(cache,open(cf,'w'),ensure_ascii=False)
json.dump(cache,open(cf,'w'),ensure_ascii=False)
print('com letra',ok,'sem artista',sem_art,'sem ano',sem_ano)
