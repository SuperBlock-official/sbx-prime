/*
  Post-build prerender: static HTML for crawlers.

  The app is a client-rendered SPA. Googlebot runs JavaScript, but most AI
  search and assistant crawlers (GPTBot, ClaudeBot, PerplexityBot and others)
  and social scrapers do not, so a bare SPA shows them an empty page. This:
    1. builds a server bundle of the app (Vite SSR) into dist-ssr/,
    2. renders every route to HTML and writes dist/<route>/index.html with the
       full page content plus the page's own title, description, canonical,
       robots, Open Graph / Twitter tags and JSON-LD (taken from its <Seo>),
    3. generates dist/sitemap.xml from the same route inventory.
  The browser still boots the SPA normally on top of the static markup.
  The build fails if any page renders thin or without its <Seo> / <h1>.
*/
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

const SITE = "https://www.sbxprime.com";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const dist = path.join(root, "dist");
const ssrOut = path.join(root, "dist-ssr");

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ldScript = (obj) =>
  `<script type="application/ld+json" data-page-ld="true">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

function headTags(seo) {
  const url = SITE + seo.path;
  const img = String(seo.image || "/og.jpg").startsWith("http") ? seo.image : SITE + (seo.image || "/og.jpg");
  const robots = seo.noindex
    ? "noindex, follow"
    : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";
  const ld = seo.jsonLd ? (Array.isArray(seo.jsonLd) ? seo.jsonLd : [seo.jsonLd]) : [];
  return [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<meta property="og:type" content="${esc(seo.type || "website")}" />`,
    `<meta property="og:site_name" content="SBX Prime" />`,
    `<meta property="og:locale" content="en_GB" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    ...ld.map(ldScript),
  ].join("\n    ");
}

// Strip the template's default SEO tags; each page's own tags replace them.
const baseTemplate = (tpl) =>
  tpl
    .replace(/<title>[\s\S]*?<\/title>\s*/, "")
    .replace(/<!--\s*Open Graph[\s\S]*?-->\s*/, "")
    .replace(/<meta\s+(?:name|property)="(?:description|og:[^"]+|twitter:[^"]+)"[\s\S]*?\/>\s*/g, "");

const renderPage = (tpl, html, seo) =>
  tpl
    .replace(/(<meta name="viewport"[^>]*\/>)/, `$1\n    ${headTags(seo)}`)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`);

const textLength = (html) =>
  html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().length;

// 1) Template from the fresh client build (kept in memory; "/" overwrites the file).
const tpl = baseTemplate(await readFile(path.join(dist, "index.html"), "utf8"));

// 2) Server bundle of the app.
await build({
  root,
  logLevel: "warn",
  build: {
    ssr: "src/entry-server.jsx",
    outDir: ssrOut,
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "entry-server.mjs" } },
  },
});
const { render, ROUTES } = await import(pathToFileURL(path.join(ssrOut, "entry-server.mjs")).href);

// 3) Render every route; collect failures and fail the build on any.
const pages = [];
const failures = [];
// The not-found page, served by nginx with a real 404 status (error_page).
let notFoundPage = null;
try {
  const { html, seo } = render("/__sbx-not-found__");
  if (!seo?.noindex || !/<h1[\s>]/.test(html)) throw new Error("404 page must be noindex with an <h1>");
  notFoundPage = renderPage(tpl, html, seo);
} catch (e) {
  failures.push(`404 page: ${e.message}`);
}
for (const r of ROUTES) {
  try {
    const { html, seo } = render(r.path);
    if (!seo) throw new Error("no <Seo> rendered");
    const len = textLength(html);
    const hasH1 = /<h1[\s>]/.test(html);
    if (len < 300 || !hasH1) throw new Error(`thin render (text=${len} chars, h1=${hasH1})`);
    pages.push({ ...r, out: renderPage(tpl, html, seo), len });
  } catch (e) {
    failures.push(`${r.path}: ${e.message}`);
  }
}
await rm(ssrOut, { recursive: true, force: true });

if (failures.length) {
  console.error(`prerender failed for ${failures.length} route(s):\n  ${failures.join("\n  ")}`);
  process.exit(1);
}

for (const p of pages) {
  const dir = p.path === "/" ? dist : path.join(dist, p.path);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), p.out, "utf8");
}
await writeFile(path.join(dist, "404.html"), notFoundPage, "utf8");

// 4) Sitemap from the same inventory (indexable routes only).
const today = new Date().toISOString().slice(0, 10);
const urls = ROUTES.filter((r) => r.index).map(
  (r) => `  <url><loc>${SITE}${r.path}</loc><lastmod>${today}</lastmod></url>`
);
await writeFile(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  "utf8"
);

const avg = Math.round(pages.reduce((n, p) => n + p.len, 0) / pages.length);
console.log(`prerendered ${pages.length} routes with full content (avg ${avg} chars of text); sitemap: ${urls.length} urls`);
