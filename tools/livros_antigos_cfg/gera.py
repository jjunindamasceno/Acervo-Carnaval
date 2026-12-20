import json,re,sys
sys.path.insert(0,'/tmp/claude-0/s/434453404736/scratchpad/l88')
from limpa import texto
from cfg import CFG
ano=sys.argv[1]; out={}
for slug,c in CFG[ano].items():
    if c.get('sem_texto'):
        out[slug]=dict(arquivo=c['vol'],paginas=[c['fonteAut']]*2,texto=[],autoria=c.get('autoria'),fonteAut=c.get('fonteAut'),motivo=c['sem_texto']); continue
    ps=texto(c['vol'],*c['pp'])
    if c.get('tira'): ps=[p for p in ps if not re.search(c['tira'],p)]
    if c.get('de'):
        i=next((k for k,p in enumerate(ps) if re.search(c['de'],p)),None)
        if i is None: print('!! de não achado',slug); i=0
        else: ps=ps[i:]; ps[0]=ps[0][re.search(c['de'],ps[0]).start():]
    if c.get('ate'):
        j=next((k for k,p in enumerate(ps) if re.search(c['ate'],p) and (k>0 or re.search(c['ate'],p).start()>0)),None)
        if j is not None:
            m=re.search(c['ate'],ps[j]); ps=ps[:j]+([ps[j][:m.start()].strip()] if m.start()>0 else [])
    ps=[p for p in ps if len(re.sub(r'\W','',p))>2]
    out[slug]=dict(arquivo=c['vol'],paginas=list(c['pp']),texto=ps,autoria=c.get('autoria'),fonteAut=c.get('fonteAut'))
    print(f"== {slug} {c['pp']} {len(ps)}§ {sum(map(len,ps))}c | {ps[0][:90]} ... {ps[-1][-80:]}")
json.dump(out,open(f'/tmp/claude-0/s/434453404736/scratchpad/l88/t{ano}.json','w'),ensure_ascii=False,indent=1)
