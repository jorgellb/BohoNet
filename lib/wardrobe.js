// Prendas del armario cápsula interactivo. Los nombres están en src/_data/i18n/<lang>.json
// (tools.capsule.items) con la misma clave. Temporadas: w = primavera-verano, c = otoño-invierno.
// Iconos en una caja de 48×48: `base` se rellena con el color del grupo; `line` es solo trazo.

const dots = (pts, r = 1.3) => pts.map(([x, y]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join("");
const fringe = (x0, x1, step, y, len) => {
  let d = "";
  for (let x = x0; x <= x1 + 0.01; x += step) d += `M${x} ${y}v${len}`;
  return d;
};

export const GROUPS = ["tops", "bottoms", "dresses", "layers", "shoes"];

export const ITEMS = [
  { id: "blusa", group: "tops", seasons: ["w", "c"],
    base: "M17 9Q24 13 31 9L39 13Q44 17 44 24L38 26L35 20V39Q24 42 13 39V20L10 26L4 24Q4 17 9 13Z",
    line: "M17 9Q24 15 31 9M19 11.5v2M22 12.7v2M26 12.7v2M29 11.5v2M13 33Q24 36 35 33" },
  { id: "crochet", group: "tops", seasons: ["w"],
    base: "M16 6H18V11Q24 15 30 11V6H32V12Q35 17 35 22V40H13V22Q13 17 16 12Z",
    line: "M13 40q2.75 3 5.5 0q2.75 3 5.5 0q2.75 3 5.5 0q2.75 3 5.5 0" + dots([[19, 24], [24, 24], [29, 24], [21.5, 29], [26.5, 29], [19, 34], [24, 34], [29, 34]]) },
  { id: "camiseta", group: "tops", seasons: ["w", "c"],
    base: "M16 7Q24 12 32 7L42 12L39 20L34 18V41H14V18L9 20L6 12Z",
    line: "M18 8.2Q24 13.5 30 8.2" },
  { id: "camisa", group: "tops", seasons: ["w"],
    base: "M18 6L24 11L30 6L38 9Q42 12 43 24L38 25L36 16V42H12V16L10 25L5 24Q6 12 10 9Z",
    line: "M18 6L21 13L24 11L27 13L30 6M24 11V42M5.5 20.5L10.6 21.5M42.5 20.5L37.4 21.5" + dots([[24, 18], [24, 25], [24, 32]], 0.9) },
  { id: "jersey", group: "tops", seasons: ["c"],
    base: "M16 7Q24 11 32 7L41 11Q44 20 44 38H38L36 17V41H12V17L10 38H4Q4 20 7 11Z",
    line: "M12 37H36M4 35H10M38 35H44M22 15q2 3 0 6q-2 3 0 6q2 3 0 6M26 15q-2 3 0 6q2 3 0 6q-2 3 0 6" },

  { id: "faldamaxi", group: "bottoms", seasons: ["w", "c"],
    base: "M16 6H32L36 22L42 43Q24 46 6 43L12 22Z",
    line: "M16 10H32M12 22Q24 25 36 22M9 33Q24 36 39 33" },
  { id: "faldamidi", group: "bottoms", seasons: ["w", "c"],
    base: "M15 8H33L39 34Q24 38 9 34Z",
    line: "M15 12H33M20 12L16.5 35M28 12L31.5 35M24 12V36.5" },
  { id: "vaqueros", group: "bottoms", seasons: ["w", "c"],
    base: "M14 5H34L35 18L33 34L38 44H27L25 30L24 20L23 30L21 44H10L15 34L13 18Z",
    line: "M14 9H34M24 9V20M17 9Q18 14 22 14M31 9Q30 14 26 14" },
  { id: "palazzo", group: "bottoms", seasons: ["w"],
    base: "M14 5H34L42 44H27L24 18L21 44H6Z",
    line: "M14 9H34M19 9L15 30M29 9L33 30" },
  { id: "shorts", group: "bottoms", seasons: ["w"],
    base: "M13 10H35L38 32L26 34L24 22L22 34L10 32Z",
    line: "M13 14H35M24 14V22M11 32.3l.6 3M14 32.8l.6 3M17 33.3l.6 3M20 33.7l.6 3M28 33.7l.6 3M31 33.3l.6 3M34 32.8l.6 3" },

  { id: "vestidomaxi", group: "dresses", seasons: ["w", "c"],
    base: "M18 4V12Q14 16 16 21L8 45Q24 47 40 45L32 21Q34 16 30 12V4H28V11Q24 13 20 11V4Z",
    line: "M16 21Q24 24 32 21M11 36Q24 39 37 36" },
  { id: "vestidomidi", group: "dresses", seasons: ["w"],
    base: "M17 6Q24 10 31 6L38 10L35 17L31 15L32 22L38 40Q24 43 10 40L16 22L17 15L13 17L10 10Z",
    line: "M16 22H32M19 7L24 13L29 7" + dots([[20, 30], [27, 28], [24, 35], [31, 34], [16, 36]], 1) },
  { id: "mono", group: "dresses", seasons: ["w", "c"],
    base: "M18 4V12Q14 16 15 22L14 44H23L24 28L25 44H34L33 22Q34 16 30 12V4H28V11Q24 13 20 11V4Z",
    line: "M15 22Q24 25 33 22M24 28V24" },

  { id: "kimono", group: "layers", seasons: ["w"],
    base: "M16 5L24 20L32 5L42 9L46 26H36L35 18V40H13V18L12 26H2L6 9Z",
    line: "M24 20V40" + fringe(13, 35, 3.15, 40, 4) + fringe(2, 12, 3.3, 26, 3) + fringe(36, 46, 3.3, 26, 3) },
  { id: "chaleco", group: "layers", seasons: ["w", "c"],
    base: "M16 5L22 22V34H12V15Q16 12 16 5ZM32 5L26 22V34H36V15Q32 12 32 5Z",
    line: fringe(12, 21, 3, 34, 8) + fringe(27, 36, 3, 34, 8) + "M14 26H20M28 26H34" },
  { id: "chaqueta", group: "layers", seasons: ["w", "c"],
    base: "M17 5L24 10L31 5L40 9Q44 14 44 34H38L37 18L36 36H12L11 18L10 34H4Q4 14 8 9Z",
    line: "M17 5L19 12L24 10L29 12L31 5M24 10V36M14 17H21V22H14ZM27 17H34V22H27ZM12 32H36" },
  { id: "cardigan", group: "layers", seasons: ["c"],
    base: "M17 5L21 24V44H11V16L8 38H3Q3 12 9 8ZM31 5L27 24V44H37V16L40 38H45Q45 12 39 8Z",
    line: "M13 32H19V37H13ZM29 32H35V37H29ZM3 35H8M40 35H45M11 41H21M27 41H37" },

  { id: "sandalias", group: "shoes", seasons: ["w"],
    base: "M5 37H43Q44 33 40 33H8Q5 33 5 37Z",
    line: "M10 33Q15 22 24 28M18 33Q24 24 34 33M30 33Q34 27 39 33M10 26Q12 21 17 23" },
  { id: "alpargatas", group: "shoes", seasons: ["w"],
    base: "M8 30Q10 20 22 21L36 24Q42 26 43 30ZM6 30H44V36H6Z",
    line: "M9 30l3 6M14 30l3 6M19 30l3 6M24 30l3 6M29 30l3 6M34 30l3 6M39 30l3 6M18 24.5q4 2 8 .5" },
  { id: "botines", group: "shoes", seasons: ["w", "c"],
    base: "M14 8H26V28Q36 28 42 33V38H10V33Q14 31 14 26Z",
    line: "M10 38V43H17V38M22 10V27M10 38H42M14 13H26" },
  { id: "botas", group: "shoes", seasons: ["c"],
    base: "M14 4H27Q26 12 27 26Q37 28 43 34V38H11V30Q13 20 14 4Z",
    line: "M11 38L10 44H18V38M17 9Q20.5 15 24 9M16 17Q20.5 23 25 17M11 38H43" },
];

// Armario de partida: las piezas de la guía del armario cápsula boho.
export const STARTER = ["blusa", "camiseta", "vaqueros", "faldamaxi", "vestidomaxi", "kimono", "chaqueta", "botines", "sandalias"];

export const itemSvg = (it, cls = "w-ico") =>
  `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path class="w-base" d="${it.base}"/><path class="w-line" d="${it.line}"/></svg>`;
