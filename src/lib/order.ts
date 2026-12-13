import type { CollectionEntry } from 'astro:content';

type Project = CollectionEntry<'projects'>;

// Sort by a manual position field (lower first). Entries without one go
// after those that have one, newest first.
export const byPosition =
  (key: 'order' | 'homeOrder') =>
  (a: Project, b: Project) => {
    const pa = a.data[key] ?? Infinity;
    const pb = b.data[key] ?? Infinity;
    if (pa !== pb) return pa - pb;
    return b.data.date.valueOf() - a.data.date.valueOf();
  };
