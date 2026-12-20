import json,re,unicodedata,html
D='tools/revisao/quiz/'
sa=lambda t: unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower()
# ---------- RJ
r=json.load(open(D+'rj.json'))
for fn in ['rj2.json','rj3.json']:
    try:
        for k,v in json.load(open(D+fn)).items(): r[k]['fotos']+=v['fotos']
    except FileNotFoundError: pass
excl=set()
s=open('/home/user/quiz-carnaval/curadoria.html').read()
C=json.loads(re.search(r'const D = (\{.*?\});\n',s,re.S).group(1)); excl|={f[0] for f in C['fotos']}
excl|=set(re.findall(r'"id": "RJfoto(\d+)"',open('./site/quiz/perguntas-fotos.js').read()))
ESC=[('beija-flor','Beija-Flor',r'beija.?flor'),('mangueira','Mangueira',r'mangueira'),('portela','Portela',r'portela'),('salgueiro','Salgueiro',r'salgueiro'),('imperatriz','Imperatriz',r'imperatriz'),('mocidade','Mocidade',r'mocidade'),('vila-isabel','Vila Isabel',r'vila isabel'),('imperio-tijuca','Império da Tijuca',r'imperio da tijuca'),('tijuca','Unidos da Tijuca',r'unidos da tijuca|\btijuca\b'),('viradouro','Viradouro',r'viradouro'),('grande-rio','Grande Rio',r'grande rio'),('tuiuti','Paraíso do Tuiuti',r'tuiuti'),('imperio-serrano','Império Serrano',r'imperio serrano'),('uniao-da-ilha','União da Ilha',r'uniao da ilha'),('sao-clemente','São Clemente',r'sao clemente'),('upm','Unidos de Padre Miguel',r'padre miguel')]
def escola(t):
    t=sa(t)
    for e,n,rx in ESC:
        if re.search(rx,t): return e,n
gr={}; seen=set()
for k,v in r.items():
    if '2010' in v['titulo']: continue
    campe=bool(re.search('(?i)campe',v['titulo'])); a=int(re.search(r'(20\d\d)',v['titulo']).group(1))
    fixa=escola(v['titulo'])
    for f in v['fotos']:
        if f['id'] in excl or f['id'] in seen: continue
        e=fixa or escola(f['t'])
        if not e: continue
        seen.add(f['id'])
        cred=re.sub(r'^.*?Fotos?:?\s*','',f['t']).strip(' |') if re.search('(?i)foto',f['t']) else ''
        g=f"{e[1]} · {'Desfile das Campeãs' if campe else 'Grupo Especial'} {a}"
        gr.setdefault(('RJ',-a,g),[]).append(dict(id='RJ'+f['id'],e=e[0],ano=a,n=f['n'],c=f['c'],cred=cred,link=f"https://www.flickr.com/photos/{v['owner']}/{f['id']}/",fonte=f"Flickr {'Riotur' if v['owner']=='riotur' else 'Rio Carnaval (Liesa)'} – álbum “{v['titulo']}”",campe=campe))
# ---------- SP
sp=json.load(open('./tools/revisao/quiz/sp.json'))
s=open('/home/user/quiz-carnaval/curadoria-sp.html').read()
C=json.loads(re.search(r'const D = (\{.*?\});\n',s,re.S).group(1))
exsp={f[0] for f in C['fotos']}|set(re.findall(r'"link": "([^"]+)"',open('./site/quiz/perguntas-fotos-sp.js').read()))
norm=lambda u: re.sub(r'%28','(',re.sub(r'%29',')',u or ''))
exsp={norm(u) for u in exsp}
for e,v in sp.items():
    for f in v['fotos']:
        if norm(f['page']) in exsp or not f['c']: continue
        a=f['ano']
        g=f"{v['nome']} · {a or 'ano não informado'}"
        gr.setdefault(('SP',-(a or 0),g),[]).append(dict(id='SP'+re.sub(r'\W','',f['t'])[:60],e=e,ano=a,n=f['n'],c=f['c'],cred=f"{f['autor']} / {f['lic']} (Wikimedia Commons)",link=f['page'],fonte='Wikimedia Commons',desc=f.get('desc','')))
grupos=sorted(gr.items(),key=lambda x:(x[0][0],x[0][2].split(' · ')[0],x[0][1]))
fotos=[];G=[]
for (uf,_,g),fs in grupos:
    G.append([uf,g,len(fotos),len(fotos)+len(fs)]); fotos+=fs
print('RJ',sum(1 for f in fotos if f['id'].startswith('RJ')),'SP',sum(1 for f in fotos if f['id'].startswith('SP')),'grupos',len(G))
json.dump(dict(fotos=fotos,grupos=G),open(D+'novas.json','w'),ensure_ascii=False)
