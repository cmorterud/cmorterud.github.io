// Tells Bing and the other IndexNow engines which pages changed in this deploy.
// `node scripts/indexnow.mjs diff` runs before the deploy: it compares dist/sitemap.xml
// with the live one and prints the new or updated URLs as JSON.
// `node scripts/indexnow.mjs submit '<json>'` runs after the deploy and sends them.
import fs from 'node:fs';

const SITE = 'https://codymorterud.com';
const KEY = '16ef9cabbe7681a490d89280573e33a7'; // also public/<KEY>.txt

const entries = (xml) =>
  new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(([, loc, mod]) => [loc, mod ?? '']));

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'diff') {
  const next = entries(fs.readFileSync('dist/sitemap.xml', 'utf8'));
  let live = new Map();
  try {
    const res = await fetch(`${SITE}/sitemap.xml`);
    if (res.ok) live = entries(await res.text());
  } catch {}
  const changed = [...next].filter(([loc, mod]) => live.get(loc) !== mod).map(([loc]) => loc);
  console.log(JSON.stringify(changed));
} else if (cmd === 'submit') {
  const urlList = JSON.parse(arg || '[]');
  if (!urlList.length) {
    console.log('No changed pages.');
    process.exit(0);
  }
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
  });
  console.log(`IndexNow ${res.status} for ${urlList.length} URL(s):\n${urlList.join('\n')}`);
  // 200 and 202 are success. Don't fail the deploy over a search engine.
} else {
  console.error('usage: indexnow.mjs diff | submit <json>');
  process.exit(1);
}
