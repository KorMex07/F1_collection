# Verificação mínima de sintaxe sem node: balanceamento de () [] {} em JS e {} em CSS.
# Ignora strings, template literals (com ${} aninhados), comentários e literais de regex.
# Uso: python3 -I tools/check_syntax.py [ficheiros...]   (por omissão: js/*.js e css/*.css)
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAIRS = {")": "(", "]": "[", "}": "{"}
REGEX_PREV = set("(,=:[!&|?{};+-*%<>~^") | {None}
KEYWORDS = ("return", "typeof", "case", "in", "of", "delete", "void", "throw", "else", "do")

def check_js(src, name):
    errs, stack = [], []          # stack de (char, linha); "`" marca um template aberto
    i, n, line = 0, len(src), 1
    last = None                   # último caráter significativo
    last_word = ""
    def err(msg): errs.append(f"{name}:{line}: {msg}")
    while i < n:
        c = src[i]
        if c == "\n": line += 1; i += 1; continue
        if c.isspace(): i += 1; continue
        if stack and stack[-1][0] == "`":
            # dentro de um template literal
            if c == "\\": i += 2; continue
            if c == "`": stack.pop(); last = "`"; i += 1; continue
            if c == "$" and src.startswith("${", i): stack.append(("${", line)); last = None; i += 2; continue
            i += 1; continue
        if src.startswith("//", i):
            while i < n and src[i] != "\n": i += 1
            continue
        if src.startswith("/*", i):
            j = src.find("*/", i + 2)
            if j < 0: err("comentário /* sem fim"); return errs
            line += src.count("\n", i, j); i = j + 2; continue
        if c in "\"'":
            q = c; i += 1
            while i < n and src[i] != q:
                if src[i] == "\\": i += 1
                if i < n and src[i] == "\n": err("string sem fim na linha"); break
                i += 1
            i += 1; last = q; last_word = ""; continue
        if c == "`": stack.append(("`", line)); i += 1; continue
        if c == "/" and (last in REGEX_PREV or last_word in KEYWORDS):
            j = i + 1; in_cls = False
            while j < n and src[j] != "\n":
                if src[j] == "\\": j += 2; continue
                if src[j] == "[": in_cls = True
                elif src[j] == "]": in_cls = False
                elif src[j] == "/" and not in_cls: break
                j += 1
            i = j + 1
            while i < n and src[i].isalpha(): i += 1
            last = "/"; last_word = ""; continue
        if c in "([{":
            stack.append((c, line)); last = c; last_word = ""; i += 1; continue
        if c in ")]}":
            if c == "}" and stack and stack[-1][0] == "${":
                stack.pop(); i += 1; continue          # volta ao template
            if not stack or stack[-1][0] != PAIRS[c]:
                err(f"'{c}' sem par" + (f" (aberto: '{stack[-1][0]}' na linha {stack[-1][1]})" if stack else "")); return errs
            stack.pop(); last = c; last_word = ""; i += 1; continue
        if c.isalnum() or c in "_$":
            j = i
            while j < n and (src[j].isalnum() or src[j] in "_$"): j += 1
            last_word = src[i:j]; last = "a"; i = j; continue
        last = c; last_word = ""; i += 1
    for ch, ln in stack:
        errs.append(f"{name}:{ln}: '{ch}' nunca fechado")
    return errs

def check_css(src, name):
    errs, depth, line, i, n = [], 0, 1, 0, len(src)
    while i < n:
        c = src[i]
        if c == "\n": line += 1
        elif src.startswith("/*", i):
            j = src.find("*/", i + 2)
            if j < 0: return [f"{name}:{line}: comentário sem fim"]
            line += src.count("\n", i, j); i = j + 2; continue
        elif c in "\"'":
            q = c; i += 1
            while i < n and src[i] != q:
                if src[i] == "\\": i += 1
                i += 1
        elif c == "{": depth += 1
        elif c == "}":
            depth -= 1
            if depth < 0: return [f"{name}:{line}: '}}' a mais"]
        i += 1
    if depth: errs.append(f"{name}: {depth} '{{' sem fechar")
    return errs

files = [pathlib.Path(a) for a in sys.argv[1:]] or sorted(ROOT.glob("js/*.js")) + sorted(ROOT.glob("css/*.css"))
all_errs = []
for f in files:
    f = f if f.is_absolute() else pathlib.Path.cwd() / f
    src = f.read_text(encoding="utf-8")
    rel = f.relative_to(ROOT) if ROOT in f.parents else f
    all_errs += check_css(src, rel) if f.suffix == ".css" else check_js(src, rel)
if all_errs:
    print("FALHOU"); print("\n".join("  " + e for e in all_errs)); sys.exit(1)
print(f"OK ({len(files)} ficheiros: " + ", ".join(str(f.name) for f in files) + ")")
