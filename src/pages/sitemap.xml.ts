import type { APIRoute } from 'astro';
import { projects } from '../data/projects';
import { site } from '../data/site';

/**
 * Hand-written rather than `@astrojs/sitemap`: a handful of routes does not
 * justify an integration, and this way the exclusions are explicit.
 * `/og` and `/404` are deliberately absent — both are noindex.
 */
const ROUTES = ['/', '/work', ...projects.map((p) => `/work/${p.slug}`), '/about', '/contact', '/resume'];

export const GET: APIRoute = ({ site: configured }) => {
  const origin = configured ?? new URL(site.url);
  const lastmod = new Date().toISOString().split('T')[0];

  const urls = ROUTES.map((route) => {
    const loc = new URL(route, origin).href;
    const priority = route === '/' ? '1.0' : route === '/resume' ? '0.5' : '0.8';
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
