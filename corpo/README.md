# Medida

App pessoal (PWA) de treino, medidas, dieta, água, sono, inchaço e remédio. Independente do Acervo Carnaval e fora de `site/`, portanto não entra no deploy dele.

- Estático, sem build: `python3 -m http.server` nesta pasta. Para instalar no celular precisa de HTTPS.
- Os dados ficam no `localStorage` do aparelho; nada é enviado.
- `body3d.js` deforma uma malha humana até bater com as circunferências. Os arquivos de `model/` saem de `tools/build_model.py`, com dados do MakeHuman (malha, variações, pele, cabelo e olhos, CC0 1.0).
- `coach.js`: média de peso, revisão da meta de calorias e saldo das refeições. `photos.js`: fotos no IndexedDB do aparelho.
- `food.js`: tabela de alimentos e cálculo das colheres.
- Gordura: 7 dobras (Jackson-Pollock) ou fita (Marinha dos EUA).
- Fotos: carregadas de `yuhonas/free-exercise-db`. A origem não garante que as imagens sejam de domínio público, por isso não foram copiadas; troque-as antes de uso comercial.
- Vídeos: incorporados do YouTube, dos respectivos canais. Licenças de three.js e do mapa muscular (MIT) em `vendor/`.
