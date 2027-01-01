/** Splits a multi-night holiday's parties into nights for the board on its page. */
import { Party } from '@/data/types';
import { currentNight, nightOf } from '@/lib/nights';

export interface BoardNight {
  /** `YYYY-MM-DD` of the evening. */
  night: string;
  parties: Party[];
}

/**
 * Nights in date order, over ones dropped. Inside a night the incoming order is
 * kept (coupon parties, then rank), with the owner's pinned parties first.
 */
export function groupByNight(parties: Party[], pinnedIds: string[] = [], tonight: string = currentNight()): BoardNight[] {
  const nights = new Map<string, Party[]>();
  for (const party of parties) {
    const night = nightOf(party.date);
    if (!night || night < tonight) continue;
    nights.set(night, [...(nights.get(night) ?? []), party]);
  }
  const pin = (p: Party) => (pinnedIds.includes(p.id) ? 0 : 1);
  return [...nights]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([night, list]) => ({ night, parties: [...list].sort((a, b) => pin(a) - pin(b)) }));
}
