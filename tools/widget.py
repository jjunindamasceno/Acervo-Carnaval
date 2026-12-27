"""Dados do widget do iPhone (app Scriptable): datas dos desfiles do Grupo Especial e os destaques "nesta semana na história".
  python3 tools/widget.py site  -> grava site/widget/dados.json (também roda na publicação, por tools/paginas.py)"""
import json, os, re, sys

def gera(site):
    ler = lambda *p: json.load(open(os.path.join(site, "data", *p), encoding="utf-8"))
    ano = max(int(a) for a in ler("anos.json") if re.fullmatch(r"\d{4}", str(a)))
    out = {}
    for cid, k in (("rj", str(ano)), ("sp", f"sp-{ano}")):
        p = os.path.join(site, "data", k, "index.json")
        if not os.path.exists(p): continue
        dias = sorted({f"{m[3]}-{m[2]}-{m[1]}" for n in ler(k, "index.json")["noites"] if (m := re.search(r"(\d{2})/(\d{2})/(\d{4})", n.get("nome", "")))})
        if dias: out[cid] = {"ano": ano, "dias": dias}
    h, nomes, ev = ler("hoje.json"), {}, {}
    nomes = h.get("n", {})
    for dia, l in h.get("f", {}).items():
        for s, a, nome in l: ev.setdefault(dia, []).append([a, f"Fundação: {nome}", f"escola/{s.split('|')[0]}/{'sp' if s.endswith('|sp') else 'rj'}"])
    for dia, l in h.get("d", {}).items():
        for k, s, pos, enr, a in l:
            if pos != 1 or not re.fullmatch(r"(sp-)?\d{4}", k): continue  # campeãs do Grupo Especial
            nome = nomes.get(s + "|sp" if k.startswith("sp") else s) or nomes.get(s)
            if nome: ev.setdefault(dia, []).append([a, f"Desfile campeão: {nome}" + (f", “{enr}”" if enr and "não registrado" not in enr else ""), f"{k}/{s}"])
    out["h"] = {d: sorted(v) for d, v in sorted(ev.items())}
    os.makedirs(os.path.join(site, "widget"), exist_ok=True)
    json.dump(out, open(os.path.join(site, "widget", "dados.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return out

if __name__ == "__main__":
    o = gera(sys.argv[1] if len(sys.argv) > 1 else "site"); print({k: v for k, v in o.items() if k != "h"}, len(o["h"]), "dias com destaque")
