"""Índices da busca de todos os anos.
  data/busca.json         escolas, enredos e carnavalescos de todos os carnavais (leve; carregado ao abrir a busca)
  data/busca-sambas.json  letras dos sambas-enredo (carregado só quando a pessoa digita)
Rodado na publicação (pages.yml)."""
import json, os, sys
SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'site')
d = os.path.join(SITE, 'data'); E = []; S = []
for a in json.load(open(os.path.join(d, 'anos.json'))):
    try: idx = json.load(open(os.path.join(d, a, 'index.json')))
    except Exception: continue
    for n in idx['noites']:
        for e in n['escolas']:
            E.append([a, e['slug'], e['nome'], e.get('enredo') or '', e.get('carnavalesco') or ''])
            try: letra = json.load(open(os.path.join(d, a, e['slug'] + '.json'))).get('samba', {}).get('letra') or []
            except Exception: letra = []
            if letra: S.append([a, e['slug'], ' / '.join(letra)])
json.dump(E, open(os.path.join(d, 'busca.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(S, open(os.path.join(d, 'busca-sambas.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(E), 'desfiles e', len(S), 'sambas na busca')
