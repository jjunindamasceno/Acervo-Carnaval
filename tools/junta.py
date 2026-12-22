"""Na publicação: reúne num arquivo só por carnaval (data/<chave>/desfiles.json) os desfiles da Série Prata e do Acesso 2,
e apaga os arquivos por escola da cópia publicada. O Cloudflare Pages aceita no máximo 20 mil arquivos.
No repositório os dados continuam um arquivo por escola. Roda por último, depois das ferramentas que leem esses arquivos.
uso: python3 junta.py <site>"""
import glob, json, os, sys
SITE = sys.argv[1]; n = 0
for pre in ("prata-", "sp-a2-"):
    for d in glob.glob(os.path.join(SITE, "data", pre + "*")):
        ix = json.load(open(os.path.join(d, "index.json"))); out = {}
        for e in (e for noite in ix["noites"] for e in noite["escolas"]):
            p = os.path.join(d, e["slug"] + ".json")
            if os.path.exists(p): out[e["slug"]] = json.load(open(p)); os.remove(p); n += 1
        if out: json.dump(out, open(os.path.join(d, "desfiles.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(n, "desfiles reunidos")
