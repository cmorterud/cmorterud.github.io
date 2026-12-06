import type { APIRoute } from 'astro';
import { getPosts, postPath, absolute, isoDay } from '../lib/site';

/**
 * Hand-rolled so it stays at /sitemap.xml (the URL robots.txt and Search Console use).
 * Redirect pages for old URLs are deliberately left out.
 */
const PAGES = ['/', '/writing/', '/projects/', '/projects/calculus-belli/', '/projects/bellum-magnum/', '/now/', '/about/', '/archive/', '/books/'];

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const newest = isoDay(new Date(Math.max(...posts.map((p) => p.data.date.valueOf()))));
  const urls = [
    ...PAGES.map((p) => ({ loc: absolute(p), lastmod: newest })),
    ...posts.map((p) => ({ loc: absolute(postPath(p)), lastmod: isoDay(p.data.updated ?? p.data.date) })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
