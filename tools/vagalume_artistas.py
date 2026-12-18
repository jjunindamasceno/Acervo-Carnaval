# Uso: copie para uma pasta de cache (ex.: $SCRATCH/vagalume) e rode lá; depois VAGALUME=<pasta>/letras.json python3 tools/estrofes_letras.py site --grava
"""Descobre as páginas de escolas de samba no Vagalume (BFS pelos 'related' + palpites de endereço)."""
import json,os,re,subprocess,time,unicodedata,glob
UA="AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
D=os.path.dirname(os.path.abspath(__file__)); C=os.path.join(D,'art'); os.makedirs(C,exist_ok=True)
def norm(s): return re.sub(r'[^a-z0-9]+','',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower())
def get_art(u):
    u=u.strip('/');f=os.path.join(C,u+'.json')
    if os.path.exists(f): 
        t=open(f).read(); return json.loads(t) if t.startswith('{') else None
    r=subprocess.run(['curl','-s','-A',UA,f'https://www.vagalume.com.br/{u}/index.js'],capture_output=True).stdout.decode('utf-8','replace')
    time.sleep(0.35)
    open(f,'w').write(r if r.startswith('{') else '')
    try: return json.loads(r)
    except: return None
# escolas do acervo
esc={}
for f in glob.glob('/home/user/abre-alas/site/data/*/*.json'):
    b=os.path.basename(f)
    if b in('index.json','classificacao.json','apuracao.json') or not re.search(r'\d{4}',f.split('/')[-2]): continue
    try: e=json.load(open(f))
    except: continue
    if isinstance(e,dict) and e.get('nome'): esc.setdefault(b[:-5],e['nome'])
print(len(esc),'escolas')
fila=[]
for s,n in esc.items():
    sn=re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',n).encode('ascii','ignore').decode().lower()).strip('-')
    for c in [f'g-r-e-s-{s}',s,f'g-r-e-s-{sn}',sn,f'g-r-c-e-s-{s}',f'escola-de-samba-{s}']: fila.append(c)
vistos=set();achados={}
while fila:
    u=fila.pop(0)
    if u in vistos or not u: continue
    vistos.add(u)
    d=get_art(u)
    if not d or 'artist' not in d: continue
    a=d['artist']
    gen=[g['name'] for g in a.get('genre',[]) or []]
    achados[u]={'desc':a['desc'],'gen':gen,'n':len((a.get('lyrics') or {}).get('item',[]))}
    if any('Samba' in g for g in gen):
        for r in a.get('related',[]) or []:
            v=r.get('url','').strip('/')
            if v and v not in vistos and len(vistos)<900: fila.append(v)
json.dump(achados,open(os.path.join(D,'artistas.json'),'w'),ensure_ascii=False,indent=0)
print(len(vistos),'testados',len(achados),'achados')
