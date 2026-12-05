// Fails the build if any URL the old Jekyll site served is missing from dist/,
// if a redirect points at a page that does not exist, or if the sitemap lists
// a page that was not built. scripts/legacy-urls.txt was captured from a build
// of the Jekyll site (in both UTC and America/Detroit, since post dates in old
// URLs depended on the build machine's time zone).
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const SITE = 'https://codymorterud.com';
const fileFor = (urlPath) => {
  const p = decodeURI(urlPath);
  return path.join(dist, p.endsWith('/') ? p + 'index.html' : p);
};
const errors = [];

const legacy = fs.readFileSync('scripts/legacy-urls.txt', 'utf8').split('\n').filter(Boolean);
for (const u of legacy) {
  const f = fileFor(u);
  if (!fs.existsSync(f)) { errors.push(`missing old URL ${u}`); continue; }
  const html = fs.readFileSync(f, 'utf8');
  const m = html.match(/http-equiv="refresh" content="0; url=([^"]+)"/);
  if (m) {
    const target = m[1].replace(SITE, '');
    if (!fs.existsSync(fileFor(target))) errors.push(`${u} redirects to ${target}, which does not exist`);
  }
}

const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  if (!fs.existsSync(fileFor(loc.replace(SITE, '')))) errors.push(`sitemap lists ${loc}, which was not built`);
}

if (errors.length) {
  console.error(`URL check failed:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`URL check passed: ${legacy.length} old URLs and every sitemap entry resolve.`);
