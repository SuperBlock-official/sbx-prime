/* Build-time server render, used only by scripts/prerender.mjs.
   Renders a route to static HTML so crawlers and AI systems that don't run
   JavaScript still receive the full page content, and reports the page's <Seo>
   props so the head tags match what the live page sets. */
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { PublicSite } from "./App";
import { ASSETS } from "./data/asset";
import { CITIES } from "./data/cities";

export function render(url) {
  globalThis.__SBX_SEO__ = null;
  const html = renderToString(
    <StaticRouter location={url}>
      <PublicSite />
    </StaticRouter>
  );
  return { html, seo: globalThis.__SBX_SEO__ };
}

/* Route inventory, derived from the live data so it never drifts.
   `index` marks what belongs in the sitemap. */
export const ROUTES = [
  { path: "/", index: true },
  { path: "/invest", index: true },
  { path: "/how-it-works", index: true },
  { path: "/technology", index: true },
  { path: "/trust", index: true },
  { path: "/about", index: true },
  { path: "/whitepaper", index: true },
  { path: "/faq", index: true },
  { path: "/register", index: true },
  { path: "/privacy", index: true },
  { path: "/terms", index: true },
  { path: "/dashboard", index: false }, // product demo console
  { path: "/verify", index: false }, // account flow (noindex)
  ...ASSETS.map((a) => ({ path: `/invest/${a.slug}/prospectus`, index: true })),
  // Pipeline markets: real meta, but thin "register interest" pages stay out of the sitemap.
  ...CITIES.filter((c) => c.slug !== "london").map((c) => ({ path: `/invest/${c.slug}`, index: false })),
];
