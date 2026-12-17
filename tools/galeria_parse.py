"""Lê as páginas do Galeria do Samba já baixadas (galeria_coleta.py)."""
import re, html as H
def linhas(fragment):
    f = re.sub(r"<script.*?</script>|<style.*?</style>|<!--.*?-->", "", fragment, flags=re.S)
    f = re.sub(r"<br\s*/?>|</p>|</div>|</tr>|</h\d>|</td>|</li>", "\n", f)
    f = H.unescape(re.sub(r"<[^>]+>", "\n", f))
    return [re.sub(r"\s+", " ", l).strip() for l in f.split("\n") if l.strip()]
CAMPOS = {"enredo", "autor do enredo", "autores do enredo", "carnavalesco", "carnavalescos", "desfile", "resultado", "carnavalesca"}
FIM = {"publicidade", "OUTRAS PÁGINAS"}
def escola(html):
    L = linhas(html)
    d = {"campos": {}, "ficha": [], "samba": {"compositores": "", "interprete": "", "letra": []}, "sinopse": [], "logo": None, "nome": ""}
    m = re.search(r"https?://www\.galeriadosamba\.com\.br/images/logoanos/[0-9]+\.(?:jpg|png|gif|jpeg)", html)
    d["logo"] = m.group(0) if m else None
    t = re.search(r"<title>(.*?)</title>", html, re.S)
    if t: d["nome"] = H.unescape(t.group(1)).split(" - ")[-1].strip()
    try: i = next(k for k, l in enumerate(L) if re.match(r"CARNAVAL DE \d{4}$", l))
    except StopIteration: return d
    sec = "campos"; k = i + 1
    while k < len(L):
        l = L[k]
        if l in FIM:
            if sec in ("sinopse", "letra") : sec = "fora"
            k += 1; continue
        if l == "FICHA TÉCNICA": sec = "ficha"; k += 1; continue
        if l == "SAMBA DE ENREDO": sec = "samba"; k += 1; continue
        if l == "SINOPSE DO ENREDO": sec = "sinopse"; k += 1; continue
        if l.startswith("OUTRAS PÁGINAS") or l == "Resultado do Carnaval": break  # barra lateral: fim do conteúdo da escola
        if sec == "campos" and l.lower() in CAMPOS and k + 1 < len(L):
            d["campos"][l.lower()] = L[k + 1]; k += 2; continue
        if sec == "ficha" and k + 1 < len(L) and l == l.lower() and L[k + 1] not in FIM:
            d["ficha"].append((l, L[k + 1])); k += 2; continue
        if sec == "samba":
            if l.lower() in ("compositores", "compositor", "autores", "autor") and k + 1 < len(L): d["samba"]["compositores"] = L[k + 1]; k += 2; continue
            if l.lower() in ("intérprete", "intérpretes", "interprete") and k + 1 < len(L): d["samba"]["interprete"] = L[k + 1]; k += 2; continue
            sec = "letra"
        if sec == "letra": d["samba"]["letra"].append(l)
        elif sec == "sinopse": d["sinopse"].append(l)
        k += 1
    return d
def resultado(html, n=0):
    """Tabela n da página de resultado (0 = grupo principal; 1 = segunda divisão, em geral):
    título do grupo, linha liga/datas/local, nota de contexto, linhas."""
    i, ini = -1, 0
    for _ in range(n + 1):
        ini = html.find("</table>", i) + 8 if i >= 0 else 0
        i = html.find("<table", ini)
        if i < 0: return {"antes": [], "rows": []}
    j = html.find("</table>", i)
    antes = linhas(html[:i]) if n == 0 else linhas(html[ini:i]); tab = html[i:j]
    rows = []
    for tr in re.findall(r"<tr.*?</tr>", tab, re.S):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
        if len(tds) < 3: continue
        a = re.search(r'href="\.\./escolas-de-samba/([a-z0-9-]+)/(\d{4})/"', tr)
        nome = linhas(re.sub(r"<smallea>.*?</smallea>|<span class=\"badge.*?</span>", "", tds[2]))
        enr = re.search(r"<smallea>(.*?)</smallea>", tds[2], re.S)
        pts = linhas(tds[3]) if len(tds) > 3 else []
        rows.append({"pos": linhas(tds[0])[0] if linhas(tds[0]) else "", "g": a.group(1) if a else None,
                     "nome": nome[0] if nome else "", "enredo": H.unescape(re.sub("<[^>]+>", "", enr.group(1))).strip() if enr else "",
                     "pontos": pts[0] if pts else "", "obs": " ".join(nome[1:])})
    return {"antes": antes, "rows": rows}
