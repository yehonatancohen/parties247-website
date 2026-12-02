import React from 'react';
import { Metadata } from 'next';
import HolidayPage, { HolidayFaq, HolidaySection } from '@/components/HolidayPage';
import * as api from '@/services/api';
import { Party } from '@/data/types';
import { BASE_URL } from '@/data/constants';
import { HOLIDAYS, getHolidayWindow, getHolidayYearLabel, filterPartiesInHolidayWindow, applyHolidayCuration } from '@/lib/holidays';

export const revalidate = 60;

const DEF = HOLIDAYS.sylvester;

const isInTelAviv = (p: Party) =>
  p.tags.some((t) => t.includes('תל אביב')) || /תל אביב|tel aviv/i.test(p.location.name);
const OUTSIDE_TLV = /ירושלים|jerusalem|הרצליה|hertz?e?li[yj]?a|פתח תקווה|חיפה|haifa|אילת|eilat|נתניה|ראשון לציון|באר שבע|אשדוד/i;
const OLDER_CROWD = /(^|\D)(2[1-9]|3\d)\s*\+|\+\s*(2[1-9]|3\d)(\D|$)/;

function buildSections(parties: Party[]): HolidaySection[] {
  const open = parties.filter((p) => !p.soldOut);
  return [
    {
      heading: 'מסיבות סילבסטר בתל אביב',
      text: 'תל אביב מרכזת את רוב חגיגות הסילבסטר בישראל: מועדונים, רוף-טופים ומתחמי אירועים. אלה המסיבות בעיר שכבר נפתחו.',
      parties: open.filter(isInTelAviv),
      more: { href: '/parties/sylvester-parties-tel-aviv', label: 'לכל מסיבות הסילבסטר בתל אביב' },
    },
    {
      heading: 'מסיבות סילבסטר עם אלכוהול חופשי',
      text: 'במסיבות האלה האלכוהול כלול במחיר הכרטיס. מה בדיוק כלול ועד איזו שעה, תמצאו בעמוד של כל אירוע.',
      parties: open.filter((p) => p.tags.some((t) => t.includes('אלכוהול חופשי'))),
      more: { href: '/parties/free-alcohol-parties-tel-aviv', label: 'לכל מסיבות האלכוהול החופשי' },
    },
    {
      heading: 'סילבסטר מחוץ לתל אביב: ירושלים, השרון והמרכז',
      text: 'לא חייבים להגיע לתל אביב כדי לחגוג. אלה מסיבות הסילבסטר בשאר הארץ.',
      parties: open.filter((p) => !isInTelAviv(p) && OUTSIDE_TLV.test(`${p.location.name} ${p.name}`)),
    },
    {
      heading: 'מסיבות סילבסטר 24+ ו-30+',
      text: 'מעדיפים קהל בוגר יותר? אלה המסיבות שמוגדרות במפורש לגילאים גבוהים מ-18.',
      parties: open.filter((p) => OLDER_CROWD.test(p.name)),
      more: { href: '/audience/24plus-parties', label: 'לכל מסיבות 24+' },
    },
  ];
}

function buildFaqs(year: number, parties: Party[]): HolidayFaq[] {
  const next = year + 1;
  // Noon UTC, so the weekday is the same in every server timezone.
  const weekday = new Intl.DateTimeFormat('he-IL', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, 11, 31, 12)),
  );
  // Only tiers actually on sale: a "coming soon" event can carry a placeholder price.
  const prices = parties
    .filter((p) => !p.soldOut && p.priceInfo?.salesState === 'on_sale' && (p.ticketPrice ?? 0) > 0)
    .map((p) => Math.round(p.ticketPrice as number));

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
      question: 'איפה עורכים את מסיבות הסילבסטר הכי גדולות?',
      answer: 'בעיקר בתל אביב, במועדונים, באולמות אירועים ובגגות, לצד מסיבות בירושלים, בשרון ובמקומות נוספים בארץ. כל האירועים שפורסמו מופיעים בעמוד הזה.',
    },
    ...(prices.length >= 3
      ? [{
          question: `כמה עולה כרטיס למסיבת סילבסטר ${year}/${next}?`,
          answer: `נכון לעכשיו מחירי הכרטיסים במכירה מתחילים בין ${Math.min(...prices)} ל-${Math.max(...prices)} ₪, לפי האירוע והסבב. מסיבות עם אלכוהול חופשי בדרך כלל יקרות יותר.`,
        }]
      : []),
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

async function getData() {
  try {
    const [allParties, curation] = await Promise.all([api.getParties(), api.getHolidayCuration(DEF.slug)]);
    return applyHolidayCuration(filterPartiesInHolidayWindow(allParties, DEF), allParties, curation);
  } catch (error) {
    console.error('Failed to fetch Sylvester data:', error);
    // Rethrow: during ISR regeneration an error keeps the last good page cached
    // instead of replacing it with an empty one (build time is handled in api.ts).
    throw error;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const window = getHolidayWindow(DEF);
  const { year } = window;
  const years = getHolidayYearLabel(DEF, window);
  return {
    title: `מסיבות סילבסטר ${years} בתל אביב ובכל הארץ`,
    description: `כל מסיבות הסילבסטר ${year} במקום אחד: ליל 31.12.${year}, חוגגים את ${year + 1} בתל אביב ובכל הארץ. אלכוהול חופשי, רוף-טופים ומועדונים, עם מחירים וכרטיסים מעודכנים.`,
    keywords: ['מסיבות סילבסטר', `סילבסטר ${year}`, `סילבסטר ${year + 1}`, 'מסיבות סילבסטר בתל אביב', 'סילבסטר אלכוהול חופשי', 'מסיבת ראש השנה האזרחית', 'ניו איירס פארטי', 'מסיבות 31.12'],
    alternates: { canonical: '/sylvester' },
    openGraph: {
      title: `מסיבות סילבסטר ${years} | Parties24/7`,
      description: `מחפשים לאן לצאת בסילבסטר? כל המסיבות הגדולות של ליל ${years} מרוכזות כאן לפי תאריך. כנסו עכשיו!`,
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
      heroTitle={`מסיבות סילבסטר ${years}`}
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
      sections={buildSections(parties)}
      faqs={buildFaqs(window.year, parties)}
    />
  );
}
