import { useEffect } from "react";

/* Per-page SEO: title, description, canonical, robots, Open Graph / Twitter and
   JSON-LD. The build-time prerender snapshots each rendered page, so whatever
   this component sets is baked into the static HTML that crawlers, and AI
   systems that don't run JavaScript, actually read. */
export const SITE = "https://www.sbxprime.com";
export const ORG_ID = `${SITE}/#organization`;

/** BreadcrumbList JSON-LD from [name, path] pairs. */
export const breadcrumb = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: `${SITE}${path}`,
  })),
});

export default function Seo({
  title,
  description,
  path = "/",
  image = "/og.jpg",
  jsonLd = null,
  noindex = false,
  type = "website",
}) {
  const ldKey = jsonLd ? JSON.stringify(jsonLd) : "";

  // During the build-time server render there is no document: hand the props to
  // the prerender script, which writes the identical tags into the static HTML.
  if (typeof document === "undefined") {
    globalThis.__SBX_SEO__ = { title, description, path, image, jsonLd, noindex, type };
  }

  useEffect(() => {
    const head = document.head;
    document.title = title;

    const meta = (attr, key, content) => {
      let el = head.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    const url = `${SITE}${path}`;
    const absImage = image.startsWith("http") ? image : `${SITE}${image}`;

    // One canonical URL per page (the site answers on both apex and www).
    let canon = head.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement("link");
      canon.setAttribute("rel", "canonical");
      head.appendChild(canon);
    }
    canon.setAttribute("href", url);

    meta("name", "description", description);
    // Snippet-eligible with no length cap: required to appear in AI Overviews / AI Mode.
    meta(
      "name",
      "robots",
      noindex ? "noindex, follow" : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
    );
    meta("property", "og:title", title);
    meta("property", "og:description", description);
    meta("property", "og:type", type);
    meta("property", "og:url", url);
    meta("property", "og:site_name", "SBX Prime");
    meta("property", "og:locale", "en_GB");
    meta("property", "og:image", absImage);
    meta("name", "twitter:card", "summary_large_image");
    meta("name", "twitter:title", title);
    meta("name", "twitter:description", description);
    meta("name", "twitter:image", absImage);

    // Replace (not append) this page's structured data on every navigation.
    head.querySelectorAll("script[data-page-ld]").forEach((n) => n.remove());
    if (jsonLd) {
      (Array.isArray(jsonLd) ? jsonLd : [jsonLd]).forEach((obj) => {
        const s = document.createElement("script");
        s.type = "application/ld+json";
        s.setAttribute("data-page-ld", "true");
        s.textContent = JSON.stringify(obj);
        head.appendChild(s);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, path, image, ldKey, noindex, type]);

  return null;
}
