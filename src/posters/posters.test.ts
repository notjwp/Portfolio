import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { projects } from '../data/projects';
import { site } from '../data/site';
import { markup } from './contact/markup.js';
import { words } from './leaf/text';
import { lost, pages } from './pages';

const here = import.meta.dirname;
const all = [...pages, lost];

/** The names in the `art` list of a poster, read as text: the code itself needs a browser. */
const artOf = (id: string) => {
  const code = readFileSync(join(here, id, 'main.js'), 'utf8');
  return [...code.matchAll(/\['([\w-]+\.(?:avif|png|bin))'/g)].map((m) => m[1]);
};

describe('posters', () => {
  it.each(all.map((p) => p.id))('%s has every picture it asks for', (id) => {
    const names = artOf(id);
    expect(names.length).toBeGreaterThan(0);
    const missing = names.filter((n) => ![id, 'shared'].some((d) => existsSync(join(here, d, 'textures', n))));
    expect(missing).toEqual([]);
  });

  it.each(all.map((p) => p.id))('%s has its stills', (id) => {
    const own = all.find((p) => p.id === id)!.own;
    const stills = ['wide.avif', 'old/wide.webp', ...(own ? ['tall.avif', 'old/tall.webp'] : [])];
    expect(stills.filter((n) => !existsSync(join(here, id, 'textures', n)))).toEqual([]);
  });

  it('small copies belong to a full one', () => {
    for (const { id } of all) {
      const small = join(here, id, 'textures/small');
      if (!existsSync(small)) continue;
      for (const n of readdirSync(small)) expect(existsSync(join(here, id, 'textures', n)), `${id}/small/${n}`).toBe(true);
    }
  });

  it('every project has a poster and the other way round', () => {
    expect(pages.flatMap((p) => p.project ?? [])).toEqual(projects.map((p) => p.slug));
  });

  it('every project has its sheet for phones, with its engraving and a place in the scroll', () => {
    for (const { id, project } of pages) {
      const story = readFileSync(join(here, id, 'story.js'), 'utf8');
      expect(story, id).toContain('export const PHONE');
      if (!project) continue;
      expect(words[id]?.open, id).toBeTruthy();
      expect(existsSync(join(here, 'leaf', `${id}.avif`)), id).toBe(true);
      expect(story, id).toMatch(/PHONE = .*'leaf'\]/);
    }
  });

  it('the address is the same everywhere', () => {
    const root = join(here, '../..');
    for (const f of ['astro.config.mjs', 'public/robots.txt']) expect(readFileSync(join(root, f), 'utf8'), f).toContain(site.url);
  });

  it('the contact page never opens a mail program', () => {
    expect(markup).not.toContain('mailto:');
    expect(markup).toContain('https://mail.google.com/');
  });
});
