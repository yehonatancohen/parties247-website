import type { Party } from '@/data/types';
import { toIsraelISO } from '@/lib/dates';
import { sortRankedWithinNight } from '@/components/home/homeData';

export interface PartySeriesConfig {
  slug: string;
  path: string;
  label: string;
  title: string;
  description: string;
  intro: string;
  body: string[];
  faqs: { question: string; answer: string }[];
  relatedLinks: { label: string; href: string }[];
  citySlug: string;
  matches: (party: Pick<Party, 'name' | 'location'>) => boolean;
}

export const PARTY_SERIES: PartySeriesConfig[] = [
  {
    slug: 'mainstream-bakavua',
    path: '/series/mainstream-bakavua',
    label: 'מיינסטרים בקבוע – בר חופשי',
    title: 'מיינסטרים בקבוע • בר חופשי – תאריכים קרובים, כרטיסים וקוד הנחה',
    description:
      'ליין שישי וערבי החג "מיינסטרים בקבוע • בר חופשי", בעיקר בברקת 9 בפתח תקווה: כל התאריכים הקרובים, כרטיסים מוקדמים, קוד קופון פעיל ומידע על הבר החופשי.',
    intro:
      'ליין המיינסטרים הקבוע של ימי שישי וערבי החג, רוב התאריכים ברחוב ברקת 9 בפתח תקווה – במתכונת בר חופשי ולגילאי 18+, עם קוד קופון פעיל של Parties 24/7.',
    body: [
      '"מיינסטרים בקבוע • בר חופשי" הוא אחד הליינים העקביים והמבוקשים במרכז הארץ. רוב האירועים מתקיימים ברחוב ברקת 9 בפתח תקווה בלילות שישי, חלקם במקומות אחרים כמו הבוסתן בתל אביב, לצד מהדורות חג מיוחדות בחנוכה, בסילבסטר, בפורים ובחגי תשרי.',
      'המתכונת של הליין מבוססת על כרטיס הכולל בר חופשי (בהתאם למפורט בכל אירוע) ומוזיקת מיינסטרים ולהיטים לאורך כל הלילה. המכירה מתבצעת מראש ב-GoOut בסבבים מדורגים, וגולשי Parties 24/7 נהנים מקוד הנחה ייעודי שמופיע בעמוד זה ובעמוד כל תאריך.',
    ],
    faqs: [
      {
        question: 'איפה מתקיים ליין מיינסטרים בקבוע?',
        answer: 'רוב התאריכים ברחוב ברקת 9 בפתח תקווה, אבל המיקום משתנה מדי פעם. הכתובת המדויקת מופיעה בכל כרטיס אירוע.',
      },
      {
        question: 'האם יש קוד הנחה למיינסטרים בקבוע?',
        answer: 'כן – במהדורות הפעילות של הליין ניתן להעתיק את קוד הקופון שלנו ישירות מעמוד זה או מעמוד התאריך הספציפי ולהזין אותו בקופה ב-GoOut.',
      },
      {
        question: 'מה גיל הכניסה לליין?',
        answer: 'האירועים מיועדים לגילאי 18+ בהצגת תעודה מזהה פיזית תקפה. מומלץ לוודא את הדגשים בעמוד התאריך הרלוונטי.',
      },
    ],
    relatedLinks: [
      { label: 'מסיבות בפתח תקווה', href: '/cities/petah-tikva' },
      { label: 'מסיבות אלכוהול חופשי', href: '/parties/free-alcohol-parties-tel-aviv' },
      { label: 'קוד קופון ל-GoOut', href: '/goout-coupon' },
    ],
    citySlug: 'petah-tikva',
    matches: (p) => /מיינסטרים בקבוע/.test(p.name || ''),
  },
  {
    slug: 'hamishi-rothschild',
    path: '/series/hamishi-rothschild',
    label: 'חמישי ברוטשילד (רוטשילד 24)',
    title: 'חמישי ברוטשילד – המסיבות הקרובות ברוטשילד 24, כרטיסים וקוד הנחה',
    description:
      'ליין "חמישי ברוטשילד" בשדרות רוטשילד 24 תל אביב: התאריכים הקרובים, מהדורות חגים וסילבסטר, מחירי סבבים מוקדמים וקוד הנחה פעיל ל-GoOut.',
    intro:
      'ליין המיינסטרים הקבוע בשדרות רוטשילד 24 בלב תל אביב – מדי חמישי ובערבי חג מיוחדים, עם כרטיסי מוקדמות וקוד הנחה פעיל.',
    body: [
      'ליין "חמישי ברוטשילד" פועל בלב ציר הבילויים של שדרות רוטשילד 24 בתל אביב ופותח את סוף השבוע עם רחבת מיינסטרים ולהיטים. מלבד ערבי חמישי השבועיים, הליין מפיק מהדורות חג מבוקשות בסוכות, בהאלווין, בחנוכה ובסילבסטר.',
      'המיקום המרכזי בשדרות רוטשילד מאפשר הגעה נוחה מכל רחבי גוש דן. בעמוד זה מרוכזים אוטומטית כל התאריכים הקרובים שפתוחים לרכישה, יחד עם הטבת הקופון הפעילה של Parties 24/7.',
    ],
    faqs: [
      {
        question: 'איפה מתקיימת מסיבת חמישי ברוטשילד?',
        answer: 'בשדרות רוטשילד 24, תל אביב-יפו.',
      },
      {
        question: 'איך מקבלים הנחה לכרטיסים לחמישי ברוטשילד?',
        answer: 'מעתיקים את קוד הקופון שמופיע בראש העמוד, נכנסים לתאריך הרצוי ומדביקים את הקוד בשלב התשלום ב-GoOut.',
      },
      {
        question: 'מתי נפתחות הדלתות ומה גיל הכניסה?',
        answer: 'פתיחת הדלתות ברוב השבועות היא סביב 22:30 וגיל הכניסה 18+ (לפי המפורט בעמוד כל תאריך).',
      },
    ],
    relatedLinks: [
      { label: 'מסיבות בתל אביב', href: '/cities/tel-aviv' },
      { label: 'קוד קופון ל-GoOut', href: '/goout-coupon' },
      { label: 'מסיבות מיינסטרים', href: '/genre/mainstream-music' },
    ],
    citySlug: 'tel-aviv',
    matches: (p) =>
      /חמישי.*ברוטשילד|hamishi\s+rothschild|every\s+motzach.*rothschild|מוצ.?ש.*ברוטשילד/i.test(
        p.name || '',
      ),
  },
  {
    slug: 'thursday-port-tlv',
    path: '/series/thursday-port-tlv',
    label: 'חמישי בנמל תל אביב – Port TLV',
    title: 'חמישי בנמל תל אביב (Thursday Moon / Port TLV) – תאריכים וכרטיסים',
    description:
      'ליין המסיבות השבועי בנמל תל אביב (Moonchild): כל מסיבות חמישי ושישי הקרובות בנמל, מחירי סבבים מוקדמים וכרטיסים רשמיים.',
    intro:
      'ליין המיינסטרים השבועי במתחם Moonchild בנמל תל אביב – מסיבות חמישי, שישי וערבי חג עם כרטיסים מוקדמים מתעדכנים.',
    body: [
      'מסיבות חמישי ושישי בנמל תל אביב (המוכרות תחת המיתוגים "חמישי בנמל תל אביב", "Thursday Moon / Mainstream" ו-"Port TLV") מתקיימות במתחם Moonchild בנמל תל אביב ומהוות את אחד ממוקדי הבילוי הפעילים בצפון העיר לאורך כל עונות השנה.',
      'העמוד הקבוע הזה מאחד את כל התאריכים הקרובים של הליין במקום אחד – במקום לחפש בכל שבוע לינק חדש – ומציג את מחיר הסבב הפעיל ביותר להזמנה מוקדמת.',
    ],
    faqs: [
      {
        question: 'באיזה מתחם בנמל מתקיים הליין?',
        answer: 'האירועים מתקיימים במתחם Moonchild בנמל תל אביב. המיקום המדויק מופיע בכל כרטיס אירוע.',
      },
      {
        question: 'איזו מוזיקה מנגנים בחמישי בנמל תל אביב?',
        answer: 'מיינסטרים ולהיטים. הסגנון של כל ערב מופיע בעמוד האירוע.',
      },
    ],
    relatedLinks: [
      { label: 'Moon Child בנמל תל אביב', href: '/club/moon-child' },
      { label: 'מסיבות בתל אביב', href: '/cities/tel-aviv' },
      { label: 'מסיבות חמישי', href: '/thursday-parties' },
    ],
    citySlug: 'tel-aviv',
    matches: (p) => {
      const name = p.name || '';
      const loc = p.location?.name || '';
      if (/חמישי בנמל תל אביב|thursday moon|port tlv/i.test(name)) return true;
      return /moonchild|מון צ['׳]?י?ילד/i.test(loc) && /(thursday|friday)\s+mainstream/i.test(name);
    },
  },
  {
    slug: 'jimmy-who-mainstream',
    path: '/series/jimmy-who-mainstream',
    label: 'Jimmy Who Mainstream – חמישי ומוצ״ש',
    title: 'ליין המיינסטרים ב-Jimmy Who תל אביב – חמישי, מוצ״ש וכרטיסים קרובים',
    description:
      'מסיבות המיינסטרים השבועיות ב-Jimmy Who (שדרות רוטשילד 24 תל אביב) בחמישי ובמוצ״ש: כל התאריכים הקרובים, מהדורות החגים וכרטיסים מראש.',
    intro:
      'כל התאריכים הקרובים של לייני חמישי ומוצ״ש ב-Jimmy Who בשדרות רוטשילד 24 תל אביב – מופרדים לפי תאריך מדויק לרכישה ישירה.',
    body: [
      'מועדון Jimmy Who בשדרות רוטשילד 24 מפעיל לייני מיינסטרים קבועים בלילות חמישי ומוצאי שבת, וכן מהדורות מיוחדות בחנוכה, בחגים ובסופי שבוע חגיגיים.',
      'בעמוד זה מופיע כל תאריך קרוב של הסדרה בנפרד עם הקישור הישיר לסבב הכרטיסים של אותו לילה בדיוק, כדי שתוכלו לשריין מקום לתאריך הנכון.',
    ],
    faqs: [
      {
        question: 'איך מוודאים שקונים כרטיס לתאריך הנכון ב-Jimmy Who?',
        answer: 'בטבלת התאריכים וברשימת האירועים בעמוד זה כל חמישי ומוצ״ש מופיע עם התאריך המלא שלו ומוביל ישירות לעמוד הרכישה של אותו ערב.',
      },
      {
        question: 'איפה נמצא מועדון Jimmy Who?',
        answer: 'בשדרות רוטשילד 24, תל אביב-יפו.',
      },
    ],
    relatedLinks: [
      { label: 'עמוד מועדון Jimmy Who', href: '/club/jimmy-who' },
      { label: 'מסיבות בתל אביב', href: '/cities/tel-aviv' },
      { label: 'מסיבות מוצ״ש ושבת', href: '/saturday-parties' },
    ],
    citySlug: 'tel-aviv',
    // Word order varies: "PURIM EVE X THURSDAY JIMMYwHO", "JIMMY WHO | FRIDAY MAINSTREAM".
    matches: (p) =>
      /jimmy\s*who/i.test(p.name || '') && /mainstream|hanukkah|christmas|hag hamolad|purim|פורים/i.test(p.name || ''),
  },
  {
    slug: 'drink-and-garden',
    path: '/series/drink-and-garden',
    label: 'Drink & Garden ראשון לציון',
    title: 'Drink & Garden ראשון לציון – לוח מסיבות קרובות וכרטיסים',
    description:
      'ליין המסיבות Drink & Garden ברחוב משה בקר 15 בראשון לציון: כל התאריכים הקרובים בסופי שבוע ובחגים, גיל כניסה וכרטיסים מוקדמים.',
    intro:
      'ליין המסיבות הקבוע ברחוב משה בקר 15 בראשון לציון – כל המהדורות הקרובות ומחירי הכרטיסים המוקדמים במקום אחד.',
    body: [
      'ליין Drink & Garden ברחוב משה בקר 15 בראשון לציון מארח מסיבות סוף שבוע וערבי חג לקהל מכל אזור השפלה ודרום גוש דן.',
      'בעמוד זה מתעדכנות אוטומטית המהדורות הקרובות שנפתחו למכירה לצד היסטוריית האירועים של הליין.',
    ],
    faqs: [
      {
        question: 'איפה מתקיים ליין Drink & Garden?',
        answer: 'ברחוב משה בקר 15, ראשון לציון.',
      },
      {
        question: 'מה גיל הכניסה ל-Drink & Garden?',
        answer: 'גיל הכניסה מצוין בעמוד כל תאריך (לרוב 18+ ומעלה בהתאם למהדורה).',
      },
    ],
    relatedLinks: [
      { label: 'מסיבות בראשון לציון', href: '/cities/rishon-lezion' },
      { label: 'מסיבות סוף השבוע', href: '/weekend-parties' },
    ],
    citySlug: 'rishon-lezion',
    matches: (p) => /drink\s*&\s*garden/i.test(p.name || ''),
  },
];

export function findSeriesBySlug(slug: string): PartySeriesConfig | undefined {
  const normalized = slug.toLowerCase().trim();
  return PARTY_SERIES.find((s) => s.slug === normalized);
}

export function findSeriesForParty(
  party: Pick<Party, 'name' | 'location'>,
): PartySeriesConfig | undefined {
  return PARTY_SERIES.find((series) => series.matches(party));
}

export function splitSeriesParties(
  allParties: Party[],
  series: PartySeriesConfig,
  nowMs: number = Date.now(),
): { upcoming: Party[]; past: Party[] } {
  const matched = allParties.filter((p) => series.matches(p));
  const upcoming: Party[] = [];
  const past: Party[] = [];

  for (const party of matched) {
    const startMs = new Date(toIsraelISO(party.date)).getTime();
    if (Number.isFinite(startMs) && startMs < nowMs) {
      past.push(party);
    } else {
      upcoming.push(party);
    }
  }

  past.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return {
    upcoming: sortRankedWithinNight(upcoming),
    past,
  };
}
