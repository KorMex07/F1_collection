# Imagens da intro

- `cards/*.webp`: cópias reduzidas (máx. 600 px de largura) das imagens de `img/` do dono do site, geradas por `tools/intro_cards.py`. Os originais não são alterados.
- `18a1329455b3052bd2fba74fe6747050_t.jpeg`: foto de fundo do título (pista ao pôr do sol), fornecida pelo dono do site (607×340 px). Origem e direitos da responsabilidade de quem a pôs aqui.
- A ilustração SVG própria de Silverstone (no HTML, `#ixScene`) fica como alternativa se a foto não carregar a tempo.

## Pôr uma foto própria de Silverstone
1. Pôr o ficheiro em `assets/intro/` (JPG ou WebP, cerca de 1600 px de largura).
2. Em `js/landing.js`, preencher `INTRO_PHOTO` (caminho), `INTRO_PHOTO_POS` (enquadramento, por exemplo `"50% 60%"`) e, se a licença pedir atribuição, `INTRO_PHOTO_CREDIT` (texto) e `INTRO_PHOTO_LINK` (endereço).
3. Atualizar o `?v=` do HTML.
A foto só aparece se estiver descodificada quando a cena do título entra; senão fica a ilustração.
