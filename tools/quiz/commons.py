import json,time,urllib.request,urllib.parse,sys
UA="AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
def api(**p):
    p.update(format='json')
    u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(p)
    for k in range(6):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA}),timeout=40); time.sleep(1.5); return json.load(r)
        except urllib.error.HTTPError as e:
            time.sleep(15*(k+1))
        except Exception: time.sleep(5)
    return {}
def membros(cat,tipo):
    out=[];c=None
    while True:
        p=dict(action='query',list='categorymembers',cmtitle=cat,cmlimit=500,cmtype=tipo)
        if c: p['cmcontinue']=c
        j=api(**p); out+= [m['title'] for m in j.get('query',{}).get('categorymembers',[])]
        c=j.get('continue',{}).get('cmcontinue')
        if not c: return out
if __name__=='__main__':
    print(membros(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else 'subcat'))
