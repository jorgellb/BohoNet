// Idiomas, rutas localizadas y utilidades de internacionalización.
// El español vive en la raíz (URLs originales); el resto bajo /<lang>/.

export const DEFAULT_LANG = "es";
export const X_DEFAULT_LANG = "en";
export const LANGS = ["es", "en", "fr", "de", "it", "pt"];
export const CATEGORIES = ["fashion", "home", "styles", "guide"];

// Segmentos de URL por idioma (ASCII, sin acentos).
export const SEGMENTS = {
  es: { sizes: "conversor-de-tallas", moodboard: "creador-de-moodboards", capsule: "armario-capsula-interactivo", cookies: "politica-de-cookies", bodyshape: "calculadora-silueta", contrast: "calculadora-contraste", profile: "mi-perfil-de-estilo", guide: "guia-de-estilo", colortest: "test-colorimetria", faceshape: "calculadora-forma-de-cara", colorwheel: "combinador-de-colores", fashion: "moda", home: "hogar", styles: "estilos", glossary: "glosario", topics: "temas", about: "sobre", search: "buscar", quiz: "test-estilo-boho", palette: "generador-paletas-boho" },
  en: { sizes: "size-converter", moodboard: "moodboard-maker", capsule: "capsule-wardrobe-planner", cookies: "cookie-policy", bodyshape: "body-shape-calculator", contrast: "contrast-calculator", profile: "my-style-profile", guide: "style-guide", colortest: "color-analysis-quiz", faceshape: "face-shape-calculator", colorwheel: "color-combination-wheel", fashion: "fashion", home: "home", styles: "styles", glossary: "glossary", topics: "topics", about: "about", search: "search", quiz: "boho-style-quiz", palette: "boho-color-palette-generator" },
  fr: { sizes: "convertisseur-de-tailles", moodboard: "createur-de-moodboard", capsule: "garde-robe-capsule-interactive", cookies: "politique-de-cookies", bodyshape: "calculateur-morphologie", contrast: "calculateur-contraste", profile: "mon-profil-de-style", guide: "guide-de-style", colortest: "test-colorimetrie", faceshape: "calculateur-forme-visage", colorwheel: "cercle-chromatique-tenues", fashion: "mode", home: "maison", styles: "styles", glossary: "glossaire", topics: "themes", about: "a-propos", search: "recherche", quiz: "quiz-style-boheme", palette: "generateur-palette-boheme" },
  de: { sizes: "groessenumrechner", moodboard: "moodboard-erstellen", capsule: "capsule-wardrobe-planer", cookies: "cookie-richtlinie", bodyshape: "figurtyp-rechner", contrast: "kontrast-rechner", profile: "mein-stilprofil", guide: "stilberatung", colortest: "farbtyp-test", faceshape: "gesichtsform-rechner", colorwheel: "farbkreis-outfits", fashion: "mode", home: "wohnen", styles: "stile", glossary: "glossar", topics: "themen", about: "ueber-uns", search: "suche", quiz: "boho-stil-test", palette: "boho-farbpaletten-generator" },
  it: { sizes: "convertitore-taglie", moodboard: "crea-moodboard", capsule: "armadio-capsula-interattivo", cookies: "informativa-cookie", bodyshape: "calcolatore-silhouette", contrast: "calcolatore-contrasto", profile: "il-mio-profilo-di-stile", guide: "guida-di-stile", colortest: "test-armocromia", faceshape: "calcolatore-forma-viso", colorwheel: "ruota-colori-abbinamenti", fashion: "moda", home: "casa", styles: "stili", glossary: "glossario", topics: "temi", about: "chi-siamo", search: "cerca", quiz: "quiz-stile-boho", palette: "generatore-palette-boho" },
  pt: { sizes: "conversor-de-tamanhos", moodboard: "criador-de-moodboard", capsule: "guarda-roupa-capsula-interativo", cookies: "politica-de-cookies", bodyshape: "calculadora-tipo-de-corpo", contrast: "calculadora-de-contraste", profile: "meu-perfil-de-estilo", guide: "guia-de-estilo", colortest: "teste-coloracao-pessoal", faceshape: "calculadora-formato-rosto", colorwheel: "combinador-de-cores", fashion: "moda", home: "casa", styles: "estilos", glossary: "glossario", topics: "temas", about: "sobre", search: "busca", quiz: "teste-estilo-boho", palette: "gerador-paletas-boho" },
};

// Etiquetas hreflang/og:locale.
export const HREFLANG = { es: "es", en: "en", fr: "fr", de: "de", it: "it", pt: "pt" };

// Slugs localizados de los temas: TOPIC_SLUGS[lang][clave] (se rellena desde la configuración).
let TOPIC_SLUGS = {};
export const setTopicSlugs = (map) => { TOPIC_SLUGS = map; };
const topicSlug = (lang, key) => TOPIC_SLUGS[lang]?.[key] || key;

export const langPrefix = (lang) => (lang === DEFAULT_LANG ? "" : `/${lang}`);

/**
 * URL de una página "de sistema" en un idioma.
 * id: home | hub | glossary | topics | topic | about | search | quiz | palette | 404 | feed | searchIndex
 */
export function route(id, lang, param) {
  const p = langPrefix(lang);
  const s = SEGMENTS[lang];
  switch (id) {
    case "home": return `${p}/`;
    case "hub": return `${p}/${s[param]}/`;
    case "article": return `${p}/${s[param.category]}/${param.slug}/`;
    case "topic": return `${p}/${s.topics}/${topicSlug(lang, param)}/`;
    case "404": return `${p}/404.html`;
    case "feed": return `${p}/feed.xml`;
    case "searchIndex": return `${p}/search-index.json`;
    default: return `${p}/${s[id]}/`;
  }
}

/** Idioma a partir de la ruta del fichero fuente (src/content/<lang>/...). */
export function langFromInput(inputPath = "") {
  const m = inputPath.replace(/\\/g, "/").match(/\/content\/([a-z]{2})\//);
  return m ? m[1] : DEFAULT_LANG;
}

/** Idioma a partir de una URL publicada. */
export function langFromUrl(url = "/") {
  const m = String(url).match(/^\/([a-z]{2})\//);
  return m && LANGS.includes(m[1]) ? m[1] : DEFAULT_LANG;
}

/** Sustituye {placeholders} en una cadena. */
export const fmt = (str, vars = {}) => String(str ?? "").replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
