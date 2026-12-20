import React, { cache } from 'react';
import { Metadata } from 'next';
import HolidayPage, { HolidayFaq, HolidaySection } from '@/components/HolidayPage';
import * as api from '@/services/api';
import { Party } from '@/data/types';
import { BASE_URL } from '@/data/constants';
import { isUnavailable } from '@/components/home/homeData';
import { HOLIDAYS, getHolidayWindow, getHolidayYearLabel, filterPartiesInHolidayWindow, applyHolidayCuration } from '@/lib/holidays';

export const revalidate = 60;

const DEF = HOLIDAYS.sylvester;

// GoOut venue names are free text: "Metzitzim Beach" or "Hilton Bayz" carry no city at all.
const TLV_PLACE = /תל אביב|tel aviv|\btlv\b|מציצים|metzi?tzim|hilton/i;
const isInTelAviv = (p: Party) =>
  p.tags.some((t) => t.includes('תל אביב')) || TLV_PLACE.test(p.location.name);
const OUTSIDE_TLV = /השרון|sharon|petah ?tikva|ירושלים|jerusalem|הרצליה|hertz?e?li[yj]?a|פתח תקווה|חיפה|haifa|אילת|eilat|נתניה|ראשון לציון|rishon|באר שבע|אשדוד|עמק חפר|emek hefer|רשפון|rishpon|צומת כנות|חצר המלכה|רחובות|כפר סבא|רעננה|המרכז/i;
// Off the page's lists and counts: sold out, or no sale open right now (GoOut "closed").
const isOpen = (p: Party) => !isUnavailable(p);
const OLDER_CROWD = /(^|\D)(2[1-9]|3\d)\s*\+|\+\s*(2[1-9]|3\d)(\D|$)/;

function buildSections(parties: Party[], year: number): HolidaySection[] {
  const open = parties.filter(isOpen);
  return [
    {
      heading: `סילבסטר בתל אביב ${year + 1}: כל המסיבות בעיר`,
      text: 'סילבסטר בתל אביב הוא הלילה הכי עמוס בשנה, והעיר מרכזת את רוב חגיגות הסילבסטר בישראל: מסיבות מיינסטרים במועדונים, חגיגות על גגות, אירועים עם אלכוהול חופשי והפקות גדולות במתחמי אירועים. כדי לבחור, התחילו מהסגנון ומהתקציב: כרטיס עם אלכוהול חופשי יקר יותר אבל כולל את השתייה, ובמסיבת מועדון רגילה משלמים על הבר בנפרד. אלה המסיבות בעיר שכבר פורסמו.',
      parties: open.filter(isInTelAviv),
      more: { href: '/cities/tel-aviv', label: 'לכל המסיבות בתל אביב' },
    },
    {
      heading: 'מסיבות סילבסטר עם אלכוהול חופשי',
      text: 'במסיבות האלה האלכוהול כלול במחיר הכרטיס. מה בדיוק כלול ועד איזו שעה, תמצאו בעמוד של כל אירוע.',
      parties: open.filter(hasFreeAlcohol),
      more: { href: '/parties/free-alcohol-parties-tel-aviv', label: 'לכל מסיבות האלכוהול החופשי' },
    },
    {
      heading: 'סילבסטר מחוץ לתל אביב: ירושלים, השרון והמרכז',
      text: 'לא חייבים להגיע לתל אביב כדי לחגוג. אלה מסיבות הסילבסטר בשאר הארץ.',
      parties: open.filter((p) => !isInTelAviv(p) && OUTSIDE_TLV.test(`${p.location.name} ${p.name}`)),
    },
    {
      heading: `מסיבות 1.1: ממשיכים לחגוג ב-1 בינואר ${year + 1}`,
      text: 'לא הספיק לכם לילה אחד? אלה המסיבות שמתקיימות בערב שאחרי הסילבסטר.',
      parties: open.filter((p) => p.date.startsWith(`${year + 1}-01-01`) && Number(p.date.slice(11, 13)) >= 12),
    },
    {
      heading: 'מסיבות סילבסטר 24+ ו-30+',
      text: 'מעדיפים קהל בוגר יותר? אלה המסיבות שמוגדרות במפורש לגילאים גבוהים מ-18.',
      parties: open.filter((p) => OLDER_CROWD.test(p.name)),
      more: { href: '/audience/24plus-parties', label: 'לכל מסיבות 24+' },
    },
  ];
}

const hasFreeAlcohol = (p: Party) => p.tags.some((t) => t.includes('אלכוהול חופשי'));

// Only tiers actually on sale: a "coming soon" event can carry a placeholder price.
const isPriced = (p: Party) =>
  !p.soldOut && p.priceInfo?.salesState === 'on_sale' && (p.ticketPrice ?? 0) > 0;
const priceOf = (p: Party) => Math.round(p.ticketPrice as number);

/** "X (77 ₪), Y (78 ₪)" for the cheapest parties, emoji stripped from promoter titles. */
const listCheapest = (parties: Party[], max: number) =>
  parties
    .filter(isPriced)
    .sort((a, b) => priceOf(a) - priceOf(b))
    .slice(0, max)
    .map((p) => `${p.name.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim()} (${priceOf(p)} ₪)`)
    .join(', ');

/** Live facts in one paragraph. AI answers and snippets quote this kind of line, so every number is computed. */
function buildSummary(parties: Party[], year: number): string {
  const open = parties.filter(isOpen);
  const tlv = open.filter(isInTelAviv).length;
  const free = open.filter(hasFreeAlcohol).length;
  const prices = open.filter(isPriced).map(priceOf);
  const doors = open
    .filter((p) => p.date.startsWith(`${year}-12-31`))
    .map((p) => p.date.slice(11, 16))
    .sort();
  if (open.length < 3) return '';
  return [
    `${open.length} מסיבות סילבסטר ${year + 1} מופיעות כרגע באתר${tlv > 1 ? `, ${tlv} מהן בתל אביב` : ''}${free > 1 ? ` ו-${free} עם אלכוהול חופשי` : ''}.`,
    prices.length >= 3 ? `מחירי הכרטיסים מתחילים ב-${Math.min(...prices)} ₪.` : '',
    doors.length >= 3 && doors[0] !== doors[doors.length - 1]
      ? `ב-31.12 הדלתות נפתחות בין ${doors[0]} ל-${doors[doors.length - 1]}.`
      : '',
  ].filter(Boolean).join(' ');
}

function buildFaqs(year: number, parties: Party[]): HolidayFaq[] {
  const next = year + 1;
  // Noon UTC, so the weekday is the same in every server timezone.
  const weekday = new Intl.DateTimeFormat('he-IL', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, 11, 31, 12)),
  );
  const prices = parties.filter(isPriced).map(priceOf);
  const cheapestTlv = listCheapest(parties.filter(isInTelAviv), 4);

  return [
    {
      question: `מתי הסילבסטר ${year}?`,
      answer: `ליל הסילבסטר ${year} חל ב${weekday}, 31 בדצמבר ${year}, והמסיבות נמשכות אל תוך ה-1 בינואר ${next}.`,
    },
    {
      question: `סילבסטר ${year} או סילבסטר ${next}, מה נכון?`,
      answer: `מדובר באותו לילה. סילבסטר ${year} הוא התאריך, 31.12.${year}, ויש מפיקים שקוראים לו סילבסטר ${next} על שם השנה שנכנסת בחצות.`,
    },
    {
      question: `איפה חוגגים סילבסטר ${next} בתל אביב?`,
      answer: `במועדונים, ברוף-טופים ובמתחמי אירועים ברחבי העיר.${cheapestTlv ? ` בין המסיבות שבמכירה: ${cheapestTlv}.` : ''} כל האירועים בתל אביב, עם הכתובת, מרוכזים בעמוד הזה תחת "סילבסטר בתל אביב".`,
    },
    {
      question: 'יש מסיבות סילבסטר עם אלכוהול חופשי?',
      answer: 'כן, יש אירועים שבהם הכרטיס כולל אלכוהול חופשי. הם מסומנים בתגית "אלכוהול חופשי", ומה בדיוק כלול מפורט בעמוד האירוע.',
    },
    {
      question: 'איפה עורכים את מסיבות הסילבסטר הכי גדולות?',
      answer: 'בעיקר בתל אביב, במועדונים, באולמות אירועים ובגגות, לצד מסיבות בירושלים, בשרון ובמקומות נוספים בארץ. כל האירועים שפורסמו מופיעים בעמוד הזה.',
    },
    ...(prices.length >= 3
      ? [{
          question: `כמה עולה כרטיס למסיבת סילבסטר ${year}/${next}?`,
          answer: `נכון לעכשיו מחירי הכרטיסים במכירה מתחילים בין ${Math.min(...prices)} ל-${Math.max(...prices)} ₪, לפי האירוע והסבב. הזולות ביותר כרגע: ${listCheapest(parties, 3)}.`,
        }]
      : []),
    {
      question: 'איפה קונים כרטיסים למסיבות סילבסטר?',
      answer: 'בוחרים מסיבה בעמוד הזה ולוחצים על "כרטיסים". הקישור מוביל לעמוד המכירה הרשמי של האירוע, ושם משלמים ומקבלים את הכרטיס.',
    },
    {
      question: 'יש מסיבות סילבסטר לנוער?',
      answer: 'רוב מסיבות הסילבסטר באתר הן מגיל 18 ומעלה. גיל הכניסה מופיע בכל אירוע, ואירועים לנוער מרוכזים בעמוד מסיבות הנוער שלנו.',
    },
    {
      question: 'כדאי לקנות כרטיס מראש?',
      answer: 'כן. הכרטיסים נמכרים בסבבים והמחיר עולה מסבב לסבב, ובאירועים מבוקשים הם עשויים להיגמר לפני התאריך.',
    },
    {
      question: 'איפה מוצאים קוד קופון או הנחה למסיבות סילבסטר ב-GoOut?',
      answer: 'בהפקות משתתפות מופיע כפתור הצגת קוד הנחה ישירות בעמוד האירוע ובעמוד קודי ההנחה שלנו ל-GoOut. בשאר האירועים, ההנחה המשמעותית ביותר היא רכישה בסבב המוקדם הפעיל לפני עליית המחיר.',
    },
    {
      question: 'האם סילבסטר הוא חג יהודי?',
      answer: 'לא. סילבסטר מציין את תחילת השנה האזרחית ואינו חג יהודי, אך הפך למסורת מסיבות גדולה בישראל, בעיקר בתל אביב.',
    },
  ];
}

// Shared by generateMetadata and the page, so the live count in the title costs no extra fetch.
const getData = cache(async () => {
  try {
    const [allParties, curation] = await Promise.all([api.getParties(), api.getHolidayCuration(DEF.slug)]);
    return applyHolidayCuration(filterPartiesInHolidayWindow(allParties, DEF), allParties, curation);
  } catch (error) {
    console.error('Failed to fetch Sylvester data:', error);
    // Rethrow: during ISR regeneration an error keeps the last good page cached
    // instead of replacing it with an empty one (build time is handled in api.ts).
    throw error;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  const window = getHolidayWindow(DEF);
  const { year } = window;
  // People search the year that comes in at midnight ("סילבסטר 2027"), so it leads.
  const name = `מסיבות סילבסטר ${year + 1}`;
  const count = (await getData()).filter(isOpen).length;
  return {
    title: `${name} בתל אביב ובכל הארץ${count >= 5 ? ` (${count} מסיבות)` : ''}`,
    description: `כל מסיבות הסילבסטר של ליל 31.12.${year} במקום אחד, בתל אביב ובכל הארץ. אלכוהול חופשי, רוף-טופים ומועדונים, עם מחירים וכרטיסים מעודכנים.`,
    keywords: ['מסיבות סילבסטר', `סילבסטר ${year}`, `סילבסטר ${year + 1}`, 'מסיבות סילבסטר בתל אביב', 'סילבסטר אלכוהול חופשי', 'מסיבת ראש השנה האזרחית', 'ניו איירס פארטי', 'מסיבות 31.12'],
    alternates: { canonical: '/sylvester' },
    openGraph: {
      title: `${name} | Parties24/7`,
      description: `מחפשים לאן לצאת בסילבסטר? כל המסיבות הגדולות של ליל 31.12.${year} מרוכזות כאן לפי תאריך. כנסו עכשיו!`,
      url: `${BASE_URL}/sylvester`,
      type: 'website',
    },
  };
}

export default async function SylvesterPage() {
  const window = getHolidayWindow(DEF);
  const years = getHolidayYearLabel(DEF, window);
  const parties = await getData();

  return (
    <HolidayPage
      def={DEF}
      window={window}
      parties={parties}
      heroTitle={`מסיבות סילבסטר ${window.year + 1}`}
      heroSubtitle={
        <>
          המסיבות הגדולות של ליל 31 בדצמבר {window.year}, בתל אביב ובכל הארץ.
          <br />
          <span className="font-semibold text-ink">נפרדים מהשנה הישנה בסטייל.</span>
        </>
      }
      introHeading="חוגגים סילבסטר עם Parties24/7"
      introParagraphs={[
        `ליל הסילבסטר הוא אחד מלילות המסיבות הכי גדולים בישראל — מועדונים, אולמות ורוף-טופים בתל אביב ובכל הארץ נערכים לערב חגיגי במיוחד, לצד פסטיבלים ומסיבות טכנו מיוחדות לרגל השנה החדשה.`,
        <React.Fragment key="p2">
          ב-Parties24/7 ריכזנו עבורכם את כל <strong>מסיבות סילבסטר {years}</strong> במקום אחד, ממוינות לפי תאריך, עם מחיר כרטיס עדכני וקישור ישיר לרכישה.
        </React.Fragment>,
        <span key="p3" className="font-semibold text-ink">
          טיפ מאיתנו: מסיבות הסילבסטר נמכרות מראש ואוזלות שבועות לפני החג — אל תחכו לרגע האחרון.
        </span>,
      ]}
      comparison={{
        heading: `השוואת מסיבות סילבסטר ${years} – מחירים, אזורים וגילאים`,
        subtitle: 'ריכוז כל מסיבות הסילבסטר בטבלה אחת לפי מיקום, סגנון מוזיקלי, מחיר הסבב הפעיל וזמינות כרטיסים.',
        footerLinks: [
          { href: '/goout-coupon', label: 'קודי הנחה וקופונים ל-GoOut ולסילבסטר' },
          { href: '/articles/מדריך-מסיבות-סילבסטר-תל-אביב', label: 'מדריך השוואה: איך לבחור מסיבת סילבסטר בתל אביב' },
        ],
      }}
      summary={buildSummary(parties, window.year)}
      sections={buildSections(parties, window.year)}
      faqs={buildFaqs(window.year, parties)}
    />
  );
}
