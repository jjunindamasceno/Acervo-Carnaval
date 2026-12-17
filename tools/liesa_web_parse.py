import re,html,json,sys
D=sys.argv[1]
def art(t,cls):
    i=t.find('<article class="%s'%cls) if cls else -1
    return i
def bloco(t):
    i=t.find('</ul>',t.find('class="samba"'))
    i=t.find('<article',i); j=t.find('</article>',i)
    return t[i:j]
def paras(h):
    h=re.sub(r'<!--.*?-->','',h,flags=re.S)
    h=re.sub(r'<br\s*/?>\s*<br\s*/?>|</p>|<p[^>]*>','\n\n',h)
    h=re.sub(r'<br\s*/?>','\n',h)
    h=html.unescape(re.sub('<[^>]+>','',h))
    out=[]
    for p in re.split(r'\n\s*\n',h):
        p=re.sub(r'[ \t\r\f\v]+',' ',p); p='\n'.join(x.strip() for x in p.split('\n') if x.strip())
        if p: out.append(p)
    return out
res={}
for s in "sao-clemente vila-isabel salgueiro unidos-da-tijuca mocidade beija-flor".split():
    e=paras(bloco(open(f'{D}/{s}-enredo.html').read()))
    sm=bloco(open(f'{D}/{s}-samba.html').read())
    sp=paras(sm)
    ft=open(f'{D}/{s}.html').read()
    rows=re.findall(r'<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>',ft,re.S)
    ficha=[(html.unescape(re.sub('<[^>]+>','',a)).strip(),re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',b))).strip()) for a,b in rows]
    res[s]={'enredo':e,'samba':sp,'ficha':ficha,'nome':re.sub(r'\s+',' ',html.unescape(re.search(r'<h1[^>]*>(.*?)</h1>',ft,re.S).group(1) if re.search(r'<h1[^>]*>(.*?)</h1>',ft,re.S) else '')).strip()}
json.dump(res,open(f'{D}/parsed.json','w'),ensure_ascii=False,indent=1)
for s,v in res.items():
    print('==',s,v['nome'],len(v['enredo']),'paras');print(v['enredo'][:3]);print(v['enredo'][-3:]);print(v['samba'][:4]);print(v['ficha'])
