import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Small build helpers for the site:
 * - copies KaTeX's stylesheet and fonts into public/vendor/katex so only posts
 *   with math load them;
 * - after the build, turns `foo.html/index.html` into `foo.html`, so the old
 *   Jekyll URLs (which end in .html) are served as real files.
 */
export function siteTools() {
  return {
    name: 'site-tools',
    hooks: {
      'astro:config:setup': ({ config }) => {
        const root = fileURLToPath(config.root);
        const from = path.join(root, 'node_modules/katex/dist');
        const to = path.join(fileURLToPath(config.publicDir), 'vendor/katex');
        fs.mkdirSync(path.join(to, 'fonts'), { recursive: true });
        fs.copyFileSync(path.join(from, 'katex.min.css'), path.join(to, 'katex.min.css'));
        for (const f of fs.readdirSync(path.join(from, 'fonts'))) {
          if (f.endsWith('.woff2')) fs.copyFileSync(path.join(from, 'fonts', f), path.join(to, 'fonts', f));
        }
        // Keep only woff2 references so the browser never asks for files we did not copy.
        const css = fs.readFileSync(path.join(to, 'katex.min.css'), 'utf8')
          .replace(/,url\(fonts\/[^)]+\.woff\) format\("woff"\)/g, '')
          .replace(/,url\(fonts\/[^)]+\.ttf\) format\("truetype"\)/g, '');
        fs.writeFileSync(path.join(to, 'katex.min.css'), css);
      },
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const walk = (d) => {
          for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            if (!e.isDirectory()) continue;
            const p = path.join(d, e.name);
            if (e.name.endsWith('.html') && fs.existsSync(path.join(p, 'index.html'))) {
              const html = fs.readFileSync(path.join(p, 'index.html'));
              fs.rmSync(p, { recursive: true });
              fs.writeFileSync(p, html);
            } else {
              walk(p);
            }
          }
        };
        walk(out);
      },
    },
  };
}
