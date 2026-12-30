import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    description: z.string().optional(),
    /** Key of a series in src/lib/site.ts */
    series: z.enum(['sim-engine', 'bellum-magnum', 'verba', 'systems']).optional(),
    /** Not built at all (an unfinished draft). */
    draft: z.boolean().default(false),
    /** Built and indexed, but left out of listings, the feed and the home page. */
    unlisted: z.boolean().default(false),
    /** Serve the post at this exact path instead of /writing/<slug>/. */
    path: z.string().optional(),
    /** Old URLs that should keep working (they redirect to the post). */
    legacyUrls: z.array(z.string()).default([]),
    /** Post uses $$math$$ and needs the KaTeX stylesheet. */
    math: z.boolean().default(false),
  }),
});

export const collections = { posts };
