// Biblioteca de ilustraciones boho en SVG (viewBox 200×200).
// Las usan las plantillas (shortcode `motif`) y el generador de imágenes OG,
// por eso reciben colores explícitos en vez de variables CSS.

const r1 = (n) => Math.round(n * 10) / 10;
const polar = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))];
};

/** Pluma con el cálamo en (0,0) y la punta en (0,len). */
export function feather(x, y, len, angle, c, { cls = "" } = {}) {
  const w = len * 0.2;
  const L = len;
  const vane = `M0 ${r1(L * 0.14)} C${r1(w)} ${r1(L * 0.3)} ${r1(w * 1.12)} ${r1(L * 0.74)} 0 ${L} C${r1(-w * 1.12)} ${r1(L * 0.74)} ${r1(-w)} ${r1(L * 0.3)} 0 ${r1(L * 0.14)}Z`;
  const tip = `M0 ${r1(L * 0.66)} C${r1(w * 0.98)} ${r1(L * 0.7)} ${r1(w * 0.8)} ${r1(L * 0.9)} 0 ${L} C${r1(-w * 0.8)} ${r1(L * 0.9)} ${r1(-w * 0.98)} ${r1(L * 0.7)} 0 ${r1(L * 0.66)}Z`;
  let barbs = "";
  for (let t = 0.22; t < 0.92; t += 0.085) {
    const yy = r1(L * t);
    const reach = r1(w * 0.95 * Math.sin(Math.PI * Math.min(1, t * 1.05)));
    barbs += `M0 ${yy} L${reach} ${r1(yy + L * 0.07)} M0 ${yy} L${-reach} ${r1(yy + L * 0.07)} `;
  }
  return `<g class="${cls}" transform="translate(${x} ${y}) rotate(${angle})"><g class="feather-inner">
<path d="${vane}" fill="${c.a}"/><path d="${tip}" fill="${c.b}"/>
<path d="${barbs}" stroke="${c.line}" stroke-width="${r1(Math.max(0.6, len / 160))}" stroke-opacity=".45" fill="none"/>
<path d="M0 -2 L0 ${L}" stroke="${c.line}" stroke-width="${r1(Math.max(1, len / 90))}" stroke-linecap="round"/></g></g>`;
}

/** Penacho de pampa: tallo curvo desde (sx,sy) hasta (bx,by) y plumero hasta (tx,ty). */
export function pampasPlume(sx, sy, bx, by, tx, ty, w, c) {
  const ang = (Math.atan2(ty - by, tx - bx) * 180) / Math.PI;
  const len = Math.hypot(tx - bx, ty - by);
  let fluff = "";
  for (let t = 0; t <= 1.001; t += 0.045) {
    const half = w * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.06));
    const x = r1(t * len);
    fluff += `M${x} 0 L${r1(x + w * 0.5)} ${r1(-half)} M${x} 0 L${r1(x + w * 0.5)} ${r1(half)} `;
  }
  const cx = r1((sx + bx) / 2 + (bx < sx ? -8 : 8));
  return `<path d="M${sx} ${sy} Q${cx} ${r1((sy + by) / 2)} ${bx} ${by}" stroke="${c.stem}" stroke-width="2" fill="none"/>
<g transform="translate(${bx} ${by}) rotate(${r1(ang)})"><path d="${fluff}" stroke="${c.fluff}" stroke-width="2.2" stroke-linecap="round" opacity=".9"/><path d="M0 0 L${r1(len)} 0" stroke="${c.rib}" stroke-width="1.2"/></g>`;
}

const motifs = {
  pluma: {
    bg: ["plum", "ink"],
    draw: (p) => `
<g class="m-sway" style="transform-origin:100px 10px">
<path d="M100 4 L100 24" stroke="${p.linen}" stroke-width="1.4"/>
<circle cx="100" cy="14" r="4" fill="${p.turq}"/><circle cx="100" cy="24" r="3" fill="${p.saffron}"/>
${feather(100, 26, 168, -14, { a: p.saffron, b: p.rose, line: p.ink, cut: p.plum })}
</g>
<g class="m-float" fill="${p.linen}" opacity=".7"><circle cx="40" cy="40" r="1.6"/><circle cx="160" cy="58" r="1.2"/><circle cx="150" cy="150" r="1.8"/><circle cx="48" cy="150" r="1.2"/></g>`,
  },

  atrapasuenos: {
    bg: ["ink", "plum"],
    draw: (p) => {
      const cx = 100, cy = 62, R = 48;
      const pts = Array.from({ length: 8 }, (_, i) => polar(cx, cy, R - 2, -90 + i * 45));
      const inner = Array.from({ length: 8 }, (_, i) => polar(cx, cy, 24, -67.5 + i * 45));
      let web = "";
      pts.forEach((pt, i) => {
        const q = inner[i];
        const qPrev = inner[(i + 7) % 8];
        web += `M${pt} L${q} M${pt} L${qPrev} `;
      });
      web += "M" + inner.map((q) => q.join(" ")).join(" L") + "Z ";
      inner.forEach((q) => (web += `M${q} L${cx} ${cy} `));
      const hang = [
        [polar(cx, cy, R, 130), 50, 8],
        [polar(cx, cy, R, 90), 62, 0],
        [polar(cx, cy, R, 50), 50, -8],
      ];
      const fc = [
        { a: p.rose, b: p.saffron, line: p.ink, cut: p.plum },
        { a: p.saffron, b: p.madder, line: p.ink, cut: p.plum },
        { a: p.linen, b: p.sage, line: p.ink, cut: p.plum },
      ];
      const strands = hang
        .map(([[x, y], len, rot], i) => {
          const by = r1(y + 12);
          return `<g class="m-sway-sm" style="transform-origin:${x}px ${y}px;animation-delay:${-i * 1.3}s">
<path d="M${x} ${y} L${x} ${by}" stroke="${p.linen}" stroke-width="1.2"/>
<circle cx="${x}" cy="${by}" r="3.2" fill="${p.turq}"/>
${feather(x, by + 3, len, rot, fc[i])}</g>`;
        })
        .join("");
      return `<g class="m-sway" style="transform-origin:100px 0">
<path d="M100 0 L100 ${cy - R}" stroke="${p.linen}" stroke-width="1.4"/>
${strands}
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${p.saffron}" stroke-width="6"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${p.plum}" stroke-width="6.4" stroke-dasharray="1.6 4.2"/>
<path d="${web}" stroke="${p.linen}" stroke-width="1" fill="none" stroke-opacity=".9"/>
<circle cx="${cx}" cy="${cy}" r="4.2" fill="${p.turq}"/>
${inner.filter((_, i) => i % 2 === 0).map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="2" fill="${p.saffron}"/>`).join("")}
</g>`;
    },
  },

  macrame: {
    bg: ["sage", "ink"],
    draw: (p) => {
      const n = 10;
      const xs = Array.from({ length: n }, (_, i) => 44 + i * 12.4);
      const rows = 5;
      const rowY = (r) => 58 + r * 20;
      const cords = xs.map((x0, i) => {
        const pts = [[x0, 30], [x0, 46]];
        for (let r = 0; r < rows; r++) {
          const off = r % 2;
          const pairStart = i - ((i - off) % 2 + 2) % 2;
          const paired = (i - off) >= 0 && pairStart + 1 < n && pairStart >= off;
          if (paired) {
            const mid = (xs[pairStart] + xs[pairStart + 1]) / 2;
            pts.push([r1(mid + (i === pairStart ? -2.2 : 2.2)), rowY(r)]);
          } else pts.push([x0, rowY(r)]);
        }
        const end = r1(186 - Math.abs(i - (n - 1) / 2) * 6);
        pts.push([x0, end]);
        return { pts, end, x0 };
      });
      const knots = [];
      for (let r = 0; r < rows; r++) {
        for (let k = r % 2; k + 1 < n; k += 2) {
          knots.push([r1((xs[k] + xs[k + 1]) / 2), rowY(r)]);
        }
      }
      return `<path d="M30 26 L100 6 L170 26" stroke="${p.linen}" stroke-width="1.2" fill="none"/>
<g class="m-sway" style="transform-origin:100px 26px">
${cords.map((c) => `<polyline points="${c.pts.map((q) => q.join(",")).join(" ")}" fill="none" stroke="${p.linen}" stroke-width="2.6" stroke-linejoin="round"/>`).join("")}
${cords.map((c) => `<path d="M${c.x0} ${c.end} l-2 7 M${c.x0} ${c.end} l0 8 M${c.x0} ${c.end} l2 7" stroke="${p.linen}" stroke-width="1" opacity=".8"/>`).join("")}
${knots.map(([x, y]) => `<rect x="${r1(x - 6)}" y="${y - 5}" width="12" height="10" rx="4" fill="${p.saffron}"/>`).join("")}
${xs.map((x) => `<ellipse cx="${x}" cy="35" rx="3.6" ry="4.6" fill="none" stroke="${p.linen}" stroke-width="2.2"/>`).join("")}
</g>
<rect x="28" y="24" width="144" height="9" rx="4.5" fill="${p.plum}"/>
<circle cx="28" cy="28.5" r="5" fill="${p.madder}"/><circle cx="172" cy="28.5" r="5" fill="${p.madder}"/>`;
    },
  },

  pampa: {
    bg: ["plum", "rose"],
    draw: (p) => {
      const plume = (bx, by, tx, ty, w, cls, delay) => {
        const ang = (Math.atan2(ty - by, tx - bx) * 180) / Math.PI;
        const len = Math.hypot(tx - bx, ty - by);
        let fluff = "";
        for (let t = 0; t <= 1.001; t += 0.05) {
          const half = w * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05));
          const x = r1(t * len);
          fluff += `M${x} 0 L${r1(x + 6)} ${r1(-half)} M${x} 0 L${r1(x + 6)} ${r1(half)} `;
        }
        return `<g class="${cls}" style="transform-origin:100px 150px;animation-delay:${delay}s">
<path d="M100 150 Q${r1((100 + bx) / 2 + (bx < 100 ? -6 : 6))} ${r1((150 + by) / 2)} ${bx} ${by}" stroke="${p.saffron}" stroke-width="2" fill="none"/>
<g transform="translate(${bx} ${by}) rotate(${r1(ang)})">
<path d="${fluff}" stroke="${p.linen}" stroke-width="2.4" stroke-linecap="round" opacity=".92"/>
<path d="M0 0 L${r1(len)} 0" stroke="${p.rose}" stroke-width="1.4"/></g></g>`;
      };
      return `${plume(62, 92, 24, 28, 13, "m-sway-sm", -1.2)}
${plume(100, 80, 102, 8, 15, "m-sway", 0)}
${plume(136, 94, 176, 34, 12, "m-sway-sm", -2.4)}
<path d="M80 198 C66 176 70 160 86 150 L86 142 L114 142 L114 150 C130 160 134 176 120 198Z" fill="${p.madder}"/>
<path d="M74 172 Q100 178 126 172 M76 184 Q100 190 124 184" stroke="${p.saffron}" stroke-width="2.2" fill="none"/>
<path d="M86 162 l4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4" stroke="${p.linen}" stroke-width="1.4" fill="none"/>`;
    },
  },

  sol: {
    bg: ["madder", "plum"],
    draw: (p) => {
      let rays = "";
      for (let i = 0; i < 16; i++) {
        const a = i * 22.5;
        const R = i % 2 ? 72 : 88;
        const [x1, y1] = polar(100, 100, 50, a - 7);
        const [x2, y2] = polar(100, 100, 50, a + 7);
        const [tx, ty] = polar(100, 100, R, a);
        rays += `M${x1} ${y1} L${tx} ${ty} L${x2} ${y2}Z `;
      }
      return `<g class="m-spin" style="transform-origin:100px 100px"><path d="${rays}" fill="${p.saffron}"/></g>
<circle cx="100" cy="100" r="50" fill="${p.saffron}"/>
<circle cx="100" cy="100" r="41" fill="none" stroke="${p.plum}" stroke-width="2.4" stroke-dasharray="0.1 6" stroke-linecap="round"/>
<path d="M78 96 Q86 104 94 96 M106 96 Q114 104 122 96" stroke="${p.plum}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path d="M80 101 l-2 4 M86 103 l0 4.5 M92 101 l2 4 M108 101 l-2 4 M114 103 l0 4.5 M120 101 l2 4" stroke="${p.plum}" stroke-width="1.6" stroke-linecap="round"/>
<path d="M92 116 Q100 122 108 116" stroke="${p.madder}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<circle cx="78" cy="112" r="4" fill="${p.rose}" opacity=".8"/><circle cx="122" cy="112" r="4" fill="${p.rose}" opacity=".8"/>`;
    },
  },

  luna: {
    bg: ["ink", "turq"],
    draw: (p, id) => {
      const star = (x, y, s, d) =>
        `<path class="m-twinkle" style="animation-delay:${d}s;transform-origin:${x}px ${y}px" d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" fill="${p.saffron}"/>`;
      return `<defs><mask id="${id}-moon"><rect width="200" height="200" fill="#fff"/><circle cx="122" cy="78" r="50" fill="#000"/></mask></defs>
<path d="M30 160 Q100 40 178 120" stroke="${p.linen}" stroke-width="1" stroke-dasharray="1 6" stroke-linecap="round" fill="none" opacity=".7"/>
<circle cx="92" cy="98" r="60" fill="${p.linen}" mask="url(#${id}-moon)"/>
<circle cx="60" cy="120" r="4" fill="${p.rose}" opacity=".6"/><circle cx="72" cy="140" r="2.6" fill="${p.rose}" opacity=".6"/>
<g class="m-sway-sm" style="transform-origin:96px 158px"><path d="M96 158 L96 178" stroke="${p.linen}" stroke-width="1.2"/><circle cx="96" cy="182" r="4" fill="${p.turq}" stroke="${p.linen}"/></g>
${star(150, 40, 12, 0)}${star(168, 150, 8, -1.5)}${star(40, 44, 7, -0.8)}${star(140, 108, 5, -2.2)}`;
    },
  },

  sillon: {
    bg: ["sage", "plum"],
    draw: (p, id) => {
      let lattice = "";
      for (let a = 190; a <= 350; a += 12) {
        const [x, y] = polar(100, 150, 160, a);
        lattice += `M100 150 L${x} ${y} `;
      }
      for (let r = 34; r < 160; r += 22) {
        const [x1, y1] = polar(100, 150, r, 180);
        const [x2, y2] = polar(100, 150, r, 360);
        lattice += `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2} `;
      }
      return `<defs><clipPath id="${id}-fan"><path d="M100 152 C42 152 16 104 20 60 C24 20 68 6 100 6 C132 6 176 20 180 60 C184 104 158 152 100 152Z"/></clipPath></defs>
<path d="M100 152 C42 152 16 104 20 60 C24 20 68 6 100 6 C132 6 176 20 180 60 C184 104 158 152 100 152Z" fill="${p.saffron}"/>
<g clip-path="url(#${id}-fan)"><path d="${lattice}" stroke="${p.plum}" stroke-width="2.2" fill="none" opacity=".55"/></g>
<path d="M100 152 C42 152 16 104 20 60 C24 20 68 6 100 6 C132 6 176 20 180 60 C184 104 158 152 100 152Z" fill="none" stroke="${p.plum}" stroke-width="3"/>
<rect x="72" y="112" width="56" height="30" rx="10" fill="${p.rose}"/>
<path d="M80 127 h40" stroke="${p.madder}" stroke-width="2" stroke-dasharray="3 3"/>
<path d="M72 118 l-6 -4 M72 136 l-6 4 M128 118 l6 -4 M128 136 l6 4" stroke="${p.madder}" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="100" cy="150" rx="50" ry="10" fill="${p.linen}"/>
<path d="M78 160 L122 160 L106 178 L126 198 L74 198 L94 178Z" fill="${p.saffron}" stroke="${p.plum}" stroke-width="2"/>
<path d="M86 170 L114 170 M84 190 L116 190" stroke="${p.plum}" stroke-width="1.4" opacity=".6"/>`;
    },
  },

  planta: {
    bg: ["rose", "plum"],
    draw: (p, id) => {
      const leafD = "M0 0 C-40 -10 -56 -56 -30 -82 C-15 -96 15 -96 30 -82 C56 -56 40 -10 0 0Z";
      const slits = "M-50 -40 L-14 -46 M-46 -62 L-12 -58 M-28 -84 L-8 -66 M50 -40 L14 -46 M46 -62 L12 -58 M28 -84 L8 -66 M-36 -18 L-10 -30 M36 -18 L10 -30";
      const leaf = (x, y, rot, s, color, cls, d) =>
        `<g class="${cls}" style="transform-origin:${x}px ${y}px;animation-delay:${d}s"><g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<path d="${leafD}" fill="${color}" mask="url(#${id}-slit)"/><path d="M0 0 L0 -86" stroke="${p.ink}" stroke-width="1.6" opacity=".35"/></g></g>`;
      return `<defs><mask id="${id}-slit" maskUnits="userSpaceOnUse" x="-80" y="-120" width="160" height="140"><rect x="-80" y="-120" width="160" height="140" fill="#fff"/><path d="${slits}" stroke="#000" stroke-width="5" stroke-linecap="round"/><circle cx="-18" cy="-36" r="4" fill="#000"/><circle cx="18" cy="-36" r="4" fill="#000"/></mask></defs>
<path d="M100 140 Q90 110 62 96 M100 140 Q102 100 104 70 M100 140 Q114 112 140 100" stroke="${p.sage}" stroke-width="2.4" fill="none"/>
${leaf(62, 100, -44, 0.62, p.sage, "m-sway-sm", -1)}
${leaf(104, 76, 4, 0.7, p.turq, "m-sway", 0)}
${leaf(140, 104, 46, 0.6, p.sage, "m-sway-sm", -2)}
<path d="M54 138 L146 138 L134 196 L66 196Z" fill="${p.saffron}"/>
<path d="M56 150 L144 150 M58 162 L142 162 M61 174 L139 174 M63 186 L137 186" stroke="${p.plum}" stroke-width="1.6" opacity=".45"/>
<path d="M66 138 L72 196 M80 138 L83 196 M94 138 L95 196 M108 138 L107 196 M122 138 L118 196 M136 138 L129 196" stroke="${p.plum}" stroke-width="1.2" opacity=".35"/>
<path d="M54 138 L146 138" stroke="${p.madder}" stroke-width="4" stroke-linecap="round"/>
<path d="M58 142 C40 160 44 178 34 196" stroke="${p.sage}" stroke-width="1.6" fill="none"/>
${[[48, 156, -30], [42, 172, 20], [38, 188, -20]].map(([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 C-7 -3 -8 -11 0 -13 C8 -11 7 -3 0 0Z" fill="${p.turq}"/>`).join("")}`;
    },
  },

  alfombra: {
    bg: ["ink", "madder"],
    draw: (p) => {
      let zig = "";
      for (let y = 34; y < 168; y += 12) zig += `M40 ${y} l8 6 -8 6 M160 ${y} l-8 6 8 6 `;
      const diamond = (cy, s) =>
        `<path d="M100 ${cy - s} L${100 + s * 0.8} ${cy} L100 ${cy + s} L${100 - s * 0.8} ${cy}Z" fill="${p.saffron}"/>
<path d="M100 ${cy - s * 0.62} L${100 + s * 0.5} ${cy} L100 ${cy + s * 0.62} L${100 - s * 0.5} ${cy}Z" fill="${p.ink}"/>
<path d="M100 ${cy - s * 0.3} L${100 + s * 0.24} ${cy} L100 ${cy + s * 0.3} L${100 - s * 0.24} ${cy}Z" fill="${p.rose}"/>`;
      let fringe = "";
      for (let x = 40; x <= 160; x += 6) fringe += `M${x} 22 l0 -12 M${x} 178 l0 12 `;
      return `<g transform="rotate(-4 100 100)">
<path d="${fringe}" stroke="${p.linen}" stroke-width="1.6" stroke-linecap="round"/>
<rect x="34" y="22" width="132" height="156" rx="3" fill="${p.madder}"/>
<rect x="44" y="32" width="112" height="136" fill="none" stroke="${p.saffron}" stroke-width="2"/>
<path d="${zig}" stroke="${p.linen}" stroke-width="2" fill="none"/>
${diamond(60, 24)}${diamond(100, 30)}${diamond(140, 24)}
<path d="M58 60 l10 -10 10 10 -10 10Z M122 60 l10 -10 10 10 -10 10Z M58 140 l10 -10 10 10 -10 10Z M122 140 l10 -10 10 10 -10 10Z" fill="${p.turq}"/>
<path d="M58 100 h18 M124 100 h18" stroke="${p.linen}" stroke-width="3" stroke-dasharray="3 3"/></g>`;
    },
  },

  arco: {
    bg: ["plum", "ink"],
    draw: (p, id) => `<defs><clipPath id="${id}-arch"><path d="M40 200 L40 92 A60 60 0 0 1 160 92 L160 200Z"/></clipPath>
<linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.ink}"/><stop offset=".55" stop-color="${p.madder}"/><stop offset="1" stop-color="${p.saffron}"/></linearGradient></defs>
<g clip-path="url(#${id}-arch)"><rect x="40" y="30" width="120" height="170" fill="url(#${id}-sky)"/>
<circle class="m-rise" cx="100" cy="146" r="26" fill="${p.saffron}" style="transform-origin:100px 146px"/>
<path d="M40 160 Q80 132 120 152 T160 148 L160 200 L40 200Z" fill="${p.plum}"/>
<path d="M40 178 Q90 158 160 176 L160 200 L40 200Z" fill="${p.ink}"/>
<g fill="${p.linen}"><circle cx="70" cy="62" r="1.4"/><circle cx="128" cy="74" r="1.2"/><circle cx="104" cy="48" r="1"/></g></g>
<path d="M40 200 L40 92 A60 60 0 0 1 160 92 L160 200" fill="none" stroke="${p.linen}" stroke-width="4"/>
<path d="M30 200 L30 92 A70 70 0 0 1 170 92 L170 200" fill="none" stroke="${p.saffron}" stroke-width="1.4" stroke-dasharray="2 5"/>`,
  },

  sombrero: {
    bg: ["turq", "ink"],
    draw: (p) => `<ellipse cx="100" cy="132" rx="88" ry="24" fill="${p.plum}"/>
<ellipse cx="100" cy="128" rx="78" ry="17" fill="${p.ink}" opacity=".35"/>
<path d="M56 128 C54 88 64 58 100 58 C136 58 146 88 144 128Z" fill="${p.plum}"/>
<path d="M80 62 C90 76 110 76 120 62" stroke="${p.ink}" stroke-width="2.4" fill="none" opacity=".5"/>
<path d="M56 108 C80 114 120 114 144 108 L144 124 C120 130 80 130 56 124Z" fill="${p.saffron}"/>
<path d="M60 116 C84 121 116 121 140 116" stroke="${p.madder}" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
<g class="m-sway-sm" style="transform-origin:132px 116px">${feather(132, 116, 70, -150, { a: p.rose, b: p.linen, line: p.ink, cut: p.plum })}</g>
<circle cx="132" cy="116" r="4" fill="${p.turq}" stroke="${p.linen}"/>`,
  },

  joyas: {
    bg: ["plum", "turq"],
    draw: (p) => {
      const strand = (sag, n, color, size) => {
        let beads = "";
        for (let i = 1; i < n; i++) {
          const t = i / n;
          const x = r1((1 - t) * (1 - t) * 26 + 2 * (1 - t) * t * 100 + t * t * 174);
          const y = r1((1 - t) * (1 - t) * 14 + 2 * (1 - t) * t * sag + t * t * 14);
          beads += `<circle cx="${x}" cy="${y}" r="${size}" fill="${i % 3 === 0 ? p.saffron : color}"/>`;
        }
        return `<path d="M26 14 Q100 ${sag} 174 14" stroke="${p.linen}" stroke-width="1" fill="none" opacity=".7"/>${beads}`;
      };
      return `<g class="m-sway-sm" style="transform-origin:100px 0">
${strand(96, 22, p.linen, 2.4)}
${strand(150, 26, p.turq, 3.2)}
${strand(206, 30, p.rose, 2.6)}
<path d="M100 114 L100 124" stroke="${p.linen}" stroke-width="1.4"/>
<ellipse cx="100" cy="146" rx="20" ry="24" fill="#D8D2CF" stroke="${p.linen}" stroke-width="2"/>
<ellipse cx="100" cy="146" rx="13" ry="17" fill="${p.turq}"/>
<path d="M92 138 Q100 132 108 140" stroke="${p.linen}" stroke-width="2" fill="none" opacity=".6"/>
<g fill="#D8D2CF">${[0, 60, 120, 180, 240, 300].map((a) => { const [x, y] = polar(100, 146, 25, a); return `<circle cx="${x}" cy="${y}" r="2.2"/>`; }).join("")}</g>
</g>`;
    },
  },

  vestido: {
    bg: ["sage", "plum"],
    draw: (p) => {
      const scallops = (y, x1, x2, n) => {
        const w = (x2 - x1) / n;
        let d = `M${x1} ${y}`;
        for (let i = 0; i < n; i++) d += ` q${r1(w / 2)} 7 ${r1(w)} 0`;
        return d;
      };
      return `<path d="M100 6 C110 6 112 18 100 22 L100 30" stroke="${p.saffron}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M58 40 L100 30 L142 40" stroke="${p.saffron}" stroke-width="4" fill="none" stroke-linecap="round"/>
<g class="m-sway-sm" style="transform-origin:100px 32px">
<ellipse cx="66" cy="54" rx="16" ry="12" fill="${p.rose}"/><ellipse cx="134" cy="54" rx="16" ry="12" fill="${p.rose}"/>
<path d="M72 44 Q100 58 128 44 L124 92 L76 92Z" fill="${p.rose}"/>
<path d="M78 48 Q100 64 122 48" stroke="${p.saffron}" stroke-width="2" stroke-dasharray="0.1 5" stroke-linecap="round" fill="none"/>
<path d="M76 92 L124 92 L134 128 L66 128Z" fill="${p.linen}"/>
<path d="${scallops(128, 66, 134, 7)}" fill="${p.linen}"/>
<path d="M66 128 L134 128 L146 162 L54 162Z" fill="${p.rose}"/>
<path d="${scallops(162, 54, 146, 9)}" fill="${p.rose}"/>
<path d="M54 162 L146 162 L158 196 L42 196Z" fill="${p.linen}"/>
<path d="${scallops(196, 42, 158, 11)}" fill="${p.linen}"/>
<path d="M76 92 L124 92" stroke="${p.madder}" stroke-width="3"/>
<g fill="${p.madder}">${[84, 100, 116].map((x) => `<circle cx="${x}" cy="110" r="2"/>`).join("")}${[70, 86, 100, 114, 130].map((x) => `<circle cx="${x}" cy="146" r="2"/>`).join("")}${[60, 80, 100, 120, 140].map((x) => `<circle cx="${x}" cy="180" r="2.2"/>`).join("")}</g>
</g>`;
    },
  },

  // Farol marroquí colgante: cúpula calada, cuerpo con ventanas en arco y halo.
  farol: {
    bg: ["ink", "madder"],
    draw: (p, id) => `
<defs><radialGradient id="${id}-halo"><stop offset="0" stop-color="${p.saffron}" stop-opacity=".75"/><stop offset="1" stop-color="${p.saffron}" stop-opacity="0"/></radialGradient></defs>
<circle class="m-twinkle" cx="100" cy="122" r="70" fill="url(#${id}-halo)" style="transform-origin:100px 122px"/>
<g class="m-sway-sm" style="transform-origin:100px 0px">
<path d="M100 0 L100 40" stroke="${p.linen}" stroke-width="1.6"/>
<circle cx="100" cy="42" r="4" fill="none" stroke="${p.saffron}" stroke-width="2"/>
<path d="M100 46 C86 56 78 64 74 76 L126 76 C122 64 114 56 100 46Z" fill="${p.saffron}"/>
<g fill="${p.ink}">${[84, 92, 100, 108, 116].map((x) => `<circle cx="${x}" cy="68" r="1.8"/>`).join("")}<circle cx="96" cy="58" r="1.5"/><circle cx="104" cy="58" r="1.5"/></g>
<rect x="70" y="76" width="60" height="6" rx="2" fill="${p.madder}"/>
<path d="M72 82 L128 82 L122 150 L78 150Z" fill="${p.saffron}"/>
<g fill="${p.linen}" opacity=".92">${[84, 100, 116].map((x) => `<path d="M${x - 6} 142 L${x - 6} 102 A6 6 0 0 1 ${x + 6} 102 L${x + 6} 142Z"/>`).join("")}</g>
<g fill="${p.madder}">${[84, 100, 116].map((x) => `<path d="M${x} 96 l3 4 l-3 4 l-3 -4z"/>`).join("")}</g>
<path d="M76 150 L124 150 L118 160 L82 160Z" fill="${p.madder}"/>
<path d="M92 160 L108 160 L100 176Z" fill="${p.saffron}"/>
<circle cx="100" cy="180" r="3" fill="${p.turq}"/>
<path d="M100 183 L100 196" stroke="${p.saffron}" stroke-width="2" stroke-linecap="round"/>
</g>`,
  },

  // Concha de vieira con perlas y olas: el boho mediterráneo.
  concha: {
    bg: ["turq", "ink"],
    draw: (p) => {
      const ribs = Array.from({ length: 9 }, (_, i) => {
        const a = -160 + i * 17.5;
        const [x, y] = polar(100, 138, 70, a);
        return `<path d="M100 138 L${x} ${y}" stroke="${p.madder}" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;
      }).join("");
      const edge = Array.from({ length: 9 }, (_, i) => {
        const [x1, y1] = polar(100, 138, 70, -168 + i * 17.5);
        const [x2, y2] = polar(100, 138, 70, -168 + (i + 1) * 17.5);
        const [mx, my] = polar(100, 138, 80, -168 + (i + 0.5) * 17.5);
        return `Q${mx} ${my} ${x2} ${y2}`;
      }).join(" ");
      const [sx, sy] = polar(100, 138, 70, -168);
      return `<g class="m-float">
<path d="M${sx} ${sy} ${edge} L100 138Z" fill="${p.rose}"/>
${ribs}
<path d="M86 138 L114 138 L120 156 L80 156Z" fill="${p.linen}"/>
<path d="M80 156 L120 156" stroke="${p.madder}" stroke-width="2"/>
</g>
<g class="m-twinkle" fill="${p.linen}" style="transform-origin:100px 60px"><circle cx="58" cy="52" r="3"/><circle cx="142" cy="46" r="2.2"/><circle cx="100" cy="34" r="2.6"/></g>
<g fill="none" stroke="${p.linen}" stroke-width="2.4" stroke-linecap="round" opacity=".75">
<path d="M22 176 q12 -10 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0"/>
<path d="M34 190 q12 -10 24 0 t24 0 t24 0 t24 0 t24 0 t24 0" opacity=".6"/></g>`;
    },
  },

  // Abanico de muestras de color (colorimetría) que se despliega.
  abanico: {
    bg: ["plum", "ink"],
    draw: (p) => {
      const cols = ["#C4603F", "#D49A3A", "#D9B23E", "#8E9A3A", "#7FA07A", "#2E8C8A", "#2F4A7A", "#8C7BB5", "#B5838D", "#E07A68"];
      const blades = cols.map((c, i) => {
        const a = -62 + i * (124 / (cols.length - 1));
        return `<g class="m-fan" style="--a:${r1(a)}deg;animation-delay:${r1(i * 0.07)}s"><rect x="-11" y="-112" width="22" height="96" rx="11" fill="${c}"/><circle cx="0" cy="-98" r="3.2" fill="${p.linen}" opacity=".7"/></g>`;
      }).join("");
      return `<g transform="translate(100 160)">${blades}<circle r="12" fill="${p.saffron}"/><circle r="4" fill="${p.ink}"/></g>
<g class="m-twinkle" fill="${p.linen}" style="transform-origin:100px 30px"><circle cx="30" cy="40" r="2.4"/><circle cx="172" cy="34" r="2"/><circle cx="160" cy="180" r="1.8"/></g>`;
    },
  },

  // Rostro boho de perfil frontal: pelo ondulado, pendientes de pluma que oscilan.
  rostro: {
    bg: ["madder", "plum"],
    draw: (p) => `
<path d="M48 190 C40 120 52 40 100 36 C148 40 160 120 152 190 C140 150 140 120 136 96 C120 104 80 104 64 96 C60 120 60 150 48 190Z" fill="${p.ink}"/>
<path d="M100 54 C126 54 136 78 136 104 C136 140 118 162 100 162 C82 162 64 140 64 104 C64 78 74 54 100 54Z" fill="${p.skin || "#E6B89C"}"/>
<path d="M64 92 C70 62 92 52 112 56 C96 64 84 76 64 92Z" fill="${p.ink}"/>
<path d="M66 80 C84 70 116 70 134 80" fill="none" stroke="${p.saffron}" stroke-width="5" stroke-linecap="round"/>
<g fill="${p.turq}">${[78, 92, 108, 122].map((x) => `<circle cx="${x}" cy="${x === 78 || x === 122 ? 79 : 75}" r="2.6"/>`).join("")}</g>
<path d="M80 106 q8 -5 16 0 M104 106 q8 -5 16 0" stroke="${p.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
<ellipse cx="80" cy="124" rx="9" ry="5" fill="${p.madder}" opacity=".35"/><ellipse cx="120" cy="124" rx="9" ry="5" fill="${p.madder}" opacity=".35"/>
<path d="M90 138 q10 7 20 0" stroke="${p.madder}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
${[62, 138].map((x) => `<g class="m-sway-sm" style="transform-origin:${x}px 112px"><path d="M${x} 112 v10" stroke="${p.saffron}" stroke-width="2"/><circle cx="${x}" cy="124" r="3" fill="${p.turq}"/>${feather(x, 128, 44, 0, { a: p.saffron, b: p.linen, line: p.ink })}</g>`).join("")}`,
  },

  // Espejo sol de ratán: rayos tejidos alrededor de un espejo que destella.
  espejo: {
    bg: ["sage", "plum"],
    draw: (p, id) => {
      const rays = Array.from({ length: 24 }, (_, i) => {
        const a = i * 15;
        const [x1, y1] = polar(100, 100, 46, a);
        const [x2, y2] = polar(100, 100, i % 2 ? 78 : 90, a);
        return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${p.saffron}" stroke-width="${i % 2 ? 5 : 7}" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="${i % 2 ? 2.5 : 3.6}" fill="${p.saffron}"/>`;
      }).join("");
      return `<defs><linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.linen}"/><stop offset=".5" stop-color="#cfd8d6"/><stop offset="1" stop-color="${p.linen}"/></linearGradient><clipPath id="${id}-clip"><circle cx="100" cy="100" r="38"/></clipPath></defs>
<g class="m-spin-slow" style="transform-origin:100px 100px">${rays}</g>
<circle cx="100" cy="100" r="46" fill="${p.saffron}"/><circle cx="100" cy="100" r="42" fill="none" stroke="${p.madder}" stroke-width="2" stroke-dasharray="3 3"/>
<circle cx="100" cy="100" r="38" fill="url(#${id}-glass)"/>
<g clip-path="url(#${id}-clip)"><g transform="rotate(30 100 100)"><rect class="m-glint" x="40" y="40" width="18" height="120" fill="#fff" opacity=".55"/></g></g>`;
    },
  },

  flor: {
    bg: ["turq", "plum"],
    draw: (p) => {
      const ring = (n, rx, ry, dist, color, off = 0) =>
        Array.from({ length: n }, (_, i) => `<ellipse cx="100" cy="${100 - dist}" rx="${rx}" ry="${ry}" fill="${color}" transform="rotate(${r1(off + (360 / n) * i)} 100 100)"/>`).join("");
      return `<g class="m-spin-slow" style="transform-origin:100px 100px">
<circle cx="100" cy="100" r="86" fill="none" stroke="${p.linen}" stroke-width="1.4" stroke-dasharray="0.1 7" stroke-linecap="round"/>
${ring(12, 13, 30, 50, p.rose)}
${ring(12, 6, 14, 52, p.madder, 0)}
${ring(8, 10, 20, 30, p.saffron, 22.5)}
<circle cx="100" cy="100" r="18" fill="${p.plum}"/>
${ring(10, 1.8, 1.8, 11, p.saffron)}
<circle cx="100" cy="100" r="5" fill="${p.linen}"/></g>`;
    },
  },

  // Maniquí de taller: tela terciada con flecos, cinta métrica, alfileres e hilo que se dibuja.
  maniqui: {
    bg: ["turq", "ink"],
    draw: (p) => {
      const right = [[8, 40], [30, 45], [40, 56], [37, 76], [25, 100], [31, 120], [37, 136], [29, 150]];
      const pts = [[0, 38], ...right, [0, 152], ...right.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [100 + x, y]);
      const n = pts.length;
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        d += ` C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]} ${p2[1]}`;
      }
      return `<path d="M100 152 V184 M74 196 L100 180 L126 196" stroke="#A0703F" stroke-width="5" stroke-linecap="round" fill="none"/>
<rect x="91" y="28" width="18" height="12" rx="5" fill="#A0703F"/>
<path d="${d}Z" fill="${p.linen}" stroke="${p.plum}" stroke-width="2"/>
<path d="M100 40 V150" stroke="${p.plum}" stroke-opacity=".3" stroke-dasharray="3 4"/>
<path d="M58 50 C82 62 112 108 142 126 L134 148 C104 128 72 92 56 64Z" fill="${p.madder}"/>
<path d="M62 58 C86 72 112 108 138 132" fill="none" stroke="${p.saffron}" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>
<g class="m-sway-sm" style="transform-origin:138px 138px">${[0, 1, 2, 3, 4].map((i) => `<path d="M${134 + i * 2} ${148 - i * 5} l${4 + i} 14" stroke="${p.madder}" stroke-width="2.4" stroke-linecap="round"/>`).join("")}</g>
<g class="m-sway-sm" style="transform-origin:100px 42px;animation-delay:-1.5s"><path d="M84 42 C78 64 76 92 72 122 M116 42 C124 62 128 82 132 100" fill="none" stroke="${p.saffron}" stroke-width="8" stroke-linecap="round"/><path d="M84 42 C78 64 76 92 72 122 M116 42 C124 62 128 82 132 100" fill="none" stroke="${p.ink}" stroke-width="3" stroke-dasharray="1 5" opacity=".55"/></g>
<g><path d="M70 82 l-8 -8 M84 96 l-8 -8 M68 100 l-9 -5" stroke="#cfd3d8" stroke-width="1.6"/><circle cx="62" cy="74" r="3.6" fill="${p.turq}"/><circle cx="76" cy="88" r="3.6" fill="${p.rose}"/><circle cx="59" cy="95" r="3.6" fill="${p.saffron}"/></g>
<g transform="rotate(-20 40 172)"><circle cx="30" cy="178" r="6" fill="none" stroke="${p.linen}" stroke-width="3"/><circle cx="44" cy="180" r="6" fill="none" stroke="${p.linen}" stroke-width="3"/><path d="M34 172 L54 148 M40 174 L48 146" stroke="#cfd3d8" stroke-width="3" stroke-linecap="round"/></g>
<rect x="152" y="168" width="18" height="22" rx="3" fill="${p.rose}"/><rect x="149" y="164" width="24" height="5" rx="2" fill="#A0703F"/><rect x="149" y="189" width="24" height="5" rx="2" fill="#A0703F"/>
<path class="m-draw" pathLength="1" d="M161 168 C170 140 150 128 160 104 C166 92 176 92 178 80" fill="none" stroke="${p.rose}" stroke-width="1.6"/>
<path d="M176 70 L181 92" stroke="#cfd3d8" stroke-width="2" stroke-linecap="round"/>
<g class="m-twinkle" fill="${p.linen}" style="transform-origin:100px 30px"><circle cx="34" cy="36" r="2.2"/><circle cx="168" cy="30" r="1.8"/><circle cx="20" cy="120" r="1.6"/></g>`;
    },
  },

  // Retales: muestras de tela en abanico (crochet, rayas, cachemir, denim) y una borla.
  retales: {
    bg: ["madder", "plum"],
    draw: (p, id) => {
      const pats = `<defs>
<pattern id="${id}-cr" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${p.linen}"/><circle cx="8" cy="8" r="5" fill="none" stroke="${p.madder}" stroke-width="1.8"/><circle cx="8" cy="8" r="1.8" fill="${p.saffron}"/></pattern>
<pattern id="${id}-st" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${p.saffron}"/><path d="M0 3 h14 M0 10 h14" stroke="${p.plum}" stroke-width="2.4"/></pattern>
<pattern id="${id}-pa" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${p.turq}"/><path d="M12 4 q8 4 3 11 q-3 4 -7 1 q-3 -3 2 -6" fill="none" stroke="${p.linen}" stroke-width="1.6"/><circle cx="4" cy="20" r="1.8" fill="${p.saffron}"/></pattern>
<pattern id="${id}-de" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#3D5A80"/><path d="M0 7 L7 0" stroke="#fff" stroke-opacity=".2"/></pattern></defs>`;
      const zig = (w, h) => {
        let d = `M0 0 H${w} V${h}`;
        for (let x = w; x > 0; x -= 8) d += ` L${x - 4} ${h + 5} L${x - 8} ${h}`;
        return d + " Z";
      };
      const sw = [["de", -24], ["pa", -10], ["st", 4], ["cr", 18]].map(([k, a], i) => `<g class="m-fan" style="--a:${a}deg;animation-delay:${r1(i * 0.12)}s"><g transform="translate(-34 -112)"><path d="${zig(68, 92)}" fill="url(#${id}-${k})" stroke="#0003"/><rect x="6" y="6" width="56" height="80" rx="4" fill="none" stroke="${p.linen}" stroke-opacity=".6" stroke-dasharray="3 3"/></g></g>`).join("");
      return `${pats}<g transform="translate(96 176)">${sw}</g>
<g class="m-sway-sm" style="transform-origin:160px 18px"><path d="M160 18 V58" stroke="${p.saffron}" stroke-width="2"/><circle cx="160" cy="62" r="6" fill="${p.saffron}"/><path d="M152 66 h16 l4 34 h-24z" fill="${p.saffron}"/><path d="M152 72 h16" stroke="${p.madder}" stroke-width="3"/><path d="M151 100 v6 M156 100 v8 M161 100 v8 M166 100 v8 M170 100 v6" stroke="${p.saffron}" stroke-width="1.6"/></g>
<g class="m-twinkle" fill="${p.linen}" style="transform-origin:100px 30px"><circle cx="28" cy="30" r="2.2"/><circle cx="100" cy="22" r="1.8"/><circle cx="182" cy="140" r="1.6"/></g>`;
    },
  },

  // Polvera abierta con espejo que destella, colorete, sombras, brocha y barra de labios.
  polvera: {
    bg: ["rose", "plum"],
    draw: (p, id) => `<defs><clipPath id="${id}-m"><ellipse cx="88" cy="62" rx="44" ry="30"/></clipPath><linearGradient id="${id}-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.linen}"/><stop offset=".5" stop-color="#d8dfe0"/><stop offset="1" stop-color="${p.linen}"/></linearGradient></defs>
<ellipse cx="88" cy="62" rx="52" ry="36" fill="#B08A5A"/><ellipse cx="88" cy="62" rx="44" ry="30" fill="url(#${id}-g)"/>
<g clip-path="url(#${id}-m)"><g transform="rotate(30 88 62)"><rect class="m-glint" x="40" y="10" width="14" height="110" fill="#fff" opacity=".6"/></g></g>
<circle cx="88" cy="132" r="54" fill="#B08A5A"/><circle cx="88" cy="132" r="47" fill="${p.ink}"/>
<circle cx="70" cy="134" r="22" fill="#E98A78"/><ellipse cx="62" cy="125" rx="7" ry="3" fill="#fff" opacity=".35"/>
<circle cx="106" cy="114" r="12" fill="#C4603F"/><circle cx="110" cy="146" r="12" fill="#8B5A2B"/><circle cx="88" cy="162" r="8" fill="${p.saffron}"/>
<g class="m-sway-sm" style="transform-origin:150px 190px"><rect x="144" y="120" width="16" height="64" rx="4" fill="#D9B23E"/><rect x="146" y="108" width="12" height="14" fill="#C99A2E"/><path d="M146 108 V88 L158 78 V108Z" fill="${p.madder}"/></g>
<g transform="rotate(38 40 60)"><rect x="34" y="40" width="8" height="70" rx="4" fill="#8B5A2B"/><rect x="32" y="34" width="12" height="10" fill="#cfd3d8"/><path d="M32 34 C26 14 50 14 44 34Z" fill="${p.rose}"/></g>
<g class="m-twinkle" fill="${p.linen}" style="transform-origin:100px 30px"><circle cx="170" cy="30" r="2.4"/><circle cx="160" cy="58" r="1.6"/><circle cx="24" cy="170" r="1.8"/></g>`,
  },
};

export const MOTIF_NAMES = Object.keys(motifs);

/**
 * Devuelve un <svg> completo. `id` debe ser único en la página porque
 * algunas ilustraciones definen máscaras, recortes o degradados.
 */
export function motifSvg(name, { palette, id = name, cls = "", title = "", background = false } = {}) {
  const m = motifs[name] || motifs.atrapasuenos;
  const [c1, c2] = m.bg.map((k) => palette[k]);
  const bg = background
    ? `<defs><linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${id}-bg)"/>`
    : "";
  const a11y = title ? `role="img" aria-label="${title.replace(/"/g, "&quot;")}"` : `aria-hidden="true" focusable="false"`;
  return `<svg class="motif ${cls}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" ${a11y}>${bg}${m.draw(palette, id)}</svg>`;
}

export function motifBackground(name, palette) {
  const m = motifs[name] || motifs.atrapasuenos;
  return m.bg.map((k) => palette[k]);
}
