# Medida

App pessoal (PWA) de treino, medidas, dieta, água, sono, inchaço e remédio. Independente do Acervo Carnaval e fora de `site/`, portanto não entra no deploy dele.

- Estático, sem build: `python3 -m http.server` nesta pasta. Para instalar no celular precisa de HTTPS.
- Os dados ficam no `localStorage` do aparelho; nada é enviado.
- `body3d.js` monta o corpo 3D pelas circunferências. Gordura: 7 dobras (Jackson-Pollock) ou fita (Marinha dos EUA).
- Fotos: carregadas de `yuhonas/free-exercise-db`. A origem não garante que as imagens sejam de domínio público, por isso não foram copiadas; troque-as antes de uso comercial.
- Vídeos: incorporados do YouTube, dos respectivos canais. Licenças de three.js e do mapa muscular (MIT) em `vendor/`.
