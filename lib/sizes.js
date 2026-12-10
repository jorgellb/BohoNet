// Tablas del conversor de tallas. Son orientativas: cada marca tiene su patrón.
// Las de calzado y anillos se calculan con las definiciones de cada sistema para que
// todas las columnas sean coherentes entre sí; las de ropa siguen las equivalencias
// habituales del comercio europeo.

const r1 = (n) => Math.round(n * 10) / 10;
const half = (n) => Math.round(n * 2) / 2;

// Ropa de mujer. ES y FR comparten numeración; IT = ES + 4, DE = ES − 2,
// UK = ES − 28, US = ES − 32, BR = ES + 2. Medidas del cuerpo en cm.
const WOMEN_ROWS = [
  ["XS", 34, 80, 62, 88],
  ["S", 36, 84, 66, 92],
  ["M", 38, 88, 70, 96],
  ["L", 40, 92, 74, 100],
  ["XL", 42, 96, 78, 104],
  ["XXL", 44, 100, 82, 108],
  ["3XL", 46, 104, 86, 112],
  ["4XL", 48, 110, 92, 118],
  ["5XL", 50, 116, 98, 124],
  ["6XL", 52, 122, 104, 130],
];
export const WOMEN = {
  systems: ["letter", "ES", "FR", "IT", "DE", "UK", "US", "BR"],
  measures: ["bust", "waist", "hips"],
  rows: WOMEN_ROWS.map(([letter, es, bust, waist, hips]) => ({
    letter, ES: es, FR: es, IT: es + 4, DE: es - 2, UK: es - 28, US: es - 32, BR: es + 2, bust, waist, hips,
  })),
};

// Ropa de hombre. EU/IT = media del contorno de pecho; UK/US de chaqueta en pulgadas;
// cintura del vaquero (W) en pulgadas; BR = W + 10.
const MEN_ROWS = [
  ["XS", 44, 34, 88, 28],
  ["S", 46, 36, 92, 30],
  ["M", 48, 38, 96, 32],
  ["L", 50, 40, 100, 34],
  ["XL", 52, 42, 104, 36],
  ["XXL", 54, 44, 108, 38],
  ["3XL", 56, 46, 112, 40],
];
export const MEN = {
  systems: ["letter", "EU", "UK", "W", "BR"],
  measures: ["chest", "waist"],
  rows: MEN_ROWS.map(([letter, eu, uk, chest, w]) => ({
    letter, EU: eu, UK: uk, W: `W${w}`, BR: w + 10, chest, waist: Math.round(w * 2.54),
  })),
};

// Calzado. Punto de París: EU = 1,5 × horma (cm). Inglés: UK = 3 × horma (pulgadas) − 25.
// La horma mide unos 1,3 cm más que el pie. US mujer = UK + 2, US hombre = UK + 1, BR = EU − 2.
export const SHOES = {
  systems: ["EU", "UK", "USW", "USM", "BR"],
  measures: ["foot"],
  rows: Array.from({ length: 12 }, (_, i) => {
    const eu = 35 + i;
    const last = eu / 1.5;
    const uk = half((3 * last) / 2.54 - 25);
    return { EU: eu, UK: uk, USW: uk + 2, USM: uk + 1, BR: eu - 2, foot: r1(last - 1.3) };
  }),
};

// Anillos. US: diámetro interior = 11,63 + 0,8128 × talla (mm). FR y DE usan el contorno en mm;
// ES, IT y BR, el contorno − 40. UK: letras cada 1,25 mm de contorno desde A = 37,8 mm.
const ukLetter = (c) => {
  const n = half((c - 37.8) / 1.25);
  return String.fromCharCode(65 + Math.floor(n)) + (n % 1 ? "½" : "");
};
export const RINGS = {
  systems: ["US", "UK", "FR", "ES"],
  measures: ["diameter", "circumference"],
  rows: Array.from({ length: 15 }, (_, i) => {
    const us = 4 + i / 2;
    const d = 11.63 + 0.8128 * us;
    const c = Math.PI * d;
    return { US: us, UK: ukLetter(c), FR: Math.round(c), ES: Math.round(c - 40), diameter: r1(d), circumference: r1(c) };
  }),
};

export const SIZE_TABLES = { women: WOMEN, men: MEN, shoes: SHOES, rings: RINGS };
