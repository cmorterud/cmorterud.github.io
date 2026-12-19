import type { APIRoute } from 'astro';
import { renderCard, renderProfileCard, type Card } from '../../lib/og';
import { SITE, SERIES, getPosts, fmtDate, isArchived } from '../../lib/site';

export async function getStaticPaths() {
  const posts = await getPosts();
  const cards: { params: { key: string }; props: Card }[] = [
    {
      params: { key: 'projects/calculus-belli' },
      props: { kicker: 'Browser game', title: 'Calculus Belli', meta: 'Real-time strategy · calculusbelli.com', image: 'assets/projects/calculus-belli/torpedo-swarm.jpg' },
    },
    {
      params: { key: 'projects/bellum-magnum' },
      props: { kicker: 'Browser game', title: 'Bellum Magnum', meta: 'WW1 trench shooter · bellummagnum.com', image: 'assets/projects/bellum-magnum/zero-hour.jpg' },
    },
  ];
  for (const p of posts) {
    const kicker = p.data.series ? `Writing · ${SERIES[p.data.series].title}` : isArchived(p) ? 'Writing · Archive' : 'Writing';
    cards.push({ params: { key: `writing/${p.id}` }, props: { kicker, title: p.data.title, meta: fmtDate(p.data.date) } });
  }
  // The site-wide card has its own layout; see renderProfileCard.
  return [{ params: { key: 'default' }, props: {} as Card }, ...cards];
}

export const GET: APIRoute = async ({ params, props }) => {
  const png =
    params.key === 'default'
      ? await renderProfileCard({ name: SITE.name, role: 'Software developer', domain: 'codymorterud.com', photo: 'assets/images/cody-morterud.jpeg' })
      : await renderCard(props as Card);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
