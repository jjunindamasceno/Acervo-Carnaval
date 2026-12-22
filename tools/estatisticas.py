"""Gera data/estatisticas.json: o que a tela "Quem mais venceu" mostra (escolas campeãs, número de títulos, nome,
cores e escudo do carnaval mais recente de cada uma), para a tela abrir com um arquivo pequeno em vez de
titulos, historico e imagens inteiros. Rodado na publicação (pages.yml). uso: python3 estatisticas.py <site>"""
import json, os, re, sys
from PIL import Image
SITE = sys.argv[1] if len(sys.argv) > 1 else "site"
D = os.path.join(SITE, "data")


def mini(src, nome):
    """miniatura de 96 px do escudo (a tela mostra com 32 px): uns poucos KB em vez de dezenas"""
    dst = f"fotos/mini/{nome}.webp"
    if not os.path.exists(os.path.join(SITE, dst)) or os.path.getmtime(os.path.join(SITE, dst)) < os.path.getmtime(os.path.join(SITE, src)):
        os.makedirs(os.path.join(SITE, "fotos/mini"), exist_ok=True)
        im = Image.open(os.path.join(SITE, src)); im.thumbnail((96, 96), Image.LANCZOS)
        im.save(os.path.join(SITE, dst), "WEBP", quality=82, method=6)
    return dst
ld = lambda f: json.load(open(os.path.join(D, f)))
imgs, anos = ld("imagens.json"), ld("anos.json")
num = lambda a: int(a.split("-")[-1])
# versões para o tema escuro (as mesmas de ESCUDO_CLARO em app.js): a miniatura "-claro" fica ao lado da normal
CLARO = {"fotos/palpite/viradouro.webp": "fotos/palpite/viradouro-claro.webp", "fotos/acervo/vai-vai/escudo.webp": "fotos/acervo/vai-vai/escudo-claro.webp",
         "fotos/palpite/beija-flor.webp": "fotos/palpite/beija-flor-bola.webp"}
# cores de escolas sem desfile no acervo (do pavilhão)
CORES_EXTRA = {"brasil-de-santos": ["#f2c200", "#1f7a3a", "#1d3f8f"], "garotos-do-itaim": ["#3b5a87", "#ffffff"]}
out = {}
for cid, tit, hist, rx in (("rj", "titulos.json", "historico-rj.json", r"^(ouro-|prata-)?\d{4}$"), ("sp", "titulos-sp.json", "historico-sp.json", r"^sp-(a[12]-)?\d{4}$")):
    T, H = ld(tit), ld(hist)
    chaves = sorted((a for a in anos if re.match(rx, a)), key=num, reverse=True)
    l = []
    for s, ts in T["escolas"].items():
        if not ts: continue
        h = H.get(s, {})
        escudo = next((imgs[a][s]["escudo"] for a in chaves if s in imgs.get(a, {}) and imgs[a][s].get("escudo")), None)
        # campeãs de antes do acervo (Brasil de Santos, Garotos do Itaim): escudo guardado só em fotos/acervo/<escola>/
        if not escudo and os.path.exists(os.path.join(SITE, f"fotos/acervo/{s}/escudo.webp")): escudo = f"fotos/acervo/{s}/escudo.webp"
        if escudo and os.path.exists(os.path.join(SITE, escudo)):
            if escudo in CLARO: mini(CLARO[escudo], f"{cid}-{s}-claro")
            escudo = mini(escudo, f"{cid}-{s}")
        l.append([s, h.get("n") or " ".join(w if i and re.fullmatch(r"d[aeo]s?|e", w) else w.capitalize() for i, w in enumerate(s.split("-"))), h.get("co") or CORES_EXTRA.get(s), escudo, len(ts)])
    l.sort(key=lambda r: (-r[4], r[0]))
    out[cid] = {"fonteUrl": T.get("fonteUrl"), "l": l}
json.dump(out, open(os.path.join(D, "estatisticas.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print("estatisticas:", {k: len(v["l"]) for k, v in out.items()})
