"""Corrige as colocações do Acesso 1 de SP: a leitura antiga partia "10º", "11º" e "12º Lugar" ao meio, o que tirava a
10ª colocada e dava o 1º e o 2º lugar à 11ª e à 12ª. Relê as posições na página do ano da SASP.
uso: python3 tools/acesso_sp_posicoes.py <cache_sasp> <site> [GRAVA]"""
import html, json, os, re, sys
cache, site = sys.argv[1:3]; G = len(sys.argv) > 3
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from acesso_coleta import secao_sp
D = os.path.join(site, "data"); camp = json.load(open(f"{D}/campeas.json"))
num = lambda p: float(p.replace(".", "").replace(",", "."))
fmt = lambda v: f"{v:.2f}".rstrip("0").rstrip(".").replace(".", ",")
for ano in range(1968, 2027):
    p = f"{cache}/ano/{ano}.html"; d = f"{D}/sp-a1-{ano}"
    if not os.path.exists(p) or not os.path.exists(d + "/classificacao.json"): continue
    s, _ = secao_sp(html.unescape(open(p, encoding="latin-1").read()))
    porid = {}
    for f in os.listdir(d):
        if f in ("index.json", "classificacao.json", "apuracao.json", "audio.json", "jurados.json"): continue
        m = re.search(r"rg_carnaval=(\d+)", (json.load(open(f"{d}/{f}")).get("web") or {}).get("escola", ""))
        if m: porid[m[1]] = f[:-5]
    cl = json.load(open(d + "/classificacao.json")); mudou = []
    for b in re.split(r"(?<!\d)(?=\d+º\s*Lugar)", s)[1:]:
        t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", b)); pos = int(re.match(r"\d+", t)[0])
        i = re.search(r"rg_carnaval=(\d+)", b); slug = porid.get(i[1]) if i else None
        if not slug or pos < 10: continue
        if (cl.get(slug) or {}).get("pos") == pos: continue
        pts = re.search(r"([\d.,]+)\s+pontos", t); antes = cl.get(slug)
        if pos == 99:  # sem classificação
            if antes:
                del cl[slug]; mudou.append((slug, antes["pos"], "sem classificação")); fp = f"{d}/{slug}.json"; e = json.load(open(fp))
                e["ficha"]["profissionais"] = [x for x in e["ficha"].get("profissionais", []) if not x.startswith("Resultado:")]
                if G: json.dump(e, open(fp, "w"), ensure_ascii=False, indent=1)
            continue
        novo = {**(antes or {}), "pos": pos}
        if pts and num(pts[1]) and not novo.get("pontos"): novo["pontos"] = fmt(num(pts[1]))
        cl[slug] = novo; mudou.append((slug, (antes or {}).get("pos"), pos))
        fp = f"{d}/{slug}.json"; e = json.load(open(fp)); pr = e["ficha"].setdefault("profissionais", [])
        pr[:] = [x for x in pr if not x.startswith("Resultado:")] + [f"Resultado: {pos}º lugar" + (f", {novo['pontos']} pontos" if novo.get("pontos") else "")]
        if G: json.dump(e, open(fp, "w"), ensure_ascii=False, indent=1)
    if mudou:
        print(ano, mudou); c = [k for k, v in cl.items() if k[0] != "_" and v["pos"] == 1]
        if c: camp[f"sp-a1-{ano}"] = c[0] if len(c) == 1 else c
        if G: json.dump(cl, open(d + "/classificacao.json", "w"), ensure_ascii=False, indent=1)
if G: json.dump(camp, open(f"{D}/campeas.json", "w"), ensure_ascii=False, indent=1)
