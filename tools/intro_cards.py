# Lê assets/intro/cards/ e escreve a lista de imagens em js/landing.js (entre os marcadores
# "intro-cards:begin" e "intro-cards:end"). Depois atualiza o ?v= do HTML para a cache não servir a versão antiga.
# Uso: python3 -I tools/intro_cards.py
import datetime, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIR = ROOT / "assets/intro/cards"
JS = ROOT / "js/landing.js"
HTML = ROOT / "checklist_turbo_attax_f1_2026.html"

files = sorted(p.name for p in DIR.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")) if DIR.is_dir() else []
items = ", ".join(f'"assets/intro/cards/{f}"' for f in files)
src = JS.read_text(encoding="utf-8")
pat = re.compile(r"(// intro-cards:begin\n).*?(\n  // intro-cards:end)", re.S)
assert pat.search(src), "marcadores intro-cards não encontrados em js/landing.js"
new = pat.sub(lambda m: m.group(1) + f"  const INTRO_CARD_IMAGES = [{items}];" + m.group(2), src, count=1)
if new == src:
    print("Sem alterações em js/landing.js.")
else:
    JS.write_text(new, encoding="utf-8")
    html = HTML.read_text(encoding="utf-8")
    cur = re.search(r"\?v=(\d{8})([a-z])", html)
    today = datetime.date.today().strftime("%Y%m%d")
    nxt = today + ("a" if not cur or cur.group(1) != today else chr(ord(cur.group(2)) + 1))
    HTML.write_text(re.sub(r"\?v=\d{8}[a-z]", "?v=" + nxt, html), encoding="utf-8")
    print(f"{len(files)} imagem(ns) na intro; versão dos ficheiros: {nxt}")
for f in files:
    print("  ", f)
