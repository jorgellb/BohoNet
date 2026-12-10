import { langFromInput, route, DEFAULT_LANG } from "../../lib/i18n.js";

const categoryFromInput = (p = "") => (p.replace(/\\/g, "/").match(/\/content\/[a-z]{2}\/([a-z]+)\//) || [])[1];

export default {
  layout: "article.njk",
  isArticle: true,
  schemaType: "WebPage",
  eleventyComputed: {
    lang: (data) => langFromInput(data.page.inputPath),
    category: (data) => categoryFromInput(data.page.inputPath),
    translationKey: (data) => data.translationKey || (langFromInput(data.page.inputPath) === DEFAULT_LANG ? data.page.fileSlug : undefined),
    permalink: (data) => route("article", langFromInput(data.page.inputPath), { category: categoryFromInput(data.page.inputPath), slug: data.page.fileSlug }),
  },
};
