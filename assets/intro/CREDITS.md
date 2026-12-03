# Imagens da intro

- `cards/*.webp`: cópias reduzidas (máx. 600 px de largura) das imagens de `img/` do dono do site, geradas por `tools/intro_cards.py`. Os originais não são alterados.
- Fundo do título: ilustração SVG própria de Silverstone (no HTML, `#ixScene`). Não há foto.

## Pôr uma foto própria de Silverstone
1. Pôr o ficheiro em `assets/intro/` (JPG ou WebP, cerca de 1600 px de largura).
2. Em `js/landing.js`, preencher `INTRO_PHOTO` (caminho), `INTRO_PHOTO_POS` (enquadramento, por exemplo `"50% 60%"`) e, se a licença pedir atribuição, `INTRO_PHOTO_CREDIT` (texto) e `INTRO_PHOTO_LINK` (endereço).
3. Atualizar o `?v=` do HTML.
A foto só aparece se estiver descodificada quando a cena do título entra; senão fica a ilustração.
