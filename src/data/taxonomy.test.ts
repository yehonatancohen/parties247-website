import { describe, expect, it } from 'vitest';
import { filterPartiesByTaxonomy, findClubForParty, findTaxonomyConfig } from './taxonomy';
import type { Party } from './types';

const party = (name: string, location: string): Pick<Party, 'name' | 'location'> => ({
  name,
  location: { name: location },
});

const fullParty = (name: string, location: string): Party => ({
  id: name,
  slug: name,
  name,
  description: '',
  tags: [],
  musicGenres: '',
  imageUrl: '',
  date: '2026-12-31T22:00:00',
  location: { name: location },
  originalUrl: '',
  region: 'מרכז',
  musicType: 'מיינסטרים',
  eventType: 'מסיבת מועדון',
  age: '18+',
});

describe('findClubForParty', () => {
  it('matches a club named in the party title', () => {
    expect(findClubForParty(party('ROOM 48 | OPENING WEEK | 1.10 | OMRI', "המלך ג'ורג' 48, תל אביב-יפו"))?.path).toBe('/club/room-48');
    expect(findClubForParty(party('THURSDAY PANDA TLV | 03.12', 'נחלת בנימין 52, Tel Aviv-Yafo, Israel'))?.path).toBe('/club/panda-tlv');
    expect(findClubForParty(party('CAPPELLA | HANUKKAH EVE | FRIDAY 4.12', 'הארבעה 28, Tel Aviv-Yafo, Israel'))?.path).toBe('/club/cappella');
  });

  it('matches a club named in the venue including Moonchild / Port TLV and Expo', () => {
    expect(findClubForParty(party('FRIDAY OPEN AIR', 'Gagarin Club TLV, דרך קיבוץ גלויות, Tel Aviv-Yafo, Israel'))?.path).toBe('/club/gagarin');
    expect(findClubForParty(party('NYE 2027 • PORT TLV', "Moonchild - מון צ'ילד, תל אביב-יפו, ישראל"))?.path).toBe('/club/moon-child');
    expect(findClubForParty(party('אקספו ביתן 2', 'אקספו תל אביב, שדרות רוקח, תל אביב-יפו, ישראל'))?.path).toBe('/club/expo-tel-aviv');
    expect(findClubForParty(party('JOHN DOE FRIDAY 04.12', "John Doe - ג'ון דו, שדרות רוטשילד, תל אביב-יפו, ישראל"))?.path).toBe('/club/john-doe');
  });

  it('does not falsely match Reading 3 in Tel Aviv Port to moon-child', () => {
    expect(findClubForParty(party('OMIKI: CROSSOVER • READING 3 TLV', 'רידינג 3 נמל תל אביב'))).toBeUndefined();
  });

  it('sends each Haoman 17 to its own city page', () => {
    expect(findClubForParty(party('MOR AVRAHAMI | ONE LOVE', 'Haoman 17 Tel Aviv - האומן 17 תל אביב, Abarbanel Street, Tel Aviv-Yafo, Israel'))?.path).toBe('/club/haoman-17-tel-aviv');
    expect(findClubForParty(party('TECHNO NIGHT', 'Haoman 17, ירושלים, ישראל'))?.path).toBe('/club/haoman-17');
  });

  it('returns nothing for a venue without a club page', () => {
    expect(findClubForParty(party('METZUDA : FRIDAY NOON 9.10', 'Ashdod, ישראל'))).toBeUndefined();
  });
});

describe('filterPartiesByTaxonomy for clubs', () => {
  it('splits Haoman 17 parties between the two cities', () => {
    const tlv = fullParty('PURIM MAINSTREAM', 'האומן 17 תל אביב, אברבנאל, תל אביב-יפו, ישראל');
    const jerusalem = fullParty('TECHNO NIGHT', 'האומן 17, ירושלים, ישראל');
    const elsewhere = { ...fullParty('OPEN AIR', 'הארבעה 28, תל אביב-יפו'), description: 'מהיוצרים של האומן 17' };
    const all = [tlv, jerusalem, elsewhere];
    expect(filterPartiesByTaxonomy(all, findTaxonomyConfig('/club/haoman-17-tel-aviv')!)).toEqual([tlv]);
    expect(filterPartiesByTaxonomy(all, findTaxonomyConfig('/club/haoman-17')!)).toEqual([jerusalem]);
  });

  it('matches club events when the club name is in party.name and location only has the street address', () => {
    const pandaConfig = findTaxonomyConfig('/club/panda-tlv')!;
    const cappellaConfig = findTaxonomyConfig('/club/cappella')!;
    expect(pandaConfig).toBeDefined();
    expect(cappellaConfig).toBeDefined();

    const sample = [
      fullParty('02.12 WEDNESDAY PANDA TLV', 'נחלת בנימין 52, Tel Aviv-Yafo, Israel'),
      fullParty('Thursday TEMPLE | CAPPELLA 03.12', 'הארבעה 28, Tel Aviv-Yafo, Israel'),
      fullParty('OTHER PARTY', 'תל אביב'),
    ];

    expect(filterPartiesByTaxonomy(sample, pandaConfig).map((p) => p.name)).toEqual(['02.12 WEDNESDAY PANDA TLV']);
    expect(filterPartiesByTaxonomy(sample, cappellaConfig).map((p) => p.name)).toEqual(['Thursday TEMPLE | CAPPELLA 03.12']);
  });
});
