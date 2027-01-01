import { describe, expect, it, vi } from 'vitest';
import { byRank, cleanTitle, orderShelfParties, pickFlyers, sortRankedWithinNight, venueOf } from './homeData';
import { Party } from '@/data/types';
import { COUPON_CODE, couponFor, hasSiteCoupon } from '@/data/constants';

vi.hoisted(() => {
  vi.stubEnv('NEXT_PUBLIC_ACCOUNT1_REFERRAL_CODE', 'test-account1');
});

const at = (location: string) => ({ location } as unknown as Party);

describe('venueOf', () => {
  it('keeps venue name and a Hebrew city, drops street and country', () => {
    expect(venueOf(at('Gagarin Club TLV, דרך קיבוץ גלויות, Tel Aviv-Yafo, Israel'))).toBe('Gagarin Club TLV · תל אביב');
    expect(venueOf(at('הארבעה 28, Tel Aviv-Yafo, Israel'))).toBe('הארבעה 28 · תל אביב');
  });
  it('shows just the city when that is all there is', () => {
    expect(venueOf(at('Tel Aviv, ישראל'))).toBe('תל אביב');
    expect(venueOf(at('נתניה, ישראל'))).toBe('נתניה');
  });
  it('hides placeholder locations', () => {
    expect(venueOf(at('ישראל'))).toBe('');
    expect(venueOf(at('Unknown Location'))).toBe('');
  });
});

describe('cleanTitle', () => {
  it('strips admin emoji from carousel titles', () => {
    expect(cleanTitle('חם עכשיו🔥')).toBe('חם עכשיו');
    expect(cleanTitle('מסיבות סוכות 🍋')).toBe('מסיבות סוכות');
  });
});

describe('sortRankedWithinNight', () => {
  const party = (id: string, date: string, extra: Partial<Party> = {}) => ({ id, date, ...extra } as Party);

  it('puts account1 first across nights and ahead of higher-ranked parties', () => {
    const account1 = { referralCode: 'test-account1', rankScore: 1 };
    const sorted = sortRankedWithinNight([
      party('thu-high', '2026-10-15T22:00:00', { rankScore: 100 }),
      party('fri-account1', '2026-10-16T23:00:00', account1),
      party('thu-account1', '2026-10-15T23:00:00', account1),
    ]);
    expect(sorted.map((p) => p.id)).toEqual(['thu-account1', 'fri-account1', 'thu-high']);
  });

  it('orders by rank inside each account group and night', () => {
    const sorted = sortRankedWithinNight([
      party('thu-low', '2026-10-15T23:00:00', { rankScore: 10 }),
      party('fri-top', '2026-10-16T23:00:00', { rankScore: 100 }),
      party('thu-high', '2026-10-15T22:00:00', { rankScore: 80 }),
      party('thu-soldout', '2026-10-15T21:00:00', { rankScore: 99, soldOut: true }),
    ]);
    expect(sorted.map((p) => p.id)).toEqual(['thu-high', 'thu-low', 'fri-top', 'thu-soldout']);
  });

  it('puts a party whose sale is not open after the buyable ones of the same night', () => {
    const closed = { salesState: 'closed', from: null, hasFree: false, freeLabel: null, onlyFree: false, verified: true } as Party['priceInfo'];
    const sorted = sortRankedWithinNight([
      party('abroad-closed', '2026-10-23T18:00:00', { rankScore: 100, priceInfo: closed }),
      party('tlv', '2026-10-23T23:00:00', { rankScore: 5, ticketPrice: 80 }),
    ]);
    expect(sorted.map((p) => p.id)).toEqual(['tlv', 'abroad-closed']);
  });

  it('keeps date order when the backend sent no rank', () => {
    const sorted = sortRankedWithinNight([party('b', '2026-10-15T23:00:00'), party('a', '2026-10-15T22:00:00')]);
    expect(sorted.map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('byRank puts a ranked party before an unranked one', () => {
    expect(byRank(party('x', '2026-10-15', { rankScore: 0 }), party('y', '2026-10-15'))).toBeLessThan(0);
  });
});

describe('orderShelfParties', () => {
  const a = { id: 'a', date: '2026-12-05T22:00:00' } as unknown as Party;
  const b = { id: 'b', date: '2026-12-01T22:00:00' } as unknown as Party;
  it('sorts by date by default', () => {
    expect(orderShelfParties({}, [a, b]).map((p) => p.id)).toEqual(['b', 'a']);
  });
  it('keeps saved order when manualOrder is set', () => {
    expect(orderShelfParties({ manualOrder: true }, [a, b]).map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('pickFlyers', () => {
  const party = (id: string, extra: Partial<Party> = {}) => ({ id, name: id, imageUrl: `${id}.jpg`, date: '2027-03-22T22:00:00', ...extra } as Party);
  it('leads with pinned, then rank, and shows a repeated line or flyer once', () => {
    const picked = pickFlyers([
      party('low', { rankScore: 1 }),
      party('top', { rankScore: 90 }),
      party('claps-1', { name: 'CLAPS 🎭', rankScore: 50 }),
      party('claps-2', { name: 'CLAPS', rankScore: 40 }),
      party('same-flyer', { imageUrl: 'top.jpg', rankScore: 30 }),
      party('gone', { soldOut: true, rankScore: 99 }),
      party('pinned', { rankScore: 2 }),
    ], 4, ['pinned']);
    expect(picked.map((p) => p.id)).toEqual(['pinned', 'top', 'claps-1', 'low']);
  });
});

describe('couponFor', () => {
  it("prefers the organiser's code, falls back to ours on account1 only", () => {
    expect(couponFor({ couponCode: 'WAVES5', referralCode: 'other' })).toBe('WAVES5');
    expect(couponFor({ referralCode: 'test-account1' })).toBe(COUPON_CODE);
    expect(couponFor({ couponCode: null, referralCode: 'other' })).toBeUndefined();
  });
  it('a party with another code is not one our site code works for', () => {
    expect(hasSiteCoupon({ couponCode: 'WAVES5', referralCode: 'test-account1' })).toBe(false);
    expect(hasSiteCoupon({ referralCode: 'test-account1' })).toBe(true);
  });
});
