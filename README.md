# Boho Chic — boho-chic.net

Portal de moda y hogar boho chic construido con [Eleventy 3](https://www.11ty.dev/) y desplegado en Cloudflare Pages.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local con recarga en `http://localhost:8080` |
| `npm run build` | Build de producción en `_site/` (HTML minificado, imágenes OG, iconos) |
| `npm test` | Build + comprobaciones SEO automáticas (`tests/seo.test.js`) |
| `npm run deploy` | Build y subida a Cloudflare Pages con Wrangler |

## Estructura

- `src/moda/*.md`, `src/hogar/*.md` — artículos (front matter: `title`, `seoTitle`, `description`, `date`, `tags`, `motif`, `keyword`, `faq`).
- `src/_data/` — configuración del sitio (`site.js`), etiquetas de temas (`topicLabels.js`) y glosario (`glosario.json`).
- `src/_includes/` — layouts y parciales Nunjucks.
- `lib/motifs.js` — ilustraciones SVG animadas (pluma, atrapasueños, macramé, pampa, sol, luna, sillón pavo real, planta, alfombra, arco, sombrero, joyas, vestido, flor).
- `lib/og.js` — genera las imágenes Open Graph 1200×630 (texto convertido a trazados con opentype.js, sin depender de fuentes del sistema).
- `lib/schema.js` — grafo JSON-LD (Organization, WebSite, WebPage, BreadcrumbList, BlogPosting, FAQPage, ItemList, DefinedTermSet).
- `src/static/` — `_headers` (seguridad y caché), `_redirects`, favicon.

## Añadir un artículo

Crea `src/moda/mi-articulo.md` o `src/hogar/mi-articulo.md` con el mismo front matter que los existentes.
`motif` debe ser una de: pluma, atrapasuenos, macrame, pampa, sol, luna, sillon, planta, alfombra, arco, sombrero, joyas, vestido, flor.
`tags` deben existir en `src/_data/topicLabels.js`. Ejecuta `npm test` antes de publicar.

## Cloudflare Pages

- Build command: `npm run build` · Output: `_site` · Node: 22 (`.node-version`).
- Dominio: añade `boho-chic.net` y `www.boho-chic.net` como dominios personalizados y redirige `www` → apex con una regla de redirección.
- `_headers` marca las URLs `*.pages.dev` como `noindex` para evitar contenido duplicado.
