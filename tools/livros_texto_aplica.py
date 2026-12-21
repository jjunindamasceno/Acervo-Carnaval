#!/usr/bin/env python3
"""Texto do enredo (apresentação/sinopse/histórico) dos Livros Abre-Alas 1988–1992 e quem o assina.

Entrada: JSON {slug: {arquivo, paginas:[ini,fim], texto:[parágrafos], autoria, fonteAut}} (1988–1989, recortes revistos à mão)
ou o extraído de livros_antigos_extrai (1990–1992), de onde vem "Autor(es) da sinopse" da ficha técnica.
Só preenche o histórico vazio; a autoria vai em "autoriaTexto" (exibida sob o texto, com a página do livro).

uso: python3 livros_texto_aplica.py <arquivo.json> <ano> [--ficha]
"""
import json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(AQUI, "..", "site")
NOTA = "Transcrição automática (OCR) do livro escaneado; pode conter erros de leitura."


def links():
    lk = json.load(open(os.path.join(SITE, "data", "livros_antigos.json"))) if os.path.exists(os.path.join(SITE, "data", "livros_antigos.json")) else {}
    for l in open(os.path.join(AQUI, "livros_antigos.tsv"), encoding="utf-8"):
        if "\t" in l:
            fid, nome = l.rstrip("\n").split("\t"); lk.setdefault(nome, {}).setdefault("drive", f"https://drive.google.com/file/d/{fid}/view")
    return lk


def main():
    ext, ano, ficha = json.load(open(sys.argv[1])), sys.argv[2], "--ficha" in sys.argv
    lk = links()
    for slug, r in ext.items():
        f = os.path.join(SITE, "data", ano, slug + ".json")
        if not os.path.exists(f): print(f"{slug}: desfile não está no acervo"); continue
        e = json.load(open(f, encoding="utf-8")); mud = []
        if not e.get("livro"):
            l = lk.get(r["arquivo"], {})
            e["livro"] = {"arquivo": r["arquivo"], "url": l.get("ia") or l.get("drive"), "drive": l.get("drive"),
                          "paginaInicial": r["paginas"][0], "paginaFinal": r["paginas"][1], "nota": NOTA}
        e.setdefault("paginas", {})
        if not ficha:
            if r.get("texto") and not e.get("historico"):
                e["historico"] = r["texto"]; e["paginas"]["historico"] = r.get("hist") or r["paginas"][0]; mud.append("texto do enredo")
            if r.get("autoria"):
                e["autoriaTexto"] = {"texto": r["autoria"], "pagina": r.get("fonteAut") or r["paginas"][0]}; mud.append("autoria")
        else:
            a = (r.get("ficha1") or {}).get("autores_sinopse") or r.get("campos", {}).get("autores_sinopse")
            if a and e.get("historico"):
                e["autoriaTexto"] = {"texto": f"Autor(es) da sinopse, na ficha técnica: {a}", "pagina": r.get("ficha1_pag") or r["paginas"][0]}; mud.append("autoria")
        # sinopse vinda de outra fonte (Galeria do Samba) não leva a página do livro
        if e.get("sinopse") and e.get("web") and e["paginas"].get("sinopse") is None:
            e["web"].setdefault("fontes", {}).setdefault("sinopse", e["web"].get("fonte") or "Galeria do Samba")
        json.dump(e, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"{slug}: {', '.join(mud) or 'nada'}")


if __name__ == "__main__":
    main()
