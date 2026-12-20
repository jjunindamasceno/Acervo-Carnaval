import json,sys,re
sys.path.insert(0,'/home/user/abre-alas/tools'); sys.path.insert(0,'/tmp/claude-0/s/434453404736/scratchpad/l88')
import livros_antigos_extrai as X, livros_antigos_aplica as A
from seg import segs
ano=sys.argv[1]; T='/tmp/claude-0/s/434453404736/scratchpad/drive/txt'
res={}; cache={}
PART={"de","da","do","das","dos","e","a","o","com"}
def nomes(v):
    return " ".join(w.lower() if w.lower() in PART and i else re.sub(r"(^|[(\-'’])(\w)",lambda m:m.group(1)+m.group(2).upper(),w.lower()) for i,w in enumerate(v.split(" ")))
LAB=[("carnavalesco",r"CARNAVALESCO\(?S?\)?$"),("autores_enredo",r"(AUTOR|DR|OR)\(?ES\)? DO ENREDO$"),("autores_sinopse",r"\(?ES\)? DA SINOPSE"),
     ("roteiro_por",r"ELABORADOR|ORADOR\(ES\) DO ROTEIRO|DO ROTEIRO DO DESFILE"),("figurinista",r"FIGURINISTA|CRIADOR DAS FANTASIAS"),("cenografo",r"CEN[ÓO]GRAFO|CRIADOR DAS ALEGORIAS"),
     ("autores_samba",r"\(?ES\)? DO SAMBA.ENREDO$"),("puxador",r"PUXADOR"),("presidente",r"^PRESIDENTE$"),("diretor_carnaval",r"DIRETOR GERAL DE CARNAVAL"),("enredo_t",r"^ENREDO$"),("acomp",r"ACOMPANHANTES")]
def ficha1(ls):
    out={};cur=None
    for l in ls:
        l=l.strip(' |').strip()
        if not l: continue
        k=next((k for k,rx in LAB if re.search(rx,l.upper())),None)
        if k: cur=k; out.setdefault(k,[]); continue
        if cur and len(out[cur])<2: out[cur].append(l)
    return {k:' '.join(v) for k,v in out.items() if v and k not in ('acomp','enredo_t')}
for slug,v,a,b in segs(ano):
    if v not in cache: cache[v]=X.ler(T,v)
    pags=cache[v]; ps=[p for p in range(a,b+1) if p in pags]
    tipos={p:X.tipo_pagina(pags[p]) for p in ps}
    for p in ps:
        topo=[X.norm(l) for l in pags[p] if l.strip()][:3]
        if any(t.startswith('historico da escola') for t in topo): tipos[p]=('fora',None)
    tipos[ps[0]]=('capa',None)
    r=X.escola(slug,ps,tipos,pags); r['arquivo']=v; res[slug]=r
    r['fichas']={}  # 1990–91: várias fichas por página; a divisão automática por quesito não é confiável
    r['campos']={k:v for k,v in r['campos'].items() if not re.fullmatch(r'\W*(enredo|presidente|carnavalesco\(?s?\)?)\W*',v.strip(),re.I)}
    f1=next((p for p in ps if re.search(r'FICHA T',' '.join(pags[p][:9])) and re.search(r'SINOPSE DO ENREDO',' '.join(pags[p]))),None)
    if f1:
        F=ficha1(pags[f1]); r['ficha1']=F; r['ficha1_pag']=f1
        for k in list(F):
            if re.fullmatch(r'(os mesmos|idem|o mesmo)\.?',F[k].strip().lower()) and F.get('carnavalesco'): F[k]=F['carnavalesco']
            if F[k].isupper(): F[k]=nomes(F[k])
        for k,v in F.items():
            if k in ('autores_enredo','autores_sinopse','roteiro_por','carnavalesco','figurinista','cenografo','diretor_carnaval'): r['campos'][k]=v
    print(slug, v, ps[0], ps[-1], r['secoes'], len(r['historico']), len(r['justificativa']), len(r['roteiro']), r.get('ficha1'), file=sys.stderr)
from cfg9091 import H,F
from limpa import texto
def corta(vol,a,b,de,ate):
    ps=texto(vol,a,b)
    if de:
        i=next((k for k,p in enumerate(ps) if re.search(de,p)),None)
        if i is None: print('!! de',vol,a,de,file=sys.stderr); return []
        ps=ps[i:]; m=re.search(de,ps[0]); ps[0]=ps[0][m.start():]
        # tira o título da seção
        ps[0]=re.sub(r'^[A-ZÁÉÍÓÚÂÊÔÃÕÇ ]{6,60}(DO ENREDO|DO ENREDO:)\s*','',ps[0]).strip()
    if ate:
        j=next((k for k,p in enumerate(ps) if re.search(ate,p) and (k>0 or re.search(ate,p).start()>0)),None)
        if j is not None:
            m=re.search(ate,ps[j]); ps=ps[:j]+([ps[j][:m.start()].strip()] if m.start()>0 else [])
    ps=[re.sub(r'^[\s:;,.\-—]+','',p) for p in ps]
    ps=[p for p in ps if len(re.sub(r'\W','',p))>2]
    while ps and (len(ps[-1])<12 and len(ps[-1].split())<3 or ruim(ps[-1])): ps.pop()
    return ps
import collections,os
VOC=collections.Counter()
for v_ in os.listdir(T):
    if v_[:4].isdigit():
        for f_ in os.listdir(f'{T}/{v_}'): VOC.update(w.lower() for w in re.findall(r'[A-Za-zÀ-ÿ]{3,}',open(f'{T}/{v_}/{f_}').read()))
def ruim(p):
    ws=[w.lower() for w in re.findall(r'[A-Za-zÀ-ÿ]{3,}',p)]
    return len(ws)>=2 and sum(VOC[w]>=15 for w in ws)/len(ws)<.5
for slug,c in H.get(ano,{}).items():
    r=res[slug]
    for k in ('hist','just'):
        if k in c:
            a,b,de,ate=c[k]; r['historico' if k=='hist' else 'justificativa']=corta(r['arquivo'],a,b,de,ate); r['secoes']['historico' if k=='hist' else 'justificativa']=a
        elif k=='just': r['justificativa']=[]
    for k,v in F.get(ano,{}).get(slug,{}).items():
        if v is None: r['campos'].pop(k,None); (r.get('ficha1') or {}).pop(k,None)
        else: r['campos'][k]=v; r.setdefault('ficha1',{})[k]=v
    print(f"## {slug}: hist {len(r['historico'])}§ {r['historico'][0][:70] if r['historico'] else ''} ... {r['historico'][-1][-60:] if r['historico'] else ''} | just {len(r['justificativa'])}§", file=sys.stderr)
json.dump(res,open(f'/tmp/claude-0/s/434453404736/scratchpad/drive/x{ano}.json','w'),ensure_ascii=False,indent=1)
