# Gera cópias WebP (máx. 600 px de largura) das imagens de img/ em assets/intro/cards/ (as originais não são alteradas)
# e escreve a lista em js/landing.js (entre os marcadores "intro-cards:begin" e "intro-cards:end").
# Atualiza o ?v= do HTML se algo mudou. Precisa do Node e do Chrome do Windows (tools/node.sh, tools/cdp.mjs).
# Uso: python3 -I tools/intro_cards.py
import datetime, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, DST = ROOT / "img", ROOT / "assets/intro/cards"
JS, HTML = ROOT / "js/landing.js", ROOT / "checklist_turbo_attax_f1_2026.html"

def win(p):
    return subprocess.run(["wslpath", "-w", str(p)], capture_output=True, text=True, check=True).stdout.strip()

srcs = sorted(p for p in SRC.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"))
DST.mkdir(parents=True, exist_ok=True)
want = {p.stem: p for p in srcs}
pairs = [(p, DST / (p.stem + ".webp")) for p in srcs]
todo = [(s, d) for s, d in pairs if not d.exists() or d.stat().st_mtime < s.stat().st_mtime]
changed = False
if todo:
    cmd = [str(ROOT / "tools/node.sh"), str(ROOT / "tools/cards_resize.mjs")]
    for s, d in todo:
        cmd += [win(s), win(d)]
    r = subprocess.run(cmd, text=True)
    if r.returncode:
        sys.exit("Falhou a gerar as imagens (ver erros acima). js/landing.js não foi alterado.")
    changed = True
for old in DST.glob("*.webp"):
    if old.stem not in want:
        old.unlink(); changed = True
items = ", ".join(f'"assets/intro/cards/{d.name}"' for _, d in pairs)
src = JS.read_text(encoding="utf-8")
pat = re.compile(r"(// intro-cards:begin\n).*?(\n  // intro-cards:end)", re.S)
assert pat.search(src), "marcadores intro-cards não encontrados em js/landing.js"
new = pat.sub(lambda m: m.group(1) + f"  const INTRO_CARD_IMAGES = [{items}];" + m.group(2), src, count=1)
if new != src:
    JS.write_text(new, encoding="utf-8"); changed = True
if changed:
    html = HTML.read_text(encoding="utf-8")
    cur = re.search(r"\?v=(\d{8})([a-z])", html)
    today = datetime.date.today().strftime("%Y%m%d")
    nxt = today + ("a" if not cur or cur.group(1) != today else chr(ord(cur.group(2)) + 1))
    HTML.write_text(re.sub(r"\?v=\d{8}[a-z]", "?v=" + nxt, html), encoding="utf-8")
    print(f"{len(pairs)} imagem(ns) na intro; versão dos ficheiros: {nxt}")
else:
    print(f"Sem alterações ({len(pairs)} imagens).")
