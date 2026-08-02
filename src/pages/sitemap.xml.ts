import type { APIRoute } from 'astro';
import { site } from '../data/site';

/**
 * Hand-written rather than `@astrojs/sitemap`. Two indexable routes do not
 * justify an integration, and this way the exclusions are explicit and visible.
 *
 * `/og` and `/404` are deliberately absent — `/og` is a screenshot source and
 * both are marked noindex. Anything listed here should be a page a person is
 * meant to land on.
 */
const ROUTES = ['/', '/resume'];

export const GET: APIRoute = ({ site: configured }) => {
  const origin = configured ?? new URL(site.url);
  const lastmod = new Date().toISOString().split('T')[0];

  const urls = ROUTES.map((route) => {
    const loc = new URL(route, origin).href;
    // The resume wrapper is noindex; it is listed for discovery, not ranking.
    const priority = route === '/' ? '1.0' : '0.5';
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
