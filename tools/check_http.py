# Serve a pasta do projeto numa thread, pede o HTML e todos os href/src locais que ele referencia
# (mais os ficheiros extra dados como argumento) e desliga-se. Sem processos soltos.
# Uso: python3 -I tools/check_http.py [caminho-extra ...]
import http.server, pathlib, re, socketserver, sys, threading, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = "checklist_turbo_attax_f1_2026.html"

class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def log_message(self, *a): pass

socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 0), Quiet)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

def get(path):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/{path}", timeout=10) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""

bad = 0
status, body = get(PAGE)
print(f"{status} {PAGE} ({len(body)} bytes)")
html = body.decode("utf-8", "replace")
refs = [r for r in re.findall(r'(?:href|src)="([^"#]+)"', html) if not re.match(r"(https?:|data:|mailto:)", r)]
for r in refs + sys.argv[1:]:
    s, b = get(r)
    print(f"{s} {r} ({len(b)} bytes)")
    if s != 200 or not b: bad += 1
if status != 200: bad += 1
srv.shutdown(); srv.server_close()
print("OK" if not bad else f"FALHOU ({bad} problemas)")
sys.exit(1 if bad else 0)
