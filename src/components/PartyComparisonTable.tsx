import React from 'react';
import Link from 'next/link';
import { Party } from '@/data/types';
import { isCouponEligible } from '@/data/constants';
import { cleanTitle, venueOf } from '@/components/home/homeData';
import { formatDayShort, formatTime } from '@/lib/nights';
import { tablePriceView } from '@/lib/price';

import { prioritizeAccount1 } from './home/homeData';

interface PartyComparisonTableProps {
  parties: Party[];
  caption?: string;
  showDate?: boolean;
}

function resolveVenueLabel(party: Party): string {
  const venue = venueOf(party);
  if (venue && venue !== 'ישראל' && venue !== 'Location not specified') {
    return venue;
  }
  const inTelAviv =
    (party.areas ?? []).includes('tel aviv') ||
    party.tags.some((t) => t.includes('תל אביב'));
  return inTelAviv ? 'תל אביב (מיקום בעמוד האירוע)' : 'מיקום בעמוד האירוע';
}

function resolveCrowdSummary(party: Party): string {
  const explicitAge = party.name.match(/\b(2[1-9]|3\d)\s*\+|\+\s*(2[1-9]|3\d)\b/);
  const ageLabel = explicitAge
    ? `${explicitAge[1] || explicitAge[2]}+`
    : party.age && party.age !== 'כל הגילאים'
      ? party.age
      : '18+';

  const parts: string[] = [];
  if (party.musicType && party.musicType !== 'אחר') {
    parts.push(party.musicType);
  }
  if (party.tags.some((t) => t.includes('אלכוהול חופשי'))) {
    parts.push('אלכוהול חופשי');
  }
  parts.push(ageLabel);
  return parts.join(' · ');
}

export default function PartyComparisonTable({
  parties,
  caption,
  showDate = false,
}: PartyComparisonTableProps) {
  if (parties.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-[24px] border border-hairline bg-tile">
      <table className="w-full min-w-[640px] border-collapse text-right text-[15px]" dir="rtl">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="border-b border-hairline bg-tile-raised text-[13px] font-semibold text-ink-2">
          <tr>
            <th scope="col" className="px-4 py-3.5 sm:px-5">מסיבה</th>
            <th scope="col" className="px-4 py-3.5 sm:px-5">מתחם ואזור</th>
            <th scope="col" className="px-4 py-3.5 sm:px-5">סגנון וקהל</th>
            <th scope="col" className="px-4 py-3.5 sm:px-5">מחיר כרטיס עדכני</th>
            <th scope="col" className="px-4 py-3.5 text-left sm:px-5">סטטוס וכרטיסים</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {prioritizeAccount1(parties).map((party) => {
            const title = cleanTitle(party.name) || party.name;
            const venueLabel = resolveVenueLabel(party);
            const timeLabel = formatTime(party.date);
            const dayLabel = showDate ? formatDayShort(party.date) : null;
            const subTime = [dayLabel, timeLabel ? (showDate ? timeLabel : `פתיחת דלתות ${timeLabel}`) : null]
              .filter(Boolean)
              .join(' · ');
            const price = tablePriceView(party);
            const hasCoupon = !party.soldOut && price.buyable && isCouponEligible(party.referralCode);

            return (
              <tr key={party.id} className="transition-colors hover:bg-tile-hover">
                <td className="max-w-[230px] px-4 py-3.5 align-middle sm:max-w-[280px] sm:px-5">
                  <Link
                    href={`/event/${party.slug}`}
                    prefetch={false}
                    className="block font-semibold text-ink transition-colors hover:text-link"
                  >
                    {title}
                  </Link>
                  {subTime && (
                    <span className="mt-0.5 block text-[13px] tabular-nums text-ink-3">{subTime}</span>
                  )}
                </td>
                <td className="px-4 py-3.5 align-middle text-ink-2 sm:px-5">
                  {venueLabel}
                </td>
                <td className="px-4 py-3.5 align-middle text-ink-2 sm:px-5">
                  {resolveCrowdSummary(party)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 align-middle sm:px-5">
                  <span className={`font-semibold tabular-nums ${price.buyable ? 'text-ink' : 'text-ink-3'}`}>
                    {price.primary}
                  </span>
                  {price.secondary && (
                    <span className="mt-0.5 block text-[12px] text-ink-2">{price.secondary}</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-left align-middle sm:px-5">
                  {party.soldOut || party.priceInfo?.salesState === 'sold_out' ? (
                    <span className="inline-block rounded-full border border-hairline px-3 py-1 text-[13px] text-ink-3">
                      אזל
                    </span>
                  ) : !price.buyable ? (
                    <Link
                      href={`/event/${party.slug}`}
                      prefetch={false}
                      className="text-[14px] font-medium text-ink-2 transition-colors hover:text-link"
                    >
                      לפרטי האירוע
                    </Link>
                  ) : (
                    <div className="inline-flex items-center gap-2">
                      {hasCoupon && (
                        <span className="rounded-full border border-action/50 px-2.5 py-0.5 text-[12px] font-medium text-link">
                          קוד הנחה
                        </span>
                      )}
                      <Link
                        href={`/event/${party.slug}`}
                        prefetch={false}
                        className="rounded-full bg-action px-3.5 py-1.5 text-[13px] font-semibold text-on-action transition-colors hover:bg-action-hover"
                      >
                        {hasCoupon ? 'כרטיסים + קופון' : 'לכרטיסים'}
                      </Link>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
