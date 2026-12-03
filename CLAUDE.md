# Coleção Turbo Attax F1 2026

Site pessoal para gerir a minha coleção de cartas Topps Turbo Attax F1 2026.
Página checklist_turbo_attax_f1_2026.html com css/ e js/ à parte, JavaScript puro,
sem framework nem build, publicado em GitHub Pages (repositório KorMex07/F1_collection).
Responder sempre em português de Portugal.

## Estrutura
- checklist_turbo_attax_f1_2026.html: só o HTML (marcação). Não renomear (não
  existe index.html; o site abre pelo nome completo do ficheiro). Todos os
  ficheiros locais levam `?v=<versão>` para evitar cache antiga: ao alterar
  CSS ou JS, mudar o `?v=` em todo o HTML.
- css/: app.css (base, tokens, lista, janelas, amigos), binder.css (caderneta,
  capa, viragem 3D, cartas), landing.css (ecrã de entrada).
- js/: cards.js (as 423 cartas em JSON), icons.js (ícones SVG de linha),
  app.js (lógica e sincronização), binder-fx.js (animações da caderneta: só
  anima, nunca altera dados), landing.js (ecrã de entrada estático).
- assets/: logo e foto do ecrã de entrada. img/: imagens das séries.
- apple-touch-icon.png e icon.png: ícones do atalho no ecrã inicial do iPhone.
- tools/: verificações (check_syntax.py, check_frozen.py, check_http.py) e
  scripts de teste com o Chrome. Não fazem parte do site.
- sql/: amigos.sql, trocas.sql, caderneta.sql, alterações à base de dados.
  Corro-os à mão no SQL Editor do Supabase, por esta ordem. Nunca assumir
  que já foram corridos: se uma funcionalidade precisar de SQL novo, escrever
  um .sql novo em sql/ e avisar-me. A pasta não vai para o git.

## Regras da coleção
- Cada carta tem id (1–353, GU 1–11, SUN 1–11, GG 1–8, LE 1–18, BG 1–2,
  MR-xxx e RR-xxx) e uma quantidade (repetidas = quantidade > 1).
- Os 100% da barra de progresso são 383 cartas: set base (1–353) mais as
  exclusivas das latas (Guardians of the Grid, Sunshine State, Greats of the
  Grid). Limited Editions, Black Gold e Relics (40 cartas) ficam numa barra
  extra separada e não contam para os 100%.
- Caderneta: páginas de 3x3. A página 1 fica sozinha à direita; as seguintes
  em pares (2–3, 4–5, ...). Séries especiais começam em página nova.
- Cartas "novas" (adicionadas e ainda por pôr na caderneta) aparecem a azul
  até eu carregar em "Já as pus na caderneta" (com confirmação). O Histórico
  mostra todas as cartas pela data em que foram adicionadas, postas ou não.

## Funcionalidades
- Lista por séries com filtros, pesquisa e quantidades; vista Caderneta.
- Caderneta em 3D: capa que abre (1.ª vez por sessão), página a virar, carta
  que entra no bolso, brilho holográfico nas cartas especiais, celebrações ao
  completar página/série/set. Tudo respeita prefers-reduced-motion.
- Atalhos: `/` pesquisa, `L` lista, `C` caderneta. Aviso com "Desfazer" ao
  mudar quantidades sem confirmação. "Copiar faltas/repetidas" no menu "Mais".
- Ecrã de entrada estático (foto + "Entrar"), desligável no menu "Mais".
- Leitura de cartas pela câmara com OCR (Tesseract.js), sempre com
  confirmação antes de adicionar. Adicionar por números em massa.
- Pop-ups de confirmação ao adicionar/remover (com opção para desligar).
- Amigos: ligação com confirmação dos dois lados; ver a coleção do amigo em
  modo só leitura, comparar coleções e pedir cartas repetidas dele.
- Pedidos de troca: o amigo aceita ou recusa; ao aceitar, o servidor passa
  1 cópia de cada carta (só repetidas) para mim. Tudo via funções SQL.

## Sincronização (Supabase)
- Login por email e palavra-passe (registos desligados; utilizadores criados
  à mão). Projeto: https://gbqaptblssvsqlgsfply.supabase.co
- Tabela collection (user_id, card_id, qty, added_at, placed_at) com RLS: cada
  utilizador só mexe nas suas linhas. Amigos e trocas (friendships,
  trade_requests) só se alteram através das funções SQL do sql/amigos.sql e do
  sql/trocas.sql.
- Funciona offline: cache em localStorage e envio das alterações pendentes
  quando há rede.
- A chave anon/publishable pode estar no código (é pública por desenho).
  NUNCA pôr no código, nem em commits, a chave service_role nem a password da
  base de dados.

## Como trabalhar
- Antes de alterar, ler o código à volta e reutilizar os tokens CSS (--s-*,
  --surface-*, --text-*, --dur-*) e os ícones de icons.js.
- Mudanças pequenas e focadas. Não reescrever o ficheiro todo.
- Antes de dar uma tarefa por concluída, correr `python3 -I tools/check_syntax.py`,
  `check_frozen.py` e `check_http.py`.
- Testar abrindo o checklist_turbo_attax_f1_2026.html no browser (telemóvel
  e computador): a página tem de funcionar também só com a cache local, sem rede.
- Publicar: git add, git commit, git push (o GitHub Pages atualiza sozinho).
  Fazer commit e push só quando eu pedir.
- Estilo: tema escuro por defeito (claro via prefers-color-scheme), ícones SVG
  de linha em vez de emojis, interface limpa com pouco texto visível.
