#!/usr/bin/env python3
"""Sinopses oficiais publicadas pelo CARNAVALESCO e pela Liga-SP (32 desfiles, 2020–2026).
Uso: rodar na pasta com sin/todos.json (posts baixados da API WordPress dos dois sites). GRAVA=1 grava.
Os intervalos de linhas de C foram conferidos à mão: sinopse, justificativa, créditos/referências."""
import json,re,html,os,sys
P=json.load(open('sin/todos.json')); D=os.environ.get('SITE_DATA','site/data/')
G=os.environ.get('GRAVA')
# chave: (post, sinopse[(a,b)...], justificativa, pesquisa/créditos)
C={
'ouro-2022/academicos-do-sossego':('c60589',[(12,22)],[(2,11)],[(22,23)]),
'ouro-2022/estacio-de-sa':('c66686',[(1,4),(5,25)],[],[(25,27)]),
'ouro-2022/unidos-de-padre-miguel':('c57309',[(1,33)],[],[(33,62)]),
'ouro-2022/imperio-serrano':('c62054',[(0,15)],[],[(16,17)]),
'ouro-2022/porto-da-pedra':('c60134',[(1,11)],[],[(11,13)]),
'ouro-2024/imperio-da-tijuca':('c114950',[(7,83)],[(2,6)],[(83,111)]),
'ouro-2024/estacio-de-sa':('c115600',[(13,42)],[(2,12)],[(42,44)]),
'ouro-2024/uniao-de-marica':('c117311',[(1,11),(75,86)],[],[(86,88)]),
'ouro-2024/unidos-da-ponte':('c115614',[(3,7),(8,18)],[],[(18,23)]),
'ouro-2024/arranco':('c117048',[(3,8)],[],[(8,20)]),
'ouro-2024/uniao-da-ilha':('c115305',[(0,6),(7,43)],[],[(43,57)]),
'ouro-2024/unidos-de-padre-miguel':('c115744',[(6,18)],[(2,5)],[(18,20)]),
'ouro-2024/unidos-de-bangu':('c116852',[(7,24)],[(1,2),(3,6)],[(24,26)]),
'ouro-2024/imperio-serrano':('c117306',[(1,34)],[],[(34,36)]),
'ouro-2026/unidos-do-jacarezinho':('c168601',[(1,39)],[],[(39,41)]),
'ouro-2026/unidos-de-padre-miguel':('c166640',[(4,6),(7,89)],[],[(1,3),(89,169)]),
'ouro-2026/uniao-da-ilha':('c165568',[(1,22)],[],[(22,57)]),
'ouro-2026/em-cima-da-hora':('c170284',[(12,54)],[(3,11)],[(54,58)]),
'ouro-2026/arranco':('c167401',[(1,47)],[],[(47,75)]),
'ouro-2026/imperio-serrano':('c167470',[(7,43)],[(2,6)],[(43,80)]),
'ouro-2026/estacio-de-sa':('c165786',[(16,52)],[(1,5),(7,14)],[(52,76)]),
'ouro-2026/porto-da-pedra':('c166776',[(22,69)],[(14,21)],[(71,91)]),
'ouro-2026/unidos-da-ponte':('c167500',[(1,35)],[],[(36,38)]),
'ouro-2026/uniao-de-marica':('c167209',[(1,15)],[],[(15,16)]),
'sp-2022/colorado-do-bras':('l11322',[(2,254)],[],[]),
'sp-2022/academicos-do-tatuape':('c57692',[(1,82)],[],[]),
'sp-2022/dragoes-da-real':('c72104',[(5,16)],[],[(3,5)]),
'sp-2024/dragoes-da-real':('c115310',[(1,13)],[],[(13,17)]),
'sp-2024/mancha-verde':('c114229',[(2,5)],[],[]),
'sp-2024/mocidade-alegre':('c115860',[(17,71)],[(4,17)],[(71,86)]),
'sp-2025/dragoes-da-real':('l17168',[(4,6),(7,32)],[],[(32,34)]),
'sp-a1-2020/vai-vai':('c32787',[(11,26)],[(4,10)],[]),
}
def IND(f):
    t=open(f).read(40); return 1 if t.startswith('{\n "') else 2 if t.startswith('{\n  ') else None
MES='jan. fev. mar. abr. maio jun. jul. ago. set. out. nov. dez.'.split()
def linhas(c):
    c=re.sub(r'<(script|style|figure)[^>]*>.*?</\1>','',c,flags=re.S)
    # quebra simples (verso) vira \x01; fim de parágrafo vira \n
    c=re.sub(r'<br\s*/?>\s*','\x01',c); c=re.sub(r'\s*\n\s*',' ',c) if False else c
    c=re.sub(r'</p>|</h\d>|</div>|</li>','\n',c); c=re.sub('<[^>]+>','',c)
    c=html.unescape(html.unescape(c)).replace('\xa0',' ')
    out=[]
    for par in re.sub(r'\n\s*\n+','\n',c).strip().split('\n'):
        vs=[v.strip() for v in par.split('\x01')]
        vs=[v for v in vs if v]
        for i,v in enumerate(vs): out.append((v,i>0))
    return out

def junta(L,rs,k):
    out=[]
    if k=='ouro-2026/estacio-de-sa':  # linhas quebradas do PDF
        for a,b in [(16,19),(19,21),(21,25),(39,47),(1,5)]:
            if any(x<=a and b<=y for x,y in rs):
                L[a]=(' '.join(v for v,_ in L[a:b]),False)
                for z in range(a+1,b): L[z]=('',False)
    for a,b in rs:
        ant=None
        for i in range(a,b):
            v,br=L[i]
            v=re.sub(r'\s+',' ',v).strip()
            if not v or re.search(r'Clique aqui e siga|^\*+$|^pic\.twitter',v): ant=None; continue
            curto=len(v)<80
            if k=='sp-2022/colorado-do-bras': br=curto and ant is not None and not re.search(r'[.!?…]”?$',ant) and out[-1].count('\n')<9
            if br and curto and ant is not None and len(ant)<80: out[-1]+='\n'+v
            else: out.append(v)
            ant=v
    return out
FONTES={'c':'CARNAVALESCO','l':'Liga-SP'}
if __name__=='__main__':
    fim=[]
    for k,(x,s,j,p) in C.items():
        i=('carnavalesco.com.br:' if x[0]=='c' else 'ligasp.com.br:')+x[1:]
        L=linhas(P[i]['c']); f=D+k+'.json'; d=json.load(open(f))
        assert not d['sinopse'] and not d['justificativa'] and not d['historico'],k
        S,J,R=(junta(list(L),r,k) for r in (s,j,p))
        y,m,dd=P[i]['d'][:10].split('-'); tit=html.unescape(re.sub('<[^>]+>','',P[i]['t']))
        fonte=f"texto oficial da escola publicado por {FONTES[x[0]]}, “{tit}”, {int(dd)} {MES[int(m)-1]} {y}"
        if k=='ouro-2024/uniao-de-marica': fonte+=' (sem os trechos dirigidos aos compositores e a letra citada)'
        w=d.setdefault('web',{}); w.setdefault('fontes',{}); w.setdefault('links',{})
        for c,v in (('sinopse',S),('justificativa',J),('pesquisa',R)):
            if v and not d.get(c): d[c]=v; w['fontes'][c]=fonte; w['links'][c]=P[i]['l']
        ind=IND(f); nl=open(f).read().endswith('\n')
        if os.environ.get('GRAVA'): open(f,'w').write(json.dumps(d,ensure_ascii=False,indent=ind)+('\n' if nl else ''))
        curt=[q for q in S if len(q)<70 and not re.search(r'[.!?;,…]$',q)]
        print('##',k,len(S),len(J),len(R),'| sub:',curt[:14]); print('   >',S[0][:70].replace('\n',' / '),'…',S[-1][-60:].replace('\n',' / '))
