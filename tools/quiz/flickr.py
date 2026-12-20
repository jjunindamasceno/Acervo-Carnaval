import re,json,time,urllib.request,sys,os
UA="Mozilla/5.0 (X11; Linux x86_64) AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
D=os.path.dirname(os.path.abspath(__file__))
def get(u):
    for k in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA}),timeout=40).read().decode('utf8','replace')
        except Exception as e: time.sleep(3)
    return ''
def fotos(owner,aid,page):
    s=get(f"https://www.flickr.com/photos/{owner}/albums/{aid}/page{page}" if page>1 else f"https://www.flickr.com/photos/{owner}/albums/{aid}")
    out=[]
    for p in s.split('"_flickrModelRegistry":"photo-models"')[1:]:
        t=re.search(r'"title":"((?:[^"\\]|\\.)*)"',p); d=re.search(r'"description":"((?:[^"\\]|\\.)*)"',p)
        n=re.search(r'"n":\{"data":\{"displayUrl":"([^"]+)"',p); c=re.search(r'"c":\{"data":\{"displayUrl":"([^"]+)"',p)
        if not (n and c): continue
        cu=c.group(1).replace('\\/','/'); pid=re.search(r'/(\d+)_',cu).group(1)
        out.append(dict(id=pid,n='https:'+n.group(1).replace('\\/','/'),c='https:'+cu,t=json.loads('"'+t.group(1)+'"') if t else '',d=json.loads('"'+d.group(1)+'"') if d else ''))
    return out
if __name__=='__main__':
    jobs=json.load(open(sys.argv[1])); res={}
    if os.path.exists(sys.argv[2]): res=json.load(open(sys.argv[2]))
    for j in jobs:
        key=j['aid']
        if key in res: continue
        allp=[]
        for pg in j['pages']:
            f=fotos(j['owner'],j['aid'],pg); time.sleep(1.2)
            if not f: break
            allp+=f
        res[key]=dict(j,fotos=allp); print(j['titulo'],len(allp),flush=True)
        json.dump(res,open(sys.argv[2],'w'),ensure_ascii=False)
