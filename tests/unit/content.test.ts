import { describe, expect, it } from 'vitest';
import { care } from '../../src/content/care';
import { DEGREES, POSTS, doctor } from '../../src/content/doctor';
import { liver, STAGES } from '../../src/content/liver';
import { pages } from '../../src/content/pages';
import { GUIDELINES, PAPERS, research } from '../../src/content/papers';
import { privacy } from '../../src/content/privacy';
import { ui } from '../../src/content/ui';
import { visit } from '../../src/content/visit';

const of = (topic: string) => PAPERS.filter((p) => p.topic === topic).length;

describe('research', () => {
  it('has 37 papers, each once', () => {
    expect(PAPERS).toHaveLength(37);
    expect(new Set(PAPERS.map((p) => p.n)).size).toBe(37);
    expect(new Set(PAPERS.map((p) => p.title.toLowerCase())).size).toBe(37);
    expect(PAPERS.some((p) => p.n === 18 || p.n === 26)).toBe(false);
  });

  it('matches the numbers written elsewhere on the page', () => {
    expect([of('hepatitis'), of('scarring'), of('infection'), of('covid')]).toEqual([10, 9, 3, 15]);
    expect(care.en.items.hepatitis.record).toMatch(/^Ten published/);
    expect(care.ar.items.hepatitis.record).toMatch(/^عشرة أبحاث/);
    expect(PAPERS.filter((p) => p.trial)).toHaveLength(3);
    expect(Math.min(...PAPERS.map((p) => p.year))).toBe(2007);
    expect(Math.max(...PAPERS.map((p) => p.year))).toBe(2024);
  });

  it('links only to papers by their permanent address, and to guidelines over https', () => {
    for (const p of PAPERS) if (p.doi) expect(p.doi).toMatch(/^10\.\d{4,}\/\S+$/);
    expect(GUIDELINES).toHaveLength(8);
    for (const g of GUIDELINES) if (g.link) expect(g.link).toMatch(/^https:\/\/(www\.)?edaegypt\.gov\.eg\/.+\.pdf$/);
  });
});

describe('Arabic headings', () => {
  // The Kufic font hides the dots of a ة that stands alone, and its last ك looks like ط.
  it.each([
    ui.ar.choose, ui.ar.byPhone, care.ar.heading, liver.ar.heading, doctor.ar.heading[0],
    research.ar.heading, visit.ar.heading, visit.ar.lost.title, privacy('ar', 90, 14).heading,
  ])('"%s" uses only letters the font draws clearly', (heading) => {
    expect(heading).not.toMatch(/[اأإآدذرزوؤء]ة/);
    expect(heading).not.toMatch(/ك(\s|$)/);
  });
});

describe('career', () => {
  it('runs forward in time', () => {
    for (const post of POSTS) {
      const points = [post.from, ...post.turns.map((t) => t.at), ...(post.to ? [post.to] : [])];
      expect(points).toEqual([...points].sort((a, b) => a - b));
    }
    expect(DEGREES.map((d) => d.year)).toEqual([1986, 1991, 1993, 2001]);
  });
});

describe('both languages', () => {
  /** Same keys all the way down, and nothing left empty. */
  function same(a: unknown, b: unknown, path: string): void {
    expect(typeof a, path).toBe(typeof b);
    if (typeof a === 'string') {
      expect(a.trim(), path).not.toBe('');
      expect((b as string).trim(), path).not.toBe('');
    } else if (a && typeof a === 'object') {
      expect(Object.keys(a).sort(), path).toEqual(Object.keys(b as object).sort());
      for (const k of Object.keys(a)) same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`);
    }
  }
  it('say the same things', () => {
    same(ui.ar, ui.en, 'ui');
    same(pages.ar, pages.en, 'pages');
    same(care.ar, care.en, 'care');
    same(liver.ar, liver.en, 'liver');
    expect(liver.ar.stages).toHaveLength(STAGES.length);
  });
});
