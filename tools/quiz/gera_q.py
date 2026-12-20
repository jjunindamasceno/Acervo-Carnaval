import json, os, random, re, unicodedata
random.seed(42)
D='./site/data/'; S='tools/revisao/quiz/'
nov=json.load(open(S+'novas.json'))['fotos']; sel=json.load(open(S+'sel.json'))
CURTO={'Beija-Flor de Nilópolis':'Beija-Flor','Imperatriz Leopoldinense':'Imperatriz','Estação Primeira de Mangueira':'Mangueira','Acadêmicos do Grande Rio':'Grande Rio','Unidos de Vila Isabel':'Vila Isabel','Unidos do Viradouro':'Viradouro','Acadêmicos do Salgueiro':'Salgueiro','União da Ilha do Governador':'União da Ilha','Mocidade Independente de Padre Miguel':'Mocidade','Acadêmicos do Tatuapé':'Acadêmicos do Tatuapé'}
MASC={'Salgueiro','Paraíso do Tuiuti','Império Serrano','Império de Casa Verde','Colorado do Brás'}
def nm(n): return CURTO.get(n, n)
def art(n): return 'do' if n in MASC else 'da'
def sem(s): return unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()
def ano_dir(uf,a): return D+(f'sp-{a}' if uf=='SP' else str(a))+'/'
def escolas(uf,a):
    p=ano_dir(uf,a)+'index.json'
    if not os.path.exists(p): return []
    return [e for n in json.load(open(p))['noites'] for e in n['escolas']]
def pos(uf,a,slug):
    p=ano_dir(uf,a)+'classificacao.json'
    if not os.path.exists(p): return None
    c=json.load(open(p)).get(slug); return c and c.get('pos')
def acha(uf,a,e):
    k=sem(e).replace('-',' ').split()
    for x in escolas(uf,a):
        s=sem(x['slug']).replace('-',' ')
        if e=='tijuca':
            if 'unidos da tijuca' in s: return x
            continue
        if all(w in s for w in k) or (e=='tijuca' and 'unidos da tijuca' in s) or (e=='rosas' and 'rosas' in s) or (e=='dragoes' and 'dragoes' in s) or (e=='gavioes' and 'gavioes' in s) or (e=='mancha' and 'mancha' in s) or (e=='tatuape' and 'tatuape' in s) or (e=='camisa-verde' and 'camisa' in s): return x
def limpa(t): return re.sub(r'[”"“]+\.?$','',t.strip()).strip()
def historico(uf,slug):
    anos=[]
    for a in range(1990,2027):
        for x in escolas(uf,a):
            if x['slug']==slug and x.get('enredo'): anos.append((a,limpa(x['enredo'])))
    return anos
FORA={'SPFileVaiVai2015webp'}           # ano e autoria conflitantes no Commons: fica de fora
ANO_FIX={'SPFileGavioesdaFiel201502140005682x1024jpg':2015}   # nome do arquivo: 14/02/2015
SEM_ANO={'SPFileGaviõesdaFieljpg'}       # ano não confirmado: só a pergunta da escola
out=[]; tipos=['escola','enredo','escola','ano']; k=0
for i in sel:
    f=nov[i]
    if f['id'] in FORA: continue
    uf=f['id'][:2]; a=ANO_FIX.get(f['id'],f['ano']); semano=f['id'] in SEM_ANO
    x=None if semano else acha(uf,a,f['e'])
    if x is None and not semano:
        # escola fora do Grupo Especial naquele ano: pega o nome de outro ano
        for b in range(a-15,a+15):
            x2=acha(uf,b,f['e'])
            if x2: nome=nm(x2['nome']); break
        ge=False
    elif semano:
        for b in range(2000,2027):
            x2=acha(uf,b,f['e'])
            if x2: nome=nm(x2['nome']); break
        ge=False
    else:
        nome=nm(x['nome']); ge=True
    cred=f['cred'] or 'Riotur'
    credito=('Foto: '+re.sub(r'\s*\|\s*',' / ',cred).replace('Fernado','Fernando')) if uf=='RJ' else 'Foto: '+cred
    if uf=='RJ' and 'Riotur' not in credito and 'Rio Carnaval' not in credito: credito+=' / Rio Carnaval'
    credito=re.sub(r'^Foto: - ','Foto: ',credito)
    if ge:
        p=pos(uf,a,x['slug'])
        res=('Foi campeã naquele ano.' if p==1 else f'Terminou em {p}º lugar naquele ano.') if p else ''
        if uf=='RJ':
            onde=('Foto do Desfile das Campeãs ' if f.get('campe') else 'Foto do desfile oficial do Grupo Especial ')+f"{art(nome)} {nome} em {a}"
        else:
            onde=f"Foto do desfile {art(nome)} {nome} no Anhembi em {a}"
            res=res.replace('naquele ano','no Grupo Especial')
        cur=f"{onde}, com o enredo “{limpa(x['enredo'])}”. {res}".strip()
    elif semano:
        cur=f"Foto de um desfile {art(nome)} {nome} no Anhembi."
    else:
        cur=f"Foto do desfile {art(nome)} {nome} no Anhembi em {a}. Naquele ano a escola não estava no Grupo Especial."
    t=tipos[k%4] if ge else 'escola'; k+=1
    if t=='enredo':
        h=[e for b,e in historico(uf,x['slug']) if b!=a and sem(e)!=sem(limpa(x['enredo']))]
        if len(h)<3: t='ano'
        else: q=f"Qual era o enredo {art(nome)} {nome} neste desfile?"; ops=[limpa(x['enredo'])]+random.sample(h,3); niv='dificil'
    if t=='ano':
        h=sorted({b for b,_ in historico(uf,x['slug']) if b!=a and b!=2021}, key=lambda b:(abs(b-a),b))
        q=f"Em que ano foi este desfile {art(nome)} {nome}?"; ops=[str(a)]+[str(b) for b in h[:3]]; niv='dificil'
        if len(ops)<4: t='escola'
    if t=='escola':
        ano_ref=a if not semano else 2026
        outros=[nm(e['nome']) for e in escolas(uf,ano_ref) if nm(e['nome'])!=nome] or [nm(e['nome']) for e in escolas(uf,2026) if nm(e['nome'])!=nome]
        q="De qual escola é este desfile?"; ops=[nome]+random.sample(outros,3); niv='medio'
    o={"id":uf+'foto'+(f['id'][2:] if uf=='RJ' else 'n'+str(i)),"estado":uf,"tipo":"foto","categoria":"Fotos"}
    if not semano: o["ano"]=a
    o.update({"imagem":f['c'],"credito":credito,"link":f['link'],"fonte":f['fonte'],"curiosidade":cur,"nivel":niv,"pergunta":q,"opcoes":ops,"correta":0})
    out.append(o)
json.dump(out,open(S+'novas_q.json','w'),ensure_ascii=False,indent=0)
for o in out: print(o['id'],o.get('ano'),o['credito'][:35],'|',o['pergunta'][:50],o['opcoes'],'|',o['curiosidade'][:150])
print(len(out))
