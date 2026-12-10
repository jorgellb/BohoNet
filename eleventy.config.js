import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { dateToRfc3339 } from "@11ty/eleventy-plugin-rss";
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import { minify as minifyHtml } from "html-minifier-terser";
import { transform as transformCss } from "lightningcss";
import { motifSvg, motifBackground, feather, pampasPlume, MOTIF_NAMES } from "./lib/motifs.js";
import { renderOgImages, renderIcons } from "./lib/og.js";
import { diagramPinSvg, articlePinSvg, renderPins } from "./lib/pins.js";
import { schemaGraph } from "./lib/schema.js";
import { LANGS, CATEGORIES, DEFAULT_LANG, X_DEFAULT_LANG, HREFLANG, route, langFromInput, langFromUrl, fmt, setTopicSlugs } from "./lib/i18n.js";
import { PALETTES, QUIZ_STYLES } from "./lib/palettes.js";
import guideRoute from "./src/_data/guideRoute.js";
import { diagram, DIAGRAM_NAMES, SEASON_COLORS, WHEEL, HARMONIES, FACE, facePath, BODY, bodyPath } from "./lib/diagrams.js";
import site from "./src/_data/site.js";
import { SIZE_TABLES } from "./lib/sizes.js";
import { GROUPS, ITEMS, STARTER, itemSvg } from "./lib/wardrobe.js";
import { ROOMS, ELEMENTS, MATERIALS, SENTINELS, moodboardMotifs } from "./lib/moodboard.js";

const require = createRequire(import.meta.url);
const isProd = process.env.ELEVENTY_ENV === "production";
const ARTICLES_GLOB = "src/content/*/*/*.md";

const fonts = {
  "caprasimo-400.woff2": "@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2",
  "source-serif-4.woff2": "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2",
  "source-serif-4-italic.woff2": "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2",
  "caveat.woff2": "@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2",
};

// Diccionarios de interfaz (src/_data/i18n/<lang>.json); si falta uno se usa el español.
// En desarrollo, las claves que aún falten en un idioma se rellenan con las del español para poder
// compilar mientras se traduce; en producción no (y un test exige las mismas claves en los 6 idiomas).
const fillMissing = (dst, src) => {
  for (const [k, v] of Object.entries(src)) {
    if (!(k in dst)) dst[k] = v;
    else if (v && typeof v === "object" && !Array.isArray(v) && dst[k] && typeof dst[k] === "object") fillMissing(dst[k], v);
  }
  return dst;
};
const dict = (lang) => {
  const file = `src/_data/i18n/${lang}.json`;
  const d = JSON.parse(readFileSync(existsSync(file) ? file : `src/_data/i18n/${DEFAULT_LANG}.json`, "utf8"));
  return process.env.ELEVENTY_ENV === "production" || lang === DEFAULT_LANG ? d : fillMissing(d, JSON.parse(readFileSync(`src/_data/i18n/${DEFAULT_LANG}.json`, "utf8")));
};

const ogSlug = (url) => (url === "/" ? "home" : url.replace(/^\/|\/$/g, "").replace(/\//g, "-"));
const byDateDesc = (a, b) => b.date - a.date || a.url.localeCompare(b.url);

// Estado compartido de cada build (se rellena en las colecciones, antes de renderizar).
let TMAP = {}; // translationKey -> { lang: { url, title } }
let TOPICS = new Set(); // "lang:slug" de las páginas de tema existentes
let ogCards = [];
let pinDiagrams = new Map(); // "lang/dg-nombre[-arg]" -> { lang, name, arg }
let pinArticles = []; // artículos de la guía (un pin vertical cada uno)

const pinterestUrl = (pageUrl, media, text) =>
  `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(new URL(pageUrl, site.url).href)}&media=${encodeURIComponent(new URL(media, site.url).href)}&description=${encodeURIComponent(text)}`;

function resolveKey(key, lang) {
  if (key.startsWith("hub:")) return route("hub", lang, key.slice(4));
  if (["glossary", "quiz", "palette", "topics", "about", "search", "home", "colortest", "faceshape", "colorwheel", "bodyshape", "contrast", "profile", "cookies", "sizes", "moodboard", "capsule"].includes(key)) return route(key, lang);
  const entry = TMAP[key];
  if (!entry) throw new Error(`[boho] {% link "${key}" %}: no existe ningún artículo con esa clave`);
  return (entry[lang] || entry[DEFAULT_LANG]).url;
}

/** Versiones de una página en cada idioma: [{ lang, url }] */
function alternatesFor(data) {
  if (data.isArticle && data.translationKey && TMAP[data.translationKey]) {
    return LANGS.filter((l) => TMAP[data.translationKey][l]).map((l) => ({ lang: l, url: TMAP[data.translationKey][l].url }));
  }
  if (data.pageId === "topic") {
    return LANGS.filter((l) => TOPICS.has(`${l}:${data.pageParam}`)).map((l) => ({ lang: l, url: route("topic", l, data.pageParam) }));
  }
  if (data.pageId) return LANGS.map((l) => ({ lang: l, url: route(data.pageId, l, data.pageParam) }));
  return [];
}

export default function (eleventyConfig) {
  // URLs de temas en el idioma de cada página (p. ej. /en/topics/kitchen/).
  const slugifyTopic = (s) => s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  setTopicSlugs(Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(Object.entries(dict(l).topics.labels).map(([k, v]) => [k, slugifyTopic(v)]))])));

  // ---------- Archivos estáticos ----------
  for (const [name, mod] of Object.entries(fonts)) {
    eleventyConfig.addPassthroughCopy({ [require.resolve(mod)]: `assets/fonts/${name}` });
  }
  eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
  eleventyConfig.addPassthroughCopy({ "src/static": "/" });
  eleventyConfig.addWatchTarget("src/assets/css/");
  eleventyConfig.addWatchTarget("lib/");

  // ---------- Markdown ----------
  const slugify = eleventyConfig.getFilter("slugify");
  const md = markdownIt({ html: true, linkify: false, typographer: true, quotes: "«»“”" }).use(markdownItAnchor, {
    level: [2, 3],
    slugify: (s) => slugify(s),
    tabIndex: false,
  });
  md.renderer.rules.table_open = () => '<div class="table-wrap" tabindex="0" role="region">\n<table>\n';
  md.renderer.rules.table_close = () => "</table>\n</div>\n";
  const defaultLink = md.renderer.rules.link_open || ((t, i, o, e, s) => s.renderToken(t, i, o));
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet("href") || "";
    if (/^https?:\/\//.test(href) && !href.startsWith(site.url)) tokens[idx].attrSet("rel", "noopener");
    return defaultLink(tokens, idx, options, env, self);
  };
  eleventyConfig.setLibrary("md", md);
  eleventyConfig.addFilter("md", (s) => md.renderInline(s || ""));
  eleventyConfig.addFilter("mdBlock", (s) => md.render(s || ""));

  // ---------- Datos globales ----------
  eleventyConfig.addGlobalData("langs", LANGS);
  eleventyConfig.addGlobalData("categories", CATEGORIES);
  eleventyConfig.addGlobalData("hubPages", LANGS.flatMap((lang) => CATEGORIES.map((cat) => ({ lang, cat }))));
  eleventyConfig.addGlobalData("motifNames", MOTIF_NAMES);
  eleventyConfig.addGlobalData("hreflangCodes", HREFLANG);
  // Huella del contenido de cada script: la URL cambia con cada versión y ninguna caché sirve una antigua.
  const hashFile = (f) => createHash("sha1").update(readFileSync(f)).digest("hex").slice(0, 10);
  eleventyConfig.addGlobalData("assetV", () => ({ main: hashFile("src/assets/js/main.js"), theme: hashFile("src/assets/js/theme.js") }));
  // CSS crítico: todo el CSS se inyecta en <head> minificado.
  eleventyConfig.addGlobalData("inlineCss", () => {
    const code = readFileSync("src/assets/css/main.css");
    return transformCss({ filename: "main.css", code, minify: true, targets: { chrome: 100 << 16, safari: 15 << 16, firefox: 100 << 16 } }).code.toString();
  });

  // ---------- Colecciones ----------
  eleventyConfig.addCollection("articles", (api) => {
    const all = api.getFilteredByGlob(ARTICLES_GLOB).sort(byDateDesc);
    TMAP = {};
    for (const item of all) {
      const key = item.data.translationKey;
      if (!key) throw new Error(`[boho] ${item.inputPath}: falta translationKey`);
      TMAP[key] ??= {};
      if (TMAP[key][item.data.lang]) throw new Error(`[boho] clave duplicada ${key} en ${item.data.lang}`);
      TMAP[key][item.data.lang] = { url: item.url, title: item.data.title };
    }
    pinArticles = all.filter((i) => i.data.category === "guide").map((i) => ({ lang: i.data.lang, slug: i.page.fileSlug, title: i.data.title, motif: i.data.motif }));
    return all;
  });
  eleventyConfig.addCollection("topicPages", (api) => {
    const all = api.getFilteredByGlob(ARTICLES_GLOB).sort(byDateDesc);
    const pages = [];
    for (const lang of LANGS) {
      const labels = dict(lang).topics.labels;
      const inLang = all.filter((a) => a.data.lang === lang);
      for (const [slug, label] of Object.entries(labels)) {
        const items = inLang.filter((a) => (a.data.tags || []).includes(slug));
        if (items.length) pages.push({ lang, slug, label, items });
      }
    }
    TOPICS = new Set(pages.map((p) => `${p.lang}:${p.slug}`));
    return pages;
  });
  // Tarjetas OG: una por página publicada que no fije su propia imagen.
  eleventyConfig.addCollection("ogCards", (api) => {
    ogCards = api
      .getAll()
      .filter((item) => item.url && item.url.endsWith("/") && !item.data.ogImage)
      .map((item) => {
        const lang = item.data.lang || langFromUrl(item.url);
        const d = dict(lang);
        const label = item.data.category ? d.categories[item.data.category]?.label : null;
        return {
          file: `og/${ogSlug(item.url)}.png`,
          title: item.data.ogTitle || item.data.title || site.name,
          eyebrow: label ? `${label} / Boho Chic` : "Boho Chic",
          motif: item.data.motif || "atrapasuenos",
        };
      });
    return ogCards;
  });

  // ---------- Filtros ----------
  eleventyConfig.addFilter("route", (lang, id, param) => route(id, lang, param));
  eleventyConfig.addFilter("linkTo", (key, lang) => resolveKey(key, lang));
  eleventyConfig.addFilter("fmt", (str, vars) => fmt(str, vars));
  eleventyConfig.addFilter("inLang", (items, lang) => (items || []).filter((i) => i.data.lang === lang));
  eleventyConfig.addFilter("inCategory", (items, cat) => (items || []).filter((i) => i.data.category === cat));
  eleventyConfig.addFilter("byKey", (items, key) => (items || []).find((i) => i.data.translationKey === key));
  // Nombres de los resultados del perfil de estilo en un idioma (para pintarlos en el navegador).
  eleventyConfig.addFilter("profileNames", (lang) => {
    const d = dict(lang);
    const pick = (obj, f) => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [k, f(v)]));
    return {
      season: pick(d.tools.colortest.seasons, (v) => v.name),
      face: pick(d.tools.faceshape.shapes, (v) => v.name),
      body: pick(d.tools.bodyshape?.shapes, (v) => v.name),
      contrast: pick(d.tools.contrast?.levels, (v) => v.name),
      labels: pick(d.profile?.fields, (v) => v.label),
    };
  });
  // Datos de la página «Mi perfil de estilo»: nombres, paletas y lecturas recomendadas por resultado.
  const PROFILE_READS = {
    season: ["colores-boho-colorimetria", "colorimetria-estaciones", "tinte-pelo-colorimetria", "maquillaje-boho-natural"],
    face: ["complementos-forma-de-cara", "formas-de-cara", "peinados-boho-tipo-de-pelo"],
    body: ["siluetas-tipos-de-cuerpo", "altura-y-proporciones", "escotes-y-cuellos"],
    contrast: ["combinar-colores-ropa", "mezclar-estampados-texturas", "joyas-en-capas"],
  };
  eleventyConfig.addFilter("profileData", (lang) => {
    const d = dict(lang);
    const read = (k) => (TMAP[k] ? { url: resolveKey(k, lang), title: (TMAP[k][lang] || TMAP[k][DEFAULT_LANG]).title } : null);
    return {
      palettes: Object.fromEntries(Object.entries(SEASON_COLORS).map(([k, v]) => [k, v.wear])),
      reads: Object.fromEntries(Object.entries(PROFILE_READS).map(([f, keys]) => [f, keys.map(read).filter(Boolean)])),
      labels: Object.fromEntries(Object.entries(d.profile.fields).map(([k, v]) => [k, v.label])),
      wallTitle: d.profile.wallTitle,
      site: site.url.replace(/^https?:\/\//, ""),
    };
  });
  // Enlace «Guardar en Pinterest» (sin script de terceros): página, imagen vertical y texto.
  eleventyConfig.addFilter("pinterestUrl", (pageUrl, media, text) => pinterestUrl(pageUrl, media, text));
  // Título de un artículo por su clave, en el idioma pedido (o en español si falta).
  eleventyConfig.addFilter("keyTitle", (key, lang) => (TMAP[key]?.[lang] || TMAP[key]?.[DEFAULT_LANG])?.title || "");
  // Posición de una guía en el recorrido: paso (1-7, 0 si no es de un paso) y guías anterior y siguiente.
  eleventyConfig.addFilter("routeInfo", (key, lang) => {
    const order = [guideRoute.pillar, ...guideRoute.steps.flatMap((s) => s.keys), ...guideRoute.extras].filter((k) => TMAP[k]);
    const i = order.indexOf(key);
    if (i < 0) return null;
    const at = (k) => (k ? { key: k, url: resolveKey(k, lang), title: (TMAP[k][lang] || TMAP[k][DEFAULT_LANG]).title } : null);
    const step = guideRoute.steps.findIndex((s) => s.keys.includes(key)) + 1;
    return { step, total: guideRoute.steps.length, pillar: key === guideRoute.pillar, prev: at(order[i - 1]), next: at(order[i + 1]) };
  });
  eleventyConfig.addFilter("findTopic", (pages, lang, slug) => (pages || []).find((p) => p.lang === lang && p.slug === slug) || { items: [] });
  eleventyConfig.addFilter("topicsFor", (pages, lang, cat) =>
    (pages || []).filter((p) => p.lang === lang && p.items.some((i) => i.data.category === cat)).map((p) => ({ ...p, items: p.items.filter((i) => i.data.category === cat) })).filter((p) => p.items.length > 1),
  );
  eleventyConfig.addFilter("alternates", (data) => alternatesFor(data));
  // URL de la versión de esta página en otro idioma (o la portada de ese idioma si no existe).
  eleventyConfig.addFilter("altFor", (alts, lang) => (alts || []).find((a) => a.lang === lang)?.url || route("home", lang));
  eleventyConfig.addFilter("xDefault", (alts) => (alts.find((a) => a.lang === X_DEFAULT_LANG) || alts.find((a) => a.lang === DEFAULT_LANG) || alts[0])?.url);
  eleventyConfig.addFilter("langHome", (lang) => route("home", lang));
  eleventyConfig.addFilter("dateLocal", (d, lang) =>
    new Intl.DateTimeFormat(dict(lang).intl, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d)),
  );
  eleventyConfig.addFilter("dateIso", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("dateRfc3339", dateToRfc3339);
  eleventyConfig.addFilter("ogSlug", ogSlug);
  eleventyConfig.addFilter("abs", (path) => new URL(path, site.url).href);
  eleventyConfig.addFilter("motifBg", (name) => {
    const [c1, c2] = motifBackground(name, site.palette);
    return `--c1:${c1};--c2:${c2}`;
  });
  eleventyConfig.addFilter("tagLabel", (slug, lang) => dict(lang).topics.labels[slug] || slug);
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("readingTime", (html) => {
    const words = String(html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
  });
  eleventyConfig.addFilter("toc", (html) =>
    [...String(html || "").matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(([, id, text]) => ({ id, text: text.replace(/<[^>]+>/g, "").trim() })),
  );
  eleventyConfig.addFilter("related", (articles, page, data, n = 3) => {
    const tags = new Set(data.tags || []);
    return (articles || [])
      .filter((a) => a.url !== page.url && a.data.lang === data.lang)
      .map((a) => ({ a, score: (a.data.tags || []).filter((t) => tags.has(t)).length * 2 + (a.data.category === data.category ? 1 : 0) }))
      .sort((x, y) => y.score - x.score || y.a.date - x.a.date)
      .slice(0, n)
      .map((x) => x.a);
  });
  eleventyConfig.addFilter("schema", (data) =>
    JSON.stringify(schemaGraph({ ...data, alternates: alternatesFor(data) }, site, dict(data.lang))).replace(/</g, "\\u003c"),
  );
  eleventyConfig.addFilter("groupByLetter", (terms, lang) => {
    const groups = new Map();
    const sorted = [...(terms || [])].sort((a, b) => a.term.localeCompare(b.term, lang));
    for (const t of sorted) {
      const letter = t.term.normalize("NFD").replace(/[̀-ͯ]/g, "")[0].toUpperCase();
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter).push(t);
    }
    return [...groups].map(([letter, items]) => ({ letter, items }));
  });
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  // Datos del test de estilo: preguntas del diccionario + guías de cada estilo en ese idioma.
  eleventyConfig.addFilter("quizResults", (articles, lang) =>
    QUIZ_STYLES.map((key) => {
      const item = (articles || []).find((a) => a.data.translationKey === key && a.data.lang === lang) || (articles || []).find((a) => a.data.translationKey === key);
      return item ? { key, url: item.url, title: item.data.title, description: item.data.description, motif: item.data.motif } : null;
    }).filter(Boolean),
  );
  eleventyConfig.addFilter("paletteMoods", (lang) =>
    dict(lang).palette.moods.map((m) => ({ id: m.id, name: m.name, colors: m.colors.map((name, i) => ({ name, hex: PALETTES[m.id][i] })) })),
  );
  // Conversor de tallas, armario cápsula y creador de moodboards.
  eleventyConfig.addGlobalData("sizeTables", SIZE_TABLES);
  eleventyConfig.addGlobalData("wardrobe", { groups: GROUPS, items: ITEMS, starter: STARTER });
  eleventyConfig.addFilter("wardrobeSvg", (item) => itemSvg(item));
  // Números con la coma o el punto decimal de cada idioma (las tallas con letra pasan tal cual).
  eleventyConfig.addFilter("sizeNum", (v, lang) => (typeof v === "number" && !Number.isInteger(v) ? v.toLocaleString(dict(lang).intl) : v));
  let mbMotifs;
  eleventyConfig.addFilter("moodboardData", (lang) => {
    const d = dict(lang).tools.moodboard;
    mbMotifs ||= moodboardMotifs();
    return {
      rooms: Object.entries(ROOMS).map(([id, motif]) => ({ id, motif, name: d.rooms[id] })),
      elements: ELEMENTS.map((id) => ({ id, name: d.elements[id] })),
      materials: Object.entries(MATERIALS).map(([id, [swatch, pattern]]) => ({ id, name: d.materials[id], swatch, pattern })),
      palettes: dict(lang).palette.moods.map((m) => ({ id: m.id, name: m.name, colors: m.colors.map((name, i) => ({ name, hex: PALETTES[m.id][i] })) })),
      motifs: mbMotifs,
      sentinels: SENTINELS,
      defaultTitle: d.defaultTitle,
      site: site.url.replace(/^https?:\/\//, ""),
    };
  });

  // ---------- Shortcodes ----------
  // Enlace interno por clave: resuelve la URL en el idioma de la página actual.
  eleventyConfig.addShortcode("link", function (key) {
    const lang = this.page?.inputPath?.includes("/content/") ? langFromInput(this.page.inputPath) : langFromUrl(this.page?.url);
    return resolveKey(key, lang);
  });
  // Diagrama explicativo de la Guía de estilo, con los textos del idioma de la página.
  // Cada lámina lleva su botón «Guardar en Pinterest» con una imagen vertical generada al compilar.
  eleventyConfig.addShortcode("diagram", function (name, arg) {
    const lang = this.page?.inputPath?.includes("/content/") ? langFromInput(this.page.inputPath) : langFromUrl(this.page?.url);
    const d = dict(lang);
    const html = diagram(name, arg, d.diagrams);
    const key = `${lang}/dg-${name}${arg ? `-${arg}` : ""}`;
    pinDiagrams.set(key, { lang, name, arg });
    const caption = (html.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/) || [])[1] || "";
    const text = caption.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    const href = pinterestUrl(this.page.url, `/pins/${key}.png`, text);
    const btn = `<a class="dg-pin" href="${href.replace(/&/g, "&amp;")}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 3h6l-1 5 3 4H7l3-4zM12 12v9"/></svg>${d.diagrams.pin}</a>`;
    const i = html.lastIndexOf("</figure>");
    return `\n\n${html.slice(0, i)}${btn}</figure>\n\n`;
  });
  eleventyConfig.addGlobalData("diagramNames", DIAGRAM_NAMES);
  eleventyConfig.addFilter("diagram", (name, arg, lang) => diagram(name, arg, dict(lang).diagrams));
  eleventyConfig.addFilter("bodyPath", (k, x = 0, y = 0) => bodyPath(BODY[k], x, y));
  eleventyConfig.addFilter("facePath", (shape, cx = 0, cy = 0, sc = 1) => facePath(FACE[shape], cx, cy, sc));
  eleventyConfig.addGlobalData("styleData", { seasons: SEASON_COLORS, wheel: WHEEL, harmonies: HARMONIES, faces: Object.fromEntries(Object.entries(FACE).map(([k, f]) => [k, facePath(f, 0, 0, 1)])) });
  let motifCounter = 0;
  eleventyConfig.addShortcode("motif", (name, cls = "", title = "") => {
    motifCounter += 1;
    return motifSvg(name, { palette: site.palette, id: `m${motifCounter}`, cls, title });
  });
  eleventyConfig.addShortcode("feather", (variant = 0) => {
    const p = site.palette;
    const sets = [
      { a: p.saffron, b: p.rose, line: p.ink },
      { a: p.rose, b: p.madder, line: p.ink },
      { a: p.linen, b: p.sage, line: p.ink },
      { a: p.saffron, b: p.turq, line: p.ink },
    ];
    return `<svg viewBox="-30 -4 60 128" aria-hidden="true" focusable="false">${feather(0, 0, 120, 0, sets[variant % sets.length])}</svg>`;
  });
  eleventyConfig.addShortcode("pampas", (sx, sy, bx, by, tx, ty, w, tone = "linen") => {
    const p = site.palette;
    return pampasPlume(sx, sy, bx, by, tx, ty, w, { stem: p.saffron, fluff: p[tone], rib: p.saffron });
  });
  eleventyConfig.addShortcode("year", () => String(new Date().getFullYear()));

  // ---------- Minificado HTML en producción ----------
  if (isProd) {
    eleventyConfig.addTransform("htmlmin", async function (content) {
      if (!(this.page.outputPath || "").endsWith(".html")) return content;
      return minifyHtml(content, {
        collapseWhitespace: true,
        conservativeCollapse: true,
        removeComments: true,
        collapseBooleanAttributes: true,
        decodeEntities: true,
        removeRedundantAttributes: true,
        minifyJS: true,
      });
    });
  }

  // ---------- Imágenes OG e iconos tras el build ----------
  eleventyConfig.on("eleventy.after", async ({ dir }) => {
    const host = site.url.replace(/^https?:\/\//, "");
    const pins = [
      ...[...pinDiagrams].map(([key, { lang, name, arg }]) => ({
        file: `pins/${key}.png`,
        svg: diagramPinSvg(diagram(name, arg, dict(lang).diagrams), { eyebrow: `${dict(lang).categories.guide.label} · Boho Chic`, site: host }),
      })),
      ...pinArticles.map((a) => ({ file: `pins/${a.lang}/${a.slug}.png`, svg: articlePinSvg({ title: a.title, eyebrow: dict(a.lang).categories.guide.label, motif: a.motif, site: host }, site.palette) })),
    ];
    const np = await renderPins(pins, dir.output);
    console.log(`[boho] ${pins.length} imágenes para Pinterest (${np} nuevas renderizadas)`);
    const n = await renderOgImages(ogCards, site.palette, dir.output);
    await renderIcons(readFileSync("src/static/favicon.svg", "utf8"), dir.output);
    console.log(`[boho] ${ogCards.length} tarjetas OG (${n} nuevas renderizadas)`);
  });

  eleventyConfig.setServerOptions({ showAllHosts: false });
}

export const config = {
  dir: { input: "src", output: "_site", includes: "_includes", layouts: "_includes/layouts", data: "_data" },
  markdownTemplateEngine: "njk",
  htmlTemplateEngine: "njk",
  templateFormats: ["md", "njk", "html"],
};
