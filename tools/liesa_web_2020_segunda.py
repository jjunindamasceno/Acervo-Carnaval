import json,re,sys
P=json.load(open(sys.argv[1])); S=sys.argv[2]
B="https://liesa.org.br/memoria/outros-carnavais/2020/"
idx19={e['slug']:e for n in json.load(open(f'{S}/data/2019/index.json'))['noites'] for e in n['escolas']}
ordem="sao-clemente vila-isabel salgueiro unidos-da-tijuca mocidade beija-flor".split()
idx=json.load(open(f'{S}/data/2020/index.json'))
idx['noites']=[n for n in idx['noites'] if n['id']!='segunda']
img=json.load(open(f'{S}/data/imagens.json'))
escolas=[]
for k,s in enumerate(ordem,1):
    p=P[s]; f=dict(p['ficha'])
    tit=p['enredo'][0].strip('“”" ')
    enredo=f.get('Enredo 2020',tit).strip('“”" ')
    sin=p['enredo'][1:]
    carn=f.get('Carnavalesco') or f.get('Carnavalescos')
    carn={'beija-flor':'Alexandre Louzada e Cid Carvalho'}.get(s,carn)  # assinatura do texto do enredo; a ficha LIESA lista a comissão
    import os; capa=f'img/2020/{s}/capa-enredo.webp' if os.path.exists(f'{S}/{"img/2020/"+s}/capa-enredo.webp') else None
    sm=p['samba']; aut=next(x for x in sm if x.startswith('Autores:')).split(':',1)[1].strip()
    aut=re.sub(r'\s+,',',',aut)
    inter=next((x for x in sm if x.startswith('Intérprete')),':').split(':',1)[1].strip()
    i0=max(i for i,x in enumerate(sm) if x.startswith(('Autores:','Intérprete')))+1
    letra=[l for b in sm[i0:] if not b.startswith('Copyright') for l in b.split('\n')]
    nome=idx19[s]['nome']
    prof=[f"{a}: {b}" for a,b in p['ficha'] if a not in('Quadra','Barracão','Centro Cultural','Site')]
    d={"nome":nome,"slug":s,"nomeLivro":nome,"presidente":f.get('Presidente',''),"cores":idx19[s]['cores'],
       "enredo":enredo,"carnavalesco":carn,"capa":capa,"logo":None,"paginaInicial":None,"paginaFinal":None,"paginas":{},
       "historico":[],"sinopse":sin,"justificativa":[],"pesquisa":[],"roteiro":[],"roteiroTexto":[],"alegorias":[],"fantasias":[],"casais":[],
       "samba":{"ficha":[f"Autores: {aut}",f"Intérprete: {inter}"],"autores":aut,"interprete":inter,"letra":letra,"notas":[],"justificativa":[]},
       "ficha":{"profissionais":prof},"links":{},"modelo":"web","noite":"segunda","noiteNome":"Segunda-feira","ordem":k,"pdf":None,
       "web":{"escola":B+s+"/","sinopse":B+s+"/enredo.html","samba":B+s+"/samba-enredo.html",
              "nota":"Conteúdo publicado na memória da LIESA, a partir do material divulgado à imprensa. O Livro Abre-Alas de segunda-feira (PDF) está corrompido no site da LIESA."}}
    json.dump(d,open(f'{S}/data/2020/{s}.json','w'),ensure_ascii=False,indent=1)
    esc=(img.get('2026',{}).get(s,{}) or {}).get('escudo') or f"fotos/acervo/{s}/escudo.webp"
    img["2020"].setdefault(s,{})["escudo"]=esc
    escolas.append({"slug":s,"nome":nome,"enredo":enredo,"carnavalesco":carn,"cores":idx19[s]['cores'],"capa":capa,"ordem":k})
    print(s,enredo,'|',carn,'|',len(sin),'par',len(letra),'versos',esc)
idx['noites'].append({"id":"segunda","nome":"Segunda-feira","pdf":None,"pagina":B+"escolas.html",
  "aviso":"O Livro Abre-Alas desta noite está corrompido no site da LIESA (arquivo vazio). Sinopses, sambas e fichas vêm das páginas de cada escola na memória da LIESA.","escolas":escolas})
json.dump(idx,open(f'{S}/data/2020/index.json','w'),ensure_ascii=False,indent=1)
json.dump(img,open(f'{S}/data/imagens.json','w'),ensure_ascii=False,indent=1)
