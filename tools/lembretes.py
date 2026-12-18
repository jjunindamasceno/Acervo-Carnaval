"""Lembretes da contagem regressiva para o carnaval do Rio (primeiro desfile do Grupo Especial).
Marcos: 40, 30, 20, 10, 3, 2 e 1 dia antes, e o próprio dia ("É hoje o dia da alegria", samba da União da Ilha de 1982).

  python3 tools/lembretes.py ics     -> grava site/lembretes-carnaval.ics (calendário com alerta em cada marco)
  python3 tools/lembretes.py enviar  -> se hoje (horário de Brasília) for um marco, manda a notificação pelo OneSignal
                                         (precisa de ONESIGNAL_APP_ID e ONESIGNAL_REST_KEY no ambiente)"""
import json, os, re, sys, datetime as dt, urllib.request
SITE = os.path.join(os.path.dirname(__file__), '..', 'site')
URL = 'https://jjunindamasceno.github.io/Acervo-Carnaval/'
MARCOS = [40, 30, 20, 10, 3, 2, 1, 0]

def alvo():
    """Primeiro desfile do Grupo Especial do Rio no carnaval mais recente cadastrado."""
    anos = [a for a in json.load(open(os.path.join(SITE, 'data', 'anos.json'))) if re.fullmatch(r'\d{4}', str(a))]
    ano = max(anos, key=int)
    idx = json.load(open(os.path.join(SITE, 'data', ano, 'index.json')))
    datas = [dt.date(int(m[3]), int(m[2]), int(m[1])) for n in idx['noites'] if (m := re.search(r'(\d{2})/(\d{2})/(\d{4})', n.get('nome', '')))]
    return ano, min(datas)

def mensagem(d, ano, dia):
    MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
    data = f'{dia.day} de {MES[dia.month - 1]}'
    if d == 0: return ('É hoje o dia da alegria! 🎉',
                       f'Hoje a Sapucaí recebe o primeiro desfile do Grupo Especial de {ano}. Bom carnaval!')
    if d == 1: return ('É amanhã! 🥁', f'Amanhã começa o Grupo Especial do Rio. Confira a ordem dos desfiles e os enredos de {ano}.')
    if d <= 3: return (f'Faltam {d} dias para o carnaval', f'Os desfiles do Grupo Especial do Rio começam em {data}. Já escolheu sua campeã?')
    extra = {40: f'Já conhece os enredos de {ano}?', 30: 'Que tal montar o seu palpite no bolão?',
             20: f'Reveja as artes dos enredos de {ano}.', 10: 'Reta final! Reveja as escolas e os sambas.'}[d]
    return (f'Faltam {d} dias para o carnaval', f'Os desfiles do Grupo Especial do Rio começam em {data}. {extra}')

def ics():
    ano, dia = alvo(); agora = dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    esc = lambda s: s.replace('\\', '\\\\').replace(',', '\\,').replace(';', '\\;')
    L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Acervo Carnaval//Lembretes//PT-BR', 'CALSCALE:GREGORIAN',
         'METHOD:PUBLISH', f'X-WR-CALNAME:Contagem para o carnaval {ano}']
    for d in MARCOS:
        t = dia - dt.timedelta(days=d); tit, txt = mensagem(d, ano, dia)
        ini = dt.datetime(t.year, t.month, t.day, 13, 0, tzinfo=dt.timezone.utc)  # 10h em Brasília
        L += ['BEGIN:VEVENT', f'UID:carnaval-{ano}-{d}@acervo-carnaval', f'DTSTAMP:{agora}',
              f'DTSTART:{ini:%Y%m%dT%H%M%SZ}', f'DTEND:{ini + dt.timedelta(minutes=15):%Y%m%dT%H%M%SZ}',
              f'SUMMARY:{esc(tit)}', f'DESCRIPTION:{esc(txt)}\\n{URL}', f'URL:{URL}', 'TRANSP:TRANSPARENT',
              'BEGIN:VALARM', 'ACTION:DISPLAY', f'DESCRIPTION:{esc(tit)}', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT']
    L.append('END:VCALENDAR')
    open(os.path.join(SITE, 'lembretes-carnaval.ics'), 'w', newline='').write('\r\n'.join(L) + '\r\n')
    print('lembretes-carnaval.ics:', ano, dia, [str(dia - dt.timedelta(days=d)) for d in MARCOS])

def enviar():
    ano, dia = alvo()
    hoje = dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).date(); d = (dia - hoje).days
    if d not in MARCOS: print(f'hoje faltam {d} dias: sem lembrete'); return
    app, chave = os.environ.get('ONESIGNAL_APP_ID'), os.environ.get('ONESIGNAL_REST_KEY')
    if not app or not chave: print('OneSignal não configurado: nada enviado'); return
    tit, txt = mensagem(d, ano, dia)
    corpo = {'app_id': app, 'included_segments': ['Total Subscriptions'], 'target_channel': 'push',
             'headings': {'en': tit, 'pt': tit}, 'contents': {'en': txt, 'pt': txt}, 'url': URL,
             'idempotency_key': f'acervo-carnaval-{ano}-{d}'}
    req = urllib.request.Request('https://api.onesignal.com/notifications', json.dumps(corpo).encode(), method='POST',
                                 headers={'Content-Type': 'application/json', 'Authorization': f'Key {chave}'})
    print(urllib.request.urlopen(req, timeout=30).read().decode())

if __name__ == '__main__':
    {'ics': ics, 'enviar': enviar}[sys.argv[1] if len(sys.argv) > 1 else 'ics']()
