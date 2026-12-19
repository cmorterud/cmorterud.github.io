import path from 'node:path';
import sharp from 'sharp';

// Markdown images can't carry width and height, so read them from the file in
// public/ (stops layout shift) and lazy-load everything below the fold.
export function rehypeImageSize() {
  return async (tree) => {
    const imgs = [];
    const walk = (node) => {
      if (node.type === 'element' && node.tagName === 'img') imgs.push(node);
      (node.children || []).forEach(walk);
    };
    walk(tree);
    await Promise.all(
      imgs.map(async (img) => {
        const p = img.properties;
        p.loading ??= 'lazy';
        p.decoding ??= 'async';
        const src = String(p.src ?? '');
        if (!src.startsWith('/') || p.width) return;
        try {
          const { width, height } = await sharp(path.join('public', decodeURI(src))).metadata();
          if (width && height) Object.assign(p, { width, height });
        } catch {
          // Missing file: the URL check after the build reports broken links.
        }
      }),
    );
  };
}
