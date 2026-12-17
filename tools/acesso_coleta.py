"""Baixa as páginas das escolas da segunda divisão (Série Ouro no RJ, Acesso 1 em SP).
uso: python3 tools/acesso_coleta.py rj <cache_galeria> <ano_ini> <ano_fim>
     python3 tools/acesso_coleta.py sp <cache_sasp>    <ano_ini> <ano_fim>
RJ: Galeria do Samba, tabela da segunda divisão na página de resultado de cada ano.
SP: SASP (carnavalpaulistano.com.br), seção do grupo logo abaixo do grupo principal.
1 requisição por segundo, só baixa o que não estiver no cache."""
import os, re, sys, time, subprocess, html

UA = "Mozilla/5.0 (projeto acadêmico Acervo Carnaval)"

def baixa(url, arq, minimo=2000):
    if os.path.exists(arq) and os.path.getsize(arq) > minimo: return True
    for t in range(3):
        subprocess.run(["curl", "-s", "--max-time", "60", "-A", UA, "-o", arq, url]); time.sleep(1)
        if os.path.exists(arq) and os.path.getsize(arq) > minimo: return True
        time.sleep(5 * (t + 1))
    return False

def tabela_rj(h, ano):
    """índice da tabela da segunda divisão na página de resultado do Galeria"""
    return 2 if ano == 1984 else 1  # 1984: a 2ª tabela é o Supercampeonato

def secao_sp(t):
    """trecho do segundo grupo (o que vem logo depois do grupo principal) na página do ano da SASP"""
    heads = list(re.finditer(r"::\.\.\s*GRUPO [^<]*?\.\.::", t))
    m = next((i for i, x in enumerate(heads) if re.match(r"::\.\.\s*GRUPO (ESPECIAL|1|I|PRIMEIRO)\b", x.group(0))), None)
    if m is None:  # sem o grupo principal na página (ex.: 1974): usa o "GRUPO 2" / acesso, se houver
        m = next((i - 1 for i, x in enumerate(heads) if re.match(r"::\.\.\s*GRUPO (2|II|DE ACESSO)\b", x.group(0))), None)
    if m is None or m + 1 >= len(heads): return "", ""
    a = heads[m + 1]; b = heads[m + 2].start() if m + 2 < len(heads) else len(t)
    return t[a.start():b], re.sub(r"[:.]", "", a.group(0)).strip()

if __name__ == "__main__":
    CID, CACHE, A0, A1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    for ano in range(A0, A1 + 1):
        if CID == "rj":
            B = "https://www.galeriadosamba.com.br/"
            os.makedirs(f"{CACHE}/res", exist_ok=True); os.makedirs(f"{CACHE}/esc", exist_ok=True)
            rp = f"{CACHE}/res/{ano}.html"
            if not baixa(f"{B}carnaval/{ano}/resultado/", rp): print(ano, "sem página"); continue
            h = open(rp, encoding="utf-8", errors="ignore").read()
            tabs = re.findall(r"<table.*?</table>", h, re.S); i = tabela_rj(h, ano)
            if len(tabs) <= i: print(ano, "sem 2ª tabela"); continue
            links = list(dict.fromkeys(re.findall(r'href="\.\./escolas-de-samba/([a-z0-9-]+)/(\d{4})/"', tabs[i])))
            for g, a in links: baixa(f"{B}escolas-de-samba/{g}/{a}/", f"{CACHE}/esc/{g}-{a}.html")
            print(ano, len(links), "escolas", flush=True)
        else:
            B = "https://www.carnavalpaulistano.com.br/"
            os.makedirs(f"{CACHE}/ano", exist_ok=True); os.makedirs(f"{CACHE}/esc", exist_ok=True)
            ap = f"{CACHE}/ano/{ano}.html"
            if not baixa(f"{B}a_carnaval.asp?rg_carnaval={ano}", ap): print(ano, "sem página"); continue
            t = html.unescape(open(ap, encoding="latin-1").read())
            s, nome = secao_sp(t)
            ids = list(dict.fromkeys(re.findall(r"a_escola_carnaval_dados\.asp\?rg_carnaval=(\d+)", s)))
            for x in ids: baixa(f"{B}a_escola_carnaval_dados.asp?rg_carnaval={x}", f"{CACHE}/esc/{x}.html")
            print(ano, nome, len(ids), "escolas", flush=True)
