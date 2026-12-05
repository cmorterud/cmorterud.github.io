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

const C = { bg: '#0a0d0e', fg: '#f2f6f5', muted: '#8b9b99', line: '#1e292c', accent: '#3fc1b7', grid: 'rgba(110,200,190,0.07)' };

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } });

export interface Card {
  /** Small mono label at the top, e.g. "writing / systems from first principles". */
  kicker: string;
  title: string;
  /** Mono footer on the right, e.g. a date. */
  meta?: string;
}

/** Render a 1200x630 social card in the site's telemetry style. */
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
      backgroundImage: `linear-gradient(${C.grid} 1px, transparent 1px), linear-gradient(90deg, ${C.grid} 1px, transparent 1px)`,
      backgroundSize: '40px 40px',
      color: C.fg,
      fontFamily: 'Plex',
    },
    [
      h('div', { position: 'absolute', top: 0, left: 0, width: 1200, height: 10, backgroundColor: C.accent }),
      h('div', { display: 'flex', alignItems: 'center', fontFamily: 'Mono', fontSize: 26, color: C.accent, letterSpacing: 1 }, [
        h('div', { width: 20, height: 20, border: `3px solid ${C.accent}`, borderRadius: 3, marginRight: 18 }),
        h('div', { display: 'flex', color: C.muted }, '// '),
        h('div', { display: 'flex', marginLeft: 8 }, kicker.toUpperCase()),
      ]),
      h('div', { display: 'flex', flexGrow: 1, alignItems: 'center', fontSize: size, fontWeight: 600, lineHeight: 1.1, letterSpacing: -1.5, maxWidth: 1040 }, title),
      h(
        'div',
        { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `2px solid ${C.line}`, paddingTop: 28, fontFamily: 'Mono', fontSize: 26, color: C.muted },
        [h('div', { display: 'flex', color: C.fg }, 'Cody Morterud · codymorterud.com'), h('div', { display: 'flex' }, meta ?? '')],
      ),
    ],
  );
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
