import React, { cache } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import PartyGrid from '@/components/PartyGrid';
import PartyComparisonTable from '@/components/PartyComparisonTable';
import DiscountCodeReveal from '@/components/DiscountCodeReveal';
import FaqBlock from '@/components/FaqBlock';
import WhatsappNudge from '@/components/WhatsappNudge';
import ExploreMoreLinks from '@/components/ExploreMoreLinks';
import * as api from '@/services/api';
import { BASE_URL, COUPON_CODE, isCouponEligible } from '@/data/constants';
import { isUnavailable, sortRankedWithinNight } from '@/components/home/homeData';
import {
  applyHolidayCuration,
  filterPartiesInHolidayWindow,
  getHolidayYearLabel,
  getUpcomingHolidays,
} from '@/lib/holidays';

export const revalidate = 300;

// The page follows the nearest holiday that already has this many parties, so
// the day after Sylvester it is about Purim without an edit.
const MIN_HOLIDAY_PARTIES = 3;

const HOLIDAY_GUIDES: Record<string, { slug: string; label: string }> = {
  sylvester: { slug: 'מדריך-מסיבות-סילבסטר-תל-אביב', label: 'מדריך השוואה: איפה לחגוג את הסילבסטר' },
  purim: { slug: 'מתי-פורים-2027-ואיפה-חוגגים', label: 'מדריך: באיזה ערב ואיפה חוגגים את פורים' },
};

// Shared by generateMetadata and the page.
const getCouponPageData = cache(async () => {
  const allParties = await api.getParties();

  const couponParties = sortRankedWithinNight(
    allParties.filter((p) => !isUnavailable(p) && isCouponEligible(p.referralCode)),
  );

  const next = getUpcomingHolidays().find(
    ({ def }) => filterPartiesInHolidayWindow(allParties, def).length >= MIN_HOLIDAY_PARTIES,
  );
  if (!next) return { couponParties, holiday: null };

  const parties = applyHolidayCuration(
    filterPartiesInHolidayWindow(allParties, next.def),
    allParties,
    await api.getHolidayCuration(next.def.slug),
  );
  return {
    couponParties,
    holiday: {
      slug: next.def.slug,
      name: next.def.hebrewName,
      /** "סילבסטר 2026/2027" */
      label: `${next.def.hebrewName} ${getHolidayYearLabel(next.def, next.window)}`,
      year: next.window.year,
      parties,
      couponCount: parties.filter((p) => !isUnavailable(p) && isCouponEligible(p.referralCode)).length,
      guide: HOLIDAY_GUIDES[next.def.slug],
    },
  };
});

export async function generateMetadata(): Promise<Metadata> {
  const { holiday } = await getCouponPageData();
  // A holiday discount is only promised once the code works in one of its parties.
  const title = !holiday
    ? 'קוד קופון GoOut והנחות למסיבות'
    : holiday.couponCount > 0
      ? `קוד קופון GoOut והנחות למסיבות ול${holiday.label}`
      : `קוד קופון GoOut למסיבות ומחירי סבבים ל${holiday.label}`;

  return {
    title,
    description: `קוד קופון פעיל ל-GoOut (${COUPON_CODE}) להעתקה בלחיצה אחת, רשימת כל המסיבות שבהן הקופון תקף${holiday ? `, ומחירי סבבים מוקדמים למסיבות ${holiday.label}` : ''}.`,
    keywords: [
      'קוד קופון goout',
      'קוד קופון go out',
      'קוד הנחה גו אאוט',
      'קופון גו אאוט',
      'קוד הנחה למסיבות',
      ...(holiday ? [`קוד הנחה ${holiday.name} ${holiday.year}`] : []),
      'הנחה לכרטיסים מסיבות',
    ],
    alternates: { canonical: '/goout-coupon' },
    openGraph: {
      title: `קוד קופון GoOut והנחות למסיבות | Parties 24/7`,
      description: `העתיקו קוד הנחה פעיל ל-GoOut ובדקו אילו מסיבות משתתפות עכשיו.`,
      url: `${BASE_URL}/goout-coupon`,
      type: 'website',
    },
  };
}

export default async function GoOutCouponPage() {
  const { couponParties, holiday } = await getCouponPageData();

  const faqs = [
    {
      question: `איך משתמשים בקוד הקופון ${COUPON_CODE} באתר GoOut?`,
      answer: `לוחצים על כפתור ההעתקה למעלה כדי להעתיק את הקוד ${COUPON_CODE}, נכנסים לאחת המסיבות המשתתפות ברשימה בעמוד זה, עוברים לדף הרכישה ב-GoOut ומדביקים את הקוד בשדה "קוד קופון" לפני התשלום.`,
    },
    {
      question: 'למה קוד קופון ב-GoOut עובד בחלק מהמסיבות ולא בכולן?',
      answer: 'במערכת GoOut כל מפיק מגדיר בנפרד אם לפתוח קודי קופון לאירוע שלו. בעמוד הזה מרוכזות אוטומטית רק המסיבות הפעילות שבהן הקוד שלנו מוגדר ותקף.',
    },
    ...(holiday
      ? [{
          question: `האם יש קוד הנחה למסיבות ${holiday.label}?`,
          answer:
            holiday.couponCount > 0
              ? `כן. נכון לעכשיו הקוד ${COUPON_CODE} פעיל ב-${holiday.couponCount} ממסיבות ה${holiday.name} (מסומנות בתגית "קוד הנחה" בטבלה למטה). בשאר המסיבות החיסכון המשמעותי ביותר הוא קנייה בסבב המוקדם הפעיל, לפני עליית המחיר.`
              : `עדיין לא. ברגע שהקוד ${COUPON_CODE} ייפתח למסיבת ${holiday.name}, היא תסומן בתגית "קוד הנחה" בטבלה למטה. בינתיים הדרך לחסוך היא לקנות בסבב המוקדם, לפני שהמחיר עולה.`,
        }]
      : []),
    {
      question: 'איך חוסכים במחיר הכרטיס כשאין קוד קופון לאירוע?',
      answer: 'מחירי הכרטיסים ב-GoOut מחולקים לסבבים (מוקדמות, סבב 1, סבב 2 ומחיר דלת). ברגע שמכסת הכרטיסים בסבב מסתיימת, המחיר קופץ אוטומטית לסבב הבא — לכן הזמנה מוקדמת זולה יותר מחיפוש קופון ברגע האחרון.',
    },
  ];

  const pageUrl = `${BASE_URL}/goout-coupon`;

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `קוד קופון GoOut והנחות למסיבות`,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: couponParties.map((party, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${BASE_URL}/event/${party.slug}`,
        name: party.name,
      })),
    },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'בית', item: { '@type': 'Thing', '@id': BASE_URL, name: 'בית' } },
      { '@type': 'ListItem', position: 2, name: 'קודי הנחה למסיבות (GoOut)' },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <main className="font-apple relative min-h-screen overflow-x-hidden bg-stage pb-20 text-ink">
        {/* HERO + INSTANT COUPON REVEAL */}
        <section className="relative overflow-hidden pb-12 pt-10 text-center sm:pb-16 sm:pt-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgba(118,200,147,0.16),transparent_72%)]"
          />
          <div className="relative mx-auto max-w-[860px] px-4 sm:px-6">
            <nav
              aria-label="פירורי לחם"
              className="mb-6 flex items-center justify-center gap-2 text-[13px] text-ink-3"
              dir="rtl"
            >
              <Link href="/" className="transition-colors hover:text-ink-2">
                בית
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-2">קודי הנחה למסיבות (GoOut)</span>
            </nav>

            <h1 className="text-balance text-[clamp(34px,9.5vw,46px)] font-bold leading-[1.08] sm:text-[60px]">
              קוד קופון ל-GoOut והנחות למסיבות
            </h1>
            <p className="mx-auto mt-4 max-w-[640px] text-balance text-[17px] leading-[1.55] text-ink-2 sm:text-[20px]">
              בלי אתרי קופונים מזויפים ובלי קודים שפג תוקפם: העתיקו את קוד ההנחה הפעיל של Parties 24/7 למסיבות המשתתפות, או תפסו סבב מוקדם{holiday ? ` ל${holiday.label}` : ''}.
            </p>

            <div className="mx-auto mt-8 max-w-[420px] rounded-[26px] border border-hairline bg-tile-raised p-2">
              <DiscountCodeReveal variant="expanded" startRevealed />
              <p className="px-4 pb-3 pt-1 text-[13px] text-ink-3">
                הקוד <span className="font-semibold text-ink" dir="ltr">{COUPON_CODE}</span> פעיל להזנה בקופה ב-GoOut בכל האירועים שמופיעים ברשימה המשתתפת למטה.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#coupon-parties"
                className="rounded-full bg-action px-6 py-3 text-[16px] font-medium text-on-action transition-colors hover:bg-action-hover"
              >
                מסיבות עם קוד הנחה ({couponParties.length})
              </a>
              {holiday && (
                <a
                  href="#holiday-rounds"
                  className="rounded-full border border-hairline bg-tile/60 px-5 py-3 text-[16px] font-medium text-ink transition-colors hover:bg-tile"
                >
                  סבבי {holiday.label}
                </a>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 1: COUPON-ELIGIBLE PARTIES */}
        <section id="coupon-parties" className="scroll-mt-16">
          <div className="mx-auto max-w-[900px] px-4 text-center sm:px-6">
            <h2 className="text-[28px] font-bold sm:text-[38px]">
              מסיבות שבהן הקוד {COUPON_CODE} תקף עכשיו
            </h2>
            <p className="mx-auto mt-2.5 max-w-[620px] text-[16px] leading-relaxed text-ink-2">
              כל המסיבות שלהלן מקבלות את קוד ההנחה בעמוד התשלום של GoOut. הרשימה מתעדכנת אוטומטית כשנפתחים אירועים חדשים.
            </p>
          </div>

          {couponParties.length > 0 ? (
            <PartyGrid parties={couponParties} showFilters={false} showSearch={false} title="" keepOrder />
          ) : (
            <div className="mx-4 mt-8 max-w-[640px] rounded-[24px] border border-hairline bg-tile px-6 py-10 text-center md:mx-auto">
              <p className="text-[17px] text-ink-2">
                כרגע מתעדכנות ההקצאות החדשות לקוד ההנחה. בינתיים תוכלו לשריין כרטיסי מוקדמות בכל המסיבות הפעילות באתר.
              </p>
              <Link
                href="/all-parties"
                className="mt-5 inline-block rounded-full bg-action px-6 py-2.5 text-[15px] font-semibold text-on-action transition-colors hover:bg-action-hover"
              >
                לכל המסיבות הקרובות
              </Link>
            </div>
          )}
        </section>

        {/* SECTION 2: NEAREST HOLIDAY'S EARLY ROUNDS + COUPON TABLE */}
        {holiday && (
          <section
            id="holiday-rounds"
            className="mx-auto mt-16 max-w-[1040px] scroll-mt-16 px-4 sm:mt-24 sm:px-6"
          >
            <div className="mb-6 text-center">
              <h2 className="text-[26px] font-bold leading-tight sm:text-[36px]">
                מסיבות {holiday.label} – {holiday.couponCount > 0 ? 'קופונים וסבבים מוקדמים' : 'מחירי הסבבים'} ב-GoOut
              </h2>
              <p className="mx-auto mt-3 max-w-[700px] text-[16px] leading-relaxed text-ink-2">
                ב{holiday.name} כל מעבר סבב ב-GoOut מייקר את הכרטיס. אירועים שבהם הקוד{' '}
                <span className="font-semibold text-ink" dir="ltr">{COUPON_CODE}</span> פעיל מסומנים בתגית{' '}
                <strong className="text-ink">קוד הנחה</strong>, ובשאר האירועים מוצג מחיר הסבב הזול ביותר שפתוח כרגע.
              </p>
            </div>

            <PartyComparisonTable
              parties={holiday.parties}
              caption={`מחירי סבבים וקופונים למסיבות ${holiday.label}`}
              showDate={holiday.slug !== 'sylvester'}
            />

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[15px]">
              <Link href={`/${holiday.slug}`} className="font-medium text-link underline-offset-4 hover:underline">
                לעמוד מסיבות {holiday.label} המלא
              </Link>
              {holiday.guide && (
                <Link
                  href={`/articles/${holiday.guide.slug}`}
                  className="font-medium text-link underline-offset-4 hover:underline"
                >
                  {holiday.guide.label}
                </Link>
              )}
            </div>
          </section>
        )}

        {/* SECTION 3: HOW IT WORKS */}
        <section className="mx-auto mt-16 max-w-[900px] px-4 sm:mt-24 sm:px-6" dir="rtl">
          <h2 className="mb-6 text-center text-[24px] font-bold sm:text-[32px]">
            איך מממשים קוד קופון ב-GoOut ב-3 שלבים
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[22px] border border-hairline bg-tile p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-action text-[14px] font-bold tabular-nums text-action">
                1
              </span>
              <h3 className="mt-3 text-[17px] font-semibold text-ink">מעתיקים את הקוד</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">
                לוחצים על כפתור הקופון בראש העמוד או מתחת לכרטיס האירוע כדי להעתיק את{' '}
                <span className="font-semibold text-ink" dir="ltr">{COUPON_CODE}</span>.
              </p>
            </div>
            <div className="rounded-[22px] border border-hairline bg-tile p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-action text-[14px] font-bold tabular-nums text-action">
                2
              </span>
              <h3 className="mt-3 text-[17px] font-semibold text-ink">בוחרים מסיבה משתתפת</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">
                נכנסים לעמוד האירוע ב-Parties 24/7 ולוחצים על כפתור המעבר לדף הרכישה הרשמי ב-GoOut.
              </p>
            </div>
            <div className="rounded-[22px] border border-hairline bg-tile p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-action text-[14px] font-bold tabular-nums text-action">
                3
              </span>
              <h3 className="mt-3 text-[17px] font-semibold text-ink">מדביקים לפני התשלום</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">
                בשלב בחירת הכרטיסים ב-GoOut מדביקים את הקוד בשדה קוד הקופון ומוודאים שהמחיר התעדכן.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <div className="px-4 sm:px-6">
          <FaqBlock items={faqs} headline="שאלות נפוצות – קודי קופון ל-GoOut" />
        </div>

        <section className="mx-auto mt-12 max-w-[860px] px-4 sm:px-6">
          <WhatsappNudge source="b" />
        </section>

        <div className="mt-16">
          <ExploreMoreLinks context={{ kind: 'city', slug: 'tel-aviv' }} />
        </div>
      </main>
    </>
  );
}
