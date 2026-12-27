#!/usr/bin/env python3
"""Notícias da semana sobre carnaval e escolas de samba -> site/data/noticias.json

Lê feeds RSS públicos (feitos para serem republicados como manchete + link) e guarda
apenas título, fonte, data, um resumo curto do próprio feed e o link para a notícia
original. Nada do texto completo é copiado. Liga cada notícia à escola citada, quando
o nome aparece no título ou no resumo.

Uso: python3 tools/noticias.py [site]
Roda no GitHub Actions (noticias.yml) todos os dias.
"""
import email.utils, html, json, os, re, sys, unicodedata, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

SITE = sys.argv[1] if len(sys.argv) > 1 else "site"
D = os.path.join(SITE, "data")
UA = "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)"
DIAS = 7
MAX = 80

Q = '("escola de samba" OR "escolas de samba" OR Sapucaí OR Anhembi OR Liesa OR "Série Ouro" OR "samba-enredo" OR "Grupo Especial" carnaval) when:7d'
FEEDS = [
    # (url, nome da fonte quando o feed não diz, agregador?)
    ("https://g1.globo.com/rss/g1/carnaval/", "g1", False),
    ("https://carnavalesco.com.br/feed/", "Carnavalesco", False),
    ("https://www.srzd.com/feed/", "SRZD", False),
    ("https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": Q, "hl": "pt-BR", "gl": "BR", "ceid": "BR:pt-419"}), "", True),
]

# notícia precisa falar de carnaval (alguns feeds são gerais)
TEMA = re.compile(r"carnava|escolas? de samba|samba-enredo|sapuca|anhembi|liesa|ligasp|s[ée]rie ouro|grupo especial|desfile|enredo|bateria|passista|porta-bandeira|mestre-sala|rainha de bateria|apura[çc][ãa]o|quadra|ensaio t[ée]cnico|carnavalesc|intérprete|int[ée]rprete|sambódromo|samb[óo]dromo|folia|bloco", re.I)

def sem_acento(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()

def busca(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/xml, text/xml"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()

def limpa(t):
    t = html.unescape(re.sub(r"<[^>]+>", " ", t or ""))
    return re.sub(r"\s+", " ", t).strip()

def resumo(t, titulo):
    t = limpa(t)
    if not t or sem_acento(t).startswith(sem_acento(titulo)[:40]):
        return ""
    t = re.sub(r"\s*(The post|O post|Leia mais|Continue lendo|\[…\]|\[\.\.\.\]).*$", "", t)
    if len(t) > 220:
        t = t[:220].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return t

def data(it):
    for tag in ("pubDate", "{http://purl.org/dc/elements/1.1/}date"):
        v = it.findtext(tag)
        if v:
            try:
                d = email.utils.parsedate_to_datetime(v)
            except Exception:
                try:
                    d = datetime.fromisoformat(v.replace("Z", "+00:00"))
                except Exception:
                    continue
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    return None

# ---------- escolas: nome completo + apelidos sem ambiguidade ----------
APELIDOS = {
    "beija-flor": ["Beija-Flor"], "mangueira": ["Mangueira"], "salgueiro": ["Salgueiro"], "portela": ["Portela"],
    "viradouro": ["Viradouro"], "grande-rio": ["Grande Rio"], "imperatriz-leopoldinense": ["Imperatriz Leopoldinense", "Imperatriz"],
    "mocidade": ["Mocidade Independente"], "vila-isabel": ["Vila Isabel"], "unidos-da-tijuca": ["Unidos da Tijuca"],
    "paraiso-do-tuiuti": ["Tuiuti"], "sao-clemente": ["São Clemente"], "uniao-da-ilha": ["União da Ilha"],
    "imperio-serrano": ["Império Serrano"], "academicos-de-niteroi": ["Acadêmicos de Niterói"],
    "gavioes-da-fiel|sp": ["Gaviões da Fiel"], "vai-vai|sp": ["Vai-Vai"], "mancha-verde|sp": ["Mancha Verde"],
    "rosas-de-ouro|sp": ["Rosas de Ouro"], "mocidade-alegre|sp": ["Mocidade Alegre"], "imperio-de-casa-verde|sp": ["Império de Casa Verde"],
    "aguia-de-ouro|sp": ["Águia de Ouro"], "dragoes-da-real|sp": ["Dragões da Real"], "x-9-paulistana|sp": ["X-9 Paulistana"],
    "tom-maior|sp": ["Tom Maior"], "academicos-do-tatuape|sp": ["Acadêmicos do Tatuapé", "Tatuapé"],
}

def escolas():
    anos = json.load(open(os.path.join(D, "anos.json")))
    imgs = json.load(open(os.path.join(D, "imagens.json")))
    ult = {}
    for a in anos:
        pref = re.sub(r"\d{4}$", "", a)
        if pref in ("", "ouro-", "prata-", "sp-", "sp-a1-", "sp-a2-"):
            ult[pref] = a
    out = {}
    for pref, a in ult.items():
        # usa o ano mais recente que já tem desfiles
        cand = sorted([x for x in anos if re.sub(r"\d{4}$", "", x) == pref], key=lambda x: x[-4:], reverse=True)
        for x in cand:
            f = os.path.join(D, x, "index.json")
            if not os.path.exists(f):
                continue
            idx = json.load(open(f))
            es = [e for n in idx.get("noites", []) for e in n.get("escolas", [])]
            if not es:
                continue
            sp = pref.startswith("sp")
            for e in es:
                k = e["slug"] + ("|sp" if sp else "")
                if k in out:
                    continue
                escudo = ""
                for y in sorted(imgs, key=lambda y: y[-4:] if y[-4:].isdigit() else "0", reverse=True):
                    if isinstance(imgs[y], dict) and y.startswith("sp") == sp and (imgs[y].get(e["slug"]) or {}).get("escudo"):
                        escudo = imgs[y][e["slug"]]["escudo"]; break
                out[k] = {"nome": e["nome"], "ano": x, "escudo": escudo, "cores": (e.get("cores") or [])[:2],
                          "rx": re.compile(r"(?<![\w-])(" + "|".join(re.escape(sem_acento(n)) for n in {e["nome"], *APELIDOS.get(k, [])}) + r")(?![\w-])")}
            break
    return out


# ---------- estado de cada notícia ----------
# palavras do título/resumo/veículo que indicam o estado (sem acento, minúsculas)
UF_PISTAS = [
    ("RJ", r"sapucai|liesa|riotur|rio carnaval|rio de janeiro|\brio\b|carioca|niteroi|intendente magalhaes|copacabana|marica|campos dos goytacazes|\bcampos\b|serie ouro|liga-?rj|cavaliere|baixada fluminense|fluminense|nilopolis|duque de caxias|sao goncalo|petropolis|cabo frio|ururau|abih-rj|\brj\b"),
    ("SP", r"anhembi|sao paulo|paulist|liga-?sp|ligasp|uesp|\bsp\b|santos|guaruja|campinas|sorocaba|ribeirao preto|sao jose do rio preto|guaratingueta|jundiai|sasp|adesp|camisa verde"),
    ("SC", r"santa catarina|\bsc\b|florianopolis|joinville|joacaba|laguna|balneario camboriu|criciuma|itajai|notisul|visor noticias|clicsc"),
    ("RS", r"rio grande do sul|porto alegre|uruguaiana|alegrete|pelotas|\brs\b|porto seco"),
    ("ES", r"espirito santo|carnaval de vitoria|folha vitoria|sambao do povo|vila velha|\(es\)"),
    ("MG", r"minas gerais|belo horizonte|tres coracoes|tricordiana|juiz de fora|uberlandia|ouro preto|\bmg\b"),
    ("AM", r"amazonas|manaus|maues|parintins"),
    ("PA", r"estado do para|belem|quem sao eles|\(pa\)"),
    ("PI", r"piaui|teresina"),
    ("MS", r"mato grosso do sul|campo grande|corumba|lienca"),
    ("MT", r"mato grosso|cuiaba|cuiabana|estadao mt"),
    ("RO", r"rondonia|porto velho"),
    ("BA", r"bahia|salvador|baiano|baiana"),
    ("PE", r"pernambuco|recife|olinda"),
    ("DF", r"distrito federal|brasilia"),
    ("GO", r"goias|goiania"),
    ("PR", r"\bparana\b|curitiba|paranagua"),
    ("TO", r"tocantins"),
    ("CE", r"\bceara\b|fortaleza \(ce\)"),
    ("MA", r"maranhao|sao luis"),
    ("PB", r"paraiba|joao pessoa"),
    ("RN", r"rio grande do norte|\(rn\)"),
    ("AL", r"alagoas|maceio"),
    ("SE", r"sergipe|aracaju"),
    ("AP", r"amapa|macapa"),
    ("RR", r"roraima"),
    ("AC", r"\bacre\b|rio branco"),
    ("EX", r"portugal|lisboa|coimbra|mealhada|ovar|torres vedras|estarreja|japao|toquio|uruguai|montevideu|argentina|europa"),
]
UF_RX = [(u, re.compile(r)) for u, r in UF_PISTAS]

def estado(tit, res, fonte, esc):
    if any(k.endswith("|sp") for k in esc): return "SP"
    if esc: return "RJ"
    txt = sem_acento(tit + " " + res)
    # o lugar citado no texto vale mais que o nome do veículo; outros estados antes de RJ/SP
    # (ex.: "Da Sapucaí a Salvador" é notícia da Bahia), exceto quando só o veículo dá a pista
    achados = [u for u, rx in UF_RX if rx.search(txt)]
    fora = [u for u in achados if u not in ("RJ", "SP")]
    if fora and not (len(achados) > 1 and "EX" in fora and len(fora) == 1 and ("RJ" in achados or "SP" in achados)):
        return fora[-1] if len(fora) > 1 and fora[0] == "EX" else fora[0]
    if achados: return achados[0]
    f = sem_acento(fonte)
    if f in ("o dia", "o globo", "extra", "diario do rio", "o fluminense", "diario carioca", "meia hora"): return "RJ"
    if f in ("folha de s.paulo", "agora sao paulo", "veja sao paulo", "estadao"): return "SP"
    for u, rx in UF_RX:
        if rx.search(f): return u
    return ""

def main():
    ESC = escolas()
    limite = datetime.now(timezone.utc) - timedelta(days=DIAS)
    itens, vistos, erros = [], set(), []
    for url, nome, agreg in FEEDS:
        try:
            raiz = ET.fromstring(busca(url))
        except Exception as ex:
            erros.append(f"{nome or 'Google Notícias'}: {ex}")
            continue
        for it in raiz.iter("item"):
            tit, link = limpa(it.findtext("title")), (it.findtext("link") or "").strip()
            fonte = nome
            if agreg:
                s = it.find("source")
                fonte = limpa(s.text) if s is not None and s.text else ""
                if fonte and tit.endswith(" - " + fonte):
                    tit = tit[: -len(fonte) - 3].strip()
                fonte = re.sub(r"[\s|·–-]+$", "", fonte)
                fonte = {"srzd": "SRZD", "g1": "g1", "o globo": "O Globo"}.get(fonte.lower(), fonte)
            # página de capa de um site (não é notícia): título que é só uma lista de assuntos
            if re.fullmatch(r"[^.!?:;]{0,120}(, [^,]{2,40}){3,}", tit) and not re.search(r"\d", tit):
                continue
            if not tit or not link.startswith("http") or urllib.parse.urlparse(link).path.strip("/") == "":
                continue
            d = data(it)
            if not d or d < limite:
                continue
            res = "" if agreg else resumo(it.findtext("description"), tit)
            if not TEMA.search(tit + " " + res):
                continue
            chave = re.sub(r"\W+", "", sem_acento(tit))[:70]
            if chave in vistos:
                continue
            vistos.add(chave)
            txt = sem_acento(tit + " " + res)
            esc = [k for k, v in ESC.items() if v["rx"].search(txt)]
            # SP: só marca escola paulista se o texto fala de São Paulo (evita "Mocidade" etc.)
            esc = [k for k in esc if not k.endswith("|sp") or re.search(r"sao paulo|anhembi|paulist|liga ?sp|sp\b", txt) or len(sem_acento(ESC[k]["nome"])) > 12]
            itens.append({"t": tit, "u": link, "f": fonte or "—", "d": d.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
                          "r": res, "e": esc[:3], "uf": estado(tit, res, fonte, esc)})
    itens.sort(key=lambda x: (x["f"] in ("Carnavalesco", "SRZD", "g1"), x["d"]), reverse=True)  # fontes diretas primeiro na fusão
    # mesma notícia em vários veículos: fica uma, com os outros em "também em"
    pal = lambda t: {w for w in re.findall(r"\w{4,}", sem_acento(t))}
    unic = []
    for i in itens:
        for u in unic:
            a, b = pal(i["t"]), pal(u["t"])
            if a and b and len(a & b) / len(a | b) >= 0.4 and abs((datetime.fromisoformat(i["d"][:-1]) - datetime.fromisoformat(u["d"][:-1])).days) <= 2:
                if i["f"] != u["f"] and len(u.setdefault("o", [])) < 4:
                    u["o"].append({"f": i["f"], "u": i["u"]})
                u["e"] = u["e"] or i["e"]; u["r"] = u["r"] or i["r"]
                break
        else:
            unic.append(i)
    itens = sorted(unic, key=lambda x: x["d"], reverse=True)[:MAX]
    usadas = {k for i in itens for k in i["e"]}
    saida = {"atualizado": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
             "fontes": sorted({i["f"] for i in itens} | {o["f"] for i in itens for o in i.get("o", [])}),
             "origens": [n or "Google Notícias" for u, n, a in FEEDS],
             "escolas": {k: {"n": ESC[k]["nome"], "a": ESC[k]["ano"], "i": ESC[k]["escudo"], "c": ESC[k]["cores"]} for k in sorted(usadas)},
             "itens": itens}
    if not itens:
        print("nenhuma notícia; mantendo o arquivo anterior", erros)
        return
    json.dump(saida, open(os.path.join(D, "noticias.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"{len(itens)} notícias de {len(saida['fontes'])} fontes; {len(usadas)} escolas citadas")
    for e in erros:
        print("aviso:", e)

if __name__ == "__main__":
    main()
