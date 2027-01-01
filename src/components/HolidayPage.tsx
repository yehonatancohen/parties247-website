import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PartyGrid from '@/components/PartyGrid';
import HolidayBoard from '@/components/HolidayBoard';
import { pickFlyers, prioritizeAccount1 } from './home/homeData';
import PartyComparisonTable from '@/components/PartyComparisonTable';
import FaqBlock from '@/components/FaqBlock';
import FlyerFan from '@/components/home/FlyerFan';
import WhatsappNudge from '@/components/WhatsappNudge';
import ExploreMoreLinks from '@/components/ExploreMoreLinks';
import { Party } from '@/data/types';
import { BASE_URL } from '@/data/constants';
import { buildEventJsonLd } from '@/lib/eventSchema';
import { formatDayShort, formatTime } from '@/lib/nights';
import { HolidayDef, HolidayWindow, getHolidayYearLabel } from '@/lib/holidays';

export interface HolidayFaq {
  question: string;
  answer: string;
}

export interface HolidaySection {
  heading: string;
  text: string;
  /** Listed as links under the text. A section without parties is not rendered. */
  parties: Party[];
  more?: { href: string; label: string };
}

export interface HolidayComparisonConfig {
  heading: string;
  subtitle?: string;
  footerLinks?: { href: string; label: string }[];
}

/** More `Event` blocks than this only slow the page down; each event page carries its own. */
const MAX_EVENT_JSONLD = 25;

interface HolidayPageProps {
  def: HolidayDef;
  window: HolidayWindow;
  parties: Party[];
  heroTitle: string;
  heroSubtitle: React.ReactNode;
  introHeading: string;
  introParagraphs: React.ReactNode[];
  faqs: HolidayFaq[];
  /** Long-tail groups (city, free alcohol, age...) built from the same parties. */
  sections?: HolidaySection[];
  /** Optional server-rendered HTML comparison table of the holiday's live parties. */
  comparison?: HolidayComparisonConfig;
  /** One or two plain sentences with the live facts (count, prices, hours), shown above the grid. */
  summary?: string;
  /** Holidays spread over several nights: a board split by night, and dates in the table and section lists. */
  showDates?: boolean;
  /** The owner's pinned parties (admin), shown above the nights. Only with `showDates`. */
  pinnedIds?: string[];
  /** Names for the board's nights, by `YYYY-MM-DD`. */
  nightNames?: Record<string, string>;
  /** Topic pages of this holiday, as chips above the board. */
  topicLinks?: { href: string; label: string; count: number }[];
  /** Optional full-bleed hero background image (e.g. `/purim-hero.png`). */
  heroImage?: string;
  /** Topic pages under a holiday (`/purim/teens`): own URL, parent crumb, and "מסיבות ___" label. */
  path?: string;
  parent?: { href: string; label: string };
  topicLabel?: string;
}

/**
 * Shared body for every holiday landing page (`/sukkot`, `/hanukkah`, ...).
 * Each route's `page.tsx` fetches its own parties (via
 * `filterPartiesInHolidayWindow`) and `generateMetadata()` (year comes from
 * `getHolidayWindow` so it's never a hardcoded literal), then renders this
 * with the holiday-specific copy/FAQ.
 */
export default function HolidayPage({
  def,
  window,
  parties,
  heroTitle,
  heroSubtitle,
  introHeading,
  introParagraphs,
  faqs,
  sections = [],
  comparison,
  summary,
  showDates = false,
  pinnedIds = [],
  nightNames,
  topicLinks = [],
  heroImage,
  path = `/${def.slug}`,
  parent = { href: '/all-parties', label: 'כל המסיבות' },
  topicLabel = def.hebrewName,
}: HolidayPageProps) {
  const yearLabel = getHolidayYearLabel(def, window);
  const pageUrl = `${BASE_URL}${path}`;
  // One-night pages already come in the right order (pinned, then ranked).
  const heroFlyers = showDates ? pickFlyers(parties, 5, pinnedIds) : parties.filter((p) => !p.soldOut && p.imageUrl).slice(0, 5);
  const jsonLdParties = (showDates ? pickFlyers(parties, MAX_EVENT_JSONLD, pinnedIds) : prioritizeAccount1(parties)).slice(0, MAX_EVENT_JSONLD);

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: heroTitle,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: parties.map((party, index) => ({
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
      { '@type': 'ListItem', position: 2, name: parent.label, item: { '@type': 'Thing', '@id': `${BASE_URL}${parent.href}`, name: parent.label } },
      { '@type': 'ListItem', position: 3, name: heroTitle },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {jsonLdParties.map((party) => (
        <script
          key={party.id}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildEventJsonLd(party)) }}
        />
      ))}

      <main className="font-apple relative min-h-screen overflow-x-hidden bg-stage pb-20 text-ink">
        {/* HERO */}
        <section className="relative overflow-hidden pb-12 pt-10 text-center sm:pb-16 sm:pt-16">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgba(118,200,147,0.17),transparent_72%)]" />
          <div className="relative mx-auto max-w-[900px] px-4 sm:px-6">
            <nav aria-label="פירורי לחם" className="mb-6 flex items-center justify-center gap-2 text-[13px] text-ink-3" dir="rtl">
              <Link href="/" className="transition-colors hover:text-ink-2">בית</Link>
              <span aria-hidden>/</span>
              <Link href={parent.href} className="transition-colors hover:text-ink-2">{parent.label}</Link>
              <span aria-hidden>/</span>
              <span className="text-ink-2">{heroTitle}</span>
            </nav>
            <h1 className="text-balance text-[clamp(36px,11vw,48px)] font-bold leading-[1.05] sm:text-[72px]">
              {heroTitle}
            </h1>
            <p className="mx-auto mt-5 max-w-[640px] text-balance text-[18px] leading-[1.5] text-ink-2 sm:text-[22px]">
              {heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-4">
              <a href="#parties" className="rounded-full bg-action px-6 py-3 text-[17px] font-medium text-on-action transition-colors hover:bg-action-hover">
                ללוח המסיבות
              </a>
              {comparison && parties.length > 0 && (
                <a href="#comparison" className="rounded-full border border-hairline bg-tile/60 px-5 py-3 text-[16px] font-medium text-ink transition-colors hover:bg-tile">
                  השוואת מחירים
                </a>
              )}
              {parties.length > 0 && (
                <a href="#parties" className="px-2 text-[15px] text-ink-3 transition-colors hover:text-ink-2">
                  <span className="tabular-nums">{parties.length}</span> מסיבות {topicLabel === def.hebrewName ? `ב${topicLabel}` : topicLabel} {yearLabel}
                </a>
              )}
            </div>
          </div>
          {heroFlyers.length >= 3 ? (
            <div className="relative mt-12 sm:mt-16">
              <FlyerFan parties={heroFlyers} size="lg" linked />
            </div>
          ) : heroImage ? (
            <div className="relative mx-auto mt-12 aspect-[16/9] max-w-[900px] overflow-hidden rounded-[28px] px-4 sm:px-6">
              <Image src={heroImage} alt="" fill sizes="(min-width: 900px) 900px, 100vw" className="rounded-[28px] object-cover" priority />
            </div>
          ) : null}
        </section>

        {/* PARTIES GRID */}
        <section id="parties" className="scroll-mt-16">
          <h2 className="mx-auto max-w-[1200px] px-4 pt-6 text-center text-[28px] font-bold sm:px-6 sm:text-[40px]">
            לוח מסיבות {topicLabel}
          </h2>
          {summary && parties.length > 0 && (
            <p className="mx-auto mt-4 max-w-[680px] px-4 text-center text-[17px] leading-[1.65] text-ink-2 sm:px-6">
              {summary}
            </p>
          )}

          {topicLinks.length > 0 && (
            <nav aria-label={`מסיבות ${def.hebrewName} לפי נושא`} className="mx-auto mt-6 flex max-w-[900px] flex-wrap justify-center gap-x-5 gap-y-1 px-4 sm:px-6">
              {topicLinks.map((link) => (
                <Link key={link.href} href={link.href} className="inline-flex min-h-[40px] items-center gap-1.5 text-[15px] font-medium text-link underline-offset-4 hover:underline">
                  {link.label}
                  <span className="text-[13px] tabular-nums text-ink-3">{link.count}</span>
                </Link>
              ))}
            </nav>
          )}

          {parties.length > 0 && showDates ? (
            <HolidayBoard parties={parties} pinnedIds={pinnedIds} nightNames={nightNames} />
          ) : parties.length > 0 ? (
            <PartyGrid parties={parties} showFilters={false} showSearch={false} title="" keepOrder />
          ) : (
            <div className="mx-4 mt-8 max-w-[680px] rounded-[28px] bg-tile px-6 py-14 text-center md:mx-auto">
              <h3 className="text-[24px] font-bold">טרם פורסמו מסיבות {topicLabel} {yearLabel}</h3>
              <p className="mt-2 text-[17px] text-ink-2">נעדכן כשייפתחו כרטיסים.</p>
              <div className="mx-auto mt-6 max-w-md text-right">
                <WhatsappNudge source="c" message="רוצים להיות הראשונים לדעת כשייפתחו כרטיסים? הצטרפו לקבוצת הוואטסאפ שלנו." />
              </div>
              <Link href="/all-parties" className="mt-6 inline-block rounded-full bg-action px-6 py-3 text-[17px] font-medium text-on-action transition-colors hover:bg-action-hover">
                לכל המסיבות באתר
              </Link>
            </div>
          )}
        </section>

        {/* COMPARISON TABLE */}
        {comparison && parties.length > 0 && (
          <section id="comparison" className="mx-auto mt-16 max-w-[1040px] scroll-mt-16 px-4 sm:mt-24 sm:px-6">
            <div className="mb-6 text-center">
              <h2 className="text-[26px] font-bold leading-tight sm:text-[36px]">{comparison.heading}</h2>
              {comparison.subtitle && (
                <p className="mx-auto mt-2.5 max-w-[680px] text-[16px] leading-relaxed text-ink-2">
                  {comparison.subtitle}
                </p>
              )}
            </div>
            <PartyComparisonTable parties={parties} caption={comparison.heading} showDate={showDates} />
            {comparison.footerLinks && comparison.footerLinks.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[15px]">
                {comparison.footerLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="font-medium text-link underline-offset-4 hover:underline"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* INTRO (indexable copy) */}
        <section className="mx-auto mt-20 max-w-[760px] px-4 sm:mt-28 sm:px-6">
          <h2 className="text-center text-[28px] font-bold leading-tight sm:text-[40px]">{introHeading}</h2>
          <div className="mt-8 space-y-5 text-[17px] leading-[1.75] text-ink-2">
            {introParagraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>

        {sections
          .filter((section) => section.parties.length > 0)
          .map((section) => (
            <section key={section.heading} className="mx-auto mt-14 max-w-[760px] px-4 sm:mt-16 sm:px-6">
              <h2 className="text-[24px] font-bold leading-tight sm:text-[32px]">{section.heading}</h2>
              <p className="mt-4 text-[17px] leading-[1.75] text-ink-2">{section.text}</p>
              <ul className="mt-4 border-t border-hairline">
                {prioritizeAccount1(section.parties).map((party) => (
                  <li key={party.id} className="border-b border-hairline">
                    <Link href={`/event/${party.slug}`} className="group block py-3">
                      <span className="block text-[17px] font-medium text-ink transition-colors group-hover:text-link">{party.name}</span>
                      {showDates && (
                        <span className="mt-0.5 block text-[14px] tabular-nums text-ink-2">
                          {formatDayShort(party.date)} · {formatTime(party.date)}
                        </span>
                      )}
                      {party.location.name && !/^(ישראל|isra[eë]l)$/i.test(party.location.name) && (
                        <span className="mt-0.5 block text-[14px] text-ink-3">{party.location.name}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
              {section.more && (
                <Link href={section.more.href} className="mt-4 inline-block text-[17px] text-link underline-offset-4 hover:underline">
                  {section.more.label}
                </Link>
              )}
            </section>
          ))}

        <div className="px-4 sm:px-6">
          <FaqBlock items={faqs} headline={`שאלות נפוצות – מסיבות ${topicLabel}`} />
        </div>

        {parties.length > 0 && (
          <section className="mx-auto mt-12 max-w-[860px] px-4 sm:px-6">
            <WhatsappNudge source="b" />
          </section>
        )}

        <div className="mt-16">
          <ExploreMoreLinks context={{ kind: 'holiday', slug: def.slug }} />
        </div>
      </main>
    </>
  );
}
