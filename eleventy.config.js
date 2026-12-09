import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { feedPlugin, dateToRfc3339 } from "@11ty/eleventy-plugin-rss";
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import { minify as minifyHtml } from "html-minifier-terser";
import { transform as transformCss } from "lightningcss";
import { motifSvg, motifBackground, feather, pampasPlume, MOTIF_NAMES } from "./lib/motifs.js";
import { renderOgImages, renderIcons } from "./lib/og.js";
import { schemaGraph } from "./lib/schema.js";
import site from "./src/_data/site.js";
import tagLabels from "./src/_data/topicLabels.js";

const require = createRequire(import.meta.url);
const isProd = process.env.ELEVENTY_ENV === "production";
const ARTICLES_GLOB = "src/{moda,hogar}/*.md";

const fonts = {
  "caprasimo-400.woff2": "@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2",
  "source-serif-4.woff2": "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2",
  "source-serif-4-italic.woff2": "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2",
  "caveat.woff2": "@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2",
};

const ogSlug = (url) => (url === "/" ? "home" : url.replace(/^\/|\/$/g, "").replace(/\//g, "-"));
let ogCards = [];

export default function (eleventyConfig) {
  // ---------- Archivos estáticos ----------
  for (const [name, mod] of Object.entries(fonts)) {
    eleventyConfig.addPassthroughCopy({ [require.resolve(mod)]: `assets/fonts/${name}` });
  }
  eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
  eleventyConfig.addPassthroughCopy({ "src/assets/img": "assets/img" });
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
  md.renderer.rules.table_open = () => '<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla">\n<table>\n';
  md.renderer.rules.table_close = () => "</table>\n</div>\n";
  const defaultLink = md.renderer.rules.link_open || ((t, i, o, e, s) => s.renderToken(t, i, o));
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet("href") || "";
    if (/^https?:\/\//.test(href) && !href.startsWith(site.url)) {
      tokens[idx].attrSet("rel", "noopener");
    }
    return defaultLink(tokens, idx, options, env, self);
  };
  eleventyConfig.setLibrary("md", md);
  eleventyConfig.addFilter("md", (s) => md.renderInline(s || ""));

  // ---------- Colecciones ----------
  const byDateDesc = (a, b) => b.date - a.date;
  eleventyConfig.addCollection("articles", (api) => api.getFilteredByGlob(ARTICLES_GLOB).sort(byDateDesc));
  // El plugin de feed espera orden ascendente (invierte la colección).
  eleventyConfig.addCollection("articlesAsc", (api) => api.getFilteredByGlob(ARTICLES_GLOB).sort((a, b) => a.date - b.date));
  eleventyConfig.addCollection("moda", (api) => api.getFilteredByGlob("src/moda/*.md").sort(byDateDesc));
  eleventyConfig.addCollection("hogar", (api) => api.getFilteredByGlob("src/hogar/*.md").sort(byDateDesc));
  eleventyConfig.addCollection("topics", (api) => {
    const articles = api.getFilteredByGlob(ARTICLES_GLOB).sort(byDateDesc);
    return Object.entries(tagLabels)
      .map(([slug, label]) => ({ slug, label, items: articles.filter((a) => (a.data.tags || []).includes(slug)) }))
      .filter((t) => t.items.length > 0);
  });
  // Lista de tarjetas OG: una por página publicada que no fije su propia imagen.
  eleventyConfig.addCollection("ogCards", (api) => {
    ogCards = api
      .getAll()
      .filter((item) => item.url && item.url.endsWith("/") && !item.data.ogImage)
      .map((item) => ({
        file: `og/${ogSlug(item.url)}.png`,
        title: item.data.ogTitle || item.data.title || site.name,
        eyebrow: item.data.category ? `${site.categories[item.data.category].label} / Boho Chic` : "Boho Chic",
        motif: item.data.motif || "atrapasuenos",
      }));
    return ogCards;
  });

  // ---------- Filtros ----------
  const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  eleventyConfig.addFilter("dateEs", (d) => dateFmt.format(new Date(d)));
  eleventyConfig.addFilter("dateIso", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("dateRfc3339", dateToRfc3339);
  eleventyConfig.addFilter("ogSlug", ogSlug);
  eleventyConfig.addFilter("abs", (path) => new URL(path, site.url).href);
  eleventyConfig.addFilter("motifBg", (name) => {
    const [c1, c2] = motifBackground(name, site.palette);
    return `--c1:${c1};--c2:${c2}`;
  });
  eleventyConfig.addFilter("tagLabel", (slug) => tagLabels[slug] || slug);
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("wordCount", (html) => String(html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length);
  eleventyConfig.addFilter("readingTime", (html) => {
    const words = String(html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
  });
  // Índice de contenidos a partir de los h2 renderizados.
  eleventyConfig.addFilter("toc", (html) =>
    [...String(html || "").matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(([, id, text]) => ({
      id,
      text: text.replace(/<[^>]+>/g, "").trim(),
    })),
  );
  // Artículos relacionados: misma categoría y temas compartidos primero.
  eleventyConfig.addFilter("related", (articles, page, data, n = 3) => {
    const tags = new Set(data.tags || []);
    return (articles || [])
      .filter((a) => a.url !== page.url)
      .map((a) => ({
        a,
        score: (a.data.tags || []).filter((t) => tags.has(t)).length * 2 + (a.data.category === data.category ? 1 : 0),
      }))
      .sort((x, y) => y.score - x.score || y.a.date - x.a.date)
      .slice(0, n)
      .map((x) => x.a);
  });
  eleventyConfig.addFilter("schema", (data) => JSON.stringify(schemaGraph(data, site)).replace(/</g, "\\u003c"));
  eleventyConfig.addFilter("groupByLetter", (terms) => {
    const groups = new Map();
    for (const t of terms || []) {
      const letter = t.term.normalize("NFD").replace(/[̀-ͯ]/g, "")[0].toUpperCase();
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter).push(t);
    }
    return [...groups].map(([letter, items]) => ({ letter, items }));
  });

  // ---------- Shortcodes ----------
  let motifCounter = 0;
  eleventyConfig.addShortcode("motif", (name, cls = "", title = "") => {
    motifCounter += 1;
    return motifSvg(name, { palette: site.palette, id: `m${motifCounter}`, cls, title });
  });
  // Pluma suelta (decoración del hero), en un SVG propio.
  eleventyConfig.addShortcode("feather", (variant = 0) => {
    const p = site.palette;
    const sets = [
      { a: p.saffron, b: p.rose, line: p.ink, cut: p.plum },
      { a: p.rose, b: p.madder, line: p.ink, cut: p.plum },
      { a: p.linen, b: p.sage, line: p.ink, cut: p.plum },
      { a: p.saffron, b: p.turq, line: p.ink, cut: p.plum },
    ];
    return `<svg viewBox="-30 -4 60 128" aria-hidden="true" focusable="false">${feather(0, 0, 120, 0, sets[variant % sets.length])}</svg>`;
  });
  eleventyConfig.addShortcode("pampas", (sx, sy, bx, by, tx, ty, w, tone = "linen") => {
    const p = site.palette;
    return pampasPlume(sx, sy, bx, by, tx, ty, w, { stem: p.saffron, fluff: p[tone], rib: p.saffron });
  });
  eleventyConfig.addFilter("byUrl", (items, url) => (items || []).find((i) => i.url === url));
  eleventyConfig.addShortcode("year", () => String(new Date().getFullYear()));

  // CSS crítico: todo el CSS (pequeño) se inyecta en <head> minificado.
  eleventyConfig.addGlobalData("inlineCss", () => {
    const code = readFileSync("src/assets/css/main.css");
    return transformCss({ filename: "main.css", code, minify: true, targets: { chrome: 100 << 16, safari: 15 << 16, firefox: 100 << 16 } }).code.toString();
  });
  eleventyConfig.addGlobalData("motifNames", MOTIF_NAMES);

  // ---------- RSS / Atom ----------
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    collection: { name: "articlesAsc", limit: 30 },
    metadata: {
      language: "es",
      title: `${site.name} — ${site.tagline}`,
      subtitle: site.description,
      base: `${site.url}/`,
      author: { name: site.editorial },
    },
  });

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
    const n = await renderOgImages(ogCards, site.palette, dir.output);
    const favicon = readFileSync("src/static/favicon.svg", "utf8");
    await renderIcons(favicon, dir.output);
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
