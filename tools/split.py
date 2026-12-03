# Separa o ficheiro único em css/js/assets sem alterar conteúdo. Correr uma vez.
import base64, pathlib, re
V = "20261203a"
root = pathlib.Path(__file__).resolve().parent.parent
html_p = root / "checklist_turbo_attax_f1_2026.html"
src = html_p.read_text(encoding="utf-8")

m_css = re.search(r"<style>\n(.*?)</style>\n", src, re.S)
m_js = re.search(r"<script>\n(.*?)</script>\n", src, re.S)
m_logo = re.search(r'src="data:image/webp;base64,([A-Za-z0-9+/=]+)"', src)
assert m_css and m_js and m_logo
css, js = m_css.group(1), m_js.group(1)
cards_line, rest = js.split("\n", 1)
assert cards_line.startswith("const CARDS = [") and cards_line.endswith(";")
assert src.count(m_css.group(0)) == 1 and src.count(m_js.group(0)) == 1

for d in ("css", "js", "assets"):
    (root / d).mkdir(exist_ok=True)
(root / "css/app.css").write_text(css, encoding="utf-8")
(root / "js/cards.js").write_text(cards_line + "\n", encoding="utf-8")
(root / "js/app.js").write_text(rest, encoding="utf-8")
(root / "assets/logo.webp").write_bytes(base64.b64decode(m_logo.group(1)))

out = src.replace(m_css.group(0), f'<link rel="stylesheet" href="css/app.css?v={V}">\n')
out = out.replace(m_js.group(0),
    f'<script src="js/cards.js?v={V}"></script>\n<script src="js/app.js?v={V}"></script>\n')
out = out.replace(m_logo.group(0), f'src="assets/logo.webp?v={V}"')
html_p.write_text(out, encoding="utf-8")

# verificação: juntar as peças tem de dar exatamente o original
rebuilt_js = (root / "js/cards.js").read_text(encoding="utf-8") + (root / "js/app.js").read_text(encoding="utf-8")
assert rebuilt_js == js, "JS diferente"
assert (root / "css/app.css").read_text(encoding="utf-8") == css, "CSS diferente"
assert base64.b64encode((root / "assets/logo.webp").read_bytes()).decode() == m_logo.group(1), "logo diferente"
print("OK", len(out.splitlines()), "linhas no HTML")
