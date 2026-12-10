// Datos del creador de moodboards: texturas de materiales (patrones SVG con sus colores
// naturales) e ilustraciones de la biblioteca de motivos dibujadas con colores «testigo»,
// que el navegador sustituye por los de la paleta elegida.
import { motifSvg } from "./motifs.js";

// Colores testigo: no aparecen en ningún motivo, así que se pueden reemplazar sin riesgo.
export const SENTINELS = {
  ink: "#00F001", plum: "#00F002", saffron: "#00F003", sage: "#00F004",
  rose: "#00F005", linen: "#00F006", turq: "#00F007", madder: "#00F008",
};

// Estancia → ilustración principal del arco.
export const ROOMS = { salon: "sillon", dormitorio: "luna", terraza: "sol", bano: "concha", boda: "arco", look: "vestido" };
export const ELEMENTS = ["planta", "alfombra", "atrapasuenos", "farol", "espejo", "sombrero", "joyas", "abanico", "pampa", "macrame", "concha", "flor", "sol", "pluma"];

// Texturas: [color de muestra, contenido del patrón, tamaño].
const P = (id, size, body) => `<pattern id="mt-${id}" patternUnits="userSpaceOnUse" width="${size[0]}" height="${size[1]}">${body}</pattern>`;
export const MATERIALS = {
  ratan: ["#D9B47A", P("ratan", [18, 18], `<rect width="18" height="18" fill="#D9B47A"/><path d="M0 9H18M9 0V18M0 0L18 18M18 0L0 18" stroke="#F0D7A4" stroke-width="2.2"/><circle cx="9" cy="9" r="2.6" fill="#D9B47A" stroke="#A97E45" stroke-width="1.2"/><path d="M0 0h3v3H0zM15 0h3v3h-3zM0 15h3v3H0zM15 15h3v3h-3z" fill="#7A5530"/>`)],
  lino: ["#E6DAC4", P("lino", [6, 6], `<rect width="6" height="6" fill="#E6DAC4"/><path d="M0 1.5H6M0 4.5H6" stroke="#D3C3A6" stroke-width=".9"/><path d="M1.5 0V6M4.5 0V6" stroke="#EFE6D5" stroke-width=".7"/>`)],
  yute: ["#C9A46A", P("yute", [20, 20], `<rect width="20" height="20" fill="#C9A46A"/><g fill="#B08A50" stroke="#94723F" stroke-width=".8"><rect x="1" y="1" width="8" height="3.4" rx="1.6"/><rect x="1" y="5.6" width="8" height="3.4" rx="1.6"/><rect x="11" y="1" width="3.4" height="8" rx="1.6"/><rect x="15.6" y="1" width="3.4" height="8" rx="1.6"/><rect x="1" y="11" width="3.4" height="8" rx="1.6"/><rect x="5.6" y="11" width="3.4" height="8" rx="1.6"/><rect x="11" y="11" width="8" height="3.4" rx="1.6"/><rect x="11" y="15.6" width="8" height="3.4" rx="1.6"/></g>`)],
  terracota: ["#C4603F", P("terracota", [26, 26], `<rect width="26" height="26" fill="#C4603F"/><g fill="#A84E32"><circle cx="4" cy="6" r="1.2"/><circle cx="17" cy="3" r=".9"/><circle cx="21" cy="15" r="1.4"/><circle cx="9" cy="19" r="1"/><circle cx="13" cy="11" r=".7"/></g><g fill="#DB8A66"><circle cx="11" cy="4" r=".8"/><circle cx="23" cy="23" r="1"/><circle cx="3" cy="14" r=".9"/><circle cx="16" cy="22" r=".7"/></g>`)],
  maderaclara: ["#D9B98C", P("maderaclara", [80, 24], `<rect width="80" height="24" fill="#D9B98C"/><path d="M0 5Q20 2 40 6T80 5M0 12Q22 9 44 13T80 12M0 19Q18 16 36 20T80 19" fill="none" stroke="#BF9A66" stroke-width="1.2"/><ellipse cx="58" cy="12.5" rx="5" ry="2.2" fill="none" stroke="#B08A55" stroke-width="1"/>`)],
  maderaoscura: ["#6E4A35", P("maderaoscura", [80, 24], `<rect width="80" height="24" fill="#6E4A35"/><path d="M0 5Q20 2 40 6T80 5M0 12Q22 9 44 13T80 12M0 19Q18 16 36 20T80 19" fill="none" stroke="#523426" stroke-width="1.3"/><ellipse cx="22" cy="12.5" rx="5" ry="2.2" fill="none" stroke="#4A2F22" stroke-width="1"/>`)],
  macrame: ["#EFE6D6", P("macrame", [24, 24], `<rect width="24" height="24" fill="#EFE6D6"/><path d="M0 0L24 24M24 0L0 24M12 -12L36 12M-12 12L12 36M12 36L36 12M-12 12L12 -12" stroke="#D2C3A8" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="12" r="3.2" fill="#E2D5BE" stroke="#C2B193" stroke-width="1"/><circle cx="0" cy="0" r="3.2" fill="#E2D5BE" stroke="#C2B193" stroke-width="1"/><circle cx="24" cy="24" r="3.2" fill="#E2D5BE" stroke="#C2B193" stroke-width="1"/><circle cx="24" cy="0" r="3.2" fill="#E2D5BE" stroke="#C2B193" stroke-width="1"/><circle cx="0" cy="24" r="3.2" fill="#E2D5BE" stroke="#C2B193" stroke-width="1"/>`)],
  ceramica: ["#E4DCCD", P("ceramica", [30, 30], `<rect width="30" height="30" fill="#E4DCCD"/><g fill="#8C7B6B"><circle cx="5" cy="7" r=".8"/><circle cx="19" cy="4" r=".6"/><circle cx="25" cy="18" r=".9"/><circle cx="11" cy="22" r=".7"/><circle cx="15" cy="13" r=".5"/><circle cx="27" cy="27" r=".6"/></g><path d="M0 26Q15 22 30 26" fill="none" stroke="#CFC3AE" stroke-width="1.4"/>`)],
  lana: ["#F1EBE0", P("lana", [14, 14], `<rect width="14" height="14" fill="#F1EBE0"/><g fill="none" stroke="#D9CDB9" stroke-width="1.3"><circle cx="4" cy="4" r="2.6"/><circle cx="11" cy="6" r="2.2"/><circle cx="6" cy="11" r="2.4"/><circle cx="13" cy="13" r="1.8"/></g>`)],
  laton: ["#C99A45", `<linearGradient id="mt-laton-g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="60"><stop offset="0" stop-color="#A97B2E"/><stop offset=".45" stop-color="#E8C97E"/><stop offset=".6" stop-color="#C99A45"/><stop offset="1" stop-color="#8E6424"/></linearGradient>${P("laton", [60, 60], `<rect width="60" height="60" fill="url(#mt-laton-g)"/><g fill="#fff" opacity=".14"><circle cx="12" cy="14" r="5"/><circle cx="40" cy="30" r="6"/><circle cx="20" cy="46" r="4"/></g><g fill="#000" opacity=".08"><circle cx="46" cy="10" r="4"/><circle cx="30" cy="52" r="5"/></g>`)}`],
};

const inner = (svg) => svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
// Ilustraciones con los colores testigo e id "__ID__" (cada copia en el tablero lleva el suyo).
export const moodboardMotifs = () => {
  const names = [...new Set([...Object.values(ROOMS), ...ELEMENTS])];
  return Object.fromEntries(names.map((n) => [n, inner(motifSvg(n, { palette: SENTINELS, id: "__ID__" }))]));
};
