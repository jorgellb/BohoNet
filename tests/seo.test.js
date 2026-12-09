// Invariantes SEO y de calidad comprobadas sobre el sitio ya generado (_site).
// Ejecuta `npm test` (construye y después comprueba).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SITE = new URL("../_site/", import.meta.url).pathname;
const ORIGIN = "https://boho-chic.net";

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
  return { file, rel, html };
});
const indexable = pages.filter((p) => !/<meta name="robots" content="[^"]*noindex/.test(p.html));

const pick = (html, re) => (html.match(re) || [])[1];
const title = (html) => pick(html, /<title>([^<]*)<\/title>/);
const description = (html) => pick(html, /<meta name="description" content="([^"]*)"/);
const canonical = (html) => pick(html, /<link rel="canonical" href="([^"]*)"/);

test("hay páginas generadas", () => {
  assert.ok(pages.length >= 20, `solo ${pages.length} páginas`);
});

test("cada página tiene lang=es, un único h1, title y description en rango", () => {
  for (const { rel, html } of pages) {
    assert.match(html, /<html lang="es"/, `${rel}: falta lang`);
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

test("titles y descriptions únicos entre páginas indexables", () => {
  const seenT = new Map();
  const seenD = new Map();
  for (const { rel, html } of indexable) {
    const t = title(html);
    const d = description(html);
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
    if (/^\/(moda|hogar)\/[^/]+\/$/.test(rel)) {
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

test("robots.txt, feed, _headers, _redirects y manifest existen", () => {
  const robots = readFileSync(join(SITE, "robots.txt"), "utf8");
  assert.match(robots, new RegExp(`Sitemap: ${ORIGIN}/sitemap.xml`));
  assert.match(readFileSync(join(SITE, "feed.xml"), "utf8"), /<feed xmlns="http:\/\/www.w3.org\/2005\/Atom"/);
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

test("el feed Atom empieza por el artículo más reciente", () => {
  const feed = readFileSync(join(SITE, "feed.xml"), "utf8");
  const dates = [...feed.matchAll(/<entry>[\s\S]*?<updated>([^<]+)<\/updated>/g)].map((m) => Date.parse(m[1]));
  assert.ok(dates.length > 1, "feed sin entradas");
  for (let i = 1; i < dates.length; i++) assert.ok(dates[i - 1] >= dates[i], "el feed no está en orden descendente");
});
