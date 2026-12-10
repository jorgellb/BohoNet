# Boho Chic — boho-chic.net

Portal multilingüe (es, en, fr, de, it, pt) de moda, hogar y estilos boho chic construido con [Eleventy 3](https://www.11ty.dev/) y desplegado en Cloudflare Pages.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local con recarga en `http://localhost:8080` |
| `npm run build` | Build de producción en `_site/` (HTML minificado, imágenes OG, iconos) |
| `npm test` | Build + comprobaciones SEO automáticas (`tests/seo.test.js`) |
| `npm run deploy` | Build y subida a Cloudflare Pages con Wrangler |
| `npm run indexnow` | Avisa por IndexNow (Bing, Yandex, Seznam, Naver) de las páginas del sitemap publicado cambiadas en los últimos 3 días. Admite `--days N`, `--all`, URLs sueltas y `--dry-run` |

## Estructura

- `src/content/<lang>/<fashion|home|styles|guide>/*.md` — artículos. Cada traducción lleva `translationKey` (el slug español) y su propio slug localizado; el idioma, la sección y la URL salen de la ruta (`src/content/content.11tydata.js`).
- `lib/i18n.js` — idiomas, segmentos de URL por idioma (`/moda/`, `/en/fashion/`, `/fr/mode/`…) y `route()`.
- `src/_data/i18n/<lang>.json` — todos los textos de la interfaz, títulos y descripciones de las páginas de sistema, test y paletas. Todos los idiomas deben tener las mismas claves que `es.json` (lo comprueba `npm test`). En desarrollo, una clave que falte se rellena con el español para que el build no se pare; en producción no.
- `src/_data/glossary/<lang>.json` — glosario (37 términos) por idioma.
- `src/pages/` — páginas paginadas por idioma: portada, secciones, temas, glosario, test de estilo, generador de paletas, búsqueda, 404, feeds e índices de búsqueda.
- `lib/motifs.js` — ilustraciones SVG animadas (pluma, atrapasueños, macramé, pampa, sol, luna, sillón, planta, alfombra, arco, sombrero, joyas, vestido, farol, concha, flor).
- `lib/palettes.js` — colores del generador de paletas y orden de estilos del test.
- `lib/diagrams.js` — láminas SVG de la Guía de estilo (estaciones de color, formas de cara, siluetas, escotes, collares, trenzas, círculo cromático…). Se insertan en Markdown con `{% diagram "nombre" %}` o `{% diagram "nombre", "arg" %}`; los textos salen de `diagrams` en `src/_data/i18n/<idioma>.json`. Algunas son interactivas (prueba del pañuelo, largos de falda, look por capas, estaciones, collares, regla de tercios, armario cápsula): sin JavaScript se ven estáticas y `main.js` (apartado 5c) activa sus mandos. Las animaciones en bucle se paran tras unas pocas repeticiones.
- `lib/og.js` — imágenes Open Graph 1200×630 por página e idioma.
- `lib/pins.js` — imágenes para Pinterest de 1000×1500: una por lámina (`/pins/<lang>/dg-<nombre>[-arg].png`, con el botón «Guardar en Pinterest» bajo cada lámina) y una por artículo de la guía (`/pins/<lang>/<slug>.png`). El texto se convierte en trazados con opentype.js (carácter a carácter, sin ligaduras) y se guardan en caché en `.cache/pins`.
- `lib/sizes.js` — tablas del conversor de tallas (ropa de mujer y de hombre, calzado y anillos) con sus medidas. Las equivalencias salen de fórmulas coherentes entre sí y se presentan como orientativas.
- `lib/wardrobe.js` — las 21 prendas del armario cápsula interactivo (grupo, temporadas e icono SVG) y el armario de partida.
- `lib/moodboard.js` — estancias, piezas y texturas del creador de moodboards. Las ilustraciones salen de `lib/motifs.js` pintadas con colores testigo (`#00F001`…) que el navegador sustituye por los de la paleta elegida.
- `src/_data/guideRoute.js` — el recorrido de la guía en 7 pasos (artículos y herramientas de cada paso, más los artículos extra). Alimenta la barra «Paso X de 7» de cada artículo, los enlaces anterior/siguiente y el mapa de la portada de la guía.
- `lib/schema.js` — grafo JSON-LD con `inLanguage` y `workTranslation` entre versiones.
- `src/assets/js/theme.js` (día/noche sin parpadeo) y `main.js` (paralaje, test, paletas, filtro del glosario, buscador, progreso de lectura, menú móvil, test de colorimetría, calculadoras de forma de cara, silueta y contraste, combinador de colores, perfil de estilo y recorrido, carta de color descargable, conversor de tallas, armario cápsula y moodboards).

## Cookies y consentimiento

La web no instala cookies ni carga servicios de terceros. Todo lo que guarda va al `localStorage` del navegador, y la cajita de cookies (`src/_includes/partials/consent.njk`; lógica en `main.js`, apartados 0 y 0b) lo separa así:

| Clave | Categoría | Permiso |
|---|---|---|
| `boho-consent` | Necesaria: la propia elección `{v, t, personal}`; caduca a los 12 meses | No |
| `boho-theme` | Necesaria: modo día/noche elegido | No |
| `boho-profile`, `boho-read` | Personalización | Sí: sin permiso no se leen ni se escriben, y al retirarlo se borran |

Rechazar y Aceptar tienen el mismo estilo (lo comprueba `npm test`), y «Configurar» abre la ventana con el interruptor de Personalización, apagado por defecto. Se puede cambiar la elección desde «Configurar cookies» en el pie de página o desde la política de cookies (`src/pages/cookies.njk`, textos en `consent` de los diccionarios). Sin permiso, las calculadoras dan el resultado y ofrecen «Guardar en mi perfil»: pulsarlo cuenta como dar permiso. Cloudflare Web Analytics (sin cookies, no necesita permiso) se carga solo en el build de producción con el token de `src/_data/site.js`; la inyección automática de Cloudflare está desactivada para que no se cargue dos veces. Si añades un servicio o una categoría, sube `CONSENT_V` en `main.js` para volver a preguntar, y actualiza la tabla de la política.

## Perfil de estilo

Los resultados de las pruebas (estación de color, forma de cara, silueta y contraste) y las prendas marcadas en el armario cápsula se guardan solo en el navegador, y solo con permiso de Personalización, en `localStorage['boho-profile']`; las guías leídas, en `localStorage['boho-read']`. La página «Mi perfil de estilo» (`noindex`) los reúne, propone lecturas y genera un fondo de pantalla 1080×1920 con la paleta. En las láminas, los elementos con `data-mine="campo:valor"` se marcan con «Tú» cuando coinciden con el perfil.

## Añadir un artículo

1. Crea `src/content/es/<sección>/mi-articulo.md` (sección: `fashion`, `home`, `styles` o `guide`) con el front matter de los existentes (`title`, `seoTitle`, `description`, `date`, `tags`, `motif`, `keyword`, `faq`).
2. Crea sus traducciones en `src/content/<lang>/<sección>/<slug-localizado>.md` con `translationKey: mi-articulo`.
3. Enlaza otros artículos con `{% link "clave" %}` (también `hub:fashion`, `hub:home`, `hub:styles`, `hub:guide`, `glossary`, `quiz`, `palette`, `colortest`, `faceshape`, `bodyshape`, `contrast`, `colorwheel`, `sizes`, `capsule`, `moodboard`, `profile`, `cookies`): la URL se resuelve en el idioma de cada página.
4. `tags` deben existir en `topics.labels` de los diccionarios. Si es de la guía, añade su clave a un paso (o a `extras`) en `src/_data/guideRoute.js`.
5. Ejecuta `npm test`: comprueba hreflang recíproco, enlaces, longitudes, sitemap, feeds, redirecciones, diccionarios, imágenes de Pinterest y recorrido de la guía.

## Cloudflare Pages

- Build command: `npm run build` · Output: `_site` · Node: 22 (`.node-version`).
- Dominio: añade `boho-chic.net` y `www.boho-chic.net` como dominios personalizados y redirige `www` → apex con una regla de redirección.
- `_headers` marca las URLs `*.pages.dev` como `noindex` para evitar contenido duplicado.
- TLS mínimo 1.2 en la zona. Crawler Hints solo se activa desde el panel y no aporta aquí (el HTML de Pages no pasa por la caché), así que se usa IndexNow: la clave está en `src/static/<clave>.txt` y, tras cada despliegue con páginas nuevas, basta `npm run indexnow`.

## Buscadores

- Google Search Console: añade la propiedad de dominio `boho-chic.net` (verificación por registro TXT en Cloudflare) y envía `https://boho-chic.net/sitemap.xml`. El sitemap ya lleva las alternativas `hreflang` de los 6 idiomas.
- Bing Webmaster Tools: puede importar la propiedad y el sitemap directamente desde Search Console. Bing recibe además los avisos de IndexNow.
