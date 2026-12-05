import type { APIRoute } from 'astro';
import { renderCard, type Card } from '../../lib/og';
import { SITE, SERIES, getPosts, fmtDate, isArchived } from '../../lib/site';

export async function getStaticPaths() {
  const posts = await getPosts();
  const cards: { params: { key: string }; props: Card }[] = [
    { params: { key: 'default' }, props: { kicker: 'codymorterud.com', title: 'Cody Morterud', meta: 'software engineer' } },
    {
      params: { key: 'projects/sim-engine' },
      props: { kicker: 'project / case study', title: 'sim-engine: a real-time strategy engine built with AI agents', meta: '117 units · deterministic' },
    },
  ];
  for (const p of posts) {
    const kicker = p.data.series ? `writing / ${SERIES[p.data.series].title}` : isArchived(p) ? 'writing / archive' : 'writing';
    cards.push({ params: { key: `writing/${p.id}` }, props: { kicker, title: p.data.title, meta: fmtDate(p.data.date) } });
  }
  return cards;
}

export const GET: APIRoute = async ({ props }) => {
  const png = await renderCard(props as Card);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
