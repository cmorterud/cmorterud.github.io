import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const font = (pkg: string, file: string) =>
  fs.readFileSync(path.join(process.cwd(), 'node_modules/@fontsource', pkg, 'files', file));

const fonts = [
  { name: 'Plex', data: font('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
  { name: 'Plex', data: font('ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff'), weight: 600 as const, style: 'normal' as const },
  { name: 'Mono', data: font('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
];

const C = { bg: '#ffffff', fg: '#111214', muted: '#6b6e75', line: '#e8e8e5', accent: '#1f4f8a' };

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } });

export interface Card {
  /** Small label at the top, e.g. "Writing · Systems from first principles". */
  kicker: string;
  title: string;
  /** Footer on the right, e.g. a date. */
  meta?: string;
  /** Optional picture filling the right half, as a path under public/. */
  image?: string;
}

const dataUri = (file: string) => {
  const bytes = fs.readFileSync(path.join(process.cwd(), 'public', file));
  const type = file.endsWith('.png') ? 'image/png' : 'image/jpeg';
  return `data:${type};base64,${bytes.toString('base64')}`;
};

/** A 1200x630 card: name and facts on the left, a screenshot on the right. */
async function renderImageCard({ kicker, title, meta, image }: Card & { image: string }) {
  const textW = 560;
  const tree = h(
    'div',
    { width: 1200, height: 630, display: 'flex', backgroundColor: C.bg, color: C.fg, fontFamily: 'Plex' },
    [
      h('div', { position: 'absolute', top: 0, left: 0, width: 1200, height: 8, backgroundColor: C.accent }),
      h(
        'div',
        { width: textW - 128, height: 630 - 128, display: 'flex', flexDirection: 'column', padding: '64px 64px' },
        [
          h('div', { display: 'flex', fontSize: 26, fontWeight: 600, color: C.muted, letterSpacing: 2 }, kicker.toUpperCase()),
          h('div', { display: 'flex', flexGrow: 1, alignItems: 'center', fontSize: 72, fontWeight: 600, lineHeight: 1.05, letterSpacing: -1.5 }, title),
          h('div', { display: 'flex', flexDirection: 'column', gap: 6, borderTop: `2px solid ${C.line}`, paddingTop: 24, fontSize: 26, color: C.muted }, [
            ...(meta ?? '').split(' · ').map((line) => h('div', { display: 'flex' }, line)),
            h('div', { display: 'flex', color: C.fg, marginTop: 6 }, 'Cody Morterud'),
          ]),
        ],
      ),
      { type: 'img', props: { src: dataUri(image), width: 1200 - textW, height: 630, style: { width: 1200 - textW, height: 630, objectFit: 'cover' } } },
    ],
  );
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}

const svgImg = (svg: string, width: number, height: number) => ({
  type: 'img',
  props: { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width, height, style: { position: 'absolute', top: 0, left: 0 } },
});

// Fixed bit patterns so the card is the same on every build.
const TRACES: [string, number[]][] = [
  ['clk', Array.from({ length: 40 }, (_, i) => i % 2)],
  ['tick', Array.from({ length: 40 }, (_, i) => (i % 4 === 3 ? 1 : 0))],
  ['net', [0,0,1,1,1,0,0,0,1,0,1,1,0,0,0,0,1,1,1,1,0,1,0,0,0,1,1,0,0,0,1,0,0,1,1,1,0,0,1,0]],
  ['sim', [0,1,1,0,0,1,1,1,0,0,1,0,1,1,0,0,0,1,0,1,1,0,0,1,1,1,0,1,0,0,1,1,0,0,1,0,1,1,0,1]],
];
const TRACE_RED = '#c0392b';

/** The site-wide card: name and role over logic-analyzer style traces. */
export async function renderProfileCard({ name, subtitle }: { name: string; subtitle: string }) {
  const x0 = 150, step = 25, top = 360, gap = 56, amp = 26, cursor = 18;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">';
  TRACES.forEach(([, bits], r) => {
    const y = top + r * gap;
    let d = `M${x0} ${y + (bits[0] ? 0 : amp)}`;
    bits.forEach((b, i) => (d += ` V${y + (b ? 0 : amp)} H${x0 + (i + 1) * step}`));
    svg += `<path d="${d}" fill="none" stroke="${r === 0 ? C.muted : C.accent}" stroke-width="3"/>`;
  });
  const cx = x0 + cursor * step;
  svg += `<line x1="${cx}" y1="${top - 24}" x2="${cx}" y2="${top + 3 * gap + amp + 12}" stroke="${TRACE_RED}" stroke-width="2" stroke-dasharray="6 6"/></svg>`;
  const abs = (style: Record<string, unknown>, children: unknown) => h('div', { display: 'flex', position: 'absolute', ...style }, children);
  const tree = h('div', { width: 1200, height: 630, display: 'flex', backgroundColor: C.bg, color: C.fg, fontFamily: 'Plex' }, [
    abs({ top: 0, left: 0, width: 1200, height: 8, backgroundColor: C.accent }, undefined),
    abs({ top: 80, left: 72, fontSize: 96, fontWeight: 600, letterSpacing: -2 }, name),
    abs({ top: 212, left: 76, fontSize: 32, color: C.muted }, subtitle),
    svgImg(svg, 1200, 630),
    ...TRACES.map(([label], r) => abs({ left: 72, top: top + r * gap + 2, fontFamily: 'Mono', fontSize: 20, color: C.muted }, label)),
    abs({ left: cx + 10, top: top - 30, fontFamily: 'Mono', fontSize: 16, color: TRACE_RED }, `t=${cursor}`),
  ]);
  const out = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(out, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}

/** Render a 1200x630 social card in the site's style. */
export async function renderCard({ kicker, title, meta, image }: Card) {
  if (image) return renderImageCard({ kicker, title, meta, image });
  const size = title.length > 70 ? 60 : title.length > 40 ? 72 : 84;
  const tree = h(
    'div',
    {
      // satori sizes boxes as content-box: 1200x630 minus the padding
      width: 1200 - 144,
      height: 630 - 128,
      display: 'flex',
      flexDirection: 'column',
      padding: '64px 72px',
      backgroundColor: C.bg,
      color: C.fg,
      fontFamily: 'Plex',
    },
    [
      h('div', { position: 'absolute', top: 0, left: 0, width: 1200, height: 8, backgroundColor: C.accent }),
      h('div', { display: 'flex', fontSize: 28, fontWeight: 600, color: C.muted, letterSpacing: 2 }, kicker.toUpperCase()),
      h('div', { display: 'flex', flexGrow: 1, alignItems: 'center', fontSize: size, fontWeight: 600, lineHeight: 1.1, letterSpacing: -1.5, color: C.fg, maxWidth: 1040 }, title),
      h(
        'div',
        { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `2px solid ${C.line}`, paddingTop: 28, fontSize: 28, color: C.muted },
        [h('div', { display: 'flex', color: C.fg }, 'Cody Morterud'), h('div', { display: 'flex' }, meta ?? '')],
      ),
    ],
  );
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
