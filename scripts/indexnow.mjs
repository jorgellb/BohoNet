// Avisa a los buscadores que usan IndexNow (Bing, Yandex, Seznam, Naver…) de las
// páginas nuevas o cambiadas, para que no esperen a la próxima pasada del rastreador.
// Google no usa IndexNow: para Google basta con el sitemap enviado en Search Console.
//
//   npm run indexnow                  páginas del sitemap publicado con lastmod de los últimos 3 días
//   npm run indexnow -- --days 10     … de los últimos 10 días
//   npm run indexnow -- --all         todas las del sitemap (solo la primera vez; luego, lo cambiado)
//   npm run indexnow -- URL [URL…]    solo esas direcciones
//   npm run indexnow -- --dry-run     enseña qué mandaría, sin mandarlo
//
// Ejecútalo después de que Cloudflare Pages haya publicado el despliegue: la clave
// (src/static/<clave>.txt) tiene que estar ya en línea para que acepten el aviso.
import { readdirSync, readFileSync } from "node:fs";

const ORIGIN = "https://boho-chic.net";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const STATIC = new URL("../src/static/", import.meta.url);

const keyFile = readdirSync(STATIC).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("No encuentro la clave de IndexNow en src/static/<clave>.txt");
const key = readFileSync(new URL(keyFile, STATIC), "utf8").trim();
const keyLocation = `${ORIGIN}/${keyFile}`;

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const daysAt = args.indexOf("--days");
const days = daysAt >= 0 ? Number(args[daysAt + 1]) : 3;
const explicit = args.filter((a) => a.startsWith("http"));

async function sitemapUrls() {
  const xml = await (await fetch(`${ORIGIN}/sitemap.xml`)).text();
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  return [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)]
    .filter(([, , lastmod]) => args.includes("--all") || lastmod.slice(0, 10) >= since)
    .map(([, loc]) => loc);
}

const urls = explicit.length ? explicit : await sitemapUrls();
const foreign = urls.filter((u) => !u.startsWith(`${ORIGIN}/`));
if (foreign.length) throw new Error(`Solo se pueden avisar direcciones de ${ORIGIN}: ${foreign.join(", ")}`);
if (!urls.length) {
  console.log(`Nada que avisar: ninguna página del sitemap cambió en los últimos ${days} días.`);
  process.exit(0);
}

const live = await fetch(keyLocation).then((r) => (r.ok ? r.text() : "")).catch(() => "");
if (live.trim() !== key) throw new Error(`${keyLocation} todavía no sirve la clave: espera a que termine el despliegue.`);

console.log(`${urls.length} páginas${dryRun ? " (simulación, no se envía nada)" : ""}:`);
urls.forEach((u) => console.log(`  ${u}`));
if (dryRun) process.exit(0);

// El protocolo admite hasta 10 000 direcciones por envío.
for (let i = 0; i < urls.length; i += 10000) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(ORIGIN).host, key, keyLocation, urlList: urls.slice(i, i + 10000) }),
  });
  const why = { 200: "recibido", 202: "recibido; la clave se validará después", 400: "petición mal formada", 403: "clave no válida", 422: "alguna dirección no es del dominio", 429: "demasiados envíos: espera un rato" }[res.status] || (await res.text());
  console.log(`IndexNow → ${res.status} ${why}`);
  if (!res.ok) process.exitCode = 1;
}
