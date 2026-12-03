# Contraste (WCAG) do texto da intro contra o fundo capturado. Lê o PNG só com zlib (sem dependências).
# Uso: python3 -I tools/contrast.py <fundo.png> <dpr> <x,y,w,h,#cor> [...]   (retângulos em px CSS)
# Usa o percentil 90 da luminância do fundo atrás do texto (o ponto mais claro que ainda conta) e compara com a cor do texto.
import struct, sys, zlib

def read_png(path):
    d = open(path, "rb").read()
    assert d[:8] == b"\x89PNG\r\n\x1a\n"
    pos, idat, w = 8, b"", 0
    while pos < len(d):
        n, t = struct.unpack(">I4s", d[pos:pos + 8]); body = d[pos + 8:pos + 8 + n]; pos += 12 + n
        if t == b"IHDR": w, h, depth, ctype, _, _, inter = struct.unpack(">IIBBBBB", body)
        elif t == b"IDAT": idat += body
    assert depth == 8 and ctype in (2, 6) and inter == 0, "só PNG 8 bits RGB/RGBA sem entrelaçamento"
    bpp = 3 if ctype == 2 else 4
    raw = zlib.decompress(idat); stride = w * bpp; rows = []; prev = bytearray(stride); p = 0
    for _ in range(h):
        f = raw[p]; line = bytearray(raw[p + 1:p + 1 + stride]); p += 1 + stride
        if f == 1:
            for i in range(bpp, stride): line[i] = (line[i] + line[i - bpp]) & 255
        elif f == 2:
            for i in range(stride): line[i] = (line[i] + prev[i]) & 255
        elif f == 3:
            for i in range(stride): line[i] = (line[i] + (((line[i - bpp] if i >= bpp else 0) + prev[i]) >> 1)) & 255
        elif f == 4:
            for i in range(stride):
                a = line[i - bpp] if i >= bpp else 0; b = prev[i]; c = prev[i - bpp] if i >= bpp else 0
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else (b if pb <= pc else c))) & 255
        rows.append(line); prev = line
    return w, h, bpp, rows

def lum(r, g, b):
    f = lambda v: (v / 255 / 12.92) if v / 255 <= .03928 else (((v / 255) + .055) / 1.055) ** 2.4
    return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)

path, dpr = sys.argv[1], float(sys.argv[2])
w, h, bpp, rows = read_png(path)
bad = 0
for spec in sys.argv[3:]:
    x, y, rw, rh, col = spec.split(","); x, y, rw, rh = (float(v) * dpr for v in (x, y, rw, rh))
    tc = col.lstrip("#"); tl = lum(*(int(tc[i:i + 2], 16) for i in (0, 2, 4)))
    ls = []
    for yy in range(max(0, int(y)), min(h, int(y + rh)), 2):
        row = rows[yy]
        for xx in range(max(0, int(x)), min(w, int(x + rw)), 2): ls.append(lum(row[xx * bpp], row[xx * bpp + 1], row[xx * bpp + 2]))
    ls.sort(); bg = ls[int(len(ls) * .9)] if ls else 0
    cr = (max(tl, bg) + .05) / (min(tl, bg) + .05)
    print(f"{spec}: contraste {cr:.2f}:1 (fundo p90 L={bg:.3f})")
