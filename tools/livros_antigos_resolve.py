import json,re,glob,os,sys
sys.path.insert(0,'/home/user/abre-alas/tools')
from livros_antigos_aplica import parecidos, limpa_nome
D='/tmp/claude-0/s/434453404736/scratchpad/drive'; S='/home/user/abre-alas/site/data'
APLICA='--aplica' in sys.argv
ANOS=[a for a in sys.argv[1:] if a.isdigit()]  # só estes anos (vazio: todos)
SKIP={('1995','viradouro'):'*',('1999','grande-rio'):'Autor do enredo',('2006','viradouro'):'Direção de harmonia',
      ('2004','porto-da-pedra'):'carnavalesco',('2005','caprichosos-de-pilares'):'carnavalesco'}
OVR={('2000','viradouro','Direção de harmonia'):'Equipe de Harmonia e Evolução (sem diretor de harmonia)',
     ('2001','viradouro','Direção de harmonia'):'Equipe de Harmonia e Evolução (sem diretor de harmonia)',
     ('1993','grande-rio','Direção de harmonia'):'Laíla (supervisão)',
     ('2004','imperio-serrano','Direção de bateria'):'Mestre Átila',
     ('1998','uniao-da-ilha','Direção de harmonia'):'Ari da Silva Filho (Arizinho)',
     ('2003','academicos-de-santa-cruz','Direção de bateria'):'Marcos Cordeiro Ramos (Marquinhos)',
     ('2004','portela','Direção de bateria'):'Arnaldo Manoel de Jesus',
     ('2002','imperio-serrano','carnavalesco'):'Ernesto Nascimento'}
CAMPO={'Direção de bateria':'diretor_bateria','Direção de harmonia':'diretor_harmonia','Autor do enredo':'autores_enredo'}
def cap(v):
    v=v.strip(' .;,|')
    if v.isupper() or sum(w.isupper() and len(w)>2 for w in v.split())>=2:
        v=' '.join(w.lower() if w.lower() in ('de','da','do','das','dos','e') else w[:1]+w[1:].lower() for w in v.split())
    return v.replace(' & ',' e ')
def pessoa(v):
    v=re.sub(r'\s*\|?\s*\d[\dz]?\s*(anos?\b.*)?$','',v,flags=re.I).strip()
    v=re.sub(r'^[\'"‘’`\s]+','',v); v=re.sub(r'^Coreógrafa da Agremiação\s*—\s*','',v); v=re.sub(r'\(\s+','(',re.sub(r'\s+\)',')',v))
    v=v.replace('conceição','Conceição')
    v=re.sub(r'\s+e$','',v)
    v=re.sub(r'\s*[—-]\s*["“”]([^"“”]+)["“”]',r' (\1)',v)
    return cap(v)
ext={}
for f in glob.glob(f'{D}/x*.json'):
    try: ext[f[-9:-5]]=json.load(open(f))
    except: pass
log=[]
for rf in sorted(glob.glob('/home/user/abre-alas/tools/revisao/livros-*.txt')):
    ano=rf[-8:-4]
    if ANOS and ano not in ANOS: continue
    for l in open(rf):
        m=re.match(r'([a-z0-9-]+): (.+?) — acervo «(.*)», livro «(.*)»',l.strip())
        if not m: continue
        slug,rot,ac,lv=m.groups()
        sk=SKIP.get((ano,slug))
        if sk=='*' or sk==rot: log.append(f'{ano} {slug} {rot}: mantido (leitura errada do livro conferida)'); continue
        if rot in ('presidente','intérprete'): continue   # presidente já feito; intérprete tratado à parte
        fn=f'{S}/{ano}/{slug}.json'; e=json.load(open(fn)); prof=e.setdefault('ficha',{}).setdefault('profissionais',[])
        c=ext[ano][slug]['campos']
        def troca(prefixos,novo,depois=None):
            i=next((k for k,p in enumerate(prof) if any(p.lower().startswith(x) for x in prefixos)),None)
            if i is None: prof.append(novo)
            else: prof[i]=novo
        if rot=='Responsável pela comissão de frente':
            resp=pessoa(c.get('comissao_resp') or lv); coreo=pessoa(c['coreografo']) if c.get('coreografo') and c['coreografo'].strip().lower()!='estilista' else None
            antigo=ac.split(':',1)[1].strip()
            troca(['responsável pela comissão'],f'Responsável pela comissão de frente: {resp}')
            if coreo: troca(['coreografia da comissão'],f'Coreografia da comissão de frente: {coreo}')
            elif not parecidos(antigo,resp): troca(['coreografia da comissão'],f'Coreografia da comissão de frente (outra fonte): {antigo}')
            log.append(f'{ano} {slug} comissão: resp «{resp}» coreo «{coreo or ("outra fonte: "+antigo if not parecidos(antigo,resp) else "-")}» (antes «{antigo}»)')
        elif rot in ('1º mestre-sala','1ª porta-bandeira'):
            if any(x.startswith(f'{ano} {slug} casal') for x in log): continue
            antigo=ac.split(':',1)[1].strip(); pa=antigo.split(' e ',1)+['']
            pb=pessoa(c['porta_bandeira']) if c.get('porta_bandeira') else pa[0]
            ms=pessoa(c['mestre_sala']) if c.get('mestre_sala') else pa[1]
            def apel(novo,velho):
                import unicodedata
                n=lambda t: unicodedata.normalize('NFD',t).encode('ascii','ignore').decode().lower()
                novo=novo.replace('Glaudinho','Claudinho'); mm=re.match(r'^(.*) \(([^)]+)\)$',novo); novo=mm.group(1) if mm and mm.group(2) in mm.group(1) else novo
                if velho and re.search(r'(inho|inha)s?$',velho) and n(novo)[:3]==n(velho)[:3] and '(' not in novo and n(velho)!=n(novo): novo=f'{novo} ({velho})'
                return novo
            pb,ms=apel(pb,pa[0].strip()),apel(ms,pa[1].strip())
            troca(['1º casal'],f'1º casal de mestre-sala e porta-bandeira: {pb} e {ms}')
            log.append(f'{ano} {slug} casal: «{pb} e {ms}» (antes «{antigo}»)')
        elif rot in CAMPO or rot=='carnavalesco':
            v=OVR.get((ano,slug,rot)) or cap(limpa_nome(c.get(CAMPO.get(rot,'carnavalesco')) or lv))
            if rot=='carnavalesco':
                e['carnavalesco']=v; e.setdefault('fontesCampos',{})['carnavalesco']={'url':e['livro']['url'],'rotulo':'Livro Abre-Alas','nome':f'LIESA, Livro Abre-Alas {ano}, capa da escola (p. {e["livro"]["paginaInicial"]} do volume escaneado)'}
                e.setdefault('_manual',{})['carnavalesco']=True
                troca(['carnavalesco'],f'Carnavalesco: {v}')
            else: troca([rot.lower()],f'{rot}: {v}')
            log.append(f'{ano} {slug} {rot}: «{v}» (antes «{ac.split(":",1)[-1].strip()}»)')
        else:
            log.append(f'{ano} {slug} {rot}: ??? {lv}'); continue
        e['_livroVence']=True
        if APLICA:
            ind=1 if open(fn).read(3).startswith('{\n ') else None
            json.dump(e,open(fn,'w'),ensure_ascii=False,indent=ind); open(fn,'a').write('\n')
print('\n'.join(log))
