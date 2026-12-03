# Compara as funções congeladas de js/app.js (PLAN.md §0, regra 3) com o commit de base.
# Uso: python3 -I tools/check_frozen.py [commit-base]   (por omissão d3b5f27)
import pathlib, re, subprocess, sys

BASE = sys.argv[1] if len(sys.argv) > 1 else "d3b5f27"
ROOT = pathlib.Path(__file__).resolve().parent.parent

# Funções que nunca mudam. As que têm exceções [EXCEÇÃO UI] (enterFriend, sendTrade, changeQty,
# markPlaced, goPage, applyView, render...) não entram aqui e revêem-se à mão no git diff.
NAMES = [
    "class Collection", "save", "saveDirty", "saveStamps", "pruneStamps", "stampChange", "attach",
    "markDirty", "scheduleFlush", "flush", "syncNow", "login", "logout", "initSync",
    "parseBulk", "candidates", "prep", "invertCanvas", "getWorker", "ocrImage", "searchCards",
    "visible", "buildBinder", "normPage", "perView", "isNew", "updateTotal",
    "loadScript", "lsGet", "lsSet", "norm", "esc", "cleanSub", "compact", "titleOf", "cmpState",
]

def body(src, name):
    if name.startswith("class "):
        pat = re.compile(r"^" + re.escape(name) + r"\b", re.M)
    else:
        pat = re.compile(r"^(?:async )?function " + re.escape(name) + r"\s*\(", re.M)
    m = pat.search(src)
    if not m:
        # função de seta numa linha: const nome = ...;
        line = re.search(r"^const " + re.escape(name) + r"\s*=.*$", src, re.M)
        return line.group(0) if line else None
    i = src.index("{", m.end())
    depth = 0
    for j in range(i, len(src)):
        if src[j] == "{":
            depth += 1
        elif src[j] == "}":
            depth -= 1
            if depth == 0:
                return src[m.start():j + 1]
    return None

old = subprocess.run(["git", "show", f"{BASE}:js/app.js"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
new = (ROOT / "js/app.js").read_text(encoding="utf-8")
bad = []
for n in NAMES:
    a, b = body(old, n), body(new, n)
    if a is None:
        bad.append(f"{n}: não encontrada na base"); continue
    if b is None:
        bad.append(f"{n}: desapareceu"); continue
    if len(a) < 20:
        bad.append(f"{n}: extração suspeita ({len(a)} caracteres)"); continue
    if a != b:
        bad.append(f"{n}: DIFERENTE")
if bad:
    print("FALHOU")
    print("\n".join("  " + x for x in bad))
    sys.exit(1)
print(f"OK ({len(NAMES)} funções iguais à base {BASE})")
