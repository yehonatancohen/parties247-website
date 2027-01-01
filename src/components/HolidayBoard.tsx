import { Party } from '@/data/types';
import { groupByNight } from '@/lib/holidayBoard';
import { pickFlyers } from './home/homeData';
import { formatDayShort, formatLongDate } from '@/lib/nights';
import PartyCard from './PartyCard';
import { PARTY_GRID_CLASS } from './PartyGrid';

interface HolidayBoardProps {
  parties: Party[];
  pinnedIds?: string[];
  /** What a night is called, by `YYYY-MM-DD`: "ערב פורים". */
  nightNames?: Record<string, string>;
}

/** One row on a wide screen. */
const FEATURED = 5;
const dayShort = (night: string) => formatDayShort(`${night}T00:00:00`);
const countLabel = (n: number) => (n === 1 ? 'מסיבה אחת' : `${n} מסיבות`);

/**
 * A holiday's parties under a heading per night, with a night filter. Many lines
 * sell the same name and flyer on two or three of the nights, so the date has to
 * be impossible to miss.
 *
 * Same trick as the home NightPicker: a native radio group and :has(), no
 * JavaScript. Every card stays in the HTML; a browser without :has() shows all.
 */
export default function HolidayBoard({ parties, pinnedIds = [], nightNames = {} }: HolidayBoardProps) {
  const nights = groupByNight(parties, pinnedIds);
  const total = nights.reduce((sum, n) => sum + n.parties.length, 0);
  if (total === 0) return null;
  // Pinned first, topped up with the best-ranked so one pin is not a lonely card in an
  // empty row. A short board needs no highlights: all of it is already in view.
  const featured = total > FEATURED * 2 ? pickFlyers(nights.flatMap((n) => n.parties), FEATURED, pinnedIds) : [];

  const css = nights
    .map(({ night }) => `[data-board]:has(#board-${night}:checked) [data-board-night]:not([data-board-night="${night}"]){display:none}`)
    .join('');
  const options = [
    { id: 'board-all', label: 'כל הערבים', count: total },
    ...nights.map(({ night, parties: list }) => ({ id: `board-${night}`, label: dayShort(night), count: list.length })),
  ];

  return (
    <div data-board className="font-apple mx-auto max-w-[1200px] px-4 pt-8 sm:px-6">
      {nights.length > 1 && (
        <>
          <style dangerouslySetInnerHTML={{ __html: css }} />
          <div role="radiogroup" aria-label="סינון לפי ערב" className="flex flex-wrap justify-center gap-2">
            {options.map((option, i) => (
              <label
                key={option.id}
                className="flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-hairline px-3.5 text-[14px] font-medium text-ink transition-colors hover:bg-tile has-[:checked]:border-action has-[:checked]:bg-action has-[:checked]:text-on-action has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-link sm:px-4 sm:text-[15px]"
              >
                <input type="radio" name="board-night" id={option.id} defaultChecked={i === 0} className="sr-only" />
                {option.label}
                <span className="text-[12px] tabular-nums opacity-70">{option.count}</span>
              </label>
            ))}
          </div>
        </>
      )}

      {featured.length > 0 && nights.length > 1 && (
        <section data-board-night="featured" aria-labelledby="board-featured-title" className="pt-10">
          <h3 id="board-featured-title" className="mb-5 text-[22px] font-bold sm:text-[28px]">מסיבות נבחרות</h3>
          <div className={PARTY_GRID_CLASS}>
            {featured.map((party) => <PartyCard key={party.id} party={party} />)}
          </div>
        </section>
      )}

      {nights.map(({ night, parties: list }) => (
        <section key={night} data-board-night={night} aria-labelledby={`board-title-${night}`} className="pt-10 sm:pt-14">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-hairline pb-3">
            <h3 id={`board-title-${night}`} className="text-[22px] font-bold leading-tight sm:text-[28px]">
              {formatLongDate(night)}
              {nightNames[night] && <span className="font-medium text-ink-2"> · {nightNames[night]}</span>}
            </h3>
            <span className="text-[14px] tabular-nums text-ink-3">{countLabel(list.length)}</span>
          </div>
          <div className={PARTY_GRID_CLASS}>
            {list.map((party) => <PartyCard key={party.id} party={party} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
