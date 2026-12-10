// Grafo JSON-LD (schema.org) para cada página. Un único <script> con @graph
// enlazado por @id evita entidades duplicadas y ayuda a buscadores y motores
// de respuesta (Google, Bing, asistentes de IA) a entender el sitio.

export function schemaGraph(data, site, t) {
  const inLanguage = t.intl;
  const url = new URL(data.page.url, site.url).href;
  const orgId = `${site.url}/#organization`;
  const websiteId = `${site.url}/#website`;
  const image = new URL(data.ogImageUrl, site.url).href;

  const graph = [
    {
      "@type": "Organization",
      "@id": orgId,
      name: site.name,
      url: `${site.url}/`,
      logo: { "@type": "ImageObject", url: `${site.url}/assets/img/icon-512.png`, width: 512, height: 512 },
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: `${site.url}/`,
      name: site.name,
      alternateName: "boho-chic.net",
      description: t.siteDescription,
      inLanguage: ["es-ES", "en-US", "fr-FR", "de-DE", "it-IT", "pt-BR"],
      publisher: { "@id": orgId },
    },
  ];

  const pageType = data.schemaType || "WebPage";
  const webPage = {
    "@type": pageType,
    "@id": `${url}#webpage`,
    url,
    name: data.seoTitle || data.title,
    description: data.description,
    inLanguage,
    isPartOf: { "@id": websiteId },
    primaryImageOfPage: { "@type": "ImageObject", url: image, width: 1200, height: 630 },
  };
  if (data.breadcrumbs?.length > 1) webPage.breadcrumb = { "@id": `${url}#breadcrumb` };
  graph.push(webPage);

  if (data.webApp) {
    graph.push({
      "@type": "WebApplication",
      "@id": `${url}#app`,
      name: data.heading || data.title,
      description: data.description,
      url,
      inLanguage,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      publisher: { "@id": orgId },
    });
  }

  if (data.breadcrumbs?.length > 1) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: data.breadcrumbs.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.label,
        item: new URL(b.url, site.url).href,
      })),
    });
  }

  if (data.isArticle) {
    const article = {
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline: data.title,
      description: data.description,
      image: [image],
      datePublished: new Date(data.page.date).toISOString(),
      dateModified: new Date(data.updated || data.page.date).toISOString(),
      author: { "@type": "Organization", name: t.editorial, url: new URL(data.aboutUrl || "/sobre/", site.url).href },
      publisher: { "@id": orgId },
      mainEntityOfPage: { "@id": `${url}#webpage` },
      articleSection: t.categories[data.category]?.label,
      keywords: [data.keyword, ...(data.tags || []).map((tag) => t.topics.labels[tag] || tag)].filter(Boolean).join(", "),
      inLanguage,
      wordCount: data.wordCount,
    };
    // Versiones traducidas del mismo artículo.
    const others = (data.alternates || []).filter((a) => a.url !== data.page.url);
    if (others.length) article.workTranslation = others.map((a) => ({ "@id": `${new URL(a.url, site.url).href}#article` }));
    graph.push(article);
  }

  if (data.faq?.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      isPartOf: { "@id": `${url}#webpage` },
      mainEntity: data.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  if (data.itemList?.length) {
    graph.push({
      "@type": "ItemList",
      "@id": `${url}#list`,
      itemListElement: data.itemList.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: new URL(item.url, site.url).href,
        name: item.data.title,
      })),
    });
  }

  if (data.definedTerms?.length) {
    graph.push({
      "@type": "DefinedTermSet",
      "@id": `${url}#terms`,
      name: data.title,
      hasDefinedTerm: data.definedTerms.map((term) => ({
        "@type": "DefinedTerm",
        "@id": `${url}#${term.id}`,
        name: term.term,
        description: term.definition,
        inDefinedTermSet: { "@id": `${url}#terms` },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}
