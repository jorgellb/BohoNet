# Boho Chic — boho-chic.net

Portal multilingüe (es, en, fr, de, it, pt) de moda, hogar y estilos boho chic construido con [Eleventy 3](https://www.11ty.dev/) y desplegado en Cloudflare Pages.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local con recarga en `http://localhost:8080` |
| `npm run build` | Build de producción en `_site/` (HTML minificado, imágenes OG, iconos) |
| `npm test` | Build + comprobaciones SEO automáticas (`tests/seo.test.js`) |
| `npm run deploy` | Buil## Estructura

- `src/content/<lang>/<fashion|home|styles>/*.md` — artículos. Cada traducción lleva `translationKey` (el slug español) y su propio slug localizado; el idioma, la sección y la URL salen de la ruta (`src/content/content.11tydata.js`).
- `lib/i18n.js` — idiomas, segmentos de URL por idioma (`/moda/`, `/en/fashion/`, `/fr/mode/`…) y `route()`.
- `src/_data/i18n/<lang>.json` — todos los textos de la interfaz, títulos y descripciones de las páginas de sistema, test y paletas.
- `src/_data/glossary/<lang>.json` — glosario (37 términos) por idioma.
- `src/pages/` — páginas paginadas por idioma: portada, secciones, temas, glosario, test de estilo, generador de paletas, búsqueda, 404, feeds e índices de búsqueda.
- `lib/motifs.js` — ilustraciones SVG animadas (pluma, atrapasueños, macramé, pampa, sol, luna, sillón, planta, alfombra, arco, sombrero, joyas, vestido, farol, concha, flor).
- `lib/palettes.js` — colores del generador de paletas y orden de estilos del test.
- `lib/diagrams.js` — láminas SVG de la Guía de estilo (estaciones de color, formas de cara, siluetas, escotes, collares, trenzas, círculo cromático…). Se insertan en Markdown con `{% diagram "nombre" %}` o `{% diagram "nombre", "arg" %}`; los textos salen de `diagrams` en `src/_data/i18n/<idioma>.json`. Algunas son interactivas (prueba del pañuelo, largos de falda, look por capas, estaciones, collares, regla de tercios, armario cápsula): sin JavaScript se ven estáticas y `main.js` (apartado 5c) activa sus mandos. Las animaciones en bucle se paran tras unas pocas repeticiones.
- `lib/og.js` — imágenes Open Graph 1200×630 por página e idioma.
- `lib/schema.js` — grafo JSON-LD con `inLanguage` y `workTranslation` entre versiones.
- `src/assets/js/theme.js` (día/noche sin parpadeo) y `main.js` (paralaje, test, paletas, filtro del glosario, buscador, progreso de lectura, menú móvil, test de colorimetría, calculadora de forma de cara y combinador de colores).

## Añadir un artículo

1. Crea `src/content/es/<sección>/mi-articulo.md` (sección: `fashion`, `home`, `styles` o `guide`) con el front matter de los existentes (`title`, `seoTitle`, `description`, `date`, `tags`, `motif`, `keyword`, `faq`).
2. Crea sus traducciones en `src/content/<lang>/<sección>/<slug-localizado>.md` con `translationKey: mi-articulo`.
3. Enlaza otros artículos con `{% link "clave" %}` (también `hub:fashion`, `hub:home`, `hub:styles`, `hub:guide`, `glossary`, `quiz`, `palette`, `colortest`, `faceshape`, `colorwheel`): la URL se resuelve en el idioma de cada página.
4. `tags` deben existir en `topics.labels` de los diccionarios. Ejecuta `npm test`: comprueba hreflang recíproco, enlaces, longitudes, sitemap, feeds y redirecciones.

s.js`. Ejecuta `npm test` antes de publicar.

## Cloudflare Pages

- Build command: `npm run build` · Output: `_site` · Node: 22 (`.node-version`).
- Dominio: añade `boho-chic.net` y `www.boho-chic.net` como dominios personalizados y redirige `www` → apex con una regla de redirección.
- `_headers` marca las URLs `*.pages.dev` como `noindex` para evitar contenido duplicado.
