import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const font = (pkg: string, file: string) =>
  fs.readFileSync(path.join(process.cwd(), 'node_modules/@fontsource', pkg, 'files', file));

const fonts = [
  { name: 'Plex', data: font('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
  { name: 'Plex', data: font('ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff'), weight: 600 as const, style: 'normal' as const },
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
}

/** Render a 1200x630 social card in the site's style. */
export async function renderCard({ kicker, title, meta }: Card) {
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
