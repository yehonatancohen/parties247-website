import { Carousel, Party } from '@/data/types';
import { isCouponEligible } from '@/data/constants';
import { nightOf } from '@/lib/nights';
import { createCarouselSlug } from '@/lib/carousels';
import { priceView } from '@/lib/price';

const CITY_NAMES: Record<string, string> = {
  'tel aviv-yafo': 'תל אביב',
  'tel aviv': 'תל אביב',
  'tel-aviv': 'תל אביב',
  'תל אביב-יפו': 'תל אביב',
  'תל אביב': 'תל אביב',
  haifa: 'חיפה',
  'חיפה': 'חיפה',
  jerusalem: 'ירושלים',
  'ירושלים': 'ירושלים',
  eilat: 'אילת',
  'אילת': 'אילת',
  'rishon lezion': 'ראשון לציון',
  'ראשון לציון': 'ראשון לציון',
  holon: 'חולון',
  'חולון': 'חולון',
  'ramat yishai': 'רמת ישי',
  'רמת ישי': 'רמת ישי',
  'beer sheva': 'באר שבע',
  'באר שבע': 'באר שבע',
  'הרצליה': 'הרצליה',
  herzliya: 'הרצליה',
  'נתניה': 'נתניה',
  netanya: 'נתניה',
  'אשדוד': 'אשדוד',
  ashdod: 'אשדוד',
  'ramat hasharon': 'רמת השרון',
  athens: 'אתונה',
};
const DROP_PARTS = new Set(['israel', 'israël', 'ישראל', 'greece', 'unknown location', 'north']);

/**
 * Short venue line in Hebrew: "<venue> · <city>", no street numbers or country
 * ("Gagarin Club TLV, דרך קיבוץ גלויות, Tel Aviv-Yafo, Israel" → "Gagarin Club TLV · תל אביב").
 * Backend sends `location` as a plain string today, the type says object — accept both.
 */
export function venueOf(party: Party): string {
  const loc = party.location as unknown;
  const raw = typeof loc === 'string' ? loc : (loc as { name?: string } | undefined)?.name;
  if (!raw) return '';
  const parts = raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !DROP_PARTS.has(part.toLowerCase()));
  if (parts.length === 0) return '';

  const city = parts.map((part) => CITY_NAMES[part.toLowerCase()]).find(Boolean);
  const venue = CITY_NAMES[parts[0].toLowerCase()] ? '' : parts[0];
  return [venue, city].filter(Boolean).join(' · ') || parts[0];
}

export function priceOf(party: Party): number | null {
  const { amount } = priceView(party);
  return amount === null ? null : Math.round(amount);
}

/** Carousel titles are typed in the admin with trailing emoji ("חם עכשיו🔥"). */
export function cleanTitle(title: string): string {
  return title
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}‍️]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const byDate = (a: Party, b: Party) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

export const byAccount = (a: Party, b: Party) =>
  Number(isCouponEligible(b.referralCode)) - Number(isCouponEligible(a.referralCode));

export function prioritizeAccount1(parties: Party[]): Party[] {
  return [...parties].sort(byAccount);
}
/**
 * Nothing to buy right now: sold out, or GoOut's sale isn't open (e.g. an event
 * abroad listed months ahead). These go after everything that can be bought.
 */
export const isUnavailable = (party: Party): boolean => !!party.soldOut || priceView(party).closed;

export function sortForDisplay(parties: Party[]): Party[] {
  return [...parties].sort((a, b) => byAccount(a, b) || Number(isUnavailable(a)) - Number(isUnavailable(b)) || byDate(a, b));
}

/**
 * Higher backend `rankScore` first (our commission per ticket x how likely a
 * visitor is to buy; the owner sets per-party commission in the admin).
 */
export const byRank = (a: Party, b: Party) =>
  (b.rankScore ?? -1) - (a.rankScore ?? -1);

/**
 * Flyers that represent a whole list (a holiday's hero or home tile): pinned first,
 * then the best-ranked. In list order they were five parties of the first night.
 * Lines reuse one flyer and name across nights, so each shows once.
 */
export function pickFlyers(parties: Party[], count: number, pinnedIds: string[] = []): Party[] {
  const pin = (p: Party) => {
    const i = pinnedIds.indexOf(p.id);
    return i < 0 ? Infinity : i;
  };
  const seen = new Set<string>();
  return parties
    .filter((p) => p.imageUrl && !isUnavailable(p))
    .sort((a, b) => (pin(a) === pin(b) ? 0 : pin(a) - pin(b)) || byAccount(a, b) || byRank(a, b) || byDate(a, b))
    .filter((p) => {
      const keys = [p.imageUrl, cleanTitle(p.name).toLowerCase()];
      if (keys.some((k) => seen.has(k))) return false;
      keys.forEach((k) => seen.add(k));
      return true;
    })
    .slice(0, count);
}

/**
 * Within each account group, order by night and rank parties within each night.
 */
export function sortRankedWithinNight(parties: Party[]): Party[] {
  return [...parties].sort(
    (a, b) =>
      byAccount(a, b) ||
      Number(isUnavailable(a)) - Number(isUnavailable(b)) ||
      (nightOf(a.date) ?? a.date).localeCompare(nightOf(b.date) ?? b.date) ||
      byRank(a, b) ||
      byDate(a, b)
  );
}

/**
 * Order of a shelf's parties. Carousels the owner curated by hand (manualOrder)
 * keep their saved partyIds order within each account group.
 */
export function orderShelfParties(carousel: Pick<Carousel, 'manualOrder'>, parties: Party[]): Party[] {
  return carousel.manualOrder ? prioritizeAccount1(parties) : sortForDisplay(parties);
}

export interface HomeShelf {
  id: string;
  title: string;
  href: string;
  parties: Party[];
}

export function buildShelves(carousels: Carousel[], parties: Party[]): HomeShelf[] {
  const lookup = new Map(parties.map((p) => [String(p.id ?? (p as Party & { _id?: string })._id), p]));

  return [...carousels]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((carousel) => {
      const lowerTitle = carousel.title.toLowerCase();
      let href = `/carousels/${createCarouselSlug(carousel.title)}`;
      if (lowerTitle.includes('purim') || carousel.title.includes('פורים')) href = '/purim';
      else if (lowerTitle.includes('rosh hashan') || /ראש[ -]השנה/.test(carousel.title)) href = '/rosh-hashana';
      else if (lowerTitle.includes('sukkot') || lowerTitle.includes('succot') || carousel.title.includes('סוכות')) href = '/sukkot';
      else if (/s[iy]lvester|\bnye\b/.test(lowerTitle) || carousel.title.includes('סילבסטר')) href = '/sylvester';
      else if (/(c?h)anuk+ah/.test(lowerTitle) || carousel.title.includes('חנוכה')) href = '/hanukkah';

      const shelfParties = (carousel.partyIds ?? [])
        .map((id) => lookup.get(String(id)))
        .filter((p): p is Party => Boolean(p));

      return {
        id: carousel.id,
        title: cleanTitle(carousel.title),
        href,
        parties: orderShelfParties(carousel, shelfParties),
      };
    })
    .filter((shelf) => shelf.parties.length > 0);
}
