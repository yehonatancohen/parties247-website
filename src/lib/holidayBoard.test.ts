import { describe, expect, it } from 'vitest';
import { groupByNight } from './holidayBoard';
import { Party } from '@/data/types';

const p = (id: string, date: string) => ({ id, date } as Party);
const parties = [
  p('thu', '2027-03-25T22:30:00.000'),
  p('erev-a', '2027-03-22T22:00:00.000'),
  p('erev-b', '2027-03-22T23:00:00'),
  p('after-midnight', '2027-03-23T00:30:00'),
  p('noon', '2027-03-24T11:00:00'),
];
const ids = (n: { parties: Party[] }) => n.parties.map((x) => x.id);

describe('groupByNight', () => {
  it('splits by night in date order; a 00:30 start belongs to the evening before', () => {
    const nights = groupByNight(parties, [], '2027-01-01');
    expect(nights.map((n) => n.night)).toEqual(['2027-03-22', '2027-03-24', '2027-03-25']);
    expect(ids(nights[0])).toEqual(['erev-a', 'erev-b', 'after-midnight']);
  });
  it('puts a pinned party first in its own night and loses nobody', () => {
    const nights = groupByNight(parties, ['erev-b'], '2027-01-01');
    expect(ids(nights[0])).toEqual(['erev-b', 'erev-a', 'after-midnight']);
    expect(nights.flatMap(ids)).toHaveLength(parties.length);
  });
  it('drops nights that are over, not tonight', () => {
    expect(groupByNight(parties, [], '2027-03-24').map((n) => n.night)).toEqual(['2027-03-24', '2027-03-25']);
  });
});
