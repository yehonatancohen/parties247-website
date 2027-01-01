import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildExploreLinks, tagHref } from './internalLinks';
import { findSeriesForParty } from '@/data/series';
import { Party } from '@/data/types';

afterEach(() => vi.useRealTimers());
const at = (day: string) => vi.useFakeTimers().setSystemTime(new Date(`${day}T10:00:00Z`));
const hrefs = (kind: 'city' | 'genre' | 'holiday', slug: string) => buildExploreLinks({ kind, slug }).flatMap((g) => g.links.map((l) => l.href));

describe('tagHref', () => {
  it('sends holiday and alcohol tags to the page that owns them', () => {
    expect(tagHref('פורים')).toBe('/purim');
    expect(tagHref('אלכוהול חופשי', 'purim')).toBe('/purim/free-alcohol');
    expect(tagHref('אלכוהול חופשי')).toBe('/parties/free-alcohol-parties-tel-aviv');
    expect(tagHref('תל אביב')).toBe('/cities/tel-aviv');
    expect(tagHref('בחוץ')).toBe(`/all-parties?tags=${encodeURIComponent('בחוץ')}`);
  });
});

describe('seasonal guide', () => {
  const purim = '/articles/מתי-פורים-2027-ואיפה-חוגגים';
  const sylvester = '/articles/מדריך-מסיבות-סילבסטר-תל-אביב';
  it('follows the coming holiday', () => {
    at('2027-01-02');
    expect(hrefs('city', 'tel-aviv')).toContain(purim);
    expect(hrefs('genre', 'techno-music')).not.toContain(sylvester);
    at('2026-12-28');
    expect(hrefs('city', 'tel-aviv')).toContain(sylvester);
  });
  it('is gone after the holiday, and a dated guide is not linked the year after', () => {
    at('2027-04-01');
    expect(hrefs('city', 'tel-aviv')).not.toContain(purim);
    at('2028-02-20');
    expect(hrefs('city', 'tel-aviv')).not.toContain(purim);
  });
});

describe('holiday context', () => {
  it('links out to cities and every genre, never to itself', () => {
    at('2027-01-02');
    const links = hrefs('holiday', 'purim');
    expect(links).toContain('/genre/mainstream-music');
    expect(links).toContain('/cities/tel-aviv');
    expect(links).not.toContain('/purim');
  });
});

describe('Jimmy Who series', () => {
  const slugOf = (name: string) => findSeriesForParty({ name, location: { name: 'רוטשילד 24 תל אביב' } } as Party)?.slug;
  it('takes its Purim nights, whichever word comes first', () => {
    for (const name of ['PRE PURIM X THURSDAY JIMMYwHO ❤️', 'PURIM EDITION X TUESDAY JIMMYwHO ❤️', 'PURIM EVE x SATURDAY JIMMYwHO ❤️', 'THURSDAY JIMMYwHO x MAINSTREAM']) {
      expect(slugOf(name), name).toBe('jimmy-who-mainstream');
    }
    expect(slugOf('JIMMYwHO | TECHNO NIGHT')).not.toBe('jimmy-who-mainstream');
  });
});
