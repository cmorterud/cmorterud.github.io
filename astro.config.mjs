// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { siteTools } from './src/lib/integration.mjs';
import { rehypeShiftHeadings } from './src/lib/rehype-shift-headings.mjs';
import { rehypeImageSize } from './src/lib/rehype-image-size.mjs';

export default defineConfig({
  site: 'https://codymorterud.com',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [mdx(), siteTools()],
  markdown: {
    // kramdown treated $$...$$ as math; single dollars stay plain text.
    remarkPlugins: [[remarkMath, { singleDollarTextMath: false }]],
    rehypePlugins: [rehypeKatex, rehypeShiftHeadings, rehypeImageSize],
    shikiConfig: {
      themes: { dark: 'github-dark-dimmed', light: 'github-light' },
      defaultColor: false,
      wrap: false,
    },
  },
});
