"""Lista, por ano, quais arquivos opcionais existem (jurados, áudio, classificação, apuração, ao vivo).
O app consulta data/opcionais.json antes de pedir esses arquivos, para não gerar pedidos que dariam 404.
Rodado na publicação (pages.yml); rode à mão depois de acrescentar um desses arquivos."""
import json, os, sys
SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'site')
NOMES = ['jurados', 'audio', 'classificacao', 'apuracao', 'aovivo']
d = os.path.join(SITE, 'data'); out = {}
for ano in json.load(open(os.path.join(d, 'anos.json'))):
    tem = [n for n in NOMES if os.path.exists(os.path.join(d, ano, n + '.json'))]
    if tem: out[ano] = tem
json.dump(out, open(os.path.join(d, 'opcionais.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'anos com arquivos opcionais')
