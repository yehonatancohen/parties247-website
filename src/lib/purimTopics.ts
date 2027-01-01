/**
 * The `/purim/<topic>` pages. `/purim` owns the head terms ("מסיבות פורים 2027", Tel Aviv): on Halloween
 * one strong page took them all, while Sylvester's two competing pages held each other back. So a topic
 * gets its own page only when people search for it as a different question.
 */
import type { HolidayFaq } from '@/components/HolidayPage';
import { Party } from '@/data/types';
import { hasFreeAlcohol, isOpen, isPriced, listCheapest, priceOf } from '@/lib/holidayFacts';
import { HolidayWindow, getHebcalDateInWindow } from '@/lib/holidays';
import { formatDayShort, formatLongDate } from '@/lib/nights';
import { asOf, busiestNights, dayShort, isForTeens, isInJerusalem, isOutdoor } from '@/lib/purim';

/** With fewer open parties the page stays reachable but is marked noindex. */
export const MIN_INDEXED_PARTIES = 2;

export interface PurimTopic {
  slug: string;
  /** Completes "מסיבות ___", used in headings. */
  label: string;
  linkLabel: string;
  /** Short label for the chips above the board. */
  chip: string;
  /** H1 without the year. Default: "מסיבות <label>". */
  heading?: string;
  filter: (party: Party) => boolean;
  title: (year: number) => string;
  description: (year: number) => string;
  heroSubtitle: string;
  introHeading: string;
  intro: (window: HolidayWindow) => string[];
  faqs: (window: HolidayWindow, open: Party[]) => HolidayFaq[];
}

const cleanName = (p: Party) => p.name.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();

/** Live facts in plain sentences, the kind AI answers and snippets quote. Every number is computed. */
export function topicSummary(topic: PurimTopic, open: Party[], year: number): string {
  if (open.length === 0) return '';
  const label = topic.label.replace('פורים', `פורים ${year}`);
  const prices = open.filter(isPriced).map(priceOf);
  const from = prices.length ? ` מחירי הכרטיסים מתחילים ב-${Math.min(...prices)} ₪.` : '';
  if (open.length <= 3) {
    const list = open.map((p) => `${cleanName(p)} (${formatDayShort(p.date)})`).join(', ');
    return `מסיבות ${label}, ${asOf()}: ${list}.${from}`;
  }
  const [top] = busiestNights(open);
  const busiest = top && top.count >= 3 ? ` הערב העמוס ביותר הוא ${dayShort(top.night)}, עם ${top.count} מסיבות.` : '';
  return `${asOf()} יש באתר ${open.length} מסיבות ${label}.${from}${busiest}`;
}

const priceFaq = (question: string, open: Party[]): HolidayFaq[] => {
  const prices = open.filter(isPriced).map(priceOf);
  if (prices.length < 2) return [];
  const [min, max] = [Math.min(...prices), Math.max(...prices)];
  return [{
    question,
    answer: `נכון לעכשיו מחירי הכרטיסים במכירה מתחילים ${min === max ? `ב-${min}` : `בין ${min} ל-${max}`} ₪, לפי האירוע והסבב. הזולות ביותר: ${listCheapest(open, 3)}.`,
  }];
};

export const PURIM_TOPICS: PurimTopic[] = [
  {
    slug: 'teens',
    label: 'פורים לנוער',
    linkLabel: 'מסיבות פורים לנוער',
    chip: 'לנוער',
    filter: isForTeens,
    title: (year) => `מסיבות פורים לנוער ${year}: גיל כניסה, תאריכים וכרטיסים`,
    description: (year) => `מסיבות פורים ${year} שאפשר להיכנס אליהן גם מתחת לגיל 18, עם גיל הכניסה שקבע המפיק, תאריך, מיקום, מחיר וקישור לכרטיסים.`,
    heroSubtitle: 'המסיבות של פורים שהכניסה אליהן מותרת גם לפני גיל 18.',
    introHeading: 'לאן יוצאים בפורים לפני גיל 18',
    intro: () => [
      'רוב מסיבות פורים בארץ הן מגיל 18, ולכן ריכזנו כאן רק את אלה שהמפיק פתח לגיל צעיר יותר. גיל הכניסה מופיע ליד כל מסיבה, לפי מה שפרסם המפיק.',
      'לפני שקונים, בדקו שלושה דברים בעמוד האירוע: גיל הכניסה, שעת הסיום ואיך חוזרים הביתה. בשעות הסיום כמעט אין תחבורה ציבורית, אז כדאי לסגור הסעה מראש. הורים שרוצים לדעת מה נוהלי האבטחה באירוע יכולים לפנות למפיק דרך עמוד המכירה.',
    ],
    faqs: (_window, open) => [
      ...(open.length
        ? [{
            question: 'מאיזה גיל אפשר להיכנס למסיבות פורים?',
            answer: `ברוב המסיבות מגיל 18. אלה המסיבות שפתוחות לגיל צעיר יותר: ${open.map((p) => `${cleanName(p)}${p.age === 'נוער' ? '' : ` (${p.age})`}`).join(', ')}.`,
          }]
        : []),
      {
        question: 'צריך להביא תעודה מזהה?',
        answer: 'כן, כדאי להביא תעודת זהות או מסמך עם תמונה ותאריך לידה. המפיק רשאי לבדוק גיל בכניסה, וכרטיס לא מבטיח כניסה למי שמתחת לגיל שנקבע.',
      },
      {
        question: 'יש אלכוהול במסיבות פורים לנוער?',
        answer: 'בישראל אסור למכור או להגיש אלכוהול למי שעוד לא בן 18. מסיבות שהאלכוהול כלול בכרטיס שלהן לא מופיעות בעמוד הזה.',
      },
      ...priceFaq('כמה עולה כרטיס למסיבת פורים לנוער?', open),
    ],
  },
  {
    slug: 'jerusalem',
    label: 'פורים בירושלים',
    linkLabel: 'מסיבות פורים בירושלים',
    chip: 'בירושלים',
    filter: isInJerusalem,
    title: (year) => `מסיבות פורים בירושלים ${year}: שושן פורים, תאריכים וכרטיסים`,
    description: (year) => `איפה חוגגים את שושן פורים ${year} בירושלים: כל המסיבות והפסטיבלים בעיר, עם תאריך, מיקום, מחיר וקישור לכרטיסים.`,
    heroSubtitle: 'בירושלים חוגגים יום אחרי כולם. אלה המסיבות של שושן פורים בעיר.',
    introHeading: 'שושן פורים: למה בירושלים חוגגים מאוחר יותר',
    intro: (window) => {
      const purim = getHebcalDateInWindow(window, 'Purim');
      const shushan = getHebcalDateInWindow(window, 'Shushan Purim');
      return [
        `ירושלים היא עיר שהייתה מוקפת חומה, ולכן פורים נחגג בה בט״ו באדר ולא בי״ד.${purim && shushan ? ` ב-${window.year} שושן פורים חל ב${formatLongDate(shushan)}, והוא מתחיל כבר בערב שלפניו, ${dayShort(purim)}.` : ''}`,
        'היתרון ברור: אפשר לחגוג לילה אחד בתל אביב ולמחרת לעלות לירושלים. אם אתם מגיעים מחוץ לעיר, בדקו מראש איך חוזרים בלילה.',
      ];
    },
    faqs: (window, open) => {
      const purim = getHebcalDateInWindow(window, 'Purim');
      const shushan = getHebcalDateInWindow(window, 'Shushan Purim');
      return [
        ...(purim && shushan
          ? [{
              question: `מתי פורים בירושלים ${window.year}?`,
              answer: `בירושלים חוגגים את שושן פורים, שחל ב-${window.year} ב${formatLongDate(shushan)}. החג נכנס בערב שלפניו, ${formatLongDate(purim)}, בזמן שבשאר הארץ פורים כבר יוצא.`,
            }]
          : []),
        ...(open.length
          ? [{
              question: `אילו מסיבות פורים יש בירושלים ב-${window.year}?`,
              answer: `נכון לעכשיו: ${open.slice(0, 5).map((p) => `${cleanName(p)} (${formatDayShort(p.date)})`).join(', ')}. הרשימה מתעדכנת כשנפתחות מכירות חדשות.`,
            }]
          : []),
        ...priceFaq('כמה עולה כרטיס למסיבת פורים בירושלים?', open),
        {
          question: 'אפשר לחגוג פורים גם בתל אביב וגם בירושלים?',
          answer: 'כן. בתל אביב המסיבות מתחילות עוד לפני ליל החג, ובירושלים השיא הוא יום אחר כך. צריך רק כרטיס נפרד לכל מסיבה.',
        },
      ];
    },
  },
  {
    slug: 'free-alcohol',
    label: 'פורים עם אלכוהול חופשי',
    linkLabel: 'מסיבות פורים עם אלכוהול חופשי',
    chip: 'אלכוהול חופשי',
    heading: 'אלכוהול חופשי בפורים',
    filter: hasFreeAlcohol,
    title: (year) => `אלכוהול חופשי בפורים ${year}: מסיבות שהבר כלול בכרטיס`,
    description: (year) => `המסיבות של פורים ${year} שבהן האלכוהול כלול במחיר הכרטיס: השוואת מחירים, תאריכים ומיקומים, וקישור לרכישה.`,
    heroSubtitle: 'משלמים פעם אחת על הכרטיס, והאלכוהול כלול.',
    introHeading: 'מה לבדוק לפני שקונים כרטיס עם אלכוהול חופשי',
    intro: () => [
      '"אלכוהול חופשי" לא אומר אותו דבר בכל מסיבה. יש אירועים שבהם הבר פתוח כל הלילה, ויש כאלה שההגשה בהם עד שעה מסוימת או רק של משקאות מסוימים. הפירוט מופיע בעמוד האירוע, וכדאי לקרוא אותו לפני שמשווים מחירים.',
      'הטבלה מציגה את המחיר של הסבב שפתוח עכשיו. המחיר עולה בדרך כלל ככל שמתקרבים לתאריך. ואם שותים, לא נוהגים: סגרו מראש מונית או נהג תורן.',
    ],
    faqs: (window, open) => [
      ...priceFaq(`כמה עולה מסיבת פורים עם אלכוהול חופשי ב-${window.year}?`, open),
      {
        question: 'מה כלול באלכוהול חופשי?',
        answer: 'זה משתנה בין האירועים: סוגי המשקאות, השעות ולפעמים גם מספר המשקאות. מה שכתוב בעמוד האירוע הוא מה שקובע.',
      },
      {
        question: 'מאיזה גיל אפשר להיכנס?',
        answer: 'מגיל 18 לפחות, ויש מסיבות עם גיל כניסה גבוה יותר. בכל כרטיס בעמוד מופיע גיל הכניסה, וצריך להביא תעודה מזהה.',
      },
    ],
  },
  {
    slug: 'festivals',
    label: 'פורים באוויר הפתוח',
    linkLabel: 'פסטיבלי פורים ומסיבות באוויר הפתוח',
    chip: 'באוויר הפתוח',
    heading: 'פסטיבלי פורים ומסיבות באוויר הפתוח',
    filter: isOutdoor,
    title: (year) => `פסטיבלי פורים ${year}: מסיבות טבע, פארקים ואוויר פתוח`,
    description: (year) => `פסטיבלים ומסיבות באוויר הפתוח בפורים ${year}: תאריכים, מיקומים, מחירים וקישור לכרטיסים, בעיר ומחוץ לה.`,
    heroSubtitle: 'פארקים, טבע ומתחמים פתוחים, בעיר ומחוץ לה.',
    introHeading: 'איך מתכוננים לפסטיבל פורים',
    intro: () => [
      'חלק מהאירועים הגדולים של פורים מתקיימים בחוץ. רובם מתחילים בלילה, ויש גם כאלה שמתחילים בצהריים או אחר הצהריים, אז בדקו את שעת ההתחלה ואת שעת הסיום בעמוד האירוע.',
      'בסוף מרץ הלילות עדיין קרירים, ובמדבר במיוחד. כדאי לתכנן תחפושת שאפשר ללבוש מתחתיה שכבה חמה, נעליים סגורות, ודרך חזרה: לחלק מהמתחמים אין תחבורה ציבורית בלילה.',
    ],
    faqs: (window, open) => [
      ...(open.length
        ? [{
            question: `אילו פסטיבלים יש בפורים ${window.year}?`,
            answer: `בין האירועים באוויר הפתוח שכבר פורסמו: ${open.slice(0, 6).map((p) => `${cleanName(p)} (${formatDayShort(p.date)})`).join(', ')}.`,
          }]
        : []),
      ...priceFaq('כמה עולה כרטיס לפסטיבל פורים?', open),
      {
        question: 'מה קורה אם יורד גשם?',
        answer: 'ההחלטה היא של המפיק, ותנאי הביטול והדחייה מופיעים בעמוד המכירה. כדאי לקרוא אותם לפני הרכישה ולעקוב אחרי העדכונים של המפיק ביום האירוע.',
      },
    ],
  },
];

/** Chips to the topics that have parties right now, except `current`. */
export const topicLinks = (parties: Party[], current?: PurimTopic) =>
  PURIM_TOPICS.filter((t) => t !== current)
    .map((t) => ({ href: `/purim/${t.slug}`, label: t.chip, count: topicParties(t, parties).length }))
    .filter((link) => link.count > 0);

export const topicParties = (topic: PurimTopic, parties: Party[]) => parties.filter((p) => isOpen(p) && topic.filter(p));
