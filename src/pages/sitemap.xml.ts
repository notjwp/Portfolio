import type { APIRoute } from 'astro';
import { site } from '../data/site';

/**
 * Hand-written rather than `@astrojs/sitemap`: the site is one page. The
 * resume and the 404 page are noindex, and the old addresses only lead here.
 */
const ROUTES = ['/'];

export const GET: APIRoute = ({ site: configured }) => {
  const origin = configured ?? new URL(site.url);
  const lastmod = new Date().toISOString().split('T')[0];

  const urls = ROUTES.map((route) => {
    const loc = new URL(route, origin).href;
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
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
