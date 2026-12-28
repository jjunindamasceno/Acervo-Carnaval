#!/usr/bin/env python3
"""Relatório diário de visitas (GoatCounter) em uma página simples.

Uso: python3 -B tools/relatorio_visitas.py saida.html [--dia AAAA-MM-DD] [--leitura "texto"]
A chave de leitura não fica aqui: a rede do ambiente a acrescenta ao pedido.
Dias e horas são de Brasília. Estados e aparelhos o contador só soma em dias UTC (viram às 21h),
por isso aparecem sempre acumulados desde 27/12/2026 às 21h, quando a conta do público começou.
"""
import argparse, datetime as dt, html, json, re, subprocess, sys, time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BASE = "https://" + re.search(r'GC_CODIGO = "([a-z0-9-]+)"', (RAIZ / "site/app.js").read_text()).group(1) + ".goatcounter.com/api/v0/stats/"
BRT = dt.timezone(dt.timedelta(hours=-3))
INICIO = dt.date(2026, 12, 18)
PUBLICO = dt.datetime(2026, 12, 27, 21, tzinfo=BRT)      # daqui em diante o aparelho de quem mantém o site está fora
SEMANA = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]


def api(rota, ini, fim, **mais):
    f = lambda d: d.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    q = "&".join([f"start={f(ini)}", f"end={f(fim)}"] + [f"{k}={v}" for k, v in mais.items()])
    for t in range(4):
        r = subprocess.run(["curl", "-sS", "-m", "20", "-w", "\n%{http_code}", "-H", "Content-Type: application/json", BASE + rota + "?" + q], capture_output=True, text=True)
        corpo, _, cod = r.stdout.rpartition("\n")
        time.sleep(.35)
        if cod == "200":
            return json.loads(corpo)
        time.sleep(2 * (t + 1))
    sys.exit(f"GoatCounter não respondeu em {rota}: {cod} {corpo[:200]} {r.stderr[:200]}")


ROTAS = {"/": "Página inicial", "/rj": "Rio de Janeiro", "/sp": "São Paulo", "/minha-escola": "Minha escola", "/album": "Meu álbum", "/album/rj": "Meu álbum · RJ",
         "/album/sp": "Meu álbum · SP", "/album/selos": "Meu álbum · selos", "/album/figurinhas": "Meu álbum · figurinhas", "/noticias": "Notícias", "/academia": "Academia",
         "/estatisticas": "Estatísticas", "/quiz": "Quiz", "/duelo": "Duelo de escolas", "/carnavalesco": "Carnavalescos", "/interprete": "Intérpretes", "/julgamento": "Julgamento"}
GRUPO = {"": "RJ Especial", "ouro": "Série Ouro", "prata": "Série Prata", "sp": "SP Especial", "sp-a1": "SP Acesso 1", "sp-a2": "SP Acesso 2"}
ABAS = {"samba": "samba", "por-tras": "por trás do enredo", "ficha": "ficha", "jurados": "notas", "publico": "comentários", "alas": "alas", "justificativa": "justificativa",
        "sinopse": "sinopse", "alegorias": "alegorias", "casais": "casais", "ao-vivo": "apuração ao vivo", "jurado": "seja jurado"}


def nome(h):
    p = h["path"]
    if p in ROTAS:
        return ROTAS[p]
    t = re.sub(r"\s*·\s*Acervo Carnaval$", "", h["title"]).strip()
    m = re.match(r"^/(?:(ouro|prata|sp-a1|sp-a2|sp)-)?(\d{4})(?:/([^/]+))?(?:/([^/]+))?$", p)
    if m:
        g, ano, escola, aba = m.groups()
        if not escola or escola in ABAS:
            return f"Carnaval {ano} · {GRUPO[g or '']}" + (f" · {ABAS[escola]}" if escola else "")
        return f"{t.split(' · ')[0]} {ano}" + (f" · {ABAS.get(aba, aba)}" if aba else "")
    return t or p


def origem(r):
    n = (r.get("name") or "").lower()
    if not n: return "Direto, ícone ou WhatsApp"
    if "acervo-carnaval" in n or "github.io" in n: return None          # navegação dentro do próprio site
    for k, v in (("t.co", "X (Twitter)"), ("twitter", "X (Twitter)"), ("google", "Google"), ("instagram", "Instagram"), ("facebook", "Facebook"), ("whatsapp", "WhatsApp"), ("bing", "Bing"), ("youtube", "YouTube")):
        if k in n: return v
    return r["name"]


def soma(itens):
    s = {}
    for n, c in itens:
        if n and c: s[n] = s.get(n, 0) + c
    return sorted(s.items(), key=lambda x: (-x[1], x[0]))


ACENTO = {"Sao Paulo": "São Paulo", "Goias": "Goiás", "Parana": "Paraná", "Ceara": "Ceará", "Para": "Pará", "Paraiba": "Paraíba", "Espirito Santo": "Espírito Santo", "Maranhao": "Maranhão",
          "Piaui": "Piauí", "Amapa": "Amapá", "Rondonia": "Rondônia", "Federal District": "Distrito Federal"}
E = html.escape
mil = lambda n: f"{n:,}".replace(",", ".")
pl = lambda n, s, p: f"{mil(n)} {s if n == 1 else p}"


def barras(itens, vazio, limite=10):
    if not itens: return f"<p class=vazio>{E(vazio)}</p>"
    m = itens[0][1]
    return "<ul class=lista>" + "".join(f"<li><span>{E(n)}</span><b>{mil(c)}</b><i style='width:{max(1.5, 100 * c / m):.1f}%'></i></li>" for n, c in itens[:limite]) + "</ul>"


def main():
    a = argparse.ArgumentParser(); a.add_argument("saida"); a.add_argument("--dia"); a.add_argument("--leitura", default="")
    a = a.parse_args()
    agora = dt.datetime.now(BRT)
    dia = dt.date.fromisoformat(a.dia) if a.dia else (agora.date() if agora.hour >= 12 else agora.date() - dt.timedelta(days=1))
    d0 = dt.datetime.combine(dia, dt.time(), BRT); d1 = d0 + dt.timedelta(days=1, seconds=-1)
    ini = dt.datetime.combine(INICIO, dt.time(), BRT); fim = min(d1, agora)
    parcial = dia == agora.date()

    tot = api("total", ini, d1)
    dias = {dt.date.fromisoformat(s["day"]): s for s in tot["stats"]}
    def publico(d):
        s = dias.get(d)
        if not s or d < PUBLICO.date(): return 0
        return sum(s["hourly"][PUBLICO.hour:]) if d == PUBLICO.date() else s["daily"]
    hd = api("hits", d0, d1, limit=100)["hits"]
    paginas = soma((nome(h), h["count"]) for h in hd if not h.get("event") and not h["path"].startswith(("app-", "/aprovar")))
    refs = soma((origem(r), r["count"]) for r in api("toprefs", d0, d1, limit=50)["stats"])
    refsT = soma((origem(r), r["count"]) for r in api("toprefs", PUBLICO, d1, limit=50)["stats"])
    # acumulado do público: dias UTC inteiros a partir de 28/12 (= 27/12 às 21h de Brasília)
    u0 = PUBLICO + dt.timedelta(hours=3)
    br = api("locations/BR", u0, fim if fim > u0 else u0, limit=40)["stats"]
    estados = soma((ACENTO.get(x["name"], x["name"]), x["count"]) for x in br)
    sem = sum(x["count"] for x in br if not x.get("name"))
    paises = soma(({"Brazil": None, "United States": "Estados Unidos", "Ireland": "Irlanda", "United Kingdom": "Reino Unido", "Germany": "Alemanha", "France": "França", "Spain": "Espanha", "Italy": "Itália", "Netherlands": "Países Baixos", "Switzerland": "Suíça", "Canada": "Canadá", "Uruguay": "Uruguai", "Paraguay": "Paraguai", "Japan": "Japão"}.get(x["name"], x["name"]), x["count"]) for x in api("locations", u0, fim if fim > u0 else u0)["stats"])
    sis = soma(({"iOS": "iPhone", "macOS": "Mac"}.get(x["name"], x["name"]), x["count"]) for x in api("systems", u0, fim if fim > u0 else u0)["stats"])
    ev = {}
    for h in api("hits", PUBLICO, d1, path_by_name="true", include_paths=",".join(f"app-{q}-{k}" for q in ("instalado", "aberto") for k in ("iphone", "android", "computador")))["hits"]:
        if h["path"].startswith("app-"): ev[h["path"]] = ev.get(h["path"], 0) + h["count"]
    inst = {k: ev.get("app-instalado-" + k, 0) for k in ("iphone", "android", "computador")}
    abertos = sum(v for k, v in ev.items() if k.startswith("app-aberto-"))

    n = dias[dia]["daily"] if dia in dias else 0
    pub = sum(publico(d) for d in dias if d <= dia)
    ult = [dia - dt.timedelta(days=i) for i in range(13, -1, -1)]; ult = [d for d in ult if d >= INICIO]
    m = max([dias[d]["daily"] for d in ult if d in dias] + [1])
    cols = ""
    for d in ult:
        t = dias[d]["daily"] if d in dias else 0; p = publico(d); q = t - p
        cols += (f"<li{' class=hoje' if d == dia else ''}><b>{mil(t)}</b><div style='height:{180 * t / m:.1f}px' title='{d:%d/%m}: {t}'>"
                 + (f"<u style='flex:{q}'></u>" if q else "") + (f"<s style='flex:{p}'></s>" if p else "") + f"</div><small>{d:%d}<br>{SEMANA[d.weekday()][:3]}</small></li>")
    horas = dias[dia]["hourly"] if dia in dias else [0] * 24
    mh = max(horas + [1]); pico = horas.index(max(horas)) if any(horas) else None
    hs = "".join(f"<li title='{h}h: {v}'><div style='height:{90 * v / mh:.1f}px'></div><small>{h if h % 6 == 0 or h == 23 else ''}</small></li>" for h, v in enumerate(horas))
    ant = dia - dt.timedelta(days=1)
    comp = ""
    if ant >= PUBLICO.date() + dt.timedelta(days=1) and not parcial:
        dif = n - dias[ant]["daily"]
        comp = "igual ao dia anterior" if not dif else f"{mil(abs(dif))} a {'mais' if dif > 0 else 'menos'} que no dia anterior ({mil(dias[ant]['daily'])})"
    elif dia == PUBLICO.date():
        comp = f"{mil(publico(dia))} delas depois das 21h, com o seu celular saindo da conta"
    fora = [r for r in refs if not r[0].startswith("Direto")]
    dataL = f"{SEMANA[dia.weekday()]}, {dia:%d/%m/%Y}"
    figs = [(mil(n), "páginas abertas no dia" + (" até agora" if parcial else ""), comp),
            (fora[0][0] if fora else "Nenhum", "site que mais trouxe gente", pl(fora[0][1], "página aberta por ele", "páginas abertas por ele") if fora else "ninguém chegou por outro site neste dia"),
            (mil(sum(inst.values())), "instalação na tela inicial" if sum(inst.values()) == 1 else "instalações na tela inicial", f"{inst['iphone']} iPhone, {inst['android']} Android, {inst['computador']} computador, desde 27/12 à noite"),
            (mil(len(estados)), "estado brasileiro" if len(estados) == 1 else "estados brasileiros", "identificados desde 27/12 à noite")]
    leitura = "".join(f"<p>{E(p)}</p>" for p in a.leitura.split("\n") if p.strip())
    aviso = f"<p class=nota>Mais {pl(sem, 'página veio', 'páginas vieram')} do Brasil sem estado: foram abertas antes de a opção ser ligada ou a internet da pessoa não informa.</p>" if sem else ""
    ext = f"<p class=nota>De fora do Brasil: {E(', '.join(f'{k} ({v})' for k, v in paises))}.</p>" if paises else ""
    pagina = MODELO
    for k, v in {"DATA": dataL, "TIT": "Visitas até " + f"{agora:%Hh%M}" if parcial else "Visitas do dia", "FIGS": "".join(f"<div><b{' class=t' if not re.match(r'[0-9.]+$', x) else ''}>{E(x)}</b><strong>{E(y)}</strong><span>{E(z)}</span></div>" for x, y, z in figs),
                 "LEITURA": leitura, "COLS": cols, "HORAS": hs, "PICO": f"O horário mais movimentado foi {pico}h, com {pl(horas[pico], 'página aberta', 'páginas abertas')}." if pico is not None else "Nenhuma página aberta neste dia.",
                 "REFS": barras(refs, "Nenhuma origem registrada neste dia."), "REFST": barras(refsT, "Ainda sem registro."), "ESTADOS": barras(estados, "Nenhum estado identificado ainda.", 27) + aviso + ext,
                 "PAG": barras(paginas, "Nenhuma página aberta neste dia.", 12), "SIS": barras(sis, "Ainda sem registro."), "ABERTOS": pl(abertos, "vez", "vezes"),
                 "PUB": mil(pub), "TOTAL": mil(sum(s["daily"] for d, s in dias.items() if d <= dia)), "FEITO": f"{agora:%d/%m/%Y} às {agora:%Hh%M}"}.items():
        pagina = pagina.replace("{{" + k + "}}", v)
    Path(a.saida).write_text(pagina)
    print(json.dumps({"dia": str(dia), "parcial": parcial, "paginas_dia": n, "publico_dia": publico(dia), "publico_total": pub, "comparacao": comp, "pico_hora": pico, "origens": refs, "origens_total": refsT, "estados": estados,
                      "sem_estado": sem, "paises": paises, "sistemas": sis, "instalacoes": inst, "aberturas_icone": abertos, "paginas": paginas[:12]}, ensure_ascii=False, indent=1))


MODELO = """<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Visitas do Acervo Carnaval</title>
<meta name="claude:search" content="Relatório diário de visitas do site Acervo Carnaval: páginas abertas por dia e por hora, origem, estados, instalações na tela inicial e páginas mais abertas, com explicação simples de cada número. Página clara, com gráficos de barras. Também: painel de acessos, estatísticas do site.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#12141a);--ink:light-dark(#15171c,#f1f2f5);--mut:light-dark(#5a606c,#a7adba);--lin:light-dark(#e3e5ea,#2b2f39);--az:light-dark(#1f56c9,#7ea6ff);--cl:light-dark(#c3d3f4,#33466f);--cam:light-dark(#eef3fd,#1a2233)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.5 Outfit,system-ui,sans-serif;overflow-x:clip}
.fita{height:6px;background:linear-gradient(90deg,#d9a520,#d9487d,#1f56c9,#12894f,#c4202f)}
main{max-width:1000px;margin:auto;padding:clamp(24px,5vw,52px) max(5vw,18px) 56px}
h1{font-weight:500;font-size:clamp(32px,7vw,48px);line-height:1.08;margin:0 0 6px;text-wrap:balance}h2{font-weight:500;font-size:23px;line-height:1.2;margin:0 0 6px}
p{margin:0 0 10px;max-width:66ch}.sub,.nota,.vazio{color:var(--mut)}.nota{font-size:14px;margin-top:12px}
section{padding-top:38px}.dois{columns:2 320px;column-gap:48px}.dois section{break-inside:avoid}
.figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:22px 24px;padding:26px 0 4px}
.figs div{display:flex;flex-direction:column}.figs b{font-weight:500;font-size:44px;line-height:52px;font-variant-numeric:tabular-nums}.figs b.t{font-size:26px}.figs strong{font-weight:500}.figs span{color:var(--mut);font-size:14px;line-height:1.4}
.leitura{background:var(--cam);border-radius:14px;padding:18px 20px;margin-top:26px}.leitura p{margin:0}.leitura p+p{margin-top:8px}
ul,ol{list-style:none;margin:0;padding:0}
.dias,.horas{display:flex;align-items:stretch;gap:3px;margin-top:18px}.dias li,.horas li{flex:1;display:flex;flex-direction:column;justify-content:flex-end;text-align:center}
.dias{height:250px}.dias b{font-weight:500;font-size:13px;font-variant-numeric:tabular-nums}.dias div{display:flex;flex-direction:column;gap:2px;flex:none;width:min(100%,34px);margin:2px auto 0;min-height:2px;border-radius:4px 4px 0 0;overflow:hidden}
.dias li{height:100%}.dias small,.horas small{color:var(--mut);font-size:13px;line-height:1.25;padding-top:6px;height:42px;flex:none}.dias .hoje small{color:var(--ink);font-weight:600}
.dias u{background:var(--cl)}.dias s{background:var(--az)}
.leg{display:flex;flex-wrap:wrap;gap:4px 20px;font-size:14px;color:var(--mut)}.leg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:7px}
.horas{height:120px;border-bottom:0}.horas div{background:var(--az);border-radius:3px 3px 0 0;min-height:1px;flex:none}.horas small{height:24px;white-space:nowrap}
.lista li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 14px;padding:8px 0}.lista b{font-weight:500;font-variant-numeric:tabular-nums}.lista i{grid-column:1/-1;height:7px;border-radius:4px;background:var(--az)}
h3{font-weight:500;font-size:16px;margin:16px 0 2px}
dl{margin:10px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:18px 40px}dt{font-weight:500}dd{margin:2px 0 0;color:var(--mut)}
footer{border-top:1px solid var(--lin);margin-top:42px;padding-top:16px;color:var(--mut);font-size:14px}
</style></head><body><div class="fita"></div><main>
<header><p class="sub">Acervo Carnaval · {{DATA}}</p><h1>{{TIT}}</h1></header>
<div class="figs">{{FIGS}}</div>
<div class="leitura">{{LEITURA}}</div>
<section><h2>Páginas abertas, dia a dia</h2>
<div class="leg"><span><i style="background:var(--az)"></i>público, sem o seu celular</span><span><i style="background:var(--cl)"></i>antes, com as suas visitas juntas</span></div>
<ol class="dias">{{COLS}}</ol></section>
<div class="dois">
<section><h2>A que horas</h2><p class="sub">{{PICO}}</p><ol class="horas">{{HORAS}}</ol></section>
<section><h2>O que mais abriram no dia</h2>{{PAG}}</section>
<section><h2>De onde vieram</h2><p class="sub">Por onde a pessoa entrou no site.</p><h3>No dia</h3>{{REFS}}<h3>Desde 27/12 às 21h</h3>{{REFST}}</section>
<section><h2>De quais estados</h2><p class="sub">Páginas abertas desde 27/12 às 21h.</p>{{ESTADOS}}</section>
<section><h2>Em quais aparelhos</h2><p class="sub">Páginas abertas desde 27/12 às 21h.</p>{{SIS}}</section>
<section><h2>Pelo ícone na tela inicial</h2><p>O site foi aberto pelo ícone {{ABERTOS}} desde 27/12 à noite. A primeira instalação provavelmente é a sua.</p></section>
</div>
<section><h2>Como ler estes números</h2><dl>
<div><dt>Página aberta não é pessoa</dt><dd>Quem entra e olha cinco desfiles soma cinco. Quem volta à mesma página pouco depois não soma de novo.</dd></div>
<div><dt>Quantas pessoas são?</dt><dd>O contador não guarda quem visita, então esse número não existe. Dá para comparar um dia com o outro.</dd></div>
<div><dt>Direto, ícone ou WhatsApp</dt><dd>A pessoa digitou o endereço, abriu pelo ícone ou tocou em um link de conversa. Esses casos chegam sem identificação.</dd></div>
<div><dt>Estado é uma estimativa</dt><dd>Vem da internet da pessoa e pode errar, principalmente no 4G e no 5G.</dd></div>
<div><dt>Instalação</dt><dd>Conta uma vez por aparelho. Quem já tinha o ícone entra quando abrir de novo.</dd></div>
<div><dt>Desde quando</dt><dd>O contador começou em 18/12. Até 27/12 às 21h, a maior parte parecia ser sua. A conta do público vale daí em diante, e aquela primeira hora ainda pode ter algumas suas.</dd></div>
</dl></section>
<footer>Desde 18/12: {{TOTAL}} páginas abertas. Desde 27/12 às 21h, sem o seu celular: {{PUB}}. Atualizado em {{FEITO}}, horário de Brasília.</footer>
</main></body></html>
"""

if __name__ == "__main__":
    main()
