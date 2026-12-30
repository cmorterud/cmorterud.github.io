import { getCollection, type CollectionEntry } from 'astro:content';

export const SITE = {
  url: 'https://codymorterud.com',
  name: 'Cody Morterud',
  title: 'Cody Morterud',
  description:
    'Cody Morterud, software engineer. Writing on distributed systems, parallel computing and testing, and my projects: Calculus Belli, Bellum Magnum and Verba.',
  github: 'https://github.com/cmorterud',
  linkedin: 'https://www.linkedin.com/in/codymorterud/',
  email: 'me@codymorterud.com',
  goatcounter: 'https://cmorterud-website.goatcounter.com/count',
  calculusBelli: 'https://calculusbelli.com/',
  bellumMagnum: 'https://bellummagnum.com/',
  verba: 'https://verbalatin.org/',
} as const;

export const SERIES = {
  'sim-engine': {
    title: 'Building Calculus Belli with AI agents',
    summary:
      'A deterministic real-time strategy engine, specified, playtested and verified by me, with AI coding agents writing the code.',
  },
  'bellum-magnum': {
    title: 'Building Bellum Magnum',
    summary: 'Co-op networking for a 64-a-side WW1 shooter in the browser, on Cloudflare Durable Objects.',
  },
  verba: {
    title: 'Building Verba',
    summary: 'A free Latin dictionary and Vulgate reader built from OCR of public domain books.',
  },
  systems: {
    title: 'Systems from first principles',
    summary:
      'Threads, routing, parallel algorithms and collective communication, built from scratch to see where the real cost is.',
  },
} as const;

export type Post = CollectionEntry<'posts'>;
export type SeriesKey = keyof typeof SERIES;

/** Posts before this year are early work and live in the Archive. */
export const ARCHIVE_BEFORE = 2021;

export async function getPosts() {
  const all = await getCollection('posts', (p) => !p.data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Posts that appear in listings (Writing, Archive, feed, home). */
export async function getListedPosts() {
  return (await getPosts()).filter((p) => !p.data.unlisted);
}

export const isArchived = (p: Post) => p.data.date.getFullYear() < ARCHIVE_BEFORE;

export function postPath(p: Post) {
  return p.data.path ?? `/writing/${p.id}/`;
}

export function readingMinutes(p: Post) {
  const words = (p.body ?? '').replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}

/** One-line summary: the description, else the first real sentence of the body. */
export function summary(p: Post) {
  if (p.data.description) return p.data.description;
  const text = (p.body ?? '')
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#') && !l.startsWith('```') && !l.startsWith('|'))
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`]/g, '');
  return text.length > 180 ? text.slice(0, 177).replace(/\s+\S*$/, '') + '…' : text;
}

export const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'America/Detroit' });

export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export const absolute = (p: string) => new URL(p, SITE.url).href;

/** Path of the generated social card for a page. */
export const ogImagePath = (key: string) => `/og/${key}.png`;

export const personSchema = {
  '@type': 'Person',
  '@id': `${SITE.url}/#person`,
  name: SITE.name,
  url: `${SITE.url}/`,
  image: `${SITE.url}/assets/images/cody-morterud.jpeg`,
  email: `mailto:${SITE.email}`,
  jobTitle: 'Senior Software Engineer',
  sameAs: [SITE.github, SITE.linkedin],
  knowsAbout: ['Real-time systems', 'Deterministic simulation', 'Distributed systems', 'Parallel computing', 'Software verification'],
};

/** schema.org VideoGame for a project page; the game itself lives on its own domain. */
export function gameSchema(g: {
  page: string;
  name: string;
  description: string;
  url: string;
  source: string;
  genre: string[];
  screenshots: string[];
  /** schema.org GamePlayMode values. */
  playMode?: string[];
}) {
  return {
    '@type': ['VideoGame', 'SoftwareApplication'],
    '@id': `${absolute(g.page)}#game`,
    name: g.name,
    description: g.description,
    url: g.url,
    sameAs: [g.url, g.source],
    mainEntityOfPage: absolute(g.page),
    genre: g.genre,
    gamePlatform: 'Web browser',
    operatingSystem: 'Web browser',
    applicationCategory: 'GameApplication',
    playMode: g.playMode ?? ['SinglePlayer'],
    isAccessibleForFree: true,
    license: 'https://www.gnu.org/licenses/gpl-3.0.html',
    image: absolute(ogImagePath(g.page.replace(/^\/|\/$/g, ''))),
    screenshot: g.screenshots.map((s) => absolute(s)),
    author: { '@id': personSchema['@id'] },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: g.url },
  };
}

export const breadcrumbs = (name: string, page: string) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
    { '@type': 'ListItem', position: 2, name: 'Projects', item: absolute('/projects/') },
    { '@type': 'ListItem', position: 3, name, item: absolute(page) },
  ],
});
