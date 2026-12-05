# [codymorterud.com](https://codymorterud.com)

Built with [Astro](https://astro.build) and deployed to GitHub Pages by
`.github/workflows/deploy.yml` on every push to `master`.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # builds to dist/, then checks every old URL still resolves
```

## Where things live

| What | Where |
| --- | --- |
| Posts | `src/content/posts/*.md` (front matter schema in `src/content.config.ts`) |
| Series names, site constants | `src/lib/site.ts` |
| Pages (home, projects, now, about, archive) | `src/pages/` |
| Design | `src/styles/global.css` and the `<style>` block in each page |
| Social cards | generated at build time by `src/lib/og.ts` into `/og/...png` |
| Old Jekyll URLs | `scripts/legacy-urls.txt`, checked by `scripts/check-urls.mjs` |

## Writing a post

Add `src/content/posts/my-post.md`; it is served at `/writing/my-post/`.

```yaml
---
title: My post
date: 2026-12-20T09:00:00-05:00
description: One or two sentences for search results and link previews.
series: systems        # optional: sim-engine | systems (see src/lib/site.ts)
math: true             # only if the post uses $$math$$
---
```

Use `draft: true` to keep a post out of the build. Posts dated before 2021 are
listed in the Archive rather than on the Writing page.

When adding a new top-level page, also add it to `PAGES` in
`src/pages/sitemap.xml.ts`.
