"""Baixa do Galeria do Samba (galeriadosamba.com.br) a página de resultado de cada ano
e as páginas das escolas do grupo principal (primeira tabela do resultado).
uso: python3 tools/galeria_coleta.py <cache_dir> <ano_ini> <ano_fim>
Respeita o site: 1 requisição por segundo, só baixa o que não estiver no cache."""
import os, re, sys, time, urllib.request
CACHE, A0, A1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
B = "https://www.galeriadosamba.com.br/"
os.makedirs(f"{CACHE}/res", exist_ok=True); os.makedirs(f"{CACHE}/esc", exist_ok=True)
def get(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 2000: return open(path, encoding="utf-8", errors="ignore").read()
    for t in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (projeto acadêmico Acervo Carnaval)"})
            html = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "ignore")
            open(path, "w", encoding="utf-8").write(html); time.sleep(1); return html
        except Exception as ex:
            print("  erro", url, ex, flush=True); time.sleep(5 * (t + 1))
    return ""
def primeira_tabela(html):
    i = html.find("<table"); j = html.find("</table>", i)
    return html[i:j] if i >= 0 else ""
for ano in range(A0, A1 + 1):
    r = get(f"{B}carnaval/{ano}/resultado/", f"{CACHE}/res/{ano}.html")
    links = re.findall(r'href="\.\./escolas-de-samba/([a-z0-9-]+)/(\d{4})/"', primeira_tabela(r))
    for g, a in links: get(f"{B}escolas-de-samba/{g}/{a}/", f"{CACHE}/esc/{g}-{a}.html")
    print(ano, len(links), "escolas", flush=True)
