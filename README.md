# Abre-Alas Digital

Leitor dos Livros Abre-Alas do Grupo Especial (LIESA) — uso pessoal/acadêmico, sem fins lucrativos.
Conteúdo © LIESA e agremiações; cada tela cita o PDF original e a página.

- `site/` — site estático (PWA): `index.html`, `app.js`, `styles.css`, `sw.js`, dados em `site/data/<ano>/`.
- `tools/extract.py` — extrai sinopse, justificativa, alegorias, fantasias, casais, samba e fichas dos PDFs.
- `tools/build-year.sh <ano>` — baixa os PDFs da LIESA e regenera os dados do ano.
- `site/data/links.json` — links curados de YouTube/Spotify por escola:
  `{"2026": {"portela": {"youtube": "ID_DO_VIDEO", "spotify": "track/ID"}}}`

Deploy: Netlify, publicando a pasta `site/`.
