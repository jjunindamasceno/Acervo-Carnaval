#!/usr/bin/env bash
# Baixa os PDFs do Livro Abre-Alas de um ano e gera site/data/<ano> e site/img/<ano>.
# Uso: tools/build-year.sh 2026   (requer poppler-utils: pdftotext, pdfimages)
set -euo pipefail
ANO="$1"; ROOT="$(cd "$(dirname "$0")/.." && pwd)"; WORK="$(mktemp -d)"
for n in domingo segunda terca; do
  curl -sfL -o "$WORK/$n$ANO.pdf" "https://liesa.org.br/downloads/carnaval/$n$ANO.pdf"
  pdftotext "$WORK/$n$ANO.pdf" "$WORK/$n.raw.txt"
  mkdir -p "$WORK/imgs/$n"; pdfimages -all -p "$WORK/$n$ANO.pdf" "$WORK/imgs/$n/i"
  pdfimages -list "$WORK/$n$ANO.pdf" > "$WORK/imgs/$n.list"
done
python3 "$ROOT/tools/extract.py" "$WORK" "$ROOT/site" "$ANO"
echo "Pronto. Adicione \"$ANO\" em site/data/anos.json se ainda não estiver lá."
