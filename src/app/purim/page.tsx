import React, { cache } from 'react';
import { Metadata } from 'next';
import HolidayPage, { HolidayFaq, HolidaySection } from '@/components/HolidayPage';
import * as api from '@/services/api';
import { Party } from '@/data/types';
import { BASE_URL } from '@/data/constants';
import { venueOf } from '@/components/home/homeData';
import { OLDER_CROWD, hasFreeAlcohol, isOpen, isPriced, listCheapest, priceOf } from '@/lib/holidayFacts';
import { formatDayShort, formatLongDate, nightOf } from '@/lib/nights';
import {
  HOLIDAYS,
  HolidayWindow,
  applyHolidayCuration,
  filterPartiesInHolidayWindow,
  getHebcalDateInWindow,
  getHolidayWindow,
} from '@/lib/holidays';

export const revalidate = 60;

const DEF = HOLIDAYS.purim;

// Not `areas`: the backend's "tel aviv" area also covers Herzliya, Rishon and the Dead Sea cliffs.
const isInTelAviv = (p: Party) =>
  p.tags.some((t) => t.includes('תל אביב')) || /תל אביב|tel aviv|\btlv\b/i.test(p.location.name);
const isInJerusalem = (p: Party) => /ירושלים|jerusalem/i.test(p.location.name);
// `eventType: 'פסטיבל'` only means the title says "festival" (club nights do too), so go by the place.
const OUTDOOR = /open[ -]?air|\bpark\b|\bfields?\b|פארק|מדבר|יער|חוף|מצוקי/i;
const isOutdoor = (p: Party) => p.eventType === 'מסיבת טבע' || OUTDOOR.test(`${p.name} ${p.location.name}`);

/** "חמישי 25.3" from a `YYYY-MM-DD` day. */
const dayShort = (ymd: string) => formatDayShort(`${ymd}T00:00:00`);

function buildSections(parties: Party[], year: number): HolidaySection[] {
  const open = parties.filter(isOpen);
  return [
    {
      heading: `מסיבות פורים בתל אביב ${year}`,
      text: 'רוב מסיבות פורים בארץ מתקיימות בתל אביב, מהפקות גדולות במתחמי אירועים ועד מסיבות תחפושות במועדונים. הרבה ליינים חוזרים בכמה לילות שונים עם אותו שם, אז שימו לב לתאריך לפני שקונים.',
      parties: open.filter(isInTelAviv),
      more: { href: '/cities/tel-aviv', label: 'לכל המסיבות בתל אביב' },
    },
    {
      heading: 'מסיבות פורים עם אלכוהול חופשי',
      text: 'במסיבות האלה האלכוהול כלול במחיר הכרטיס. מה בדיוק כלול ועד איזו שעה, תמצאו בעמוד של כל אירוע.',
      parties: open.filter(hasFreeAlcohol),
      more: { href: '/parties/free-alcohol-parties-tel-aviv', label: 'לכל מסיבות האלכוהול החופשי' },
    },
    {
      heading: 'פסטיבלי פורים ומסיבות באוויר הפתוח',
      text: 'מסיבות טבע, פארקים ומתחמים פתוחים, בעיר ומחוץ לה. בתקופת פורים הלילות עדיין קרירים, אז כדאי לחשוב על שכבה חמה מתחת לתחפושת.',
      parties: open.filter(isOutdoor),
    },
    {
      heading: `מסיבות פורים בירושלים ${year}`,
      text: 'בירושלים חוגגים את שושן פורים, יום אחרי שאר הארץ, ולכן אפשר להמשיך לשם גם כשהחג בתל אביב כבר נגמר.',
      parties: open.filter(isInJerusalem),
      more: { href: '/cities/jerusalem', label: 'לכל המסיבות בירושלים' },
    },
    {
      heading: 'מסיבות פורים בצפון, בדרום ובשאר הארץ',
      text: 'לא חייבים להגיע לתל אביב כדי לחגוג. אלה מסיבות פורים בשאר הארץ.',
      parties: open.filter((p) => !isInTelAviv(p) && !isInJerusalem(p) && p.region !== 'לא ידוע'),
    },
    {
      heading: 'מסיבות פורים לקהל בוגר: 21+ ומעלה',
      text: 'מעדיפים קהל בוגר יותר? אלה המסיבות שמוגדרות במפורש לגילאים גבוהים מ-18.',
      parties: open.filter((p) => p.age === '21+' || OLDER_CROWD.test(p.name)),
      more: { href: '/audience/24plus-parties', label: 'לכל מסיבות 24+' },
    },
  ];
}

/** Nights by number of open parties, busiest first. */
function busiestNights(parties: Party[]): { night: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of parties.filter(isOpen)) {
    const night = nightOf(p.date);
    if (night) counts.set(night, (counts.get(night) ?? 0) + 1);
  }
  return [...counts]
    .map(([night, count]) => ({ night, count }))
    .sort((a, b) => b.count - a.count || a.night.localeCompare(b.night));
}

/** Cheapest party of each venue, so one weekly line doesn't fill the whole price list. */
function cheapestPerVenue(parties: Party[]): Party[] {
  const byVenue = new Map<string, Party>();
  for (const p of parties.filter(isPriced)) {
    const key = venueOf(p) || p.id;
    const current = byVenue.get(key);
    if (!current || priceOf(p) < priceOf(current)) byVenue.set(key, p);
  }
  return [...byVenue.values()];
}

/** Live facts in one paragraph. AI answers and snippets quote this kind of line, so every number is computed. */
function buildSummary(parties: Party[], year: number): string {
  const open = parties.filter(isOpen);
  if (open.length < 3) return '';
  const tlv = open.filter(isInTelAviv).length;
  const free = open.filter(hasFreeAlcohol).length;
  const prices = open.filter(isPriced).map(priceOf);
  const [top] = busiestNights(open);
  return [
    `${open.length} מסיבות פורים ${year} מופיעות כרגע באתר${tlv > 1 ? `, ${tlv} מהן בתל אביב` : ''}${free > 1 ? ` ו-${free} עם אלכוהול חופשי` : ''}.`,
    prices.length >= 3 ? `מחירי הכרטיסים מתחילים ב-${Math.min(...prices)} ₪.` : '',
    top && top.count >= 3 ? `הערב העמוס ביותר הוא ${dayShort(top.night)}, עם ${top.count} מסיבות.` : '',
  ].filter(Boolean).join(' ');
}

function buildFaqs(window: HolidayWindow, parties: Party[]): HolidayFaq[] {
  const { year } = window;
  const open = parties.filter(isOpen);
  const erev = getHebcalDateInWindow(window, 'Erev Purim');
  const purim = getHebcalDateInWindow(window, 'Purim');
  const shushan = getHebcalDateInWindow(window, 'Shushan Purim');
  const prices = open.filter(isPriced).map(priceOf);
  const cheapestTlv = listCheapest(cheapestPerVenue(open.filter(isInTelAviv)), 4);
  const nights = busiestNights(open).filter((n) => n.count >= 3).slice(0, 3);
  const jerusalem = open.filter(isInJerusalem).length;

  return [
    ...(erev && purim && shushan
      ? [{
          question: `מתי פורים ${year}?`,
          answer: `ערב פורים ${year} חל ב${formatLongDate(erev)}, פורים עצמו ב${formatLongDate(purim)}, ושושן פורים ב${formatLongDate(shushan)}. המסיבות מתפרסות גם על סופי השבוע הסמוכים, ובעמוד הזה מופיעות מסיבות פורים מ${dayShort(window.start)} עד ${dayShort(window.end)}.`,
        }]
      : []),
    ...(nights.length >= 2
      ? [{
          question: `באיזה ערב יש הכי הרבה מסיבות פורים ב-${year}?`,
          answer: `לפי מה שפורסם עד עכשיו: ${nights.map((n) => `${dayShort(n.night)} (${n.count} מסיבות)`).join(', ')}. הרשימה מתעדכנת כשנפתחות מכירות חדשות.`,
        }]
      : []),
    {
      question: `איפה חוגגים פורים ${year} בתל אביב?`,
      answer: `במועדונים, במתחמי אירועים ובמתחמים פתוחים ברחבי העיר.${cheapestTlv ? ` בין המסיבות הזולות שבמכירה: ${cheapestTlv}.` : ''} כל האירועים בעיר, עם תאריך וכתובת, מרוכזים בעמוד הזה תחת "מסיבות פורים בתל אביב".`,
    },
    ...(prices.length >= 3
      ? [{
          question: `כמה עולה כרטיס למסיבת פורים ${year}?`,
          answer: `נכון לעכשיו מחירי הכרטיסים במכירה מתחילים בין ${Math.min(...prices)} ל-${Math.max(...prices)} ₪, לפי האירוע והסבב. אפשר להשוות את כולם בטבלת המחירים בעמוד הזה.`,
        }]
      : []),
    {
      question: 'יש מסיבות פורים עם אלכוהול חופשי?',
      answer: 'יש אירועים שבהם הכרטיס כולל אלכוהול חופשי. הם מסומנים בתגית "אלכוהול חופשי", ומה בדיוק כלול מפורט בעמוד האירוע.',
    },
    {
      question: 'יש מסיבות פורים בירושלים?',
      answer: `בירושלים חוגגים את שושן פורים, יום אחרי שאר הארץ.${jerusalem > 0 ? ' המסיבות בעיר שכבר פורסמו מופיעות בעמוד הזה תחת "מסיבות פורים בירושלים".' : ' מסיבות בעיר יופיעו כאן כשייפתחו למכירה.'}`,
    },
    {
      question: 'צריך תחפושת כדי להיכנס?',
      answer: 'תלוי באירוע. ברוב המסיבות תחפושת היא בונוס ולא חובה, אבל יש נשפי תחפושות שבהם היא חלק מהחוויה. אם יש קוד לבוש, הוא מופיע בפרטי האירוע.',
    },
    {
      question: 'יש מסיבות פורים לנוער?',
      answer: 'רוב מסיבות פורים באתר הן מגיל 18 ומעלה. גיל הכניסה מופיע בכל אירוע, ואירועים לנוער מרוכזים בעמוד מסיבות הנוער שלנו.',
    },
    {
      question: 'איפה קונים כרטיסים למסיבות פורים?',
      answer: 'בוחרים מסיבה בעמוד הזה ולוחצים על "כרטיסים". הקישור מוביל לעמוד המכירה הרשמי של האירוע, ושם משלמים ומקבלים את הכרטיס.',
    },
    {
      question: 'כדאי לקנות כרטיס מראש?',
      answer: 'כן. הכרטיסים נמכרים בסבבים והמחיר עולה מסבב לסבב, ובאירועים מבוקשים הם עשויים להיגמר לפני התאריך.',
    },
  ];
}

// Shared by generateMetadata and the page, so the live count in the title costs no extra fetch.
const getData = cache(async () => {
  try {
    const [allParties, curation] = await Promise.all([api.getParties(), api.getHolidayCuration(DEF.slug)]);
    return applyHolidayCuration(filterPartiesInHolidayWindow(allParties, DEF), allParties, curation);
  } catch (error) {
    console.error('Failed to fetch Purim data:', error);
    // Rethrow: during ISR regeneration an error keeps the last good page cached
    // instead of replacing it with an empty one (build time is handled in api.ts).
    throw error;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  const { year } = getHolidayWindow(DEF);
  const name = `מסיבות פורים ${year}`;
  const count = (await getData()).filter(isOpen).length;
  return {
    title: `${name} בתל אביב ובכל הארץ${count >= 5 ? ` (${count} מסיבות)` : ''}`,
    description: `כל מסיבות פורים ${year} במקום אחד, לפי תאריך: תל אביב, ירושלים ושאר הארץ. פסטיבלים, מסיבות תחפושות ואלכוהול חופשי, עם מחירים וכרטיסים מעודכנים.`,
    keywords: ['מסיבות פורים', `פורים ${year}`, `מסיבות פורים ${year}`, 'מסיבות פורים תל אביב', 'מסיבות פורים ירושלים', 'פסטיבלים פורים', 'כרטיסים למסיבות פורים'],
    alternates: { canonical: '/purim' },
    openGraph: {
      title: `${name} | Parties24/7`,
      description: `מחפשים לאן לצאת בפורים? כל המסיבות, הפסטיבלים ונשפי התחפושות של פורים ${year} מרוכזים כאן לפי תאריך.`,
      url: `${BASE_URL}/purim`,
      type: 'website',
      images: [{ url: `${BASE_URL}/purim-hero.png`, width: 1200, height: 630, alt: name }],
    },
  };
}

export default async function PurimPage() {
  const window = getHolidayWindow(DEF);
  const { year } = window;
  const parties = await getData();

  return (
    <HolidayPage
      def={DEF}
      window={window}
      parties={parties}
      heroImage="/purim-hero.png"
      heroTitle={`מסיבות פורים ${year}`}
      heroSubtitle={
        <>
          המסיבות, הפסטיבלים ונשפי התחפושות של החג, מ{dayShort(window.start)} עד {dayShort(window.end)}.
          <br />
          <span className="font-semibold text-ink">רק התחפושת עליכם.</span>
        </>
      }
      introHeading="חוגגים את פורים עם Parties24/7"
      introParagraphs={[
        'פורים הוא לא לילה אחד. חוץ מליל החג יש מסיבות גם בסופי השבוע שסביבו, ובירושלים ממשיכים לשושן פורים. לכן כדאי לבחור קודם את הערב, ורק אחר כך את המסיבה.',
        <React.Fragment key="p2">
          ב-Parties24/7 ריכזנו את כל <strong>מסיבות פורים {year}</strong> במקום אחד: מועדונים, מסיבות טבע, פסטיבלים ונשפי תחפושות, עם תאריך, מחיר עדכני וקישור ישיר לרכישה.
        </React.Fragment>,
      ]}
      showDates
      comparison={{
        heading: `השוואת מסיבות פורים ${year}: תאריכים, מחירים ואזורים`,
        subtitle: 'כל מסיבות פורים בטבלה אחת, עם תאריך, מיקום, סגנון, גיל ומחיר הסבב הפעיל.',
        footerLinks: [{ href: '/goout-coupon', label: 'קודי הנחה וקופונים ל-GoOut' }],
      }}
      summary={buildSummary(parties, year)}
      sections={buildSections(parties, year)}
      faqs={buildFaqs(window, parties)}
    />
  );
}
