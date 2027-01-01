import { describe, expect, it } from 'vitest';
import type { Party } from '@/data/types';
import { HOLIDAYS, getHolidayWindow } from './holidays';
import { isSchoolProm } from './age';
import { isForTeens } from './purim';
import { PURIM_TOPICS, topicParties, topicSummary } from './purimTopics';
import { staticSitemapEntries } from './sitemapPages';
import { resolveAudienceSlug } from './internalLinks';

const party = (over: Partial<Party>): Party => ({
  id: over.slug ?? 'x', slug: 'x', name: 'PURIM 🤡', date: '2027-03-22T23:00:00', location: { name: 'האנגר 11, תל אביב' },
  tags: [], age: '18+', region: 'מרכז', musicType: 'מיינסטרים', eventType: 'מסיבת מועדון', description: '', imageUrl: '',
  ticketPrice: 100, priceInfo: { salesState: 'on_sale' }, ...over,
} as unknown as Party);
const topic = (slug: string) => PURIM_TOPICS.find((t) => t.slug === slug)!;
const window = getHolidayWindow(HOLIDAYS.purim, new Date('2026-12-25T10:00:00Z'));

describe('purim topic pages', () => {
  it('offers minors only events open to them, never one with alcohol in the ticket', () => {
    expect(isForTeens(party({ age: '15+' }))).toBe(true);
    expect(isForTeens(party({ age: 'נוער' }))).toBe(true);
    expect(isForTeens(party({ age: '18+' }))).toBe(false);
    expect(isForTeens(party({ age: 'כל הגילאים' }))).toBe(false);
    expect(isForTeens(party({ age: '15+', tags: ['אלכוהול חופשי'] }))).toBe(false);
    expect(resolveAudienceSlug({ age: '15+', tags: [] })).toBe('teenage-parties');
  });

  it('tells a school prom from a promoter\'s party', () => {
    expect(isSchoolProm('פרום תיכון ירקון • 4.7🌹')).toBe(true);
    expect(isSchoolProm('PURIM PROMO NIGHT')).toBe(false);
    expect(isSchoolProm('PURIM OF MEMORIES // 22.3🤡')).toBe(false);
  });

  it('leaves sold out parties off a topic page', () => {
    const jlm = { location: { name: 'Teddy Park, Jerusalem' } } as Partial<Party>;
    const list = [party({ slug: 'a', ...jlm }), party({ slug: 'b', ...jlm, soldOut: true }), party({ slug: 'c' })];
    expect(topicParties(topic('jerusalem'), list).map((p) => p.slug)).toEqual(['a']);
  });

  it('names the parties when there are few, counts them when there are many', () => {
    const t = topic('teens');
    expect(topicSummary(t, [], 2027)).toBe('');
    expect(topicSummary(t, [party({ age: '15+' })], 2027)).toContain('PURIM (');
    expect(topicSummary(t, Array.from({ length: 4 }, () => party({ age: '15+' })), 2027)).toMatch(/^נכון ל-\d+\.\d+\.\d{4} יש באתר 4 מסיבות פורים 2027 לנוער\..*100 ₪/);
  });

  it('never repeats the head term owned by /purim as a title, and survives an empty list', () => {
    for (const t of PURIM_TOPICS) {
      expect(t.title(2027)).not.toMatch(/^מסיבות פורים 2027/);
      const text = JSON.stringify([t.faqs(window, []), t.intro(window)]);
      expect(text).not.toMatch(/undefined|NaN|Infinity/);
    }
  });

  it('gives the Jerusalem dates of Shushan Purim', () => {
    expect(JSON.stringify(topic('jerusalem').faqs(window, []))).toContain('ב-2027 ביום רביעי, 24 במרץ');
  });

  it('is listed in the sitemap', () => {
    const urls = staticSitemapEntries(null).map((e) => e.url);
    for (const t of PURIM_TOPICS) expect(urls).toContain(`https://www.parties247.co.il/purim/${t.slug}`);
  });
});
