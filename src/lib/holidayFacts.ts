/** Live-inventory helpers shared by the holiday pages' summaries, sections and FAQs. */
import { Party } from '@/data/types';
import { isUnavailable } from '@/components/home/homeData';

/** Off a page's lists and counts: sold out, or no sale open right now (GoOut "closed"). */
export const isOpen = (p: Party) => !isUnavailable(p);

export const hasFreeAlcohol = (p: Party) => p.tags.some((t) => t.includes('אלכוהול חופשי'));

/** An explicit age of 21 or more in the party's name, e.g. "(30+)". */
export const OLDER_CROWD = /(^|\D)(2[1-9]|3\d)\s*\+|\+\s*(2[1-9]|3\d)(\D|$)/;

/** Only tiers actually on sale: a "coming soon" event can carry a placeholder price. */
export const isPriced = (p: Party) =>
  !p.soldOut && p.priceInfo?.salesState === 'on_sale' && (p.ticketPrice ?? 0) > 0;
export const priceOf = (p: Party) => Math.round(p.ticketPrice as number);

/** "X (77 ₪), Y (78 ₪)" for the cheapest parties, emoji stripped from promoter titles. */
export const listCheapest = (parties: Party[], max: number) =>
  parties
    .filter(isPriced)
    .sort((a, b) => priceOf(a) - priceOf(b))
    .slice(0, max)
    .map((p) => `${p.name.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim()} (${priceOf(p)} ₪)`)
    .join(', ');
