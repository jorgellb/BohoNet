// Imágenes verticales para Pinterest (1000×1500 PNG), generadas al compilar:
// - una por diagrama de la Guía de estilo (la lámina con su pie como titular);
// - una por artículo de la guía (motivo en un arco + título).
// El texto se convierte a trazados con opentype.js, así no depende de las fuentes
// instaladas en la máquina de build (local o Cloudflare Pages).
import { readFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import sharp from "sharp";
import * as opentype from "opentype.js/dist/opentype.mjs";
import { motifSvg, motifBackground } from "./motifs.js";

const require = createRequire(import.meta.url);
const CACHE = ".cache/pins";
const W = 1000;
const H = 1500;
const INK = "#2B1E3F";

let fonts;
const loadFont = (mod) => {
  const b = readFileSync(require.resolve(mod));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const F = () =>
  (fonts ??= {
    display: loadFont("@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff"),
    serif: loadFont("@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff"),
    bold: loadFont("@fontsource/source-serif-4/files/source-serif-4-latin-700-normal.woff"),
    hand: loadFont("@fontsource/caveat/files/caveat-latin-600-normal.woff"),
  });

const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
// Caprasimo no trae el punto medio (·).
const clean = (font, s) => (font === F().display ? s.replace(/·/g, "-") : s);
// Se maqueta carácter a carácter (sin sustituciones GSUB): con ligaduras y alternativas
// contextuales opentype.js 2 devuelve a veces coordenadas NaN y el trazado se corta.
const glyphsOf = (font, s) => [...s].map((ch) => font.charToGlyph(ch));
const width = (font, s, size) => (glyphsOf(font, clean(font, s)).reduce((a, g) => a + (g.advanceWidth || 0), 0) * size) / font.unitsPerEm;

/** Trazado de una línea de texto; anchor: start | middle | end. */
function textPath(font, str, x, y, size, anchor = "start") {
  const s = clean(font, str);
  const w = width(font, s, size);
  let cx = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const k = size / font.unitsPerEm;
  const X = (v) => Math.round((cx + v * k) * 10) / 10;
  const Y = (v) => Math.round((y - v * k) * 10) / 10;
  let d = "";
  for (const g of glyphsOf(font, s)) {
    // Contorno en unidades de la fuente (y hacia arriba): se escala y se invierte aquí.
    for (const c of g.path.commands) {
      if (c.type === "M" || c.type === "L") d += `${c.type}${X(c.x)} ${Y(c.y)}`;
      else if (c.type === "Q") d += `Q${X(c.x1)} ${Y(c.y1)} ${X(c.x)} ${Y(c.y)}`;
      else if (c.type === "C") d += `C${X(c.x1)} ${Y(c.y1)} ${X(c.x2)} ${Y(c.y2)} ${X(c.x)} ${Y(c.y)}`;
      else if (c.type === "Z") d += "Z";
    }
    cx += (g.advanceWidth || 0) * k;
  }
  if (d.includes("NaN")) throw new Error(`[pins] trazado NaN para «${str}»`);
  return d;
}

/** Parte un texto en líneas que caben en maxWidth (con «…» si sobran líneas). */
function wrap(font, text, size, maxWidth, maxLines = 4) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (width(font, test, size) > maxWidth && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s+\S+$/, "") + "…";
    return kept;
  }
  return lines;
}

// Colores y fuentes que en la web pone el CSS de .dg (aquí no hay hoja de estilos externa).
const TEXT_FILL = { "dg-muted": "#6c5a66", "dg-accent": "#B5473A", "dg-accent-t": "#8a3328", "dg-hand": "#6B2D52", "dg-on": "#fff", "dg-ink": INK };
const PIN_CSS = `.dg-axis{stroke:rgba(43,30,63,.4);fill:none}.dg-stroke{stroke:${INK}}.dg-bg{fill:#FBF3EC}.dg-bg-soft{fill:#F3E1D5}.dg-dot{fill:#fff;stroke:${INK};stroke-width:2.4}.dg-skirt{opacity:0}.dg-skirt.is-on{opacity:1}.dg-dullfx{opacity:0}.dg-len path.t{fill:rgba(43,30,63,.5)}.dg-len.is-on path.t{fill:#B5473A}`;

const TEXT_RE = /<text x="([-\d.]+)" y="([-\d.]+)" text-anchor="(\w+)" font-size="([\d.]+)"(?: font-weight="(\d+)")?(?: class="([^"]*)")?>([\s\S]*?)<\/text>/g;

/** Convierte los <text> de un SVG de diagrama en trazados y deja el resto listo para sharp. */
function staticSvg(body) {
  const f = F();
  return body
    .replace(/<title[^>]*>[\s\S]*?<\/title>/g, "")
    .replace(/<g class="dg-fan" style="--a:(-?[\d.]+)deg;[^"]*">/g, '<g transform="rotate($1)">')
    .replace(TEXT_RE, (_, x, y, anchor, size, weight, cls = "", content) => {
      const classes = cls.split(/\s+/);
      const hand = classes.includes("dg-hand");
      const font = classes.includes("dg-accent") ? f.display : hand ? f.hand : Number(weight) >= 600 ? f.bold : f.serif;
      const fill = classes.map((c) => TEXT_FILL[c]).find(Boolean) || INK;
      return `<path class="t" fill="${fill}" d="${textPath(font, unesc(content), Number(x), Number(y), hand ? 20 : Number(size), anchor)}"/>`;
    });
}

const parseVb = (vb) => vb.trim().split(/[\s,]+/).map(Number);

/** Lámina de varias figuras (cellsFigure) recompuesta en una rejilla de ancho w. */
function cellsGrid(html, w) {
  const f = F();
  const cells = [...html.matchAll(/<div class="dg-cell"[^>]*><svg viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/svg><span class="dg-cell-label">([^<]*)<\/span>(?:<span class="dg-cell-sub">([^<]*)<\/span>)?<\/div>/g)]
    .map(([, vb, svg, label, sub]) => ({ vb: parseVb(vb), svg, label: unesc(label), sub: sub ? unesc(sub) : "" }));
  const n = cells.length;
  const cols = n <= 2 ? n : n <= 4 ? 2 : 3;
  const cw = w / cols;
  const art = Math.min(...cells.map((c) => (cw - 24) * (c.vb[3] / c.vb[2])));
  const hasSub = cells.some((c) => c.sub);
  const labelSize = cols >= 4 ? 24 : 28;
  const subSize = cols >= 4 ? 19 : 22;
  const rowH = art + 14 + labelSize * 2.3 + (hasSub ? subSize * 2.6 : 0) + 18;
  let out = "";
  cells.forEach((c, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const x = (w - inRow * cw) / 2 + (i % cols) * cw;
    const y = row * rowH;
    const aw = art * (c.vb[2] / c.vb[3]);
    out += `<svg x="${x + (cw - aw) / 2}" y="${y}" width="${aw}" height="${art}" viewBox="${c.vb.join(" ")}" overflow="visible">${staticSvg(c.svg)}</svg>`;
    let ty = y + art + 14 + labelSize;
    for (const l of wrap(f.bold, c.label, labelSize, cw - 16, 2)) { out += `<path fill="${INK}" d="${textPath(f.bold, l, x + cw / 2, ty, labelSize, "middle")}"/>`; ty += labelSize * 1.15; }
    if (c.sub) {
      ty += 4;
      for (const l of wrap(f.serif, c.sub, subSize, cw - 16, 2)) { out += `<path fill="#6c5a66" d="${textPath(f.serif, l, x + cw / 2, ty, subSize, "middle")}"/>`; ty += subSize * 1.2; }
    }
  });
  return { svg: out, h: Math.ceil(n / cols) * rowH };
}

/** SVG del pin de un diagrama a partir del HTML de su <figure>. */
export function diagramPinSvg(figureHtml, { eyebrow, site }) {
  const f = F();
  const caption = unesc((figureHtml.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/) || [])[1] || "");
  let size = 54;
  let lines = wrap(f.display, caption, size, 860, 3);
  if (lines.length === 3) { size = 46; lines = wrap(f.display, caption, size, 860, 4); }
  const titleTop = 200;
  const title = lines.map((l, i) => textPath(f.display, l, W / 2, titleTop + i * size * 1.15, size, "middle")).join(" ");
  const areaY = titleTop + (lines.length - 1) * size * 1.15 + 70;
  const areaH = 1330 - areaY;
  const areaW = 860;
  let art;
  if (/dg-cells-fig/.test(figureHtml)) {
    const g = cellsGrid(figureHtml, areaW);
    const s = Math.min(1, areaH / g.h);
    art = `<g transform="translate(${(W - areaW * s) / 2} ${areaY + (areaH - g.h * s) / 2}) scale(${s})">${g.svg}</g>`;
  } else {
    const m = figureHtml.match(/<svg viewBox="([^"]+)" role="img"[^>]*>([\s\S]*?)<\/svg>/);
    if (!m) return null;
    const [vx, vy, vw, vh] = parseVb(m[1]);
    const s = Math.min(areaW / vw, areaH / vh);
    const dw = vw * s, dh = vh * s;
    art = `<svg x="${(W - dw) / 2}" y="${areaY + (areaH - dh) / 2}" width="${dw}" height="${dh}" viewBox="${vx} ${vy} ${vw} ${vh}" overflow="visible">${staticSvg(m[2])}</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<style>${PIN_CSS}</style>
<rect width="${W}" height="${H}" fill="#FBF3EC"/>
<rect x="26" y="26" width="${W - 52}" height="${H - 52}" rx="30" fill="none" stroke="#B5473A" stroke-opacity=".35" stroke-width="3" stroke-dasharray="10 9"/>
<path d="${textPath(f.hand, eyebrow, W / 2, 118, 40, "middle")}" fill="#B5473A"/>
<path d="${title}" fill="${INK}"/>
<g fill="${INK}">${art}</g>
<rect x="0" y="1372" width="${W}" height="${H - 1372}" fill="${INK}"/>
<path d="M380 1408 h240" stroke="#E3A23B" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 12"/>
<path d="${textPath(f.display, site, W / 2, 1462, 44, "middle")}" fill="#F6E9E1"/>
</svg>`;
}

/** SVG del pin de un artículo: motivo dentro de un arco y el título debajo. */
export function articlePinSvg({ title, eyebrow, motif, site }, palette) {
  const f = F();
  let size = 66;
  let lines = wrap(f.display, title, size, 840, 3);
  if (lines.length === 3) { size = 56; lines = wrap(f.display, title, size, 860, 4); }
  const [c1, c2] = motifBackground(motif, palette);
  const art = motifSvg(motif, { palette, id: "pin" }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const top = 1060;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${palette.ink}"/><stop offset="1" stop-color="#3a2147"/></linearGradient>
<linearGradient id="arch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<clipPath id="archclip"><path d="M170 900 L170 450 A330 330 0 0 1 830 450 L830 900Z"/></clipPath>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g fill="${palette.linen}" opacity=".5"><circle cx="90" cy="120" r="3"/><circle cx="900" cy="200" r="2.4"/><circle cx="70" cy="1380" r="2.6"/><circle cx="940" cy="1300" r="3"/></g>
<path d="M170 900 L170 450 A330 330 0 0 1 830 450 L830 900Z" fill="url(#arch)"/>
<g clip-path="url(#archclip)"><g transform="translate(230 250) scale(2.7)">${art}</g></g>
<path d="M146 900 L146 450 A354 354 0 0 1 854 450 L854 900" fill="none" stroke="${palette.saffron}" stroke-width="4" stroke-dasharray="2 13" stroke-linecap="round"/>
<path d="${textPath(f.display, eyebrow.toUpperCase(), W / 2, 985, 30, "middle")}" fill="${palette.saffron}"/>
<path d="${lines.map((l, i) => textPath(f.display, l, W / 2, top + i * size * 1.12, size, "middle")).join(" ")}" fill="${palette.linen}"/>
<path d="M440 ${top + (lines.length - 1) * size * 1.12 + 48} h120" stroke="${palette.saffron}" stroke-width="5" stroke-linecap="round"/>
<path d="${textPath(f.display, site, W / 2, 1430, 38, "middle")}" fill="${palette.rose}"/>
</svg>`;
}

/** Renderiza (con caché por contenido) los pins [{ file, svg }] dentro de outDir. */
export async function renderPins(pins, outDir) {
  mkdirSync(CACHE, { recursive: true });
  let rendered = 0;
  const queue = [...pins];
  const worker = async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      if (!p.svg) continue;
      const hash = createHash("sha1").update(p.svg).digest("hex").slice(0, 16);
      const cached = join(CACHE, `${hash}.png`);
      if (!existsSync(cached)) {
        await sharp(Buffer.from(p.svg)).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(cached);
        rendered += 1;
      }
      const target = join(outDir, p.file);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(cached, target);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return rendered;
}
