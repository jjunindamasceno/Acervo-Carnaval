"""Índices da busca (lidos por site/busca-w.js, fora da página, para não travar a tela).
  data/busca.json         escolas, enredos, pessoas e trabalhos acadêmicos (carregado ao abrir a busca)
  data/busca-alas.json    títulos de alas, alegorias e casais de todos os anos (carregado quando a pessoa digita)
  data/busca-sambas.json  letras e compositores dos sambas-enredo (carregado quando a pessoa digita)
Rodado na publicação (pages.yml e cf-pages.yml)."""
import json, os, sys
SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'site')
d = os.path.join(SITE, 'data'); E = []; S = []; A = []
def ler(p, padrao=None):
    try: return json.load(open(os.path.join(d, p), encoding='utf-8'))
    except Exception: return padrao
for a in ler('anos.json'):
    idx = ler(f'{a}/index.json')
    if not idx: continue
    for n in idx['noites']:
        for e in n['escolas']:
            E.append([a, e['slug'], e['nome'], e.get('enredo') or '', e.get('carnavalesco') or ''])
            x = ler(f"{a}/{e['slug']}.json", {})
            sb = x.get('samba') or {}
            if sb.get('letra') or sb.get('autores'): S.append([a, e['slug'], e['nome'], sb.get('autores') or '', ' / '.join(v.replace('\n', ' / ') for v in sb.get('letra') or [] if v.strip())])
            it = [[t, i, c['titulo'], c.get('tipo') or ''] for t, k in (('alas', 'fantasias'), ('alegorias', 'alegorias'), ('casais', 'casais'))
                  for i, c in enumerate(x.get(k) or []) if isinstance(c, dict) and c.get('titulo')]
            if it: A.append([a, e['slug'], e['nome'], it])
P = [[t, k, p['n'], len(p['l'])] for t in ('carnavalesco', 'interprete', 'presidente') for k, p in (ler(t + 's.json', {}).get('p') or {}).items()]
ac = ler('academia.json', {})
T = [[w['id'], w['titulo'], w['autor'], w['ano']] for w in ac.get('trabalhos', []) + ac.get('livros', [])]
for f, o in (('busca', {'d': E, 'p': P, 't': T}), ('busca-alas', A), ('busca-sambas', S)):
    json.dump(o, open(os.path.join(d, f + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(E), 'desfiles,', len(P), 'pessoas,', len(T), 'trabalhos,', sum(len(x[3]) for x in A), 'alas e', len(S), 'sambas na busca')
