// Copies the game pictures the site shows from the two game repos' main branches into
// public/assets/projects/, so they follow the games without a hand retake.
//
// Safe by design: a file is replaced only if the download succeeded and looks right
// (right type, right size in pixels). Otherwise the committed copy stays, and the build
// carries on. This script never fails the build.
//
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const RAW = 'https://raw.githubusercontent.com/cmorterud';
const OUT = 'public/assets/projects';

// Each group is all-or-nothing, so a poster never mismatches its clip.
// `from` is the path inside the game repo, `to` the file under public/assets/projects/.
const still = (repo, from, to, width, height) => ({ repo, from, to, kind: 'jpg', width, height });
const groups = [
  [still('calculus-belli', 'docs/media/battle_at_the_pass.jpg', 'calculus-belli/battle-at-the-pass.jpg', 1280, 800)],
  [still('calculus-belli', 'docs/media/coastal_assault.jpg', 'calculus-belli/coastal-assault.jpg', 1280, 800)],
  [still('calculus-belli', 'docs/media/fleet_against_air.jpg', 'calculus-belli/fleet-against-air.jpg', 1280, 800)],
  [still('calculus-belli', 'docs/media/strategic_strike.jpg', 'calculus-belli/strategic-strike.jpg', 1280, 800)],
  // Filmed at 2560x1600 in the game repo; the page shows it at 1280x800.
  [{ ...still('calculus-belli', 'docs/media/torpedo_swarm.jpg', 'calculus-belli/torpedo-swarm.jpg', 1280, 800), resizeFrom: [2560, 1600] }],
  // The four Bellum Magnum stills, filmed with the game's clips (docs/media/site in its repo).
  ...[['zero-hour'], ['spring-offensive'], ['verdun'], ['gallipoli']].map(([n]) => [
    still('bellum-magnum', `docs/media/site/${n}.jpg`, `bellum-magnum/${n}.jpg`, 1280, 800),
  ]),
  // The Bellum Magnum barrage: the game's own "gameplay" clip and its poster.
  [
    still('bellum-magnum', 'public/clips/gameplay.jpg', 'bellum-magnum/barrage.jpg', 960, 540),
    { repo: 'bellum-magnum', from: 'public/clips/gameplay.mp4', to: 'bellum-magnum/barrage.mp4', kind: 'mp4' },
  ],
];

const download = async (f) => {
  const res = await fetch(`${RAW}/${f.repo}/main/${f.from}`, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let bytes = Buffer.from(await res.arrayBuffer());
  if (f.kind === 'mp4') {
    if (bytes.length < 50_000 || bytes.toString('latin1', 4, 8) !== 'ftyp') throw new Error('not an mp4');
    return bytes;
  }
  if (bytes.length < 5_000) throw new Error('too small');
  const meta = await sharp(bytes).metadata();
  if (meta.format !== 'jpeg') throw new Error(`not a jpeg (${meta.format})`);
  if (f.resizeFrom && meta.width === f.resizeFrom[0] && meta.height === f.resizeFrom[1]) {
    bytes = await sharp(bytes).resize(f.width, f.height).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  } else if (meta.width !== f.width || meta.height !== f.height) {
    throw new Error(`size is ${meta.width}x${meta.height}, the page expects ${f.width}x${f.height}`);
  }
  return bytes;
};

let updated = 0;
for (const group of groups) {
  try {
    const got = [];
    for (const f of group) got.push([f, await download(f)]);
    for (const [f, bytes] of got) {
      const dest = path.join(OUT, f.to);
      if (fs.existsSync(dest) && fs.readFileSync(dest).equals(bytes)) continue;
      fs.writeFileSync(dest, bytes);
      updated++;
      console.log(`updated ${f.to}`);
    }
  } catch (e) {
    console.warn(`kept the committed copy of ${group.map((f) => f.to).join(', ')}: ${e.message}`);
  }
}
console.log(`game media: ${updated} file(s) updated`);
