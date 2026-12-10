// Diagramas SVG explicativos de la Guía de estilo. Cada uno devuelve una <figure>
// accesible (role="img" + <title> + <figcaption>) con textos del diccionario del idioma.
// Uso en Markdown: {% diagram "face-shapes" %} o {% diagram "season-palette", "autumn" %}.

const r1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

const P = {
  ink: "#2B1E3F", plum: "#6B2D52", saffron: "#E3A23B", sage: "#8FA184", rose: "#E9BFAE",
  linen: "#F6E9E1", turq: "#3F8F8A", madder: "#B5473A", skin: "#E6B89C", skin2: "#C68E6B", skin3: "#8D5B3E", hair: "#4A2E22",
};

export const SEASON_COLORS = {
  spring: { wear: ["#F4A582", "#F7C873", "#F2D16B", "#9BC53D", "#4FB3A9", "#FF8C69", "#E9B872", "#7FC8A9", "#F28F79", "#C9A66B"], avoid: ["#2B2B2B", "#5B4B8A", "#8E9AAF"] },
  summer: { wear: ["#A7C7E7", "#C3B1E1", "#E8B4BC", "#9DB4C0", "#B5838D", "#6D8EA0", "#D8BFD8", "#8FB9A8", "#E5989B", "#7D8CA3"], avoid: ["#E07A1F", "#C1440E", "#D4A017"] },
  autumn: { wear: ["#C46A47", "#D49A3A", "#8B5A2B", "#6B8E23", "#B5473A", "#A0522D", "#CC7722", "#556B2F", "#8C6A4F", "#2F6B57"], avoid: ["#FF69B4", "#87CEFA", "#E6E6FA"] },
  winter: { wear: ["#1B1F3B", "#6E2238", "#2F6B57", "#3A5BA0", "#F8F8FF", "#8B1E3F", "#4B0082", "#00756F", "#C71585", "#2B2B2B"], avoid: ["#D2B48C", "#E8CBA8", "#CC7722"] },
};
// Círculo cromático boho (12 tonos), compartido con el combinador interactivo.
export const WHEEL = ["#C4603F", "#D08A3A", "#D9B23E", "#8E9A3A", "#7FA07A", "#2F7D5B", "#2E8C8A", "#2F4A7A", "#8C7BB5", "#6B2D52", "#8B1E3F", "#E07A68"];
export const HARMONIES = {
  complementary: [0, 6],
  analogous: [11, 0, 1],
  triadic: [0, 4, 8],
  split: [0, 5, 7],
  monochrome: [0],
};

/** Contorno de cara suavizado (Catmull-Rom cerrado) a partir de anchuras relativas. */
export const FACE = {
  oval: { f: 50, c: 58, j: 42, l: 84, chin: 0.45 },
  round: { f: 54, c: 64, j: 54, l: 70, chin: 0.6 },
  square: { f: 58, c: 60, j: 58, l: 72, chin: 0.82 },
  oblong: { f: 50, c: 52, j: 47, l: 96, chin: 0.6 },
  heart: { f: 62, c: 58, j: 36, l: 82, chin: 0.2 },
  diamond: { f: 40, c: 64, j: 38, l: 86, chin: 0.25 },
  triangle: { f: 42, c: 54, j: 62, l: 78, chin: 0.55 },
};
export function facePath({ f, c, j, l, chin }, cx = 0, cy = 0, s = 1) {
  const h = l / 2;
  const half = [
    [0, -h], [f * 0.34, -h * 0.94], [f / 2, -h * 0.55], [c / 2, -h * 0.05],
    [j / 2, h * 0.5], [Math.max(4, (j / 2) * chin), h * 0.9], [0, h],
  ];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const P2 = pts.map(([x, y]) => [cx + x * s, cy + y * s]);
  const n = P2.length;
  let d = `M${r1(P2[0][0])} ${r1(P2[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P2[(i - 1 + n) % n], p1 = P2[i], p2 = P2[(i + 1) % n], p3 = P2[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + "Z";
}

const T = (x, y, s, { size = 11, anchor = "middle", cls = "", weight } = {}) =>
  `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" font-size="${size}"${weight ? ` font-weight="${weight}"` : ""}${cls ? ` class="${cls}"` : ""}>${esc(s)}</text>`;

let uid = 0;
/**
 * Lámina con un SVG. Opciones para las interactivas (mejora progresiva: sin JS se ven estáticas):
 * controls → mandos que el JS muestra (van con `hidden`); side → panel visible junto al SVG;
 * status → texto vivo bajo la lámina; data → datos para el JS (data-*).
 */
function figure(name, vb, body, caption, extra = "", { controls = "", side = "", status = "", data = {} } = {}) {
  uid += 1;
  const id = `dg${uid}`;
  const svg = `<svg viewBox="${vb}" role="img" aria-labelledby="${id}" xmlns="http://www.w3.org/2000/svg"><title id="${id}">${esc(caption)}</title>${body}</svg>`;
  const key = name.split(" ")[0];
  const interactive = controls || side;
  const attrs = interactive ? ` data-dg="${key}"${Object.entries(data).map(([k, v]) => ` data-${k}="${esc(typeof v === "string" ? v : JSON.stringify(v))}"`).join("")}` : "";
  return `<figure class="dg dg-${name}${interactive ? " dg-x" : ""}"${attrs}${extra}>${side ? `<div class="dg-split">${svg}${side}</div>` : svg}${controls ? `<div class="dg-ctrl" hidden>${controls}</div>` : ""}${status ? `<p class="dg-status" aria-live="polite">${esc(status)}</p>` : ""}<figcaption>${esc(caption)}</figcaption></figure>`;
}
const chip = (label, attrs = "") => `<button type="button" class="dg-chip"${attrs}>${esc(label)}</button>`;
const ctrlLabel = (s) => `<span class="dg-ctrl-label">${esc(s)}</span>`;
/** Curva cerrada suave (Catmull-Rom) por una lista de puntos. */
function smoothPath(pts) {
  const n = pts.length;
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += ` C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + "Z";
}

/**
 * Lámina de varias figuras: cada figura es su propio SVG con la etiqueta en HTML,
 * para que en móvil se recoloquen en menos columnas y se vean grandes.
 */
function cellsFigure(name, { cols, mcols }, cells, caption, extra = "") {
  uid += 1;
  const id = `dg${uid}`;
  const html = cells.map((c, i) => `<div class="dg-cell"${c.mine ? ` data-mine="${c.mine}"` : ""}><svg viewBox="${c.vb}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><g class="dg-pop" style="animation-delay:${r1(i * 0.1)}s">${c.svg}</g></svg><span class="dg-cell-label">${esc(c.label)}</span>${c.sub ? `<span class="dg-cell-sub">${esc(c.sub)}</span>` : ""}</div>`).join("");
  return `<figure class="dg dg-cells-fig dg-${name}" role="group" aria-labelledby="${id}"><div class="dg-cells" style="--cols:${cols};--mcols:${mcols}">${html}</div>${extra}<figcaption id="${id}">${esc(caption)}</figcaption></figure>`;
}

// ---------- Prendas (iconos sencillos) ----------
const garment = {
  top: (x, y, c) => `<path d="M${x - 16} ${y - 14} l8 -6 h16 l8 6 l-5 9 l-4 -2 v21 h-14 v-21 l-4 2z" fill="${c}"/>`,
  blouse: (x, y, c) => `<path d="M${x - 18} ${y - 12} q8 -8 18 -2 q10 -6 18 2 l-6 10 l-4 -2 v20 q-8 4 -16 0 v-20 l-4 2z" fill="${c}"/><path d="M${x - 6} ${y - 12} q6 6 12 0" fill="none" stroke="${P.ink}" stroke-opacity=".3"/>`,
  skirt: (x, y, c) => `<path d="M${x - 9} ${y - 16} h18 l12 32 q-21 6 -42 0z" fill="${c}"/><path d="M${x - 9} ${y - 12} h18" stroke="${P.ink}" stroke-opacity=".25" stroke-width="2"/>`,
  pants: (x, y, c) => `<path d="M${x - 11} ${y - 16} h22 l5 34 h-11 l-5 -24 l-5 24 h-11z" fill="${c}"/>`,
  dress: (x, y, c) => `<path d="M${x - 8} ${y - 22} h16 l2 10 l12 30 q-22 6 -44 0 l12 -30z" fill="${c}"/><path d="M${x - 8} ${y - 22} q8 7 16 0" fill="none" stroke="${P.ink}" stroke-opacity=".3"/>`,
  kimono: (x, y, c) => `<path d="M${x - 22} ${y - 18} l12 -4 l10 22 l10 -22 l12 4 l-6 16 l-4 -2 v24 h-24 v-24 l-4 2z" fill="${c}"/><path d="M${x - 14} ${y + 20} v6 M${x - 8} ${y + 20} v6 M${x + 8} ${y + 20} v6 M${x + 14} ${y + 20} v6" stroke="${c}" stroke-width="1.6"/>`,
  jacket: (x, y, c) => `<path d="M${x - 18} ${y - 16} l10 -4 l8 12 l8 -12 l10 4 l2 34 h-12 v-24 h-16 v24 h-12z" fill="${c}"/>`,
  boots: (x, y, c) => `<path d="M${x - 14} ${y - 16} h9 v22 l8 4 v6 h-17z M${x + 4} ${y - 16} h9 v22 l8 4 v6 h-17z" fill="${c}"/>`,
  sandals: (x, y, c) => `<path d="M${x - 16} ${y + 8} q8 -6 14 0 v6 h-14z M${x + 2} ${y + 8} q8 -6 14 0 v6 h-14z" fill="${c}"/><path d="M${x - 14} ${y + 2} l10 6 M${x + 4} ${y + 2} l10 6" stroke="${c}" stroke-width="2.4"/>`,
  hat: (x, y, c) => `<ellipse cx="${x}" cy="${y + 6}" rx="24" ry="6" fill="${c}"/><path d="M${x - 11} ${y + 5} q1 -18 11 -18 q10 0 11 18z" fill="${c}"/><path d="M${x - 11} ${y + 1} h22" stroke="${P.madder}" stroke-width="3"/>`,
  bag: (x, y, c) => `<path d="M${x - 10} ${y - 4} q10 -18 20 0" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M${x - 15} ${y - 4} h30 l-3 22 h-24z" fill="${c}"/><path d="M${x - 12} ${y + 18} v6 M${x - 4} ${y + 18} v6 M${x + 4} ${y + 18} v6 M${x + 12} ${y + 18} v6" stroke="${c}" stroke-width="1.6"/>`,
  necklace: (x, y, c) => `<path d="M${x - 16} ${y - 12} q16 30 32 0" fill="none" stroke="${c}" stroke-width="2"/><circle cx="${x}" cy="${y + 4}" r="5" fill="${P.turq}"/>`,
};

// ---------- Figura con un look (para fórmulas y 60-30-10) ----------
function lookFigure(x, y, { dress, kimono, accent, skin = P.skin2 }) {
  return `<g transform="translate(${x} ${y})">
<circle cx="0" cy="-58" r="10" fill="${skin}"/><path d="M-11 -60 q2 -14 11 -14 q12 0 12 16 q0 18 4 28 q-8 -2 -10 -14 q-4 -6 -6 -16 q-6 8 -11 12z" fill="${P.hair}"/>
<ellipse cx="0" cy="-66" rx="22" ry="5" fill="${accent}"/><path d="M-10 -66 q0 -12 10 -12 q10 0 10 12z" fill="${accent}"/>
<path d="M-4 -48 h8 v6 h-8z" fill="${skin}"/><path d="M-9 30 V75 M9 30 V75" stroke="${skin}" stroke-width="5"/>
<path d="M-12 -42 h24 l6 26 l14 50 q-32 8 -64 0 l14 -50z" fill="${dress}"/>
<path d="M-14 -42 l-12 6 l-6 40 l8 2 l6 -30 l2 50 h8 l2 -68z M14 -42 l12 6 l6 40 l-8 2 l-6 -30 l-2 50 h-8 l-2 -68z" fill="${kimono}"/>
<path d="M-12 -34 q12 22 24 0" fill="none" stroke="${accent}" stroke-width="2"/><circle cx="0" cy="-22" r="3" fill="${accent}"/>
<path d="M-26 34 v6 M-20 36 v6 M20 36 v6 M26 34 v6" stroke="${kimono}" stroke-width="1.6"/>
<path d="M-14 74 h10 v6 h-12z M4 74 h10 l2 6 h-12z" fill="${accent}"/></g>`;
}

// =============================================================
const D = {};

D["style-formula"] = (t) => {
  const L = t.styleFormula;
  const items = [
    ["dress", P.madder, L.base], ["kimono", P.saffron, L.layer], ["necklace", P.plum, L.accessory], ["boots", "#8B5A2B", L.shoes],
  ];
  const cells = items.map(([g, c, label], i) => {
    const x = 60 + i * 110;
    return `<g class="dg-pop" style="animation-delay:${i * 0.25}s"><circle cx="${x}" cy="70" r="40" fill="${P.linen}" stroke="${P.saffron}" stroke-dasharray="2 5" stroke-linecap="round"/>${garment[g](x, 74, c)}</g>${T(x, 132, label, { size: 13, weight: 700 })}${i < 3 ? T(x + 55, 78, "+", { size: 26, cls: "dg-accent" }) : ""}`;
  }).join("");
  return figure("style-formula", "0 0 640 196", `${cells}${T(493, 78, "=", { size: 28, cls: "dg-accent" })}
<g class="dg-pop" style="animation-delay:1.1s">${lookFigure(570, 86, { dress: P.madder, kimono: P.saffron, accent: P.plum })}</g>${T(570, 186, L.look, { size: 13, weight: 700 })}`, L.caption);
};

D["seasons-wheel"] = (t) => {
  const L = t.seasons;
  const q = [
    ["summer", -1, -1], ["spring", 1, -1], ["winter", -1, 1], ["autumn", 1, 1],
  ];
  const cx = 200, cy = 170, R = 120;
  const quads = q.map(([k, sx, sy], qi) => {
    const a0 = sx > 0 ? (sy < 0 ? -90 : 0) : sy < 0 ? 180 : 90;
    const colors = SEASON_COLORS[k].wear.slice(0, 6);
    const segs = colors.map((col, i) => {
      const s = ((a0 + i * 15) * Math.PI) / 180, e = ((a0 + (i + 1) * 15) * Math.PI) / 180;
      const p = (r, a) => `${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`;
      return `<path d="M${p(R - 34, s)} L${p(R, s)} A${R} ${R} 0 0 1 ${p(R, e)} L${p(R - 34, e)} A${R - 34} ${R - 34} 0 0 0 ${p(R - 34, s)}Z" fill="${col}"/>`;
    }).join("");
    const lx = cx + sx * 46, ly = cy + sy * 42;
    return `<g class="dg-fade" style="animation-delay:${qi * 0.2}s"><g class="dg-q" data-q="${k}" data-mine="season:${k}" data-mine-x="${cx + sx * 46}" data-mine-y="${cy + sy * 42 - 22}">${segs}${T(lx, ly + 4, L[k], { size: 14, weight: 700 })}</g></g>`;
  }).join("");
  return figure("seasons-wheel", "0 0 400 340", `
<g class="dg-spin-slow" style="transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="${R + 14}" fill="none" stroke="${P.saffron}" stroke-width="1.6" stroke-dasharray="0.1 8" stroke-linecap="round"/></g>
${quads}
<path d="M${cx - R - 30} ${cy} H${cx + R + 30} M${cx} ${cy - R - 24} V${cy + R + 24}" class="dg-axis" stroke-width="1.4" stroke-dasharray="4 4"/>
${T(cx - R - 26, cy - 8, L.cool, { anchor: "start", size: 12, cls: "dg-muted" })}${T(cx + R + 26, cy - 8, L.warm, { anchor: "end", size: 12, cls: "dg-muted" })}
${T(cx + 8, cy - R - 12, L.light, { anchor: "start", size: 12, cls: "dg-muted" })}${T(cx + 8, cy + R + 22, L.deep, { anchor: "start", size: 12, cls: "dg-muted" })}`, L.caption, "", {
    controls: `${ctrlLabel(L.pick)}<div class="dg-chips">${["spring", "summer", "autumn", "winter"].map((k) => chip(L[k], ` data-q="${k}" aria-pressed="false"`)).join("")}</div><div class="dg-strip" aria-hidden="true"></div>`,
    data: { palettes: Object.fromEntries(Object.entries(SEASON_COLORS).map(([k, v]) => [k, v.wear])) },
  });
};

D["season-palette"] = (t, season = "autumn") => {
  const L = t.seasonPalette;
  const S = SEASON_COLORS[season] || SEASON_COLORS.autumn;
  const name = t.seasons[season] || season;
  const n = S.wear.length;
  const fan = S.wear.map((c, i) => {
    const a = -70 + (140 / (n - 1)) * i;
    return `<g class="dg-fan" style="--a:${r1(a)}deg;animation-delay:${r1(i * 0.08)}s"><rect x="-13" y="-120" width="26" height="104" rx="13" fill="${c}" stroke="#0002"/></g>`;
  }).join("");
  const avoid = S.avoid.map((c, i) => `<g transform="translate(${430 + i * 44} 118)"><circle r="16" fill="${c}"/><path d="M-11 -11 L11 11" stroke="${P.linen}" stroke-width="3"/><path d="M-11 -11 L11 11" stroke="${P.madder}" stroke-width="1.6"/></g>`).join("");
  return figure(`season-palette dg-${season}`, "0 0 560 170", `
<g transform="translate(190 150)">${fan}<circle r="12" fill="${P.saffron}"/></g>
${T(190, 26, L.wear, { size: 13, weight: 700 })}
${T(474, 84, L.avoid, { size: 13, weight: 700 })}${avoid}
${T(474, 162, name, { size: 18, cls: "dg-hand" })}`, fmt(L.caption, { season: L.lowercase === false ? name : name.toLowerCase() }), ` data-mine="season:${season in SEASON_COLORS ? season : "autumn"}"`);
};

D["undertone-tests"] = (t) => {
  const L = t.undertone;
  const col = (x, title, rows) => `${T(x, 24, title, { size: 14, weight: 700 })}${rows.join("")}`;
  const wrist = (x, y, vein, label) => `<g transform="translate(${x} ${y})"><rect x="-22" y="-16" width="44" height="32" rx="14" fill="${P.skin}"/><path d="M-16 4 q8 -10 16 -2 t16 -6 M-12 10 q10 -6 20 0" fill="none" stroke="${vein}" stroke-width="2.2" stroke-linecap="round"/></g>${T(x, y + 30, label, { size: 10.5 })}`;
  const ring = (x, y, a, label) => `<g transform="translate(${x} ${y})" class="dg-shine"><circle r="15" fill="none" stroke="url(#${a})" stroke-width="7"/></g>${T(x, y + 30, label, { size: 10.5 })}`;
  const fabric = (x, y, c, label) => `<g transform="translate(${x} ${y})"><path d="M-22 -14 q22 -8 44 0 v28 q-22 8 -44 0z" fill="${c}" stroke="#0002"/><circle cx="0" cy="0" r="9" fill="${P.skin}"/></g>${T(x, y + 30, label, { size: 10.5 })}`;
  const sun = (x, y, burn, label) => `<g transform="translate(${x} ${y})" class="dg-pulse"><circle r="10" fill="${P.saffron}"/><g stroke="${P.saffron}" stroke-width="2" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M${r1(14 * Math.cos((a * Math.PI) / 180))} ${r1(14 * Math.sin((a * Math.PI) / 180))} L${r1(19 * Math.cos((a * Math.PI) / 180))} ${r1(19 * Math.sin((a * Math.PI) / 180))}"/>`).join("")}</g><circle cx="12" cy="12" r="8" fill="${burn}"/></g>${T(x, y + 32, label, { size: 10.5 })}`;
  const defs = `<defs><linearGradient id="dg-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f6"/><stop offset=".5" stop-color="#a9adb5"/><stop offset="1" stop-color="#e2e4e8"/></linearGradient><linearGradient id="dg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dc8a"/><stop offset=".5" stop-color="#c99a2e"/><stop offset="1" stop-color="#f2cf6b"/></linearGradient></defs>`;
  const rowsY = [70, 136];
  return figure("undertone-tests", "0 0 600 190", `${defs}
${col(80, L.veins, [wrist(46, rowsY[0], "#5B6FB5", L.cool), wrist(114, rowsY[0], "#5F8A4A", L.warm), wrist(80, rowsY[1], "#5D7F86", L.neutral)])}
${col(230, L.metals, [ring(196, rowsY[0], "dg-silver", L.silver), ring(264, rowsY[0], "dg-gold", L.gold), T(196, rowsY[0] + 44, L.cool, { size: 10, cls: "dg-muted" }), T(264, rowsY[0] + 44, L.warm, { size: 10, cls: "dg-muted" })])}
${col(380, L.white, [fabric(346, rowsY[0], "#FFFFFF", L.pureWhite), fabric(414, rowsY[0], "#F1E4CC", L.cream), T(346, rowsY[0] + 44, L.cool, { size: 10, cls: "dg-muted" }), T(414, rowsY[0] + 44, L.warm, { size: 10, cls: "dg-muted" })])}
${col(530, L.sun, [sun(500, rowsY[0], "#E0705A", L.burns), sun(560, rowsY[0], "#B5793F", L.tans), T(500, rowsY[0] + 46, L.cool, { size: 10, cls: "dg-muted" }), T(560, rowsY[0] + 46, L.warm, { size: 10, cls: "dg-muted" })])}
<path d="M155 40 V180 M305 40 V180 M455 40 V180" class="dg-axis" stroke-dasharray="2 5"/>`, L.caption);
};

D["metals"] = (t) => {
  const L = t.metals;
  const m = [
    ["dg-m-gold", ["#f9e3a1", "#c99a2e", "#f2cf6b"], L.gold, L.warm],
    ["dg-m-silver", ["#fbfbfc", "#a3a8b1", "#e6e8ec"], L.silver, L.cool],
    ["dg-m-rose", ["#f6d1c1", "#c98a78", "#f0c2b0"], L.rose, L.neutral],
    ["dg-m-brass", ["#e7c27c", "#8c6a2f", "#c9a24a"], L.brass, `${L.warm} · ${L.olive}`],
  ];
  const defs = m.map(([id, [a, b, c]]) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join("");
  const items = m.map(([id, , name, who], i) => {
    const x = 75 + i * 150;
    return `<g class="dg-shine" style="animation-delay:${i * 0.4}s"><circle cx="${x}" cy="62" r="34" fill="url(#${id})"/><circle cx="${x}" cy="62" r="20" class="dg-bg"/><circle cx="${x}" cy="62" r="20" fill="none" stroke="url(#${id})" stroke-width="2"/></g>${T(x, 124, name, { size: 14, weight: 700 })}${T(x, 144, who, { size: 11.5, cls: "dg-muted" })}`;
  }).join("");
  return figure("metals", "0 0 600 160", `<defs>${defs}</defs>${items}`, L.caption);
};

D["contrast-scale"] = (t) => {
  const L = t.contrast;
  const faces = [
    [L.low, "#EBCDB6", "#C9A27A", "#8A6E55"],
    [L.medium, "#D9A98A", "#6B4A35", "#5A4A3A"],
    [L.high, "#F1D9C8", "#1E1612", "#22303A"],
  ];
  const g = faces.map(([label, skin, hair, eye], i) => {
    const x = 100 + i * 200;
    return `<g data-mine="contrast:${["low", "medium", "high"][i]}" data-mine-x="${x + 46}" data-mine-y="40"><g class="dg-pop" style="animation-delay:${i * 0.2}s"><path d="M${x - 42} 120 q-4 -84 42 -84 q46 0 42 84 q-8 -40 -10 -50 q-32 6 -64 0 q-2 10 -10 50z" fill="${hair}"/>
<path d="${facePath(FACE.oval, x, 84, 0.72)}" fill="${skin}"/><circle cx="${x - 10}" cy="82" r="3.4" fill="${eye}"/><circle cx="${x + 10}" cy="82" r="3.4" fill="${eye}"/><path d="M${x - 15} 74 q5 -3 10 0 M${x + 5} 74 q5 -3 10 0" stroke="${hair}" stroke-width="2" fill="none"/><path d="M${x - 6} 102 q6 4 12 0" stroke="#B5473A" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
<rect x="${x - 50}" y="140" width="100" height="10" rx="5" fill="url(#dg-cs${i})"/>${T(x, 174, label, { size: 14, weight: 700 })}</g>`;
  }).join("");
  const defs = faces.map(([, s, h], i) => `<linearGradient id="dg-cs${i}"><stop offset="0" stop-color="${s}"/><stop offset="1" stop-color="${h}"/></linearGradient>`).join("");
  return figure("contrast-scale", "0 0 600 200", `<defs>${defs}</defs>${g}${T(300, 196, L.tip, { size: 11, cls: "dg-muted" })}`, L.caption);
};

D["face-measure"] = (t) => {
  const L = t.faceMeasure;
  const cx = 150, cy = 130, s = 2.2;
  const F = FACE.oval;
  const lines = [
    [1, P.madder, [cx - (F.f / 2) * s, cy - F.l * 0.27 * s, cx + (F.f / 2) * s, cy - F.l * 0.27 * s], L.forehead],
    [2, P.saffron, [cx - (F.c / 2) * s, cy - 2, cx + (F.c / 2) * s, cy - 2], L.cheekbones],
    [3, P.turq, [cx - (F.j / 2) * s * 0.78, cy + F.l * 0.24 * s, cx - 3, cy + F.l * 0.5 * s - 6], L.jaw],
    [4, P.plum, [cx + 64, cy - (F.l / 2) * s, cx + 64, cy + (F.l / 2) * s], L.length],
  ];
  const ls = lines.map(([n, c, [x1, y1, x2, y2]], i) => `<g class="dg-draw" style="animation-delay:${i * 0.5}s"><path d="M${r1(x1)} ${r1(y1)} L${r1(x2)} ${r1(y2)}" stroke="${c}" stroke-width="3" stroke-linecap="round" pathLength="1"/></g><circle cx="${r1((x1 + x2) / 2)}" cy="${r1((y1 + y2) / 2)}" r="10" fill="${c}"/>${T((x1 + x2) / 2, (y1 + y2) / 2 + 4, n, { size: 11, weight: 700, cls: "dg-on" })}`).join("");
  const legend = lines.map(([n, c, , label], i) => `<circle cx="300" cy="${70 + i * 40}" r="11" fill="${c}"/>${T(300, 74 + i * 40, n, { size: 11, weight: 700, cls: "dg-on" })}${T(320, 75 + i * 40, label, { anchor: "start", size: 14, weight: 700 })}`).join("");
  return figure("face-measure", "0 0 470 260", `<path d="${facePath(F, cx, cy, s)}" fill="${P.skin}" stroke="${P.skin2}" stroke-width="1.5"/>
<g fill="${P.ink}"><circle cx="${cx - 22}" cy="${cy - 14}" r="4"/><circle cx="${cx + 22}" cy="${cy - 14}" r="4"/></g>
<path d="M${cx - 12} ${cy + 46} q12 7 24 0" stroke="${P.madder}" stroke-width="3" fill="none" stroke-linecap="round"/>${ls}${legend}`, L.caption);
};

const SHAPES = ["oval", "round", "square", "oblong", "heart", "diamond", "triangle"];

D["face-shapes"] = (t) => {
  const L = t.faces;
  const cells = SHAPES.map((k) => ({
    vb: "-44 24 88 94",
    label: L[k],
    mine: `face:${k}`,
    svg: `<path d="${facePath(FACE[k], 0, 70, 0.78)}" fill="${P.skin}" stroke="${P.skin2}" stroke-width="1.4"/>
<path d="${facePath(FACE[k], 0, 70, 0.78)}" fill="none" stroke="${P.plum}" stroke-width="1.6" stroke-dasharray="3 4" class="dg-outline"/>
<g fill="${P.ink}"><circle cx="-9" cy="64" r="2.2"/><circle cx="9" cy="64" r="2.2"/></g><path d="M-6 ${70 + FACE[k].l * 0.22} q6 3 12 0" stroke="${P.madder}" stroke-width="1.8" fill="none"/>`,
  }));
  return cellsFigure("face-shapes", { cols: 7, mcols: 3 }, cells, L.caption);
};

const accIcon = {
  earrings: {
    oval: (x, y) => `<path d="M${x} ${y - 10} v6" stroke="${P.saffron}" stroke-width="2"/><path d="M${x - 9} ${y - 4} h18 l-4 10 h-10z" fill="${P.saffron}"/><path d="M${x - 7} ${y + 6} v10 M${x} ${y + 6} v14 M${x + 7} ${y + 6} v10" stroke="${P.turq}" stroke-width="2"/>`,
    round: (x, y) => `<path d="M${x} ${y - 12} v6" stroke="${P.saffron}" stroke-width="2"/><path d="M${x} ${y - 6} q8 14 0 30 q-8 -16 0 -30z" fill="${P.turq}"/>`,
    square: (x, y) => `<circle cx="${x}" cy="${y + 4}" r="13" fill="none" stroke="${P.saffron}" stroke-width="3"/>`,
    oblong: (x, y) => `<g fill="${P.saffron}"><circle cx="${x}" cy="${y}" r="5"/><circle cx="${x - 8}" cy="${y + 6}" r="4"/><circle cx="${x + 8}" cy="${y + 6}" r="4"/><circle cx="${x}" cy="${y + 11}" r="4"/></g>`,
    heart: (x, y) => `<path d="M${x} ${y - 12} v6" stroke="${P.saffron}" stroke-width="2"/><path d="M${x} ${y - 6} q14 22 0 26 q-14 -4 0 -26z" fill="${P.madder}"/>`,
    diamond: (x, y) => `<path d="M${x - 6} ${y - 10} q14 4 6 22" fill="none" stroke="${P.saffron}" stroke-width="3" stroke-linecap="round"/><circle cx="${x - 2}" cy="${y - 4}" r="2.5" fill="${P.turq}"/>`,
    triangle: (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="${P.turq}" stroke="${P.saffron}" stroke-width="2"/>`,
  },
  glasses: {
    oval: (x, y) => `<path d="M${x - 24} ${y - 6} h18 q2 14 -9 16 q-11 -2 -9 -16z M${x + 6} ${y - 6} h18 q2 14 -9 16 q-11 -2 -9 -16z M${x - 6} ${y - 4} q6 -4 12 0" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="1.6"/>`,
    round: (x, y) => `<rect x="${x - 25}" y="${y - 7}" width="20" height="13" rx="2" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="1.6"/><rect x="${x + 5}" y="${y - 7}" width="20" height="13" rx="2" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="1.6"/><path d="M${x - 5} ${y - 2} h10" stroke="${P.saffron}" stroke-width="1.6"/>`,
    square: (x, y) => `<circle cx="${x - 14}" cy="${y}" r="11" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="1.6"/><circle cx="${x + 14}" cy="${y}" r="11" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="1.6"/><path d="M${x - 3} ${y - 2} h6" stroke="${P.saffron}" stroke-width="1.6"/>`,
    oblong: (x, y) => `<rect x="${x - 29}" y="${y - 10}" width="25" height="19" rx="6" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="2"/><rect x="${x + 4}" y="${y - 10}" width="25" height="19" rx="6" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="2"/><path d="M${x - 4} ${y - 3} h8" stroke="${P.saffron}" stroke-width="2"/>`,
    heart: (x, y) => `<path d="M${x - 25} ${y - 6} h19 M${x + 6} ${y - 6} h19" stroke="${P.saffron}" stroke-width="2.4"/><path d="M${x - 25} ${y - 6} q0 16 10 16 q9 0 9 -16z M${x + 6} ${y - 6} q0 16 10 16 q9 0 9 -16z" fill="#3a2a22" fill-opacity=".7"/><path d="M${x - 6} ${y - 6} h12" stroke="${P.saffron}" stroke-width="1.6"/>`,
    diamond: (x, y) => `<path d="M${x - 27} ${y - 9} q12 -2 21 3 q-1 13 -11 13 q-10 0 -10 -16z M${x + 27} ${y - 9} q-12 -2 -21 3 q1 13 11 13 q10 0 10 -16z" fill="#3a2a22" fill-opacity=".85" stroke="${P.saffron}" stroke-width="1.6"/><path d="M${x - 6} ${y - 4} h12" stroke="${P.saffron}" stroke-width="1.6"/>`,
    triangle: (x, y) => `<path d="M${x - 28} ${y - 10} q14 -3 22 2 q0 14 -11 14 q-11 0 -11 -16z M${x + 28} ${y - 10} q-14 -3 -22 2 q0 14 11 14 q11 0 11 -16z" fill="#3a2a22" fill-opacity=".85" stroke="${P.madder}" stroke-width="2.4"/><path d="M${x - 6} ${y - 6} h12" stroke="${P.saffron}" stroke-width="1.6"/>`,
  },
  hats: {
    oval: (x, y) => `<ellipse cx="${x}" cy="${y + 6}" rx="24" ry="5" fill="#8B5A2B"/><path d="M${x - 13} ${y + 5} q0 -16 6 -18 q7 4 7 4 q0 0 7 -4 q6 2 6 18z" fill="#8B5A2B"/><path d="M${x - 13} ${y + 1} h26" stroke="${P.ink}" stroke-width="2.4"/>`,
    round: (x, y) => `<ellipse cx="${x}" cy="${y + 8}" rx="22" ry="5" fill="#6B4A35"/><path d="M${x - 12} ${y + 7} q-1 -26 12 -26 q13 0 12 26z" fill="#6B4A35"/><path d="M${x - 12} ${y + 2} h24" stroke="${P.saffron}" stroke-width="2.4"/>`,
    square: (x, y) => `<path d="M${x - 32} ${y + 8} q32 -14 64 0 q-32 10 -64 0z" fill="#D9B98A"/><path d="M${x - 12} ${y + 4} q0 -14 12 -14 q12 0 12 14z" fill="#D9B98A"/><path d="M${x - 12} ${y + 1} h24" stroke="${P.madder}" stroke-width="2.4"/>`,
    oblong: (x, y) => `<ellipse cx="${x}" cy="${y + 6}" rx="28" ry="5" fill="#E2C48E"/><rect x="${x - 13}" y="${y - 6}" width="26" height="12" rx="2" fill="#E2C48E"/><path d="M${x - 13} ${y + 1} h26" stroke="${P.plum}" stroke-width="3"/>`,
    heart: (x, y) => `<ellipse cx="${x}" cy="${y + 6}" rx="20" ry="5" fill="#A0522D"/><path d="M${x - 12} ${y + 5} q0 -18 12 -18 q12 0 12 18z" fill="#A0522D"/>`,
    diamond: (x, y) => `<path d="M${x - 20} ${y + 6} q0 -20 20 -20 q22 0 22 14 q-4 6 -42 6z" fill="${P.madder}"/><circle cx="${x + 2}" cy="${y - 15}" r="2.5" fill="${P.madder}"/>`,
    triangle: (x, y) => `<path d="M${x - 34} ${y + 8} q34 -12 68 0 q-34 8 -68 0z" fill="#C9A66B"/><path d="M${x - 12} ${y + 4} q0 -16 12 -16 q12 0 12 16z" fill="#C9A66B"/><path d="M${x - 12} ${y} h24" stroke="${P.turq}" stroke-width="2.4"/>`,
  },
};

D["face-accessories"] = (t, kind = "earrings") => {
  const L = t.faceAccessories;
  const k = accIcon[kind] ? kind : "earrings";
  const cells = SHAPES.map((s) => ({
    vb: "-46 24 92 140",
    label: t.faces[s],
    sub: L[k][s],
    mine: `face:${s}`,
    svg: `<path d="${facePath(FACE[s], 0, 62, 0.66)}" fill="${P.skin}" stroke="${P.skin2}"/><g fill="${P.ink}"><circle cx="-8" cy="57" r="1.8"/><circle cx="8" cy="57" r="1.8"/></g>
<path d="M-40 101 H40" class="dg-axis" stroke-dasharray="2 5"/><g class="dg-swing" style="transform-origin:0px 112px"><g transform="translate(0 130) scale(1.5) translate(0 -130)">${accIcon[k][s](0, 130)}</g></g>`,
  }));
  return cellsFigure(`face-accessories dg-${k}`, { cols: 7, mcols: 3 }, cells, L[`${k}Caption`]);
};

export const BODY = { A: [38, 30, 68], V: [68, 36, 38], H: [50, 48, 50], X: [62, 26, 62], O: [46, 64, 50] };
/** Maniquí de costura simétrico (busto a cadera) con su pie. */
export function bodyPath([S, W, H], x, y) {
  const s = S / 2, w = W / 2, h = H / 2;
  const right = [[7, -50], [9, -45], [s - 4, -42], [s, -36], [Math.max(w + 3, (s + w) / 2), -22], [w, -8], [(w + h) / 2 + 1, 6], [h, 18], [h - 3, 34], [h - 8, 46]];
  const pts = [[0, -52], ...right, [0, 50], ...right.slice().reverse().map(([px, py]) => [-px, py])];
  const P2 = pts.map(([px, py]) => [x + px, y + py]);
  const n = P2.length;
  let d = `M${r1(P2[0][0])} ${r1(P2[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P2[(i - 1 + n) % n], p1 = P2[i], p2 = P2[(i + 1) % n], p3 = P2[(i + 2) % n];
    d += ` C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + "Z";
}
D["body-shapes"] = (t) => {
  const L = t.body;
  const keys = ["A", "V", "H", "X", "O"];
  const cells = keys.map((k, i) => {
    const y = 96;
    const [S, W, H] = BODY[k];
    const lines = [[S, y - 38, P.saffron], [W, y - 8, P.turq], [H, y + 18, P.madder]];
    const ln = lines.map(([w, yy, c], j) => `<g class="dg-draw" style="animation-delay:${0.3 + i * 0.1 + j * 0.15}s"><path d="M${-w / 2 - 9} ${yy} H${w / 2 + 9}" stroke="${c}" stroke-width="2.6" stroke-linecap="round" pathLength="1"/></g>`).join("");
    const stand = `<path d="M0 ${y + 48} V${y + 96} M-22 ${y + 104} L0 ${y + 92} L22 ${y + 104}" stroke="#8B5A2B" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="-6" y="${y - 62}" width="12" height="10" rx="4" fill="#8B5A2B"/>`;
    return {
      vb: "-48 28 96 176",
      label: `${k} · ${L[k]}`,
      mine: `body:${k}`,
      svg: `${stand}<path d="${bodyPath(BODY[k], 0, y)}" fill="${P.rose}" stroke="${P.plum}" stroke-width="1.5"/><path d="M0 ${y - 50} V${y + 48}" stroke="${P.plum}" stroke-opacity=".25" stroke-dasharray="2 3"/>${ln}`,
    };
  });
  const legend = `<ul class="dg-legend">${[[L.shoulders, P.saffron], [L.waist, P.turq], [L.hips, P.madder]].map(([l, c]) => `<li style="--c:${c}">${esc(l)}</li>`).join("")}</ul>`;
  return cellsFigure("body-shapes", { cols: 5, mcols: 3 }, cells, L.caption, legend);
};

D["proportions"] = (t) => {
  const L = t.proportions;
  const fig = (x, split, ok, label, n) => {
    const top = 50, bottom = 250, h = bottom - top, y = top + h * split;
    return `<g data-fig="${n}"><circle cx="${x}" cy="${top - 18}" r="12" fill="${P.skin2}"/>
<path class="dg-pt" d="M${x - 22} ${top} h44 l4 ${y - top} h-52z" fill="${ok ? P.saffron : P.sage}"/>
<path class="dg-pb" d="M${x - 26} ${y} h52 l14 ${bottom - y - 14} h-80z" fill="${ok ? P.madder : P.plum}"/>
<path d="M${x - 10} ${bottom - 14} v14 M${x + 10} ${bottom - 14} v14" stroke="${P.skin2}" stroke-width="5"/>
<path d="M${x + 58} ${top} V${bottom}" class="dg-axis"/><path class="dg-axis dg-pk" d="M${x + 52} ${top} h12 M${x + 52} ${y} h12 M${x + 52} ${bottom} h12"/>
${T(x + 70, (top + y) / 2 + 4, ok ? L.third : L.half, { anchor: "start", size: 13, weight: 700, cls: "dg-ptt" })}${T(x + 70, (y + bottom) / 2 + 4, ok ? L.twoThirds : L.half, { anchor: "start", size: 13, weight: 700, cls: "dg-ptb" })}
<g class="${ok ? "dg-pulse" : ""}">${T(x + 10, 286, label, { size: 13, weight: 700, cls: ok ? "dg-accent-t" : "dg-muted dg-pv" })}</g></g>`;
  };
  return figure("proportions", "0 0 480 300", fig(110, 1 / 3, true, L.balanced, 1) + fig(330, 1 / 2, false, L.flat, 2), L.caption, "", {
    controls: `<label class="dg-range">${ctrlLabel(L.slider)}<input type="range" min="20" max="80" step="1" value="50"></label>`,
    data: { x: 330, labels: { third: L.third, twoThirds: L.twoThirds, half: L.half, balanced: L.balanced, flat: L.flat, near: L.near } },
  });
};

const NECK_KEYS = { v: 1, round: 1, boat: 1, square: 1, sweetheart: 1, halter: 1, offShoulder: 1, turtleneck: 1 };
D["necklines"] = (t) => {
  const L = t.necklines;
  // Busto: cabeza, cuello y hombros; cada prenda recorta su escote (borde superior) y lleva ribete bordado.
  const SH_L = "M10 130 C10 96 14 78 24 70", SH_R = "C106 78 110 96 110 130Z";
  const garments = {
    v: { c: "#C4603F", edge: "M24 70 L48 56 L60 92 L72 56 L96 70" },
    round: { c: "#7FA07A", edge: "M24 70 L46 56 C47 76 73 76 74 56 L96 70" },
    boat: { c: "#2F4A7A", edge: "M24 70 L30 64 Q60 74 90 64 L96 70" },
    square: { c: "#D9B23E", edge: "M24 70 L42 59 L42 82 L78 82 L78 59 L96 70" },
    sweetheart: { c: "#8B1E3F", edge: "M24 70 L38 62 L38 78 C38 92 56 94 60 84 C64 94 82 92 82 78 L82 62 L96 70" },
    halter: { c: "#2E8C8A", full: "M28 130 C30 110 34 96 40 88 L53 50 L67 50 L80 88 C86 96 90 110 92 130Z", edge: "M40 88 L53 50 L67 50 L80 88" },
    offShoulder: { c: "#E2C48E", full: "M11 130 C11 112 11 98 12 88 Q18 94 24 88 Q30 94 36 88 Q42 94 48 88 Q54 94 60 88 Q66 94 72 88 Q78 94 84 88 Q90 94 96 88 Q102 94 108 88 C109 98 109 112 109 130Z", edge: "M12 88 Q18 94 24 88 Q30 94 36 88 Q42 94 48 88 Q54 94 60 88 Q66 94 72 88 Q78 94 84 88 Q90 94 96 88 Q102 94 108 88" },
    turtleneck: { c: "#6B2D52", edge: "M24 70 L47 58 L48 30 L72 30 L73 58 L96 70", extra: `<path d="M48 38 H72 M48 46 H72" stroke="#0003" stroke-width="2"/>` },
  };
  const cells = Object.keys(NECK_KEYS).map((k) => {
    const g = garments[k];
    const body = g.full || `${SH_L} ${g.edge.replace(/^M24 70/, "")} ${SH_R}`.replace("C24 70  L", "L");
    return {
      vb: "0 -6 120 136",
      label: L[k],
      svg: `<circle cx="60" cy="80" r="56" fill="#F3E1D5"/>
<path d="M60 -4 C44 -4 40 8 42 22 C46 36 74 36 78 22 C80 8 76 -4 60 -4Z" fill="${P.skin}"/><path d="M42 16 C38 -10 82 -10 78 16 C74 4 46 4 42 16Z" fill="${P.hair}"/>
<path d="M51 24 H69 V60 H51Z" fill="${P.skin}"/><path d="M51 30 Q60 38 69 30 V26 H51Z" fill="${P.skin2}" opacity=".55"/>
<path d="M10 130 C10 92 22 66 60 60 C98 66 110 92 110 130Z" fill="${P.skin}"/>
<path d="${body}" fill="${g.c}" stroke="#0002"/>${g.extra || ""}
<path d="${g.edge}" fill="none" stroke="${k === "offShoulder" ? P.madder : P.linen}" stroke-width="1.8" stroke-dasharray="1 3.5" stroke-linecap="round" opacity=".9"/>`,
    };
  });
  return cellsFigure("necklines", { cols: 4, mcols: 2 }, cells, L.caption);
};

D["necklace-lengths"] = (t) => {
  const L = t.necklaces;
  const lens = [[L.choker, 35, 12, P.saffron], [L.princess, 45, 40, P.turq], [L.matinee, 55, 74, P.madder], [L.opera, 75, 124, P.plum], [L.rope, 100, 178, "#8B5A2B"]];
  const ys = 70;
  const ch = lens.map(([name, cm, depth, c], i) => `<g class="dg-chain" data-i="${i}"><g class="dg-draw" style="animation-delay:${i * 0.3}s"><path d="M152 ${ys + 10} Q200 ${ys + 10 + depth * 1.9} 248 ${ys + 10}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" pathLength="1"/></g><circle cx="200" cy="${r1(ys + 10 + depth * 0.95)}" r="${i === 4 ? 6 : 4.5}" fill="${c}"/>
<path d="M206 ${r1(ys + 10 + depth * 0.95)} H330" stroke="${c}" stroke-width="1" stroke-dasharray="2 3"/>${T(338, r1(ys + 14 + depth * 0.95), `${name} · ~${cm} cm`, { anchor: "start", size: 13, weight: 700 })}</g>`).join("");
  return figure("necklace-lengths", "0 0 540 290", `<circle cx="200" cy="30" r="24" fill="${P.skin2}"/><path d="M188 50 h24 v14 q60 6 84 26 l14 200 h-220 l14 -200 q24 -20 84 -26z" fill="${P.skin}"/><path d="M116 120 q20 70 84 82 q64 -12 84 -82" fill="none" stroke="${P.skin2}" stroke-width="1.2" opacity=".6"/>${ch}`, L.caption, "", {
    controls: `${ctrlLabel(L.pick)}<div class="dg-chips">${lens.map(([name, , , c], i) => chip(name, ` data-i="${i}" aria-pressed="true" style="--c:${c}"`)).join("")}</div>`,
  });
};

D["hair-types"] = (t) => {
  const L = t.hair;
  const strand = (x, type, j) => {
    const top = 30, bot = 150;
    if (type === 1) return `<path d="M${x} ${top} V${bot}" />`;
    if (type === 2) return `<path d="M${x} ${top} C${x + 14} ${top + 30} ${x - 14} ${top + 60} ${x} ${top + 80} S${x + 10} ${bot - 10} ${x} ${bot}"/>`;
    if (type === 3) {
      const pts = [];
      for (let u = 0; u <= 46; u += 0.25) pts.push(`${r1(x + 6 * Math.cos(u + j))} ${r1(top + 2.5 * u + 5 * Math.sin(u + j))}`);
      return `<path d="M${pts.join(" L")}"/>`;
    }
    let d = `M${x} ${top}`;
    for (let y = top; y < bot - 10; y += 8) d += ` l${j % 2 ? 6 : -6} 4 l${j % 2 ? -6 : 6} 4`;
    return `<path d="${d}"/>`;
  };
  const cells = [1, 2, 3, 4].map((type, i) => ({
    vb: "-40 6 80 152",
    label: `${type} · ${L[`t${type}`]}`,
    svg: `<g class="dg-sway" style="transform-origin:0px 30px;animation-delay:${-i * 0.6}s" fill="none" stroke="${[P.hair, "#6B4A35", "#8B5A2B", "#2A1A14"][i]}" stroke-width="${type === 4 ? 3.4 : 3}" stroke-linecap="round">${[-18, -6, 6, 18].map((dx, j) => strand(dx, type, j)).join("")}</g>`,
  }));
  return cellsFigure("hair-types", { cols: 4, mcols: 2 }, cells, L.caption);
};

function braid(points, w, c) {
  // Eslabones de trenza a lo largo de una polilínea.
  let out = "";
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i], [x2, y2] = points[i + 1];
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    out += `<ellipse cx="${r1(mx)}" cy="${r1(my)}" rx="${r1(Math.hypot(x2 - x1, y2 - y1) / 1.6)}" ry="${w}" transform="rotate(${r1(ang + (i % 2 ? 28 : -28))} ${r1(mx)} ${r1(my)})" fill="${c}" stroke="#0003" stroke-width=".8"/>`;
  }
  return out;
}
const along = (fn, n) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
D["boho-braids"] = (t) => {
  const L = t.braids;
  const hairC = "#6B4A35", hairD = "#4A2E22";
  const head = (x) => `<circle cx="${x}" cy="70" r="34" fill="${hairC}"/>`;
  const cells = [
    ["crown", (x) => head(x) + braid(along((u) => [x + 36 * Math.cos(Math.PI * (1.1 + 0.8 * u)), 64 + 30 * Math.sin(Math.PI * (1.1 + 0.8 * u))], 9), 5, "#8B5A2B") + `<circle cx="${x - 8}" cy="40" r="4" fill="${P.rose}"/><circle cx="${x + 10}" cy="38" r="3.4" fill="${P.saffron}"/>`],
    ["fishtail", (x) => head(x) + `<path d="M${x - 20} 96 q20 10 40 0 l-6 20 h-28z" fill="${hairC}"/>` + braid(along((u) => [x + 6 * Math.sin(u * 6), 100 + u * 70], 12), 3.4, "#8B5A2B")],
    ["dutch", (x) => head(x) + braid(along((u) => [x, 38 + u * 120], 8), 7, "#A0522D")],
    ["halfUp", (x) => head(x) + `<path d="M${x - 34} 74 q-6 60 4 84 h60 q10 -24 4 -84z" fill="${hairC}"/>` + braid(along((u) => [x - 30 + u * 30, 56 + u * 14], 4), 4, "#8B5A2B") + braid(along((u) => [x + 30 - u * 30, 56 + u * 14], 4), 4, "#8B5A2B") + `<circle cx="${x}" cy="70" r="5" fill="${P.turq}"/>`],
    ["thin", (x) => head(x) + `<path d="M${x - 34} 74 q-6 60 4 84 h60 q10 -24 4 -84z" fill="${hairC}"/>` + [-20, 4, 22].map((dx) => braid(along((u) => [x + dx + 3 * Math.sin(u * 5), 80 + u * 76], 9), 2.4, hairD)).join("") + `<circle cx="${x - 20}" cy="158" r="3" fill="${P.saffron}"/><circle cx="${x + 22}" cy="158" r="3" fill="${P.turq}"/>`],
  ];
  return cellsFigure("boho-braids", { cols: 5, mcols: 3 }, cells.map(([k, fn]) => ({ vb: "-50 30 100 140", label: L[k], svg: fn(0) })), L.caption);
};

D["makeup-map"] = (t) => {
  const L = t.makeup;
  const cx = 160, cy = 150, s = 1.9;
  const F = FACE.oval;
  const sym = (fn) => fn(-1) + fn(1);
  const zones = [
    ["bronzer", "#A8693F", sym((k) => `<ellipse cx="${cx + k * 46}" cy="${cy - 46}" rx="10" ry="20" fill="#A8693F" opacity=".55" transform="rotate(${k * 12} ${cx + k * 46} ${cy - 46})"/><ellipse cx="${cx + k * 40}" cy="${cy + 22}" rx="22" ry="7" fill="#A8693F" opacity=".5" transform="rotate(${k * -28} ${cx + k * 40} ${cy + 22})"/>`)],
    ["blush", "#E07A68", sym((k) => `<ellipse cx="${cx + k * 32}" cy="${cy + 10}" rx="17" ry="11" fill="#E07A68" opacity=".55"/>`)],
    ["highlighter", "#FFF1CF", sym((k) => `<ellipse cx="${cx + k * 34}" cy="${cy - 6}" rx="11" ry="3.5" fill="#FFF7E2" transform="rotate(${k * -14} ${cx + k * 34} ${cy - 6})"/><ellipse cx="${cx + k * 22}" cy="${cy - 40}" rx="8" ry="2.4" fill="#FFF7E2"/>`) + `<ellipse cx="${cx}" cy="${cy - 2}" rx="2.6" ry="14" fill="#FFF7E2"/><circle cx="${cx}" cy="${cy + 40}" r="2.4" fill="#FFF7E2"/>`],
    ["lips", "#B5473A", `<path d="M${cx - 16} ${cy + 49} q8 -8 16 -4 q8 -4 16 4 q-16 13 -32 0z" fill="#B5473A"/><path d="M${cx - 16} ${cy + 49} q16 4 32 0" stroke="#8a3328" stroke-width="1.2" fill="none"/>`],
    ["brows", "#5A3A2A", sym((k) => `<path d="M${cx + k * 10} ${cy - 30} q${k * 12} -8 ${k * 26} -2" stroke="#5A3A2A" stroke-width="4" stroke-linecap="round" fill="none"/>`)],
  ];
  const hairBack = `<path d="M${cx - 66} ${cy + 130} C${cx - 96} ${cy + 20} ${cx - 92} ${cy - 112} ${cx} ${cy - 112} C${cx + 92} ${cy - 112} ${cx + 96} ${cy + 20} ${cx + 66} ${cy + 130} C${cx + 40} ${cy + 116} ${cx - 40} ${cy + 116} ${cx - 66} ${cy + 130}Z" fill="${P.hair}"/>`;
  const neck = `<path d="M${cx - 18} ${cy + 70} v40 q18 8 36 0 v-40z" fill="${P.skin2}"/>`;
  const face = `<path d="${facePath(F, cx, cy, s)}" fill="${P.skin}"/>`;
  const fringe = sym((k) => `<path d="M${cx} ${cy - 82} C${cx + k * 30} ${cy - 84} ${cx + k * 52} ${cy - 64} ${cx + k * 56} ${cy - 10} C${cx + k * 62} ${cy - 50} ${cx + k * 58} ${cy - 86} ${cx + k * 30} ${cy - 96} C${cx + k * 16} ${cy - 98} ${cx + k * 4} ${cy - 92} ${cx} ${cy - 82}Z" fill="${P.hair}"/>`);
  const eyes = sym((k) => `<path d="M${cx + k * 12} ${cy - 18} q${k * 11} -8 ${k * 22} 0 q${k * -11} 6 ${k * -22} 0z" fill="#fff"/><circle cx="${cx + k * 23}" cy="${cy - 18}" r="3.6" fill="${P.ink}"/><path d="M${cx + k * 12} ${cy - 18} q${k * 11} -9 ${k * 22} 0" stroke="${P.ink}" stroke-width="1.6" fill="none"/>`);
  const nose = `<path d="M${cx - 5} ${cy + 22} q5 4 10 0" stroke="${P.skin2}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const earrings = sym((k) => `<g class="dg-swing" style="transform-origin:${cx + k * 56}px ${cy + 8}px"><circle cx="${cx + k * 56}" cy="${cy + 14}" r="7" fill="none" stroke="${P.saffron}" stroke-width="2.4"/><circle cx="${cx + k * 56}" cy="${cy + 22}" r="2.6" fill="${P.turq}"/></g>`);
  const zoneSvg = zones.map(([k, , svg], i) => `<g class="dg-fade" style="animation-delay:${0.3 + i * 0.35}s"${k === "bronzer" || k === "blush" ? ` filter="url(#dg-soft)"` : ""}>${svg}</g>`).join("");
  const legend = zones.map(([k, c], i) => `<circle cx="352" cy="${86 + i * 40}" r="12" fill="${c}" stroke="#0002"/>${T(374, 91 + i * 40, L[k], { anchor: "start", size: 14, weight: 700 })}`).join("");
  return figure("makeup-map", "0 0 560 290", `<defs><filter id="dg-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs>${hairBack}${neck}${face}${eyes}${nose}${zoneSvg}${fringe}${earrings}${legend}`, L.caption);
};

D["color-wheel"] = (t, harmony = "complementary") => {
  const L = t.wheel;
  const h = HARMONIES[harmony] ? harmony : "complementary";
  const cx = 150, cy = 150, R = 120, r = 58;
  const segs = WHEEL.map((c, i) => {
    const a0 = ((i * 30 - 105) * Math.PI) / 180, a1 = (((i + 1) * 30 - 105) * Math.PI) / 180;
    const p = (rr, a) => `${r1(cx + rr * Math.cos(a))} ${r1(cy + rr * Math.sin(a))}`;
    const on = HARMONIES[h].includes(i);
    return `<path d="M${p(r, a0)} L${p(R, a0)} A${R} ${R} 0 0 1 ${p(R, a1)} L${p(r, a1)} A${r} ${r} 0 0 0 ${p(r, a0)}Z" fill="${c}" opacity="${on ? 1 : 0.28}" stroke="var(--dg-bg, #fff)" stroke-width="2"/>`;
  }).join("");
  const mid = (i) => { const a = ((i * 30 - 90) * Math.PI) / 180; return [cx + (R - 30) * Math.cos(a), cy + (R - 30) * Math.sin(a)]; };
  const idx = HARMONIES[h];
  let shape = "";
  if (h === "monochrome") {
    const [x, y] = mid(0);
    shape = `<path d="M${cx} ${cy} L${r1(x)} ${r1(y)}" stroke="${P.ink}" stroke-width="2.4"/>`;
  } else {
    const pts = idx.map(mid).map(([x, y]) => `${r1(x)} ${r1(y)}`).join(" L");
    shape = `<path d="M${pts}${idx.length > 2 ? "Z" : ""}" fill="none" class="dg-stroke" stroke-width="2.4" stroke-linejoin="round"/>`;
  }
  const dots = idx.map(mid).map(([x, y], i) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="7" class="dg-dot" style="animation-delay:${i * 0.2}s"/>`).join("");
  const swatches = (h === "monochrome" ? ["#F1C9B8", "#E3967A", WHEEL[0], "#8E3F27"] : idx.map((i) => WHEEL[i]))
    .map((c, i, arr) => `<rect x="320" y="${40 + i * (210 / arr.length)}" width="160" height="${r1(210 / arr.length - 8)}" rx="10" fill="${c}"/>`).join("");
  const name = L[h];
  return figure(`color-wheel dg-${h}`, "0 0 500 300", `<g class="dg-spin-in" style="transform-origin:${cx}px ${cy}px">${segs}</g>${shape}${dots}${swatches}${T(400, 284, name, { size: 22, cls: "dg-hand" })}`, fmt(L.caption, { harmony: name }));
};

D["rule-60-30-10"] = (t) => {
  const L = t.rule;
  const parts = [[60, P.madder, L.main], [30, P.saffron, L.second], [10, P.turq, L.accent]];
  let x = 210;
  const bar = parts.map(([pct, c, label], i) => {
    const w = 3.9 * pct;
    const out = `<g class="dg-grow" style="animation-delay:${i * 0.3}s;transform-origin:${x}px 0"><rect x="${x}" y="88" width="${w - 4}" height="44" rx="8" fill="${c}"/></g>${T(x + w / 2 - 2, 115, `${pct}%`, { size: 13, weight: 700, cls: "dg-on" })}${T(x + w / 2 - 2, 156, label, { size: 12.5, weight: 700 })}`;
    x += w;
    return out;
  }).join("");
  return figure("rule-60-30-10", "0 0 610 200", `<g transform="translate(100 104) scale(1.35) translate(-100 -104)">${lookFigure(100, 104, { dress: P.madder, kimono: P.saffron, accent: P.turq })}</g>` + bar, L.caption);
};

D["print-scale"] = (t) => {
  const L = t.prints;
  const thread = P.madder;
  const small = `<pattern id="dg-ps1" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${P.linen}"/><circle cx="6" cy="6" r="2.2" fill="${thread}"/></pattern>`;
  const medium = `<pattern id="dg-ps2" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="${P.saffron}"/><path d="M17 5 q10 6 4 16 q-4 6 -10 2 q-4 -4 2 -8" fill="none" stroke="${thread}" stroke-width="2.4"/><circle cx="6" cy="28" r="3" fill="${P.plum}"/></pattern>`;
  const large = `<pattern id="dg-ps3" width="70" height="70" patternUnits="userSpaceOnUse"><rect width="70" height="70" fill="${P.ink}"/><path d="M0 18 h70 M0 52 h70" stroke="${thread}" stroke-width="12"/><path d="M0 35 h70" stroke="${P.saffron}" stroke-width="4" stroke-dasharray="6 6"/></pattern>`;
  const tiles = [["dg-ps1", L.small], ["dg-ps2", L.medium], ["dg-ps3", L.large]].map(([id, label], i) => {
    const x = 40 + i * 180;
    return `<g class="dg-pop" style="animation-delay:${i * 0.2}s"><rect x="${x}" y="30" width="140" height="120" rx="${i === 1 ? 60 : 14}" fill="url(#${id})" stroke="#0002"/></g>${T(x + 70, 172, label, { size: 13, weight: 700 })}`;
  }).join("");
  return figure("print-scale", "0 0 580 230", `<defs>${small}${medium}${large}</defs>${tiles}
<g class="dg-draw" style="animation-delay:.8s"><path d="M110 196 C200 220 300 176 470 200" fill="none" stroke="${thread}" stroke-width="3" stroke-dasharray="1 0" pathLength="1"/></g><circle cx="110" cy="196" r="6" fill="${thread}"/><circle cx="290" cy="196" r="6" fill="${thread}"/><circle cx="470" cy="200" r="6" fill="${thread}"/>${T(290, 224, L.thread, { size: 12, cls: "dg-muted" })}`, L.caption);
};

/** Combinaciones de una cápsula: arriba × abajo × calzado × (capas + ir sin capa). */
const combos = ([tops, bottoms, layers, shoes]) => tops * bottoms * shoes * (layers + 1);
D["capsule-grid"] = (t) => {
  const L = t.capsule;
  const rows = [
    [L.tops, [["blouse", "#D9C3A5"], ["top", P.madder], ["blouse", P.sage], ["top", "#8C7BB5"], ["blouse", P.saffron]]],
    [L.bottoms, [["skirt", P.plum], ["pants", "#3D5A80"], ["skirt", "#C9A66B"], ["pants", "#7A5C45"]]],
    [L.layers, [["kimono", P.saffron], ["jacket", "#8B5A2B"], ["kimono", P.turq]]],
    [L.shoes, [["boots", "#6B4A35"], ["sandals", "#A0522D"], ["boots", "#C9A66B"]]],
  ];
  const g = rows.map(([label, items], ri) => {
    const y = 50 + ri * 76;
    return `${T(16, y + 4, label, { anchor: "start", size: 12, weight: 700 })}` + items.map(([gm, c], i) => {
      const x = 190 + i * 64;
      return `<g class="dg-pop" style="animation-delay:${(ri * 5 + i) * 0.06}s"><g class="dg-gm" data-row="${ri}" data-i="${i}"><circle cx="${x}" cy="${y}" r="28" class="dg-bg-soft"/>${garment[gm](x, y + 2, c)}</g></g>`;
    }).join("");
  }).join("");
  return figure("capsule-grid", "0 0 640 330", `${g}
<path d="M520 60 C560 90 560 240 520 280" fill="none" class="dg-stroke" stroke-width="2" stroke-dasharray="3 5"/>
<g class="dg-pulse" style="transform-origin:580px 170px"><circle cx="580" cy="170" r="46" fill="${P.saffron}"/>${T(580, 172, combos(rows.map(([, it]) => it.length)), { size: 28, weight: 700, cls: "dg-ink dg-count" })}${T(580, 192, L.combos, { size: 11, weight: 700, cls: "dg-ink" })}</g>`, L.caption, "", {
    controls: `${ctrlLabel(L.pick)}<div class="dg-steppers">${rows.map(([label, items], ri) => `<div class="dg-stepper" data-row="${ri}" data-max="${items.length}" data-min="${ri === 2 ? 0 : 1}"><span>${esc(label)}</span><button type="button" data-d="-1" aria-label="${esc(`${L.less}: ${label}`)}">−</button><output>${items.length}</output><button type="button" data-d="1" aria-label="${esc(`${L.more}: ${label}`)}">+</button></div>`).join("")}</div>`,
  });
};

// =============================================================
// Láminas nuevas (algunas interactivas)

// Prueba del pañuelo: el color junto a la cara ilumina o apaga (ejemplo con subtono cálido).
const DRAPE = [["terracotta", "#C4603F", "warm"], ["mustard", "#D49A3A", "warm"], ["olive", "#6B8E23", "warm"], ["fuchsia", "#C71585", "cool"], ["ice", "#A7C7E7", "cool"], ["slate", "#7D8CA3", "cool"]];
D["drape-test"] = (t) => {
  const L = t.drape;
  const u = uid + 1;
  const cx = 150, cy = 118, s = 1.6;
  const skin = "#E2AE8A", hair = "#5A3A2A";
  const face = facePath(FACE.oval, cx, cy, s);
  const sym = (fn) => fn(-1) + fn(1);
  const c0 = DRAPE[0][1];
  const body = `<defs><radialGradient id="dg-glow${u}" cx=".5" cy=".45" r=".5"><stop offset="0" stop-color="#FFF3DC" stop-opacity=".8"/><stop offset="1" stop-color="#FFF3DC" stop-opacity="0"/></radialGradient><clipPath id="dg-fc${u}"><path d="${face}"/></clipPath></defs>
<circle cx="${cx}" cy="150" r="132" class="dg-bg-soft"/>
<path d="M${cx - 62} 236 C${cx - 94} 130 ${cx - 86} 28 ${cx} 28 C${cx + 86} 28 ${cx + 94} 130 ${cx + 62} 236Z" fill="${hair}"/>
<path d="M${cx - 17} 168 V214 Q${cx} 222 ${cx + 17} 214 V168Z" fill="#C98E6B"/>
<path d="${face}" fill="${skin}"/>
<g clip-path="url(#dg-fc${u})">
<ellipse class="dg-bounce" cx="${cx}" cy="${cy + 70}" rx="46" ry="20" fill="${c0}" opacity=".22"/>
<rect class="dg-glowfx" x="${cx - 80}" y="40" width="160" height="160" fill="url(#dg-glow${u})"/>
<g class="dg-dullfx"><rect x="${cx - 80}" y="40" width="160" height="160" fill="#6F7A92" opacity=".2"/>${sym((k) => `<ellipse cx="${cx + k * 20}" cy="${cy + 2}" rx="13" ry="5" fill="#4D4866" opacity=".35"/><path d="M${cx + k * 14} ${cy + 26} q${k * 6} 12 ${k * 2} 22" stroke="#7A5A4E" stroke-width="1.6" fill="none" opacity=".5"/>`)}</g>
</g>
${sym((k) => `<ellipse class="dg-cheek" cx="${cx + k * 30}" cy="${cy + 20}" rx="13" ry="8" fill="#E98A78" opacity=".45"/>`)}
${sym((k) => `<path d="M${cx + k * 9} ${cy - 12} q${k * 11} -8 ${k * 22} 0 q${k * -11} 6 ${k * -22} 0z" fill="#fff"/><circle cx="${cx + k * 20}" cy="${cy - 12}" r="3.6" fill="${P.ink}"/><circle cx="${cx + k * 21}" cy="${cy - 13}" r="1" fill="#fff"/><path d="M${cx + k * 8} ${cy - 25} q${k * 12} -7 ${k * 25} -1" stroke="${hair}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`)}
<path d="M${cx - 4} ${cy + 18} q4 4 8 0" stroke="#B57A5B" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M${cx - 14} ${cy + 40} q7 -6 14 -3 q7 -3 14 3 q-14 11 -28 0z" fill="#C0594A"/>
${sym((k) => `<path d="M${cx} 50 C${cx + k * 30} 46 ${cx + k * 50} 66 ${cx + k * 52} 116 C${cx + k * 60} 74 ${cx + k * 52} 40 ${cx + k * 24} 34 C${cx + k * 12} 32 ${cx + k * 4} 40 ${cx} 50Z" fill="${hair}"/>`)}
<g class="dg-fade" style="animation-delay:.3s"><path class="dg-drape" d="M${cx - 132} 300 C${cx - 120} 236 ${cx - 76} 204 ${cx} 202 C${cx + 76} 204 ${cx + 120} 236 ${cx + 132} 300Z" fill="${c0}"/>
<path d="M${cx - 72} 300 C${cx - 62} 262 ${cx - 40} 230 ${cx - 14} 214 M${cx + 72} 300 C${cx + 62} 262 ${cx + 40} 230 ${cx + 14} 214 M${cx} 300 C${cx - 4} 270 ${cx + 2} 242 ${cx} 222" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="4" stroke-linecap="round"/>
<path d="M${cx - 100} 268 C${cx - 86} 240 ${cx - 60} 220 ${cx - 30} 212" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/></g>
`;
  const row = (temp, list, mark) => `<div class="dg-drape-row"><strong>${esc(L[temp])}</strong><span>${list.map(([, c]) => `<i style="--c:${c}">${mark}</i>`).join("")}</span></div>`;
  const side = `<div class="dg-side dg-drape-side"><p class="dg-verdict">${esc(L.glowShort)}</p>${row("warm", DRAPE.slice(0, 3), "✓")}${row("cool", DRAPE.slice(3), "✕")}<p class="dg-hint">${esc(L.note)}</p></div>`;
  return figure("drape-test", "0 0 300 300", body, L.caption, "", {
    side,
    controls: `${ctrlLabel(L.try)}<div class="dg-chips">${DRAPE.map(([k, c, temp], i) => `<button type="button" class="dg-swatch" style="--c:${c}" data-c="${c}" data-temp="${temp}" aria-pressed="${i === 0}" aria-label="${esc(`${L.colors[k]} (${L[temp]})`)}"></button>`).join("")}</div>`,
    status: L.glow,
    data: { text: { glow: L.glow, dull: L.dull, glowShort: L.glowShort, dullShort: L.dullShort } },
  });
};

// Tono (profundidad) y subtono son independientes.
const SKIN_TONES = {
  cool: ["#F6DCD6", "#E9BFB3", "#C99183", "#93604F", "#5A362E"],
  neutral: ["#F5DCC9", "#E6BFA3", "#C69576", "#8E6248", "#573827"],
  warm: ["#F6DDBE", "#E8C095", "#C9976A", "#946338", "#5C3A1E"],
  olive: ["#E9D9BB", "#D6BE95", "#B39A6C", "#7E6A43", "#4D3F26"],
};
D["skin-undertones"] = (t) => {
  const L = t.skinTones;
  const head = L.depth.map((d, i) => T(190 + i * 100, 28, d, { size: 12, weight: 700 })).join("");
  const rows = Object.entries(SKIN_TONES).map(([k, cols], r) => {
    const y = 72 + r * 56;
    return T(16, y + 5, L[k], { anchor: "start", size: 13, weight: 700 }) + cols.map((c, i) => {
      const x = 190 + i * 100;
      return `<g class="dg-pop" style="animation-delay:${r1((r + i) * 0.08)}s"><circle cx="${x}" cy="${y}" r="22" fill="${c}"/><ellipse cx="${x - 8}" cy="${y - 9}" rx="7" ry="3.5" fill="#fff" opacity=".35" transform="rotate(-30 ${x - 8} ${y - 9})"/></g>`;
    }).join("");
  }).join("");
  return figure("skin-undertones", "0 0 640 290", `${head}<g class="dg-draw" style="animation-delay:.6s"><path d="M150 40 H630" stroke="${P.saffron}" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round" pathLength="1"/></g>${rows}`, L.caption);
};

// Largo del bajo: córtalo en un punto estrecho de la pierna.
const HEMS = { mini: 196, knee: 240, midi: 280, ankle: 293, maxi: 306 };
const HEM_LABEL_Y = { mini: 196, knee: 236, midi: 268, ankle: 292, maxi: 316 };
D["hemlines"] = (t, sel = "midi") => {
  const L = t.hemlines;
  const cur = HEMS[sel] ? sel : "midi";
  const cx = 120;
  const leg = (x, k) => {
    const w = [[140, 9], [176, 8], [200, 6.2], [222, 7], [238, 5.8], [256, 7.2], [280, 4.4], [293, 3.8], [302, 4]];
    const left = w.map(([y, hw]) => [x - hw + (k < 0 ? 0 : 0), y]);
    const right = w.slice().reverse().map(([y, hw]) => [x + hw, y]);
    return `<path d="${smoothPath([...left, ...right])}" fill="${P.skin2}"/>`;
  };
  const narrow = [200, 238, 280, 293].map((y) => `<path d="M${cx - 46} ${y} H${cx + 46}" stroke="${P.turq}" stroke-width="1.4" stroke-dasharray="2 3" opacity=".85"/><circle cx="${cx - 46}" cy="${y}" r="3" fill="${P.turq}"/>`).join("");
  const skirts = Object.entries(HEMS).map(([k, hem]) => {
    const hw = 22 + (hem - 118) * 0.15;
    return `<g class="dg-skirt${k === cur ? " is-on" : ""}" data-len="${k}"><path d="M${cx - 24} 118 H${cx + 24} L${r1(cx + hw)} ${hem} Q${cx} ${hem + 8} ${r1(cx - hw)} ${hem}Z" fill="${P.madder}"/><path d="M${r1(cx - hw)} ${hem} Q${cx} ${hem + 8} ${r1(cx + hw)} ${hem}" fill="none" stroke="${P.saffron}" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/></g>`;
  }).join("");
  const labels = Object.entries(HEMS).map(([k, hem]) => `<g class="dg-len${k === cur ? " is-on" : ""}" data-len="${k}"><path d="M${cx + 50} ${hem} L${cx + 90} ${hem} L${cx + 104} ${HEM_LABEL_Y[k] - 4} H${cx + 114}" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 3"/>${T(cx + 120, HEM_LABEL_Y[k] + 2, L[k], { anchor: "start", size: 16, weight: 700 })}</g>`).join("");
  const body = `<circle cx="${cx}" cy="34" r="14" fill="${P.skin2}"/><path d="M${cx - 15} 34 q0 -20 15 -20 q16 0 15 22 q4 22 8 40 q-10 -2 -14 -16 l-18 0 q-4 14 -14 16 q4 -18 8 -42z" fill="${P.hair}"/>
<path d="M${cx - 5} 46 h10 v10 h-10z" fill="${P.skin2}"/>
${leg(cx - 11, -1)}${leg(cx + 11, 1)}
<path d="M${cx - 18} 300 h12 l2 6 h-16z M${cx + 6} 300 h12 l2 6 h-16z" fill="#8B5A2B"/>
${skirts}${narrow}
<path d="M${cx - 21} 54 h42 l-2 66 h-38z" fill="${P.linen}" stroke="#0002"/><path d="M${cx - 8} 54 q8 8 16 0" fill="none" stroke="${P.ink}" stroke-opacity=".3"/>
<path d="M${cx - 21} 58 q-10 30 -10 64 M${cx + 21} 58 q10 30 10 64" stroke="${P.skin2}" stroke-width="6" stroke-linecap="round" fill="none"/>
<path d="M${cx - 21} 55 q-9 10 -11 22 l8 2 q2 -10 5 -15z M${cx + 21} 55 q9 10 11 22 l-8 2 q-2 -10 -5 -15z" fill="${P.linen}" stroke="#0002"/>
${labels}<circle cx="${cx - 46}" cy="326" r="3" fill="${P.turq}"/><path d="M${cx - 40} 326 h16" stroke="${P.turq}" stroke-width="1.4" stroke-dasharray="2 3"/>${T(cx - 18, 331, L.narrow, { anchor: "start", size: 14, cls: "dg-muted" })}`;
  return figure("hemlines", "0 0 400 340", body, L.caption, "", {
    controls: `${ctrlLabel(L.pick)}<div class="dg-chips" role="group">${Object.keys(HEMS).map((k) => chip(L[k], ` data-len="${k}" aria-pressed="${k === cur}"`)).join("")}</div>`,
    status: L.tips[cur],
    data: { tips: L.tips },
  });
};

// Un look por capas: base, capa, cinturón, joyas, sombrero y bolso.
D["look-builder"] = (t) => {
  const L = t.lookBuilder;
  const skin = P.skin2;
  const base = `<path d="M-12 -62 q-2 -16 12 -16 q14 0 13 16 q2 22 6 36 q-10 0 -14 -10 l-10 0 q-4 10 -13 10 q5 -12 6 -36z" fill="${P.hair}"/>
<path d="M-11 -40 Q-22 -34 -24 4 M11 -40 Q22 -34 24 4" stroke="${skin}" stroke-width="5" stroke-linecap="round" fill="none"/>
<path d="M-6 36 V76 M6 36 V76" stroke="${skin}" stroke-width="5"/>
<path d="M-4 -50 h8 v10 h-8z" fill="${skin}"/>
<path d="M-11 -42 h22 l3 36 l-3 42 h-22 l-3 -42z" fill="#EAD9C6"/>
<circle cx="0" cy="-58" r="10" fill="${skin}"/><path d="M-10 -60 q0 -12 10 -12 q10 0 10 12 q-4 -6 -10 -6 q-6 0 -10 6z" fill="${P.hair}"/>
<path d="M-13 76 h9 v4 h-11z M4 76 h9 l2 4 h-11z" fill="#8B5A2B"/>`;
  const fringe = (x0, x1, y, c) => Array.from({ length: 5 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 4; return `M${r1(x)} ${y} v7`; }).join(" ");
  const layers = [
    `<path d="M-11 -44 h22 l4 28 l16 56 q-31 8 -62 0 l16 -56z" fill="${P.madder}"/><path d="M-6 -44 q6 7 12 0" fill="none" stroke="${P.ink}" stroke-opacity=".3"/><path d="M-27 41 q27 8 54 0" fill="none" stroke="${P.saffron}" stroke-width="1.6" stroke-dasharray="1 3" stroke-linecap="round"/>`,
    `<path d="M-12 -44 L-22 -40 L-31 -2 L-23 1 L-18 -22 L-17 30 L-8 30 L-7 -44Z M12 -44 L22 -40 L31 -2 L23 1 L18 -22 L17 30 L8 30 L7 -44Z" fill="${P.saffron}"/><path d="${fringe(-17, -8, 30)} ${fringe(8, 17, 30)} ${fringe(-31, -23, 0)} ${fringe(23, 31, 0)}" stroke="${P.saffron}" stroke-width="1.2"/><g fill="${P.madder}"><circle cx="-13" cy="-24" r="1.4"/><circle cx="-12" cy="-6" r="1.4"/><circle cx="-13" cy="12" r="1.4"/><circle cx="13" cy="-24" r="1.4"/><circle cx="12" cy="-6" r="1.4"/><circle cx="13" cy="12" r="1.4"/><circle cx="-25" cy="-24" r="1.4"/><circle cx="25" cy="-24" r="1.4"/></g>`,
    `<rect x="-17" y="-15" width="34" height="6" rx="2" fill="#6B4A35"/><circle cx="0" cy="-12" r="3.6" fill="none" stroke="${P.saffron}" stroke-width="1.8"/><path d="M-4 -9 l-2 13 M4 -9 l2 13" stroke="#6B4A35" stroke-width="1.6"/><circle cx="-6" cy="5" r="1.6" fill="${P.turq}"/><circle cx="6" cy="5" r="1.6" fill="${P.turq}"/>`,
    `<path d="M-5 -44 q5 8 10 0 M-7 -44 q7 18 14 0" fill="none" stroke="${P.saffron}" stroke-width="1.2"/><path d="M0 -31 l-3 5 l3 4 l3 -4z" fill="${P.turq}"/><circle cx="-10" cy="-54" r="1.8" fill="${P.saffron}"/><circle cx="10" cy="-54" r="1.8" fill="${P.saffron}"/><path d="M-10 -52 v5 M10 -52 v5" stroke="${P.turq}" stroke-width="1.4"/><path d="M-28 4 h7 M-28 7 h7 M21 4 h7 M21 7 h7" stroke="${P.saffron}" stroke-width="1.6"/>`,
    `<ellipse cx="0" cy="-66" rx="22" ry="4.6" fill="#8B5A2B"/><path d="M-10 -66 q0 -13 10 -13 q10 0 10 13z" fill="#8B5A2B"/><path d="M-10 -68 h20" stroke="${P.madder}" stroke-width="2.4"/><path d="M9 -42 L-20 15" stroke="#A0522D" stroke-width="1.4"/><path d="M-30 14 h17 l-2 13 h-13z" fill="#A0522D"/><path d="M-27 27 v6 M-23 27 v7 M-19 27 v7 M-15 27 v6" stroke="#A0522D" stroke-width="1.2"/>`,
  ];
  const svgLayers = layers.map((svg, i) => `<g class="dg-layer-in" style="--i:${i}"><g class="dg-layer" data-layer="${i}">${svg}</g></g>`);
  // La capa (kimono) va antes que el cinturón, así el cinturón la recoge: orden de pintado 0, 1, 2, 3, 4.
  const body = `<ellipse cx="0" cy="82" rx="40" ry="5" fill="#0001"/>${base}${svgLayers.join("")}`;
  const side = `<div class="dg-side"><ol class="dg-steps">${L.steps.map((s, i) => `<li><button type="button" class="dg-step" data-layer="${i}" aria-pressed="true" disabled>${esc(s)}</button></li>`).join("")}</ol><p class="dg-hint" hidden>${esc(L.hint)}</p><button type="button" class="dg-chip dg-replay" hidden>↻ ${esc(L.replay)}</button></div>`;
  return figure("look-builder", "-64 -96 128 186", body, L.caption, "", { side });
};

// Texturas boho: mate, con brillo y con relieve.
D["fabric-textures"] = (t) => {
  const L = t.fabrics;
  const b = `dgf${uid + 1}`;
  const sw = (fill, extra = "") => `<rect x="6" y="6" width="88" height="88" rx="12" fill="${fill}"/>${extra}`;
  const clip = (k) => `<clipPath id="${b}${k}c"><rect x="6" y="6" width="88" height="88" rx="12"/></clipPath>`;
  const cells = [
    ["crochet", "relief", `<defs><pattern id="${b}cr" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#F3E3C3"/><circle cx="11" cy="11" r="7.5" fill="none" stroke="#C4603F" stroke-width="2.2"/><circle cx="11" cy="11" r="3" fill="${P.saffron}"/><circle cx="0" cy="0" r="2.4" fill="#0001"/><circle cx="22" cy="0" r="2.4" fill="#0001"/><circle cx="0" cy="22" r="2.4" fill="#0001"/><circle cx="22" cy="22" r="2.4" fill="#0001"/></pattern></defs>${sw(`url(#${b}cr)`)}<path d="M6 94 q7 8 14 0 q7 8 14 0 q7 8 14 0 q7 8 14 0 q7 8 14 0 q7 8 14 0" fill="none" stroke="#C4603F" stroke-width="2"/>`],
    ["linen", "matte", `<defs><pattern id="${b}li" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#D9C3A5"/><path d="M0 2 h6" stroke="#fff" stroke-opacity=".3"/><path d="M3 0 v6" stroke="#8A6F52" stroke-opacity=".22"/></pattern></defs>${sw(`url(#${b}li)`)}<path d="M14 30 h30 M40 58 h44 M18 76 h24" stroke="#8A6F52" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>`],
    ["suede", "relief", `<defs><linearGradient id="${b}su" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C08A58"/><stop offset="1" stop-color="#9A6638"/></linearGradient></defs>${sw(`url(#${b}su)`, `<path d="M6 70 H94" stroke="#7A4E2A" stroke-width="1.4" stroke-dasharray="3 3"/>`)}<g class="dg-sway" style="transform-origin:50px 92px">${Array.from({ length: 12 }, (_, i) => `<path d="M${r1(10 + i * 7.3)} 90 q${i % 2 ? 2 : -2} 10 0 20" stroke="#A8703F" stroke-width="3" stroke-linecap="round" fill="none"/>`).join("")}</g>`],
    ["velvet", "shine", `<defs>${clip("ve")}<linearGradient id="${b}ve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A1F3D"/><stop offset=".5" stop-color="#8A3D74"/><stop offset="1" stop-color="#4A1F3D"/></linearGradient><linearGradient id="${b}vs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${sw(`url(#${b}ve)`)}<g clip-path="url(#${b}vec)"><g transform="rotate(25 50 50)"><rect class="dg-sheen" x="-40" y="-20" width="30" height="140" fill="url(#${b}vs)"/></g></g>`],
    ["silk", "shine", `<defs>${clip("si")}</defs>${sw("#F2C9C0")}<g clip-path="url(#${b}sic)">${[24, 48, 72].map((y, i) => `<path class="dg-wave" style="animation-delay:${-i * 1.2}s" d="M-20 ${y} q15 -12 30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${6 - i}"/>`).join("")}</g>`],
    ["denim", "matte", `<defs><pattern id="${b}de" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#3D5A80"/><path d="M0 8 L8 0 M-2 2 L2 -2 M6 10 L10 6" stroke="#fff" stroke-opacity=".16" stroke-width="1.4"/></pattern></defs>${sw(`url(#${b}de)`)}<rect x="13" y="13" width="74" height="74" rx="7" fill="none" stroke="${P.saffron}" stroke-width="1.6" stroke-dasharray="4 3"/>`],
  ];
  return cellsFigure("fabric-textures", { cols: 6, mcols: 3 }, cells.map(([k, kind, svg]) => ({ vb: "0 0 100 112", label: L[k], sub: L[kind], svg })), L.caption);
};

// Dónde va el cinturón y qué hace con las proporciones.
D["belt-positions"] = (t, body = "") => {
  const L = t.belts;
  // "curvy": la misma figura con más volumen (cuerpo, brazos y piernas), para tallas grandes.
  const wide = body === "curvy" ? ` transform="scale(1.38 1)"` : "";
  const rx = wide ? 46 : 36; // la regla se aparta cuando la figura es más ancha
  const pos = [["high", -27, 30], ["natural", -15, 34], ["hip", 3, 42]];
  const cells = pos.map(([k, by, bw]) => ({
    vb: "-50 -90 100 180",
    label: L[k],
    sub: L[`${k}Tip`],
    svg: `<circle cx="0" cy="-66" r="10" fill="${P.skin2}"/><path d="M-11 -68 q0 -13 11 -13 q12 0 12 14 q1 16 4 24 q-8 -2 -10 -12 h-12 q-3 10 -9 12 q3 -10 4 -25z" fill="${P.hair}"/>
<path d="M-4 -57 h8 v8 h-8z" fill="${P.skin2}"/><g${wide}><path d="M-11 -48 Q-22 -42 -23 -6 M11 -48 Q22 -42 23 -6" stroke="${P.skin2}" stroke-width="5" stroke-linecap="round" fill="none"/>
<path d="M-6 30 V74 M6 30 V74" stroke="${P.skin2}" stroke-width="5"/><path d="M-13 74 h9 v4 h-11z M4 74 h9 l2 4 h-11z" fill="#8B5A2B"/>
<path d="M-12 -50 h24 l4 ${by + 50} l14 ${46 - by} q-30 8 -60 0 l14 ${by - 46}z" fill="${P.sage}"/>
</g><g${wide}><g class="dg-grow" style="transform-origin:0px ${by}px"><rect x="${-bw / 2}" y="${by - 3}" width="${bw}" height="6" rx="2" fill="#6B4A35"${k === "hip" ? ` transform="rotate(-6 0 ${by})"` : ""}/><circle cx="${k === "hip" ? 6 : 0}" cy="${k === "hip" ? by - 1 : by}" r="3.2" fill="none" stroke="${P.saffron}" stroke-width="1.6"/></g></g>
<g class="dg-draw" style="animation-delay:.6s"><path d="M${rx} ${by} V76" stroke="${P.madder}" stroke-width="2" stroke-linecap="round" pathLength="1"/></g><path d="M${rx - 4} ${by} h8 M${rx - 4} 76 h8" stroke="${P.madder}" stroke-width="2" stroke-linecap="round"/>`,
  }));
  return cellsFigure(`belt-positions${wide ? " dg-curvy" : ""}`, { cols: 3, mcols: 3 }, cells, L.caption, `<ul class="dg-legend"><li style="--c:${P.madder}">${esc(L.legend)}</li></ul>`);
};

// Maquillaje por estación: colorete, sombras y labios.
const MAKEUP = {
  spring: { lips: "#F28F79", blush: "#F7A982", eyes: ["#C9A66B", "#7FC8A9"] },
  summer: { lips: "#C97B8E", blush: "#E8B4BC", eyes: ["#9DB4C0", "#B5838D"] },
  autumn: { lips: "#B5473A", blush: "#D2876A", eyes: ["#8B5A2B", "#6B8E23"] },
  winter: { lips: "#8B1E3F", blush: "#D46A8C", eyes: ["#2F4A7A", "#4B0082"] },
};
D["makeup-seasons"] = (t) => {
  const L = t.makeupSeasons;
  const cells = Object.entries(MAKEUP).map(([k, m]) => ({
    vb: "-62 -52 124 104",
    label: t.seasons[k],
    mine: `season:${k}`,
    svg: `<ellipse cx="-12" cy="-30" rx="38" ry="12" fill="#B08A5A" transform="rotate(-8 -12 -30)"/><ellipse cx="-12" cy="-31" rx="31" ry="8" fill="#E8DCCB" opacity=".7" transform="rotate(-8 -12 -31)"/>
<circle cx="-12" cy="10" r="38" fill="#B08A5A"/><circle cx="-12" cy="10" r="33" fill="#2B1E3F"/>
<circle cx="-24" cy="12" r="15" fill="${m.blush}"/><ellipse cx="-29" cy="6" rx="5" ry="2.4" fill="#fff" opacity=".35"/>
<circle cx="2" cy="-2" r="8.5" fill="${m.eyes[0]}"/><circle cx="2" cy="22" r="8.5" fill="${m.eyes[1]}"/>
<g class="dg-swing" style="transform-origin:44px 34px"><rect x="36" y="2" width="16" height="34" rx="3" fill="#D9B23E"/><rect x="38" y="-6" width="12" height="9" fill="#C99A2E"/><path d="M38 -6 V-20 L50 -27 V-6Z" fill="${m.lips}"/></g>`,
  }));
  return cellsFigure("makeup-seasons", { cols: 4, mcols: 2 }, cells, L.caption, `<ul class="dg-legend dg-legend-dot"><li style="--c:#E98A78">${esc(L.blush)}</li><li style="--c:#8B5A2B">${esc(L.eyes)}</li><li style="--c:#B5473A">${esc(L.lips)}</li></ul>`);
};

// Tintes por estación: cuatro mechones de los tonos que suelen favorecer.
export const HAIR_DYE = {
  spring: ["#E2B468", "#C98A4B", "#D4795A", "#A8693A"],
  summer: ["#D8CBB4", "#A8957F", "#8A7868", "#6E5E55"],
  autumn: ["#B5532B", "#8E3B22", "#6B3E26", "#4E2C1C"],
  winter: ["#16151C", "#2E211C", "#463634", "#D6D6DC"],
};
const lock = (x, c, i) => `<g class="dg-sway" style="transform-origin:${x}px -46px;animation-delay:${-i * 0.7}s"><path d="M${x - 8} -46 C${x - 14} -22 ${x + 8} -10 ${x - 2} 12 C${x - 9} 30 ${x + 1} 40 ${x + 1} 50 C${x + 9} 38 ${x + 11} 26 ${x + 9} 12 C${x + 16} -8 ${x + 1} -18 ${x + 8} -46Z" fill="${c}"/><path d="M${x - 3} -40 C${x - 7} -22 ${x + 6} -10 ${x} 8" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/></g>`;
D["hair-dye"] = (t) => {
  const L = t.hairDye;
  const cells = Object.entries(HAIR_DYE).map(([k, cs]) => ({
    vb: "-50 -62 100 124",
    label: t.seasons[k],
    sub: L[k],
    mine: `season:${k}`,
    svg: `<rect x="-38" y="-56" width="76" height="12" rx="6" fill="#8B5A2B"/><path d="M-30 -56 v-4 M-15 -56 v-4 M0 -56 v-4 M15 -56 v-4 M30 -56 v-4" stroke="#8B5A2B" stroke-width="3" stroke-linecap="round"/>${cs.map((c, i) => lock(-27 + i * 18, c, i)).join("")}`,
  }));
  return cellsFigure("hair-dye", { cols: 4, mcols: 2 }, cells, L.caption);
};

export const DIAGRAM_NAMES = Object.keys(D);

/** Renderiza un diagrama con los textos del idioma; lanza si el nombre no existe. */
export function diagram(name, arg, labels) {
  const fn = D[name];
  if (!fn) throw new Error(`[boho] diagrama desconocido: ${name}`);
  return fn(labels, arg);
}
