import { readFileSync } from "node:fs";
import { route } from "../../lib/i18n.js";

const ogSlug = (url) => (url === "/" ? "home" : url.replace(/^\/|\/$/g, "").replace(/\//g, "-"));

export default {
  ogImageUrl: (data) => data.ogImage || (data.page?.url ? `/og/${ogSlug(data.page.url)}.png` : "/og/home.png"),
  breadcrumbs: (data) => {
    const lang = data.lang;
    const t = lang && data.i18n?.[lang];
    const url = data.page?.url;
    if (!t || !url) return [];
    const home = { label: "Boho Chic", url: route("home", lang) };
    if (url === home.url) return [home];
    if (data.isArticle && data.category) {
      return [home, { label: t.categories[data.category].label, url: route("hub", lang, data.category) }, { label: data.title, url }];
    }
    if (data.pageId === "topic") return [home, { label: t.topics.heading, url: route("topics", lang) }, { label: data.navLabel, url }];
    return [home, { label: data.navLabel || data.heading || data.title, url }];
  },
  // Palabras del cuerpo del artículo (para BlogPosting.wordCount).
  wordCount: (data) => {
    if (!data.isArticle || !data.page?.inputPath) return undefined;
    const raw = readFileSync(data.page.inputPath, "utf8").replace(/^---[\s\S]*?---/, "").replace(/\{%[^%]*%\}/g, "");
    return raw.replace(/[#>*_|`[\]()-]/g, " ").split(/\s+/).filter(Boolean).length;
  },
};
