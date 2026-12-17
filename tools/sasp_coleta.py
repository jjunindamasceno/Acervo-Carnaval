"""Baixa, do acervo da SASP (carnavalpaulistano.com.br), a página de cada carnaval e a página de
detalhes de cada escola do grupo principal (1 requisição por segundo, com cache).
uso: python3 sasp_coleta.py <cache> <ano0> <ano1>"""
import os, re, sys, time, subprocess

CACHE, A0, A1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
BASE = "https://www.carnavalpaulistano.com.br/"
os.makedirs(os.path.join(CACHE, "ano"), exist_ok=True); os.makedirs(os.path.join(CACHE, "esc"), exist_ok=True)

def baixa(url, arq):
    if os.path.exists(arq) and os.path.getsize(arq) > 2000: return open(arq, encoding="latin-1").read()
    for t in range(3):
        r = subprocess.run(["curl", "-s", "--max-time", "60", "-A", "AcervoCarnaval/1.0 (estudo academico)", "-o", arq, url])
        time.sleep(1)
        if r.returncode == 0 and os.path.exists(arq) and os.path.getsize(arq) > 2000: break
        time.sleep(5)
    return open(arq, encoding="latin-1").read() if os.path.exists(arq) else ""

def grupo_principal(t):
    """trecho da página do ano com o grupo de cima (Especial / 1 / I)"""
    m = re.search(r"::\.\.\s*GRUPO (ESPECIAL|1|I|PRIMEIRO)\b[^<]*\.\.::", t)
    if not m: return ""
    n = re.search(r"::\.\.\s*GRUPO ", t[m.end():])
    return t[m.start(): m.end() + (n.start() if n else len(t))]

for ano in range(A0, A1 + 1):
    t = baixa(f"{BASE}a_carnaval.asp?rg_carnaval={ano}", os.path.join(CACHE, "ano", f"{ano}.html"))
    s = grupo_principal(t)
    ids = list(dict.fromkeys(re.findall(r"a_escola_carnaval_dados\.asp\?rg_carnaval=(\d+)", s)))
    for i in ids: baixa(f"{BASE}a_escola_carnaval_dados.asp?rg_carnaval={i}", os.path.join(CACHE, "esc", f"{i}.html"))
    print(ano, len(ids), "escolas", flush=True)
