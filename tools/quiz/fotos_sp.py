import json,re,os,unicodedata
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commons import api,membros
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','revisao','quiz'); os.makedirs(D,exist_ok=True)
ESC={'Barroca Zona Sul':'barroca','Camisa Verde e Branco':'camisa-verde','Colorado do Brás':'colorado','Dragões da Real':'dragoes','Gaviões da Fiel':'gavioes','Estrela do Terceiro Milênio':'estrela','Império de Casa Verde':'imperio-cv','Independente Tricolor':'independente','Mancha Verde':'mancha','Mocidade Alegre':'mocidade-alegre','Nenê de Vila Matilde':'nene','Unidos do Peruche':'peruche','Pérola Negra':'perola','Rosas de Ouro':'rosas','Acadêmicos do Tatuapé':'tatuape','Tom Maior':'tom-maior','Torcida Jovem':'torcida-jovem','Acadêmicos do Tucuruvi':'tucuruvi','Vai-Vai':'vai-vai','Unidos de Vila Maria':'vila-maria','X-9 Paulistana':'x9','Águia de Ouro':'aguia'}
CHAVE={'barroca':'barroca','camisa-verde':'camisa verde','colorado':'colorado','dragoes':'dragoes da real','gavioes':'gavioes','estrela':'estrela do terceiro','imperio-cv':'imperio de casa verde','independente':'independente','mancha':'mancha verde','mocidade-alegre':'mocidade alegre','nene':'nene','peruche':'peruche','perola':'perola negra','rosas':'rosas de ouro','tatuape':'tatuape','tom-maior':'tom maior','torcida-jovem':'torcida jovem','tucuruvi':'tucuruvi','vai-vai':'vai','vila-maria':'vila maria','x9':'x-9','aguia':'aguia de ouro'}
sa=lambda t: unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower()
tag=lambda t: re.sub('<[^>]+>','',t or '').strip()
RUIM=re.compile(r'(?i)logo|bandeira|flag|quadra|sede|headquarter|mapa|coat|brasao|escudo|ensaio|rehears|feijoada|apura|camiseta|fachada|copa am|presidente|jair|lula|doria|alckmin|haddad|prefeit|governador|coletiva|entrevista|ministro|selo')
cats=membros("Category:Samba schools of São Paulo",'subcat')
res={}
for cat in cats:
    nome=next((n for n in ESC if n.lower() in cat.lower()),None)
    if not nome: continue
    e=ESC[nome]; off=0; out=[]
    while off is not None and off<600:
        j=api(action='query',generator='search',gsrsearch=f'deepcat:"{cat[9:]}" filetype:bitmap',gsrnamespace=6,gsrlimit=50,gsroffset=off,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=960,iiextmetadatafilter='Artist|LicenseShortName|DateTimeOriginal|ImageDescription')
        for p in j.get('query',{}).get('pages',{}).values():
            ii=p['imageinfo'][0]; m={k:v['value'] for k,v in ii.get('extmetadata',{}).items()}
            t=p['title']; desc=tag(m.get('ImageDescription','')); txt=sa(t+' '+desc)
            if RUIM.search(txt): continue
            if CHAVE[e] not in txt and sa(nome) not in txt: continue
            ano=re.search(r'(19[6-9]\d|20[0-2]\d)',(m.get('DateTimeOriginal','')+' '+t))
            out.append(dict(t=t,page=ii.get('descriptionurl'),n=ii.get('thumburl','').split('?')[0].replace('/960px-','/330px-'),c=ii.get('thumburl','').split('?')[0],autor=tag(m.get('Artist',''))[:80],lic=m.get('LicenseShortName',''),ano=int(ano.group(1)) if ano else None,desc=desc[:200]))
        off=j.get('continue',{}).get('gsroffset')
    res[e]=dict(nome=nome,fotos=out); print(nome,len(out),flush=True)
    json.dump(res,open(D+'/sp.json','w'),ensure_ascii=False)
