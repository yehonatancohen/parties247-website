/**
 * Computed date windows for holiday landing pages (`/sukkot`, `/hanukkah`, ...).
 *
 * Hebrew-calendar holidays shift every Gregorian year, so their dates are computed
 * via `@hebcal/core` rather than hardcoded — a page written today must still show
 * the right window next year without a code edit. Halloween and Sylvester are fixed
 * Gregorian dates and don't touch hebcal at all.
 *
 * Party dates from the backend are naive Israel wall-clock strings (see `dates.ts`
 * header comment) — the `YYYY-MM-DD` prefix of that string *is* the Israel calendar
 * day already, no timezone conversion needed to compare it against a window.
 */
import { HDate, HebrewCalendar } from '@hebcal/core';
import { Party } from '@/data/types';
import { getIsraelDateString } from './dates';
import { sortRankedWithinNight } from '@/components/home/homeData';

export interface HolidayDef {
  slug: string;
  hebrewName: string;
  source: 'hebcal' | 'fixed';
  /** Exact hebcal event description marking the first day of the holiday window. */
  hebcalStartDesc?: string;
  /** Exact hebcal event description marking the last day; defaults to `hebcalStartDesc`. */
  hebcalEndDesc?: string;
  /** 1-indexed Gregorian month/day, for `source: 'fixed'` holidays. */
  fixedMonthDay?: { month: number; day: number };
  /** Extra days to include before the holiday's first day (e.g. erev-evening parties). */
  leadDays: number;
  /** Extra days to include after the holiday's last day. */
  trailDays: number;
  /**
   * For a window wide enough to include ordinary weekends: outside the core
   * days only parties named or tagged with `match` belong to the holiday, so
   * the regular weekly lines of those nights stay off its page.
   */
  themed?: { match: RegExp; coreLeadDays: number; coreTrailDays: number };
  /** The night crosses into the next civil year, so people search for it under both years. */
  spansNewYear?: boolean;
  /**
   * Days before the window its link enters the site header (default
   * `DEFAULT_NAV_LEAD_DAYS`). Longer for a holiday with a full list of parties
   * months ahead: the header link is on every page, and Google needs weeks.
   */
  navLeadDays?: number;
}

const DEFAULT_NAV_LEAD_DAYS = 14;

export const HOLIDAYS: Record<string, HolidayDef> = {
  sukkot: {
    slug: 'sukkot',
    hebrewName: 'סוכות',
    source: 'hebcal',
    hebcalStartDesc: 'Sukkot I',
    hebcalEndDesc: 'Shmini Atzeret',
    leadDays: 1,
    trailDays: 0,
  },
  halloween: {
    slug: 'halloween',
    hebrewName: 'האלווין',
    source: 'fixed',
    fixedMonthDay: { month: 10, day: 31 },
    leadDays: 3,
    trailDays: 0,
  },
  hanukkah: {
    slug: 'hanukkah',
    hebrewName: 'חנוכה',
    source: 'hebcal',
    hebcalStartDesc: 'Chanukah: 1 Candle',
    hebcalEndDesc: 'Chanukah: 8th Day',
    leadDays: 0,
    trailDays: 0,
  },
  sylvester: {
    slug: 'sylvester',
    hebrewName: 'סילבסטר',
    source: 'fixed',
    fixedMonthDay: { month: 12, day: 31 },
    leadDays: 1,
    trailDays: 1,
    spansNewYear: true,
  },
  purim: {
    slug: 'purim',
    hebrewName: 'פורים',
    source: 'hebcal',
    hebcalStartDesc: 'Erev Purim',
    hebcalEndDesc: 'Purim',
    // Purim often falls midweek and most of its parties move to the weekends
    // around it (2027: Mon-Wed 22-24.3, but Thu 25.3 is the busiest night).
    leadDays: 4,
    trailDays: 4,
    themed: { match: /פורים|purim/i, coreLeadDays: 2, coreTrailDays: 1 },
    // From the day Sylvester ends (the header shows only the nearest holiday).
    navLeadDays: 80,
  },
  'yom-haatzmaut': {
    slug: 'yom-haatzmaut',
    hebrewName: 'יום העצמאות',
    source: 'hebcal',
    hebcalStartDesc: "Yom HaAtzma'ut",
    hebcalEndDesc: "Yom HaAtzma'ut",
    leadDays: 1,
    trailDays: 0,
  },
};

export interface HolidayWindow {
  /** Inclusive window start, `YYYY-MM-DD`. */
  start: string;
  /** Inclusive window end, `YYYY-MM-DD`. */
  end: string;
  /** Civil year of the holiday's first day — the year to show in title/H1/meta. */
  year: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => `${y}-${pad2(m)}-${pad2(d)}`;

function shiftYmd(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return ymd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * `HDate.greg()` builds its `Date` from *local* year/month/day components, so
 * reading it back with `getFullYear`/`getMonth`/`getDate` (also local) round-trips
 * correctly regardless of the process's TZ — `toISOString()` would not (it re-reads
 * in UTC and can shift the day).
 */
function gregEventYmd(hdate: HDate): string {
  const g = hdate.greg();
  return ymd(g.getFullYear(), g.getMonth() + 1, g.getDate());
}

function findHebcalDateYmd(hebrewYear: number, desc: string): string | undefined {
  const events = HebrewCalendar.calendar({ year: hebrewYear, isHebrewYear: true, il: true });
  const ev = events.find((e) => e.getDesc() === desc);
  return ev ? gregEventYmd(ev.getDate()) : undefined;
}

/**
 * The next upcoming-or-current occurrence of a holiday's window, relative to `now`.
 * Never returns an already-fully-passed window — always the live or next one.
 */
export function getHolidayWindow(def: HolidayDef, now: Date = new Date()): HolidayWindow {
  const todayYmd = getIsraelDateString(now);

  if (def.source === 'fixed') {
    if (!def.fixedMonthDay) throw new Error(`${def.slug}: fixed holiday missing fixedMonthDay`);
    const [todayY] = todayYmd.split('-').map(Number);
    // Last year's too: on 1 January the Sylvester window is still open.
    for (const year of [todayY - 1, todayY, todayY + 1]) {
      const anchor = ymd(year, def.fixedMonthDay.month, def.fixedMonthDay.day);
      const start = shiftYmd(anchor, -def.leadDays);
      const end = shiftYmd(anchor, def.trailDays);
      if (end >= todayYmd) return { start, end, year };
    }
    // Unreachable in practice (the year+1 branch always qualifies), but keep a
    // deterministic fallback rather than throwing.
    const anchor = ymd(todayY + 1, def.fixedMonthDay.month, def.fixedMonthDay.day);
    return { start: shiftYmd(anchor, -def.leadDays), end: shiftYmd(anchor, def.trailDays), year: todayY + 1 };
  }

  if (!def.hebcalStartDesc) throw new Error(`${def.slug}: hebcal holiday missing hebcalStartDesc`);
  const endDesc = def.hebcalEndDesc ?? def.hebcalStartDesc;

  // Noon UTC keeps the calendar-day read-back stable across the TZs this runs
  // under (Vercel's UTC server, and local `Asia/Jerusalem`/`UTC` test runs).
  const [ty, tm, td] = todayYmd.split('-').map(Number);
  const noonUtcToday = new Date(Date.UTC(ty, tm - 1, td, 12));
  const currentHebrewYear = new HDate(noonUtcToday).getFullYear();

  for (const hy of [currentHebrewYear, currentHebrewYear + 1]) {
    const startAnchor = findHebcalDateYmd(hy, def.hebcalStartDesc);
    const endAnchor = findHebcalDateYmd(hy, endDesc);
    if (!startAnchor || !endAnchor) continue;
    const start = shiftYmd(startAnchor, -def.leadDays);
    const end = shiftYmd(endAnchor, def.trailDays);
    if (end >= todayYmd) {
      return { start, end, year: Number(startAnchor.split('-')[0]) };
    }
  }

  throw new Error(`${def.slug}: could not resolve a hebcal window for ${todayYmd}`);
}

/** Year text for titles and links: `2026`, or `2026/2027` for a night that crosses the new year. */
export function getHolidayYearLabel(def: HolidayDef, window: HolidayWindow): string {
  return def.spansNewYear ? `${window.year}/${window.year + 1}` : String(window.year);
}

/**
 * Year to put in a link or nav label: the year people search. For Sylvester
 * that is the year that comes in at midnight ("מסיבות סילבסטר 2027"), the
 * phrase /sylvester's title leads with, so every internal anchor repeats it.
 */
export function getHolidaySearchYear(def: HolidayDef, window: HolidayWindow): number {
  return def.spansNewYear ? window.year + 1 : window.year;
}

/** Holidays from the soonest (or current) to the furthest, so a past one drops to the end by itself. */
export function getUpcomingHolidays(now: Date = new Date()): { def: HolidayDef; window: HolidayWindow }[] {
  return Object.values(HOLIDAYS)
    .flatMap((def) => {
      try {
        return [{ def, window: getHolidayWindow(def, now) }];
      } catch {
        return []; // one unresolved window must not break every page that links to holidays
      }
    })
    .sort((a, b) => (a.window.start < b.window.start ? -1 : 1));
}

/** Ready-made chips for the next holidays. Server only: hebcal must not reach the client bundle. */
export function getUpcomingHolidayLinks(limit?: number, now: Date = new Date()): { label: string; href: string }[] {
  return getUpcomingHolidays(now)
    .slice(0, limit)
    .map(({ def, window }) => ({
      label: `מסיבות ${def.hebrewName} ${getHolidaySearchYear(def, window)}`,
      href: `/${def.slug}`,
    }));
}

/** True when `now` falls within `daysBefore` days of a holiday window's start. */
export function isHolidayApproaching(def: HolidayDef, daysBefore: number, now: Date = new Date()): boolean {
  const window = getHolidayWindow(def, now);
  const todayYmd = getIsraelDateString(now);
  const threshold = shiftYmd(window.start, -daysBefore);
  return todayYmd >= threshold && todayYmd <= window.end;
}

/** The nearest holiday, once it is within its nav lead time: the one the whole site points at. */
export function getNearHoliday(now: Date = new Date()): { def: HolidayDef; window: HolidayWindow } | undefined {
  const next = getUpcomingHolidays(now)[0];
  return next && isHolidayApproaching(next.def, next.def.navLeadDays ?? DEFAULT_NAV_LEAD_DAYS, now) ? next : undefined;
}

/** Its header link. */
export function getNavHoliday(now: Date = new Date()): { href: string; label: string } | undefined {
  const next = getNearHoliday(now);
  if (!next) return undefined;
  return { href: `/${next.def.slug}`, label: `${next.def.hebrewName} ${getHolidaySearchYear(next.def, next.window)}` };
}

/** Date (`YYYY-MM-DD`) of a hebcal event in the same Hebrew year as the window, e.g. 'Shushan Purim'. */
export function getHebcalDateInWindow(window: HolidayWindow, desc: string): string | undefined {
  const [y, m, d] = window.start.split('-').map(Number);
  return findHebcalDateYmd(new HDate(new Date(Date.UTC(y, m - 1, d, 12))).getFullYear(), desc);
}

/** Whether a party belongs to a holiday: date in the window, and themed when outside the core days. */
export function isPartyInHoliday(party: Pick<Party, 'date' | 'name' | 'tags'>, def: HolidayDef, window: HolidayWindow): boolean {
  const day = (party.date || '').slice(0, 10);
  if (day < window.start || day > window.end) return false;
  if (!def.themed) return true;
  const { match, coreLeadDays, coreTrailDays } = def.themed;
  const coreStart = shiftYmd(window.start, def.leadDays - coreLeadDays);
  const coreEnd = shiftYmd(window.end, coreTrailDays - def.trailDays);
  if (day >= coreStart && day <= coreEnd) return true;
  return match.test(party.name || '') || (party.tags ?? []).some((t) => match.test(t));
}

/** Filters parties to those that belong to the holiday (see `isPartyInHoliday`), by date. */
export function filterPartiesInHolidayWindow(parties: Party[], def: HolidayDef, now: Date = new Date()): Party[] {
  const window = getHolidayWindow(def, now);
  return parties
    .filter((p) => isPartyInHoliday(p, def, window))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Owner's per-page choices from the admin (`GET /api/holiday-pages/<slug>`). */
export interface HolidayCuration {
  /** Pinned parties, shown first in exactly this order (may be outside the window). */
  partyIds: string[];
  /** Parties removed from the page even though they fall in the window. */
  hiddenIds: string[];
}

/**
 * Final list for a holiday page: pinned parties first in the owner's order,
 * then every other in-window party that isn't hidden, in the site's usual
 * order (sold-out last, by night, best-ranked first within a night). New parties
 * that appear in the window later show up automatically after the pinned ones.
 * Pinned ids that are no longer in `allParties` (past, deleted) are skipped.
 */
export function applyHolidayCuration(
  windowParties: Party[],
  allParties: Party[],
  curation: HolidayCuration | null,
): Party[] {
  if (!curation || (curation.partyIds.length === 0 && curation.hiddenIds.length === 0)) {
    return sortRankedWithinNight(windowParties);
  }
  const byId = new Map<string, Party>();
  for (const p of [...allParties, ...windowParties]) byId.set(p.id, p);
  const hidden = new Set(curation.hiddenIds);
  const pinned: Party[] = [];
  const pinnedIds = new Set<string>();
  for (const id of curation.partyIds) {
    const party = byId.get(id);
    if (party && !pinnedIds.has(id)) {
      pinned.push(party);
      pinnedIds.add(id);
    }
  }
  const rest = windowParties.filter((p) => !pinnedIds.has(p.id) && !hidden.has(p.id));
  return [...pinned, ...sortRankedWithinNight(rest)];
}
