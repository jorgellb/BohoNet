// Genera las imágenes Open Graph (1200×630 PNG) a partir de SVG.
// El texto se convierte a trazados con opentype.js para no depender de las
// fuentes instaladas en la máquina de build (local o Cloudflare Pages).
import { readFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import sharp from "sharp";
import * as opentype from "opentype.js/dist/opentype.mjs";
import { motifSvg, motifBackground } from "./motifs.js";

const require = createRequire(import.meta.url);
const fontPath = require.resolve("@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff");
const buf = readFileSync(fontPath);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

const CACHE = ".cache/og";
const W = 1200;
const H = 630;

function wrap(text, size, maxWidth, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (font.getAdvanceWidth(test, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s+\S+$/, "") + "…";
    return kept;
  }
  return lines;
}

// Caprasimo no trae el punto medio (·): se sustituye para evitar un glifo vacío.
const textPath = (str, x, y, size) => font.getPath(str.replace(/·/g, "-"), x, y, size).toPathData(1);

export function ogSvg({ title, eyebrow, motif }, palette) {
  let size = 72;
  let lines = wrap(title, size, 600, 3);
  if (lines.length === 3) {
    size = 60;
    lines = wrap(title, size, 620, 4);
  }
  const lh = size * 1.12;
  const blockH = lines.length * lh;
  const top = (H - blockH) / 2 + size * 0.8;
  const titlePaths = lines.map((l, i) => textPath(l, 80, top + i * lh, size)).join(" ");
  const [c1, c2] = motifBackground(motif, palette);
  const art = motifSvg(motif, { palette, id: "og" })
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${palette.ink}"/><stop offset="1" stop-color="#3a2147"/></linearGradient>
<linearGradient id="arch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<clipPath id="archclip"><path d="M760 630 L760 250 A190 190 0 0 1 1140 250 L1140 630Z"/></clipPath>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g fill="${palette.linen}" opacity=".5"><circle cx="680" cy="70" r="2"/><circle cx="90" cy="560" r="1.6"/><circle cx="620" cy="560" r="2.2"/><circle cx="1170" cy="40" r="1.4"/></g>
<path d="M760 630 L760 250 A190 190 0 0 1 1140 250 L1140 630Z" fill="url(#arch)"/>
<g clip-path="url(#archclip)"><g transform="translate(790 160) scale(1.6)">${art}</g></g>
<path d="M740 630 L740 250 A210 210 0 0 1 1160 250 L1160 630" fill="none" stroke="${palette.saffron}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
<path d="${textPath(eyebrow.toUpperCase(), 80, top - size - 18, 26)}" fill="${palette.saffron}"/>
<path d="${titlePaths}" fill="${palette.linen}"/>
<path d="M80 ${top + (lines.length - 1) * lh + 40} h120" stroke="${palette.saffron}" stroke-width="5" stroke-linecap="round"/>
<path d="${textPath("boho-chic.net", 80, 580, 30)}" fill="${palette.rose}"/>
</svg>`;
}

/** Renderiza (con caché por contenido) una lista de tarjetas OG dentro de outDir. */
export async function renderOgImages(cards, palette, outDir) {
  mkdirSync(CACHE, { recursive: true });
  let rendered = 0;
  await Promise.all(
    cards.map(async (card) => {
      const svg = ogSvg(card, palette);
      const hash = createHash("sha1").update(svg).digest("hex").slice(0, 16);
      const cached = join(CACHE, `${hash}.png`);
      if (!existsSync(cached)) {
        await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(cached);
        rendered++;
      }
      const target = join(outDir, card.file);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(cached, target);
    }),
  );
  return rendered;
}

/** Iconos PNG (favicon, apple-touch, manifest) a partir del SVG del favicon. */
export async function renderIcons(svgString, outDir) {
  const sizes = { "favicon-32.png": 32, "apple-touch-icon.png": 180, "icon-192.png": 192, "icon-512.png": 512 };
  mkdirSync(join(outDir, "assets/img"), { recursive: true });
  await Promise.all(
    Object.entries(sizes).map(([name, size]) =>
      sharp(Buffer.from(svgString), { density: 300 }).resize(size, size).png().toFile(join(outDir, "assets/img", name)),
    ),
  );
}
