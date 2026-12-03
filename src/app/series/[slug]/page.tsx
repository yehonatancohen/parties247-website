import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PartyGrid from '@/components/PartyGrid';
import PartyComparisonTable from '@/components/PartyComparisonTable';
import DiscountCodeReveal from '@/components/DiscountCodeReveal';
import FaqBlock from '@/components/FaqBlock';
import ExploreMoreLinks from '@/components/ExploreMoreLinks';
import { PARTY_SERIES, findSeriesBySlug, splitSeriesParties } from '@/data/series';
import { getAllPartiesIncludingPast } from '@/services/api';
import { BASE_URL, COUPON_CODE, isCouponEligible } from '@/data/constants';
import { cleanTitle, isUnavailable } from '@/components/home/homeData';
import { formatDayShort } from '@/lib/nights';
import { toIsraelISO } from '@/lib/dates';

export const revalidate = 300;

export async function generateStaticParams() {
  return PARTY_SERIES.map((series) => ({ slug: series.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const series = findSeriesBySlug(decodeURIComponent(slug));
  if (!series) {
    return {
      title: 'ליין מסיבות לא נמצא',
      description: 'לא הצלחנו למצוא את עמוד הליין המבוקש.',
    };
  }

  return {
    title: series.title,
    description: series.description,
    alternates: {
      canonical: series.path,
      languages: { 'he-IL': series.path },
    },
    openGraph: {
      title: `${series.title} | Parties 24/7`,
      description: series.description,
      url: `${BASE_URL}${series.path}`,
      type: 'website',
    },
  };
}

export default async function SeriesHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const series = findSeriesBySlug(decodeURIComponent(slug));
  if (!series) notFound();

  const allParties = await getAllPartiesIncludingPast();
  const { upcoming, past } = splitSeriesParties(allParties, series);

  const hasEligibleCoupon = upcoming.some(
    (p) => !isUnavailable(p) && isCouponEligible(p.referralCode),
  );

  const pageUrl = `${BASE_URL}${series.path}`;

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: series.title,
    description: series.description,
    url: pageUrl,
    numberOfItems: upcoming.length,
    itemListElement: upcoming.slice(0, 20).map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${BASE_URL}/event/${p.slug}`,
      item: {
        '@type': 'Event',
        name: p.name,
        startDate: toIsraelISO(p.date),
        url: `${BASE_URL}/event/${p.slug}`,
        ...(p.imageUrl ? { image: p.imageUrl } : {}),
        eventStatus: `https://schema.org/${p.eventStatus ?? 'EventScheduled'}`,
        eventAttendanceMode: `https://schema.org/${p.eventAttendanceMode ?? 'OfflineEventAttendanceMode'}`,
      },
    })),
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: series.faqs.map((f) => ({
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
      {
        '@type': 'ListItem',
        position: 2,
        name: 'כל המסיבות',
        item: { '@type': 'Thing', '@id': `${BASE_URL}/all-parties`, name: 'כל המסיבות' },
      },
      { '@type': 'ListItem', position: 3, name: series.label },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <main className="font-apple relative min-h-screen overflow-x-hidden bg-stage pb-20 text-ink">
        {/* HERO */}
        <section className="relative overflow-hidden pb-10 pt-10 text-center sm:pb-14 sm:pt-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[400px] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgba(118,200,147,0.15),transparent_72%)]"
          />
          <div className="relative mx-auto max-w-[860px] px-4 sm:px-6">
            <nav
              aria-label="פירורי לחם"
              className="mb-6 flex flex-wrap items-center justify-center gap-2 text-[13px] text-ink-3"
              dir="rtl"
            >
              <Link href="/" className="transition-colors hover:text-ink-2">
                בית
              </Link>
              <span aria-hidden>/</span>
              <Link href="/all-parties" className="transition-colors hover:text-ink-2">
                כל המסיבות
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-2">{series.label}</span>
            </nav>

            <h1 className="text-balance text-[clamp(32px,9vw,46px)] font-bold leading-[1.08] sm:text-[56px]">
              {series.label}
            </h1>
            <p className="mx-auto mt-4 max-w-[640px] text-balance text-[17px] leading-[1.55] text-ink-2 sm:text-[20px]">
              {series.intro}
            </p>

            {hasEligibleCoupon && (
              <div className="mx-auto mt-7 max-w-[400px] rounded-[24px] border border-hairline bg-tile-raised p-2">
                <DiscountCodeReveal variant="expanded" startRevealed />
                <p className="px-4 pb-2.5 pt-1 text-[13px] text-ink-3">
                  הקוד <span className="font-semibold text-ink" dir="ltr">{COUPON_CODE}</span> פעיל בתאריכים המסומנים של הליין בעמוד התשלום ב-GoOut.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* UPCOMING DATES */}
        <section id="upcoming" className="scroll-mt-16">
          <h2 className="mx-auto max-w-[1200px] px-4 text-center text-[26px] font-bold sm:px-6 sm:text-[36px]">
            התאריכים הקרובים של {series.label}
          </h2>

          {upcoming.length > 0 ? (
            <>
              <PartyGrid parties={upcoming} showFilters={false} showSearch={false} title="" keepOrder />
              <div className="mx-auto mt-10 max-w-[1040px] px-4 sm:px-6">
                <h3 className="mb-4 text-center text-[21px] font-bold text-ink sm:text-[26px]">
                  טבלת תאריכים ומחירי כרטיסים קרובים
                </h3>
                <PartyComparisonTable
                  parties={upcoming}
                  caption={`תאריכים ומחירים קרובים – ${series.label}`}
                  showDate
                />
              </div>
            </>
          ) : (
            <div className="mx-4 mt-8 max-w-[640px] rounded-[26px] border border-hairline bg-tile px-6 py-12 text-center md:mx-auto">
              <p className="text-[18px] font-semibold text-ink">
                התאריך הבא של {series.label} יעלה כאן ברגע שתהיה פתיחת מכירה חדשה.
              </p>
              <Link
                href={`/cities/${series.citySlug}`}
                className="mt-5 inline-block rounded-full bg-action px-6 py-2.5 text-[15px] font-semibold text-on-action transition-colors hover:bg-action-hover"
              >
                לכל המסיבות הקרובות באזור
              </Link>
            </div>
          )}
        </section>

        {/* SERIES DESCRIPTION + RELATED */}
        <section className="mx-4 mt-16 max-w-[860px] rounded-[28px] border border-hairline bg-tile p-6 sm:p-10 md:mx-auto" dir="rtl">
          <h2 className="mb-4 text-[24px] font-bold text-ink sm:text-[28px]">על הליין</h2>
          <div className="space-y-4 text-[16px] leading-relaxed text-ink-2">
            {series.body.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          {series.relatedLinks.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-hairline pt-5">
              {series.relatedLinks.map((rel) => (
                <Link
                  key={rel.href}
                  href={rel.href}
                  className="rounded-full border border-hairline bg-tile-raised px-4 py-1.5 text-[14px] font-medium text-ink transition-colors hover:border-action/50 hover:text-link"
                >
                  {rel.label}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* PAST EDITIONS ARCHIVE LINKS */}
        {past.length > 0 && (
          <section className="mx-4 mt-10 max-w-[860px] rounded-[28px] border border-hairline bg-tile p-6 sm:p-8 md:mx-auto" dir="rtl">
            <h2 className="mb-4 text-[20px] font-bold text-ink sm:text-[24px]">מהדורות קודמות של הליין</h2>
            <ul className="divide-y divide-hairline">
              {past.slice(0, 8).map((party) => {
                const day = formatDayShort(party.date);
                return (
                  <li key={party.id}>
                    <Link
                      href={`/archive/${party.slug}`}
                      prefetch={false}
                      className="flex items-center justify-between gap-4 py-3 text-[15px] transition-colors hover:text-link"
                    >
                      <span className="font-medium text-ink">{cleanTitle(party.name) || party.name}</span>
                      {day && <span className="whitespace-nowrap text-[13px] tabular-nums text-ink-3">{day}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="px-4 sm:px-6">
          <FaqBlock items={series.faqs} headline={`שאלות נפוצות – ${series.label}`} />
        </div>

        <div className="mt-16">
          <ExploreMoreLinks context={{ kind: 'city', slug: series.citySlug }} />
        </div>
      </main>
    </>
  );
}
