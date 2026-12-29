#!/usr/bin/env python3
"""Painel de visitas (GoatCounter): dia, semana, mês e ano, com comparação.

Uso: python3 -B tools/relatorio_visitas.py PASTA [--refaz]
Grava PASTA/index.html (o painel, copiado de tools/painel_visitas.html) e PASTA/dados.json (um registro por dia).
Os dias fechados há mais de 2 dias são lidos do dados.json que já estiver na pasta; os outros, do GoatCounter.
Se a pasta se perder, tudo é refeito a partir do GoatCounter, que guarda o histórico inteiro.
A chave de leitura não fica aqui: a rede do ambiente a acrescenta ao pedido.
Dias e horas são de Brasília. Estados, países e aparelhos o contador só soma em dias UTC (viram às 21h).
"""
import argparse, datetime as dt, json, re, subprocess, sys, time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BASE = "https://" + re.search(r'GC_CODIGO = "([a-z0-9-]+)"', (RAIZ / "site/app.js").read_text()).group(1) + ".goatcounter.com/api/v0/stats/"
BRT = dt.timezone(dt.timedelta(hours=-3))
INICIO = dt.date(2026, 12, 18)
PUBLICO = dt.date(2026, 12, 28)      # daqui em diante o aparelho de quem mantém o site está fora da conta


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
PAIS = {"United States": "Estados Unidos", "Ireland": "Irlanda", "United Kingdom": "Reino Unido", "Germany": "Alemanha", "France": "França", "Spain": "Espanha", "Italy": "Itália", "Netherlands": "Países Baixos",
        "Switzerland": "Suíça", "Canada": "Canadá", "Uruguay": "Uruguai", "Paraguay": "Paraguai", "Japan": "Japão", "Finland": "Finlândia", "Sweden": "Suécia", "Belgium": "Bélgica", "Singapore": "Singapura"}
EVENTOS = [f"app-{q}-{k}" for q in ("instalado", "aberto") for k in ("iphone", "android", "computador")]


def area(p):
    m = re.match(r"^/(ouro|prata|sp-a1|sp-a2|sp)?-?\d{4}(/|$)", p)
    if m: return "Desfiles · " + GRUPO[m.group(1) or ""]
    for k, v in (("/album", "Meu álbum"), ("/minha-escola", "Minha escola"), ("/quiz", "Quiz"), ("/noticias", "Notícias"), ("/academia", "Academia"), ("/estatisticas", "Estatísticas"),
                 ("/carnavalesco", "Carnavalescos e intérpretes"), ("/interprete", "Carnavalescos e intérpretes"), ("/julgamento", "Julgamento"), ("/rj", "Listas de escolas"), ("/sp", "Listas de escolas")):
        if p.startswith(k): return v
    return "Página inicial" if p == "/" else "Outras partes"


def le_dia(d, s):
    a = dt.datetime.combine(d, dt.time(), BRT); b = a + dt.timedelta(days=1, seconds=-1)
    # Estados, países e aparelhos vêm agrupados por dia UTC (21h a 21h de Brasília). Pedir o dia de Brasília devolve um único dia UTC; pedir em UTC somava dois.
    r = {"t": s["daily"], "h": s["hourly"]}
    if not s["daily"]: return r
    hits = [h for h in api("hits", a, b, limit=100)["hits"] if not h.get("event") and not h["path"].startswith(("app-", "/aprovar"))]
    r["pg"] = dict(soma((nome(h), h["count"]) for h in hits)[:60])
    r["ar"] = dict(soma((area(h["path"]), h["count"]) for h in hits))
    r["or"] = dict(soma((origem(x), x["count"]) for x in api("toprefs", a, b, limit=100)["stats"]))
    if d >= PUBLICO:
        br = api("locations/BR", a, b, limit=40)["stats"]
        r["es"] = dict(soma((ACENTO.get(x["name"], x["name"]), x["count"]) for x in br))
        r["se"] = sum(x["count"] for x in br if not x.get("name"))
        r["pa"] = dict(soma((PAIS.get(x["name"], x["name"]), x["count"]) for x in api("locations", a, b, limit=40)["stats"] if x["name"] != "Brazil"))
    r["si"] = dict(soma(({"iOS": "iPhone", "macOS": "Mac"}.get(x["name"], x["name"]), x["count"]) for x in api("systems", a, b)["stats"]))
    return r


def main():
    a = argparse.ArgumentParser(); a.add_argument("pasta"); a.add_argument("--refaz", action="store_true"); a = a.parse_args()
    pasta = Path(a.pasta); pasta.mkdir(parents=True, exist_ok=True); arq = pasta / "dados.json"
    velho = json.loads(arq.read_text())["dias"] if arq.exists() and not a.refaz else {}
    agora = dt.datetime.now(BRT); hoje = agora.date()
    ini = dt.datetime.combine(INICIO, dt.time(), BRT); fim = dt.datetime.combine(hoje, dt.time(23, 59, 59), BRT)
    dias = {}
    for s in api("total", ini, fim)["stats"]:
        d = dt.date.fromisoformat(s["day"])
        if INICIO <= d <= hoje:
            k = str(d); v = velho.get(k)
            dias[k] = v if v and d < hoje - dt.timedelta(days=2) and v["t"] == s["daily"] else le_dia(d, s)
    for h in api("hits", ini, fim, path_by_name="true", include_paths=",".join(EVENTOS))["hits"]:
        if h["path"] in EVENTOS:
            _, q, k = h["path"].split("-")
            for s in h["stats"]:
                if s["daily"] and s["day"] in dias: dias[s["day"]].setdefault("in" if q == "instalado" else "ab", {})[k] = s["daily"]
    arq.write_text(json.dumps({"feito": f"{agora:%d/%m/%Y} às {agora:%Hh%M}", "hoje": str(hoje), "hora": agora.hour, "publico": str(PUBLICO), "dias": dias}, ensure_ascii=False, separators=(",", ":")).replace('},"20', '},\n"20'))
    (pasta / "index.html").write_text((RAIZ / "tools/painel_visitas.html").read_text())
    for d in (hoje - dt.timedelta(days=1), hoje):
        r = dias.get(str(d), {}); print(d, "(até agora)" if d == hoje else "", json.dumps({k: (dict(list(v.items())[:12]) if isinstance(v, dict) else v) for k, v in r.items()}, ensure_ascii=False))


if __name__ == "__main__":
    main()
