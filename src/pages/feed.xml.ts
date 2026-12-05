import type { APIRoute } from 'astro';
import { SITE, getListedPosts, postPath, summary, absolute } from '../lib/site';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Atom feed at the same URL the Jekyll site used, so existing subscribers keep it. */
export const GET: APIRoute = async () => {
  const posts = await getListedPosts();
  const updated = posts.reduce((m, p) => Math.max(m, (p.data.updated ?? p.data.date).valueOf()), 0);
  const entries = posts.map((p) => {
    const url = absolute(postPath(p));
    // Make root-relative links and images absolute for feed readers.
    const html = (p.rendered?.html ?? '').replace(/(href|src)="\//g, `$1="${SITE.url}/`);
    return `  <entry>
    <title>${esc(p.data.title)}</title>
    <link href="${url}" rel="alternate" type="text/html" title="${esc(p.data.title)}"/>
    <id>${url}</id>
    <published>${p.data.date.toISOString()}</published>
    <updated>${(p.data.updated ?? p.data.date).toISOString()}</updated>
    <author><name>${SITE.name}</name></author>
    <summary type="html">${esc(summary(p))}</summary>
    <content type="html" xml:base="${url}">${esc(html)}</content>
  </entry>`;
  });
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(SITE.name)}</title>
  <subtitle>${esc(SITE.tagline)}</subtitle>
  <link href="${SITE.url}/feed.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE.url}/" rel="alternate" type="text/html"/>
  <id>${SITE.url}/feed.xml</id>
  <updated>${new Date(updated).toISOString()}</updated>
  <author><name>${SITE.name}</name><uri>${SITE.url}/</uri></author>
${entries.join('\n')}
</feed>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
