import type { Party } from '@/data/types';
import { byRank, isUnavailable, sortRankedWithinNight } from '@/components/home/homeData';
import { HOLIDAYS, getHolidayWindow, isPartyInHoliday } from '@/lib/holidays';

/**
 * Guide articles that have a matching set of parties to buy. Without this block
 * an article ends in "back to all articles", a dead end for someone who arrived
 * from search wanting to go out (the techno-clubs guide: 31 clicks/30d, #3 for
 * "מועדוני טכנו תל אביב", linked to zero parties — seo-update 2026-11-12).
 * Articles not listed here (house parties, safety, the parents' guide) get no block.
 */
export interface ArticlePartyTopic {
  heading: string;
  moreHref: string;
  moreLabel: string;
  match: (party: Party) => boolean;
  /** Best-ranked first instead of nearest night: for a topic spread over many nights, all of them ahead. */
  byRank?: boolean;
}

const tagHas = (party: Party, ...needles: string[]) =>
  party.tags.some((tag) => needles.some((n) => tag.toLowerCase().includes(n)));

const inArea = (party: Party, area: string, hebrew: string) =>
  (party.areas ?? []).includes(area) || tagHas(party, hebrew);

const isSylvesterDate = (dateStr: string) => {
  const md = dateStr.slice(5, 10);
  return md === '12-30' || md === '12-31' || md === '01-01';
};

export const ARTICLE_PARTY_TOPICS: Record<string, ArticlePartyTopic> = {
  'מדריך-מועדוני-טכנו-בתל-אביב': {
    heading: 'מסיבות טכנו והאוס קרובות',
    moreHref: '/genre/techno-music',
    moreLabel: 'לכל מסיבות הטכנו',
    match: (p) => p.musicType === 'טכנו' || tagHas(p, 'techno', 'טכנו', 'house', 'האוס'),
  },
  'מדריך-רייבים-בישראל': {
    heading: 'רייבים קרובים',
    moreHref: '/genre/rave-parties',
    moreLabel: 'לכל הרייבים',
    match: (p) =>
      p.musicType === 'טכנו' || p.musicType === 'טראנס' || tagHas(p, 'rave', 'רייב', 'underground', 'אנדרגראונד'),
  },
  'מדריך-מסיבת-טבע-ראשונה': {
    heading: 'מסיבות טבע קרובות',
    moreHref: '/parties/nature-trance-parties',
    moreLabel: 'לכל מסיבות הטבע',
    // Not eventType: the feed marks outdoor city nights (Port TLV mainstream) as
    // 'מסיבת טבע'. Match the page the block links to (trance) plus explicit tags.
    match: (p) => p.musicType === 'טראנס' || tagHas(p, 'טבע', 'nature'),
  },
  'פופ-ישראלי-ברחבות': {
    heading: 'מסיבות מיינסטרים קרובות',
    moreHref: '/genre/mainstream-music',
    moreLabel: 'לכל מסיבות המיינסטרים',
    match: (p) => p.musicType === 'מיינסטרים' || tagHas(p, 'mainstream', 'פופ'),
  },
  'מדריך-מסיבות-תל-אביב': {
    heading: 'המסיבות הקרובות בתל אביב',
    moreHref: '/cities/tel-aviv',
    moreLabel: 'לכל המסיבות בתל אביב',
    match: (p) => inArea(p, 'tel aviv', 'תל אביב'),
  },
  'מדריך-מסיבות-אילת-2026': {
    heading: 'המסיבות הקרובות באילת',
    moreHref: '/cities/eilat',
    moreLabel: 'לכל המסיבות באילת',
    match: (p) => inArea(p, 'eilat', 'אילת'),
  },
  'מדריך-מסיבות-סילבסטר-תל-אביב': {
    heading: 'מסיבות סילבסטר זמינות לרכישה',
    moreHref: '/sylvester',
    moreLabel: 'לכל מסיבות הסילבסטר',
    match: (p) => isSylvesterDate(p.date) || tagHas(p, 'סילבסטר', 'sylvester', 'silvester'),
  },
  'מתי-פורים-2027-ואיפה-חוגגים': {
    heading: 'מסיבות פורים שכבר במכירה',
    moreHref: '/purim',
    moreLabel: 'לכל מסיבות פורים 2027',
    match: (p) => isPartyInHoliday(p, HOLIDAYS.purim, getHolidayWindow(HOLIDAYS.purim)),
    byRank: true,
  },
};

/**
 * The parties to show under an article: matching, buyable, nearest nights first
 * and the best-ranked party first within a night (same order as every listing).
 * `parties` is the upcoming feed (getParties), so past events are already gone.
 */
export function pickArticleParties(parties: Party[], topic: ArticlePartyTopic, limit = 4): Party[] {
  const matching = parties.filter((p) => topic.match(p) && !isUnavailable(p));
  return (topic.byRank ? [...matching].sort(byRank) : sortRankedWithinNight(matching)).slice(0, limit);
}
