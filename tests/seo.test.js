// Invariantes SEO y de calidad comprobadas sobre el sitio ya generado (_site).
// Ejecuta `npm test` (construye y después comprueba).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SITE = new URL("../_site/", import.meta.url).pathname;
const ORIGIN = "https://boho-chic.net";
const LANGS = ["es", "en", "fr", "de", "it", "pt"];
const langOf = (rel) => (rel.match(/^\/(en|fr|de|it|pt)\//) || [, "es"])[1];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const htmlFiles = walk(SITE).filter((f) => f.endsWith(".html"));
const pages = htmlFiles.map((file) => {
  const html = readFileSync(file, "utf8");
  const rel = "/" + relative(SITE, file).replace(/index\.html$/, "");
  return { file, rel, html, lang: langOf(rel) };
});
const indexable = pages.filter((p) => !/<meta name="robots" content="[^"]*noindex/.test(p.html));

const decode = (s) => s?.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const pick = (html, re) => decode((html.match(re) || [])[1]);
const title = (html) => pick(html, /<title>([^<]*)<\/title>/);
const description = (html) => pick(html, /<meta name="description" content="([^"]*)"/);
const canonical = (html) => pick(html, /<link rel="canonical" href="([^"]*)"/);

test("hay páginas generadas", () => {
  assert.ok(pages.length >= 20, `solo ${pages.length} páginas`);
});

test("cada página declara el lang de su URL, un único h1, title y description en rango", () => {
  for (const { rel, html, lang } of pages) {
    assert.match(html, new RegExp(`<html lang="${lang}"`), `${rel}: lang no coincide con ${lang}`);
    const h1s = html.match(/<h1[\s>]/g) || [];
    assert.equal(h1s.length, 1, `${rel}: ${h1s.length} h1`);
    const t = title(html);
    assert.ok(t && t.length >= 15 && t.length <= 70, `${rel}: title "${t}" (${t?.length})`);
    const d = description(html);
    assert.ok(d && d.length >= 70 && d.length <= 170, `${rel}: description (${d?.length})`);
  }
});

test("canonical absoluto con barra final y og:image existente", () => {
  for (const { rel, html } of indexable) {
    const c = canonical(html);
    assert.equal(c, ORIGIN + rel, `${rel}: canonical ${c}`);
    const og = pick(html, /<meta property="og:image" content="([^"]*)"/);
    assert.ok(og?.startsWith(ORIGIN + "/"), `${rel}: og:image ${og}`);
    const ogPath = join(SITE, og.slice(ORIGIN.length));
    assert.ok(existsSync(ogPath), `${rel}: no existe ${ogPath}`);
  }
});

test("titles y descriptions únicos entre páginas indexables del mismo idioma", () => {
  const seenT = new Map();
  const seenD = new Map();
  for (const { rel, html, lang } of indexable) {
    const t = `${lang}:${title(html)}`;
    const d = `${lang}:${description(html)}`;
    assert.ok(!seenT.has(t), `title duplicado: ${rel} y ${seenT.get(t)}`);
    assert.ok(!seenD.has(d), `description duplicada: ${rel} y ${seenD.get(d)}`);
    seenT.set(t, rel);
    seenD.set(d, rel);
  }
});

test("todo JSON-LD es JSON válido y los artículos declaran BlogPosting y BreadcrumbList", () => {
  for (const { rel, html } of pages) {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(blocks.length >= 1, `${rel}: sin JSON-LD`);
    const types = blocks.flatMap(([, json]) => {
      const data = JSON.parse(json);
      return (data["@graph"] || [data]).map((n) => n["@type"]);
    });
    if (/<meta property="og:type" content="article"/.test(html)) {
      assert.ok(types.includes("BlogPosting"), `${rel}: falta BlogPosting`);
      assert.ok(types.includes("BreadcrumbList"), `${rel}: falta BreadcrumbList`);
    }
  }
});

test("los enlaces internos apuntan a páginas existentes", () => {
  for (const { rel, html } of pages) {
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
      const target = href.endsWith("/") ? join(SITE, href, "index.html") : join(SITE, href);
      assert.ok(existsSync(target), `${rel}: enlace roto ${href}`);
    }
  }
});

test("las imágenes tienen alt", () => {
  for (const { rel, html } of pages) {
    for (const [tag] of html.matchAll(/<img [^>]*>/g)) {
      assert.match(tag, /alt="/, `${rel}: img sin alt ${tag}`);
    }
  }
});

test("sitemap.xml lista todas las páginas indexables y ninguna noindex", () => {
  const sitemap = readFileSync(join(SITE, "sitemap.xml"), "utf8");
  const locs = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  for (const { rel } of indexable) assert.ok(locs.has(ORIGIN + rel), `sitemap sin ${rel}`);
  assert.equal(locs.size, indexable.length, "el sitemap contiene URLs no indexables");
});

test("robots.txt, feeds, _headers, _redirects y manifest existen", () => {
  const robots = readFileSync(join(SITE, "robots.txt"), "utf8");
  assert.match(robots, new RegExp(`Sitemap: ${ORIGIN}/sitemap.xml`));
  for (const l of LANGS) {
    const prefix = l === "es" ? "" : `${l}/`;
    assert.match(readFileSync(join(SITE, prefix + "feed.xml"), "utf8"), new RegExp(`<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${l}"`));
  }
  for (const f of ["_headers", "_redirects", "site.webmanifest", "404.html"]) {
    assert.ok(existsSync(join(SITE, f)), `falta ${f}`);
  }
});

test("el último elemento de BreadcrumbList es la propia página", () => {
  for (const { rel, html } of indexable) {
    const [, json] = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const crumbs = JSON.parse(json)["@graph"].find((n) => n["@type"] === "BreadcrumbList");
    if (!crumbs) continue;
    const last = crumbs.itemListElement.at(-1);
    assert.equal(last.item, ORIGIN + rel, `${rel}: la miga final apunta a ${last.item}`);
  }
});

test("cada feed Atom empieza por el artículo más reciente y solo lista su idioma", () => {
  for (const l of LANGS) {
    const feed = readFileSync(join(SITE, l === "es" ? "feed.xml" : `${l}/feed.xml`), "utf8");
    const dates = [...feed.matchAll(/<published>([^<]+)<\/published>/g)].map((m) => Date.parse(m[1]));
    assert.ok(dates.length > 1, `${l}: feed sin entradas`);
    for (let i = 1; i < dates.length; i++) assert.ok(dates[i - 1] >= dates[i], `${l}: el feed no está en orden descendente`);
    for (const [, href] of feed.matchAll(/<entry>[\s\S]*?<link href="([^"]+)"/g)) {
      assert.equal(langOf(href.slice(ORIGIN.length)), l, `${l}: el feed incluye ${href}`);
    }
  }
});

// ---------- Internacionalización ----------
const hreflangs = (html) => [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(([, hl, href]) => ({ hl, href }));
const byUrl = new Map(pages.map((p) => [ORIGIN + p.rel, p]));

test("hreflang: recíproco, incluye la propia página, x-default y apunta a páginas indexables del idioma correcto", () => {
  let withAlts = 0;
  for (const { rel, html, lang } of indexable) {
    const alts = hreflangs(html);
    if (!alts.length) continue;
    withAlts++;
    const self = ORIGIN + rel;
    assert.ok(alts.some((a) => a.hl === lang && a.href === self), `${rel}: falta hreflang a sí misma`);
    assert.ok(alts.some((a) => a.hl === "x-default"), `${rel}: falta x-default`);
    for (const { hl, href } of alts) {
      if (hl === "x-default") continue;
      const target = byUrl.get(href);
      assert.ok(target, `${rel}: hreflang ${hl} a página inexistente ${href}`);
      assert.equal(target.lang, hl, `${rel}: hreflang ${hl} apunta a página en ${target.lang}`);
      assert.ok(!/<meta name="robots" content="[^"]*noindex/.test(target.html), `${rel}: hreflang a página noindex ${href}`);
      assert.ok(hreflangs(target.html).some((a) => a.href === self), `${rel}: ${href} no enlaza de vuelta`);
    }
  }
  assert.ok(withAlts > 200, `solo ${withAlts} páginas con hreflang`);
});

test("cada artículo existe en los 6 idiomas", () => {
  const articles = indexable.filter((p) => /<meta property="og:type" content="article"/.test(p.html));
  for (const l of LANGS) {
    const n = articles.filter((p) => p.lang === l).length;
    assert.equal(n, articles.length / LANGS.length, `${l}: ${n} artículos`);
  }
  for (const { rel, html } of articles) {
    assert.equal(hreflangs(html).filter((a) => a.hl !== "x-default").length, LANGS.length, `${rel}: no enlaza los 6 idiomas`);
  }
});

test("los enlaces internos de una página traducida se quedan en su idioma (salvo el selector de idioma)", () => {
  for (const { rel, html, lang } of pages) {
    if (lang === "es") continue;
    for (const [tag, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)"[^>]*>/g)) {
      if (/hreflang=/.test(tag)) continue;
      assert.ok(href.startsWith(`/${lang}/`), `${rel}: enlace fuera de su idioma ${href}`);
    }
  }
});

test("el sitemap declara alternativas hreflang", () => {
  const sitemap = readFileSync(join(SITE, "sitemap.xml"), "utf8");
  assert.match(sitemap, /xmlns:xhtml="http:\/\/www.w3.org\/1999\/xhtml"/);
  const n = (sitemap.match(/<xhtml:link rel="alternate" hreflang="x-default"/g) || []).length;
  assert.ok(n > 200, `solo ${n} URLs con alternativas`);
});

test("cada idioma tiene su índice de búsqueda con sus artículos", () => {
  for (const l of LANGS) {
    const idx = JSON.parse(readFileSync(join(SITE, l === "es" ? "search-index.json" : `${l}/search-index.json`), "utf8"));
    assert.ok(idx.length >= 30, `${l}: ${idx.length} entradas`);
    for (const e of idx) assert.equal(langOf(e.url), l, `${l}: el índice incluye ${e.url}`);
  }
});

test("cada redirección de _redirects apunta a una página existente", () => {
  const lines = readFileSync(join(SITE, "_redirects"), "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#"));
  for (const line of lines) {
    const [from, to, code] = line.trim().split(/\s+/);
    assert.equal(code, "301", `${from}: código ${code}`);
    const target = to.endsWith("/") ? join(SITE, to, "index.html") : join(SITE, to);
    assert.ok(existsSync(target), `${from} → ${to} no existe`);
  }
});

test("llms.txt resume el sitio con enlaces válidos en los 6 idiomas", () => {
  const txt = readFileSync(join(SITE, "llms.txt"), "utf8");
  assert.match(txt, /^# Boho Chic/);
  for (const [, url] of txt.matchAll(/\]\((https:\/\/boho-chic\.net[^)]*)\)/g)) {
    assert.ok(byUrl.has(url), `llms.txt enlaza a ${url}, que no existe`);
  }
  for (const l of LANGS) assert.ok(txt.includes(`## `), "faltan secciones");
});

test("el selector de idioma lleva a la misma página en cada idioma", () => {
  for (const { rel, html, lang } of pages) {
    const sw = html.match(/<details class="lang-switch">([\s\S]*?)<\/details>/);
    assert.ok(sw, `${rel}: sin selector de idioma`);
    const links = Object.fromEntries([...sw[1].matchAll(/<a href="([^"]+)" hreflang="([^"]+)"/g)].map(([, href, hl]) => [hl, href]));
    assert.deepEqual(Object.keys(links).sort(), [...LANGS].sort(), `${rel}: faltan idiomas en el selector`);
    if (!rel.endsWith("404.html")) assert.equal(links[lang], rel, `${rel}: su propio idioma no apunta a sí misma`);
    for (const { hl, href } of hreflangs(html)) {
      if (hl !== "x-default") assert.equal(ORIGIN + links[hl], href, `${rel}: el selector ${hl} lleva a ${links[hl]}, no a ${href}`);
    }
    for (const [hl, href] of Object.entries(links)) {
      const target = href.endsWith("/") ? join(SITE, href, "index.html") : join(SITE, href);
      assert.ok(existsSync(target), `${rel}: selector ${hl} roto (${href})`);
      assert.equal(langOf(href), hl, `${rel}: el selector ${hl} lleva a una página en ${langOf(href)}`);
    }
  }
});

test("los scripts llevan huella de versión que coincide con su contenido", async () => {
  const { createHash } = await import("node:crypto");
  const html = readFileSync(join(SITE, "index.html"), "utf8");
  for (const name of ["main", "theme"]) {
    const v = pick(html, new RegExp(`src="/assets/js/${name}\\.js\\?v=([0-9a-f]+)"`));
    const hash = createHash("sha1").update(readFileSync(join(SITE, `assets/js/${name}.js`))).digest("hex").slice(0, 10);
    assert.equal(v, hash, `${name}.js sin huella o desactualizada`);
  }
});

test("guía de estilo: diagramas renderizados, accesibles y sin textos vacíos", () => {
  const guide = pages.filter((p) => /<figure class="dg /.test(p.html));
  assert.ok(guide.length >= 19 * 6, `solo ${guide.length} páginas con diagramas`);
  for (const { rel, html } of pages) {
    assert.ok(!html.includes("{% diagram"), `${rel}: shortcode de diagrama sin procesar`);
    for (const [fig] of html.matchAll(/<figure class="dg [\s\S]*?<\/figure>/g)) {
      if (fig.includes("dg-cells-fig")) assert.match(fig, /^<figure[^>]+role="group" aria-labelledby="(dg\d+)"[\s\S]*<figcaption id="\1">[^<]{10,}<\/figcaption>/, `${rel}: lámina de figuras sin nombre accesible`);
      else assert.match(fig, /<svg[^>]+role="img"[^>]+aria-labelledby="(dg\d+)"[\s\S]*<title id="\1">[^<]{10,}<\/title>/, `${rel}: diagrama sin título accesible`);
      assert.match(fig, /<figcaption[^>]*>[^<]{10,}<\/figcaption>/, `${rel}: diagrama sin pie`);
      assert.ok(!/<(text|span)\b[^>]*>(undefined|null)?<\/\1>|undefined|NaN/.test(fig), `${rel}: diagrama con texto vacío o valores rotos`);
    }
    const ids = [...html.matchAll(/ id="(dg[^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${rel}: ids de diagrama repetidos`);
  }
});

test("herramientas de la guía: existen en los 6 idiomas con su WebApplication", () => {
  for (const marker of ["data-colortest", "data-faceshape", "data-colorwheel", "data-bodyshape", "data-contrast", "data-sizes", "data-capsule", "data-moodboard"]) {
    const found = pages.filter((p) => p.html.includes(marker));
    assert.deepEqual(found.map((p) => p.lang).sort(), [...LANGS].sort(), `${marker}: no está en todos los idiomas`);
    for (const { rel, html } of found) assert.ok(html.includes('"@type":"WebApplication"') || html.includes('"@type": "WebApplication"'), `${rel}: sin WebApplication`);
  }
});

test("perfil de estilo: existe en los 6 idiomas y no se indexa", () => {
  const found = pages.filter((p) => p.html.includes("data-profile>") || p.html.includes("data-profile "));
  assert.deepEqual(found.map((p) => p.lang).sort(), [...LANGS].sort(), "el perfil no está en todos los idiomas");
  for (const { rel, html } of found) {
    assert.match(html, /<meta name="robots" content="[^"]*noindex/, `${rel}: el perfil debería ser noindex`);
    assert.match(html, /<script type="application\/json" data-pf-data>\{[\s\S]*?"palettes"/, `${rel}: faltan los datos del perfil`);
  }
});

test("diccionarios: todos los idiomas tienen las mismas claves que el español", () => {
  const I18N = new URL("../src/_data/i18n/", import.meta.url).pathname;
  // Claves propias de un idioma (en alemán las estaciones conservan la mayúscula).
  const OWN = { de: ["diagrams.seasonPalette.lowercase"] };
  const shape = (o, p = "") => Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" && !Array.isArray(v) ? shape(v, `${p}${k}.`) : [`${p}${k}${Array.isArray(v) ? `[${v.length}]` : ""}`]);
  const es = shape(JSON.parse(readFileSync(join(I18N, "es.json"), "utf8")));
  for (const l of LANGS.filter((x) => x !== "es")) {
    const own = new Set(OWN[l] || []);
    const keys = shape(JSON.parse(readFileSync(join(I18N, `${l}.json`), "utf8"))).filter((k) => !own.has(k));
    const set = new Set(keys);
    const missing = es.filter((k) => !set.has(k));
    const extra = keys.filter((k) => !es.includes(k));
    assert.deepEqual({ missing, extra }, { missing: [], extra: [] }, `${l}.json no coincide con es.json`);
  }
});

const pngSize = (file) => { const b = readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("Pinterest: cada lámina y cada artículo de la guía enlazan a una imagen 1000×1500 que existe", () => {
  const seen = new Set();
  let n = 0;
  for (const { rel, html } of pages) {
    for (const [, href] of html.matchAll(/<a class="(?:dg-pin|btn btn-line pin-btn)" href="([^"]+)"/g)) {
      const url = new URL(decode(href));
      assert.equal(url.origin + url.pathname, "https://www.pinterest.com/pin/create/button/", `${rel}: enlace de Pinterest mal formado`);
      assert.equal(url.searchParams.get("url"), ORIGIN + rel, `${rel}: el pin no apunta a la propia página`);
      assert.ok((url.searchParams.get("description") || "").length > 10, `${rel}: pin sin descripción`);
      const media = url.searchParams.get("media");
      assert.ok(media?.startsWith(`${ORIGIN}/pins/`), `${rel}: imagen del pin fuera de /pins/`);
      const file = join(SITE, media.slice(ORIGIN.length));
      assert.ok(existsSync(file), `${rel}: falta ${media}`);
      if (!seen.has(file)) { seen.add(file); assert.deepEqual(pngSize(file), [1000, 1500], `${media}: tamaño incorrecto`); }
      n++;
    }
  }
  assert.ok(n >= 19 * 6 * 2, `solo ${n} enlaces de Pinterest`);
});

test("recorrido de la guía: cada artículo lleva su barra de pasos y el mapa de la portada los enlaza todos", () => {
  for (const l of LANGS) {
    const articles = pages.filter((p) => p.lang === l && p.html.includes('<nav class="route-bar'));
    const hub = pages.find((p) => p.lang === l && p.html.includes('id="recorrido"'));
    assert.ok(hub, `${l}: la portada de la guía no tiene el mapa del recorrido`);
    const keys = new Set([...hub.html.matchAll(/data-read-key="([^"]+)"/g)].map((m) => m[1]));
    assert.equal(articles.length, 19, `${l}: ${articles.length} artículos con barra de pasos`);
    assert.equal(keys.size, articles.length, `${l}: el mapa enlaza ${keys.size} guías de ${articles.length}`);
    for (const { rel, html } of articles) {
      assert.equal((html.match(/<li[^>]*data-step-keys=/g) || []).length, 7, `${rel}: la barra no tiene 7 pasos`);
      assert.ok((html.match(/aria-current="step"/g) || []).length <= 1, `${rel}: más de un paso actual`);
      assert.match(html, /<nav class="route-next"/, `${rel}: falta anterior/siguiente`);
    }
  }
});

test("cookies: cada página lleva la cajita (Rechazar y Aceptar con el mismo peso) y enlaza la política de su idioma", () => {
  const policy = Object.fromEntries(pages.filter((p) => p.html.includes('class="prose ck-policy"')).map((p) => [p.lang, p.rel]));
  assert.deepEqual(Object.keys(policy).sort(), [...LANGS].sort(), "la política de cookies no está en todos los idiomas");
  for (const rel of Object.values(policy)) assert.ok(!indexable.some((p) => p.rel === rel), `${rel}: la política debería ser noindex`);
  for (const { rel, html, lang } of pages.filter((p) => p.html.includes("<body"))) {
    const box = html.match(/<section class="cookie-box"[\s\S]*?<\/section>/)?.[0];
    assert.ok(box, `${rel}: falta la cajita de cookies`);
    assert.match(box, / hidden[ >]/, `${rel}: la cajita debe empezar oculta (sin JavaScript no se guarda nada)`);
    const cls = (v) => box.match(new RegExp(`<button type="button" class="([^"]+)" data-consent-set="${v}"`))?.[1];
    assert.ok(cls("reject") && cls("reject") === cls("accept"), `${rel}: Rechazar y Aceptar deben tener el mismo estilo`);
    assert.match(box, /data-consent-open/, `${rel}: falta Configurar`);
    assert.ok(box.includes(`href="${policy[lang]}"`), `${rel}: la cajita no enlaza la política de su idioma`);
    assert.match(html, /<dialog class="cookie-dialog"[\s\S]*?data-consent-personal[\s\S]*?<\/dialog>/, `${rel}: falta la ventana de configuración`);
    assert.ok(!/<input[^>]*data-consent-personal[^>]*checked/.test(html), `${rel}: Personalización no puede venir marcada`);
    assert.ok(html.includes(`<p class="footer-legal"><a href="${policy[lang]}">`), `${rel}: el pie no enlaza la política`);
    // La política dice que se usa Cloudflare Web Analytics: el script debe estar, una sola vez.
    assert.equal((html.match(/static\.cloudflareinsights\.com\/beacon\.min\.js/g) || []).length, 1, `${rel}: falta (o se repite) Cloudflare Web Analytics`);
  }
});

const jsonIn = (html, attr) => JSON.parse(decode((html.match(new RegExp(`<script type="application/json" ${attr}>([\\s\\S]*?)</script>`)) || [])[1] || "null"));

test("conversor de tallas: las 4 tablas completas en los 6 idiomas, con decimales del idioma", () => {
  const found = pages.filter((p) => p.html.includes("data-sizes"));
  assert.deepEqual(found.map((p) => p.lang).sort(), [...LANGS].sort());
  for (const { rel, html, lang } of found) {
    const tables = [...html.matchAll(/<table class="fs-table sz-table"[\s\S]*?<\/table>/g)].map((m) => m[0]);
    assert.deepEqual(tables.map((t) => (t.match(/<tr>/g) || []).length), [11, 8, 13, 16], `${rel}: filas de las tablas`);
    for (const t of tables) assert.ok(!/undefined|NaN|<td><\/td>/.test(t), `${rel}: celda vacía o rota`);
    // El largo del pie de la talla 36 (22,7 cm) se escribe como en cada idioma.
    assert.ok(tables[2].includes(lang === "en" ? "22.7" : "22,7"), `${rel}: separador decimal`);
    const data = jsonIn(html, "data-sz-data");
    assert.ok(data?.tables?.rings?.rows?.length === 15 && data.results.women.top.includes("{size}"), `${rel}: faltan los datos del conversor`);
  }
});

test("armario cápsula: 21 prendas con icono y nombre, y la guía enlazada, en los 6 idiomas", () => {
  const found = pages.filter((p) => p.html.includes("data-capsule"));
  assert.deepEqual(found.map((p) => p.lang).sort(), [...LANGS].sort());
  for (const { rel, html } of found) {
    const items = [...html.matchAll(/<label class="cap-item">([\s\S]*?)<\/label>/g)].map((m) => m[1]);
    assert.equal(items.length, 21, `${rel}: prendas`);
    for (const it of items) assert.match(it, /<svg class="w-ico"[\s\S]*<span class="cap-name">[^<]{3,}<\/span>/, `${rel}: prenda sin icono o sin nombre`);
    assert.match(html, /data-starter="[a-z ]+"/, `${rel}: falta el armario de partida`);
  }
});

test("creador de moodboards: estancias, paletas, materiales e ilustraciones completos", () => {
  const found = pages.filter((p) => p.html.includes("data-moodboard"));
  assert.deepEqual(found.map((p) => p.lang).sort(), [...LANGS].sort());
  for (const { rel, html } of found) {
    const d = jsonIn(html, "data-mb-data");
    assert.ok(d, `${rel}: faltan los datos`);
    assert.equal(d.rooms.length, 6); assert.equal(d.palettes.length, 6); assert.equal(d.materials.length, 10); assert.equal(d.elements.length, 14);
    for (const r of d.rooms) assert.ok(d.motifs[r.motif] && r.name, `${rel}: estancia ${r.id}`);
    for (const e of d.elements) assert.ok(d.motifs[e.id] && e.name, `${rel}: pieza ${e.id}`);
    for (const m of d.materials) assert.ok(m.name && m.pattern.includes(`id="mt-${m.id}"`), `${rel}: material ${m.id}`);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(d)), `${rel}: valores rotos`);
    // Cada ilustración usa solo colores testigo que el navegador sabe sustituir.
    const known = new Set(Object.values(d.sentinels));
    for (const [n, svg] of Object.entries(d.motifs)) for (const hex of svg.match(/#00F0\d\d/g) || []) assert.ok(known.has(hex), `${rel}: ${n} usa ${hex}`);
  }
});

test("test de colorimetría: cada resultado ofrece su carta de color descargable", () => {
  const found = pages.filter((p) => p.html.includes("data-colortest"));
  for (const { rel, html } of found) {
    assert.equal((html.match(/data-ct-card/g) || []).length, 4, `${rel}: botones de la carta`);
    const d = jsonIn(html, "data-ct-data");
    assert.ok(d && ["spring", "summer", "autumn", "winter"].every((k) => d.seasons[k]?.wear.length === 10) && d.title && d.wear && d.avoid, `${rel}: datos de la carta`);
  }
});

test("ningún texto sale escapado dos veces (apóstrofos y comillas legibles en títulos y descripciones)", () => {
  const bad = pages.filter((p) => /&amp;(#39|#x27|quot|amp|lt|gt);/.test(p.html)).map((p) => p.rel);
  assert.deepEqual(bad, []);
});
