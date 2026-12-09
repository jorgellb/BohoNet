import { readFileSync } from "node:fs";
import site from "./site.js";

const ogSlug = (url) => (url === "/" ? "home" : url.replace(/^\/|\/$/g, "").replace(/\//g, "-"));

export default {
  ogImageUrl: (data) => data.ogImage || (data.page?.url ? `/og/${ogSlug(data.page.url)}.png` : "/og/home.png"),
  breadcrumbs: (data) => {
    if (data.crumbs) return data.crumbs;
    const home = { label: "Inicio", url: "/" };
    const url = data.page?.url;
    if (!url || url === "/") return [home];
    if (data.topic) return [home, { label: "Temas", url: "/temas/" }, { label: data.topic.label, url }];
    const cat = data.category && site.categories[data.category];
    if (data.isArticle && cat) return [home, { label: cat.label, url: cat.url }, { label: data.title, url }];
    return [home, { label: data.navLabel || data.title, url }];
  },
  // Palabras del cuerpo del artículo (para BlogPosting.wordCount).
  wordCount: (data) => {
    if (!data.isArticle || !data.page?.inputPath) return undefined;
    const raw = readFileSync(data.page.inputPath, "utf8").replace(/^---[\s\S]*?---/, "");
    return raw.replace(/[#>*_|`\[\]\(\)-]/g, " ").split(/\s+/).filter(Boolean).length;
  },
};
