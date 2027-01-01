/** Data and live facts shared by `/purim` and its topic pages (`/purim/teens`, `/purim/jerusalem`...). */
import { cache } from 'react';
import * as api from '@/services/api';
import { Party } from '@/data/types';
import { isTeenAge } from '@/lib/age';
import { hasFreeAlcohol, isOpen } from '@/lib/holidayFacts';
import { formatDayShort, nightOf } from '@/lib/nights';
import { HOLIDAYS, HolidayWindow, applyHolidayCuration, filterPartiesInHolidayWindow, getHebcalDateInWindow } from '@/lib/holidays';

export const PURIM = HOLIDAYS.purim;

// Not `areas`: the backend's "tel aviv" area also covers Herzliya, Rishon and the Dead Sea cliffs.
export const isInTelAviv = (p: Party) =>
  p.tags.some((t) => t.includes('תל אביב')) || /תל אביב|tel aviv|\btlv\b/i.test(p.location.name);
export const isInJerusalem = (p: Party) => /ירושלים|jerusalem/i.test(p.location.name);
// `eventType: 'פסטיבל'` only means the title says "festival" (club nights do too), so go by the place.
const OUTDOOR = /open[ -]?air|\bpark\b|\bfields?\b|פארק|מדבר|יער|חוף|מצוקי/i;
export const isOutdoor = (p: Party) => p.eventType === 'מסיבת טבע' || OUTDOOR.test(`${p.name} ${p.location.name}`);
/** Under-18 entry. Never an event whose ticket includes alcohol, whatever its age field says. */
export const isForTeens = (p: Party) => isTeenAge(p.age) && !hasFreeAlcohol(p);

/** "חמישי 25.3" from a `YYYY-MM-DD` day. */
export const dayShort = (ymd: string) => formatDayShort(`${ymd}T00:00:00`);

/** "נכון ל-25.12.2026": when these facts were computed (the page rebuilds itself every minute it is visited). */
export const asOf = (now: Date = new Date()) =>
  `נכון ל-${new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: 'numeric' }).format(now)}`;

/** Nights by number of open parties, busiest first. */
export function busiestNights(parties: Party[]): { night: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of parties.filter(isOpen)) {
    const night = nightOf(p.date);
    if (night) counts.set(night, (counts.get(night) ?? 0) + 1);
  }
  return [...counts]
    .map(([night, count]) => ({ night, count }))
    .sort((a, b) => b.count - a.count || a.night.localeCompare(b.night));
}

/** Night headings on the board. Evenings: the holiday starts the evening before its date. */
export function purimNightNames(window: HolidayWindow): Record<string, string> {
  const erev = getHebcalDateInWindow(window, 'Erev Purim');
  const purim = getHebcalDateInWindow(window, 'Purim');
  return {
    ...(erev && { [erev]: 'ערב פורים' }),
    ...(purim && { [purim]: 'פורים, וערב שושן פורים בירושלים' }),
  };
}

// Cached per request, so the live count in a title costs no extra fetch.
export const getPurimData = cache(async (): Promise<{ parties: Party[]; pinnedIds: string[] }> => {
  try {
    const [allParties, curation] = await Promise.all([api.getParties(), api.getHolidayCuration(PURIM.slug)]);
    return {
      parties: applyHolidayCuration(filterPartiesInHolidayWindow(allParties, PURIM), allParties, curation),
      pinnedIds: curation?.partyIds ?? [],
    };
  } catch (error) {
    console.error('Failed to fetch Purim data:', error);
    // Rethrow: during ISR regeneration an error keeps the last good page cached
    // instead of replacing it with an empty one (build time is handled in api.ts).
    throw error;
  }
});

export const getPurimParties = async (): Promise<Party[]> => (await getPurimData()).parties;
