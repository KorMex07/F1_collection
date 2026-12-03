// Redimensiona imagens para WebP (máx. 600 px de largura, nunca aumenta). Não altera as originais.
// Uso: tools/node.sh tools/cards_resize.mjs <origem> <destino> [<origem> <destino> ...]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, extname } from "node:path";
import { openChrome } from "./cdp.mjs";

const a = process.argv.slice(2);
if (!a.length || a.length % 2) { console.error("uso: cards_resize.mjs <origem> <destino> ..."); process.exit(2); }
const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const b = await openChrome({ width: 800, height: 600, dpr: 1, mobile: false });
let total = 0, bad = 0;
try {
  for (let i = 0; i < a.length; i += 2) {
    const [src, dst] = [a[i], a[i + 1]];
    try {
      const data = readFileSync(src).toString("base64");
      const js = `(async()=>{const im=new Image();im.src="data:${MIME[extname(src).toLowerCase()] || "image/jpeg"};base64,${data}";await im.decode();
        const w=Math.min(600,im.naturalWidth),h=Math.round(im.naturalHeight*w/im.naturalWidth),c=document.createElement("canvas");c.width=w;c.height=h;
        const g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(im,0,0,w,h);
        const u=c.toDataURL("image/webp",.78);if(!u.startsWith("data:image/webp"))throw new Error("o Chrome não gerou WebP");return w+"|"+h+"|"+u.split(",")[1]})()`;
      const [w, h, d] = (await b.evalJs(js, true)).split("|");
      const buf = Buffer.from(d, "base64");
      mkdirSync(dirname(dst), { recursive: true }); writeFileSync(dst, buf); total += buf.length;
      console.log(`${dst.split(/[\\/]/).pop()} ${w}x${h} ${Math.round(buf.length / 1024)} KB`);
    } catch (e) { bad++; console.error("ERRO", src, e.message); }
  }
} finally { await b.close(); }
console.log(`total ${Math.round(total / 1024)} KB, ${bad} erros`);
process.exit(bad ? 1 : 0);
