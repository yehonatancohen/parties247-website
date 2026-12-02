import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PartyGrid from "@/components/PartyGrid";
import ExploreMoreLinks from "@/components/ExploreMoreLinks";
import { findHotNowCarousel } from "@/lib/carousels";
import { findTaxonomyConfig, filterPartiesByTaxonomy } from "@/data/taxonomy";
import { getCarousels, getParties } from "@/services/api";
import { BASE_URL } from "@/data/constants";
import { toIsraelISO } from "@/lib/dates";

export const revalidate = 300;

const buildClubBody = (clubName: string) =>
  `מועדון ${clubName} מקבל כאן עמוד שמרכז את כל מה שצריך לדעת לפני שמזמינים כרטיסים או קופצים לביקור ספונטני. פתחנו אותו עם הסברים על הסגנונות שמנגנים במקום, זמני השיא של הרחבה ומה קורה בשעות המוקדמות למי שמעדיף לפתוח את הערב לאט. בהמשך תמצאו גם דגשים על גיל כניסה, קודי לבוש נהוגים והמלצות לשמירת חפצים או הזמנת שולחנות מראש כדי שלא תתעכבו בתור.\n\nחשוב לנו שתוכלו לתכנן את הערב מקצה לקצה, ולכן הוספנו גם טיפים על דרכי הגעה וחניה בסביבה, אזורי עישון ונקודות מים קרובות. אם המועדון מפעיל שאטלים או שיתופי פעולה עם נהגים – נדגיש זאת לצד האירועים כדי שתדעו מראש שיש פתרון חזרה בטוח. בנוסף קישרנו לעמודי ז׳אנר וערים מתאימים, כך שאם סיימתם ב${clubName} ורוצים להמשיך לעוד ליין באזור תוכלו לעשות זאת בלחיצה אחת.\n\nהטקסט הארוך הזה מתעדכן יחד עם האירועים, ומנסה לענות על השאלות שחוזרות בכל שבוע: האם יש הנחות early-bird, מה קורה בחגים, והאם מדובר ברחבה אינטימית או מתחם גדול עם כמה קומות. כך תגיעו מוכנים למסיבה הבאה במועדון ${clubName} ותוכלו להתמקד במה שחשוב באמת – ליהנות מהמוזיקה ומהאנרגיה של המקום.`;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const config = findTaxonomyConfig(`/club/${slug}`);

  if (!config) {
    return {
      title: "עמוד מועדון לא נמצא",
      description: "לא הצלחנו למצוא את עמוד המועדון המבוקש.",
    };
  }

  return {
    title: config.title,
    description: config.description,
    ...(config.ogImage ? { openGraph: { images: [{ url: config.ogImage, width: 1200, height: 630 }] } } : {}),
    alternates: {
      canonical: `/club/${slug}`,
      languages: { 'he-IL': `/club/${slug}` },
    },
  };
}

export default async function ClubPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  const resolvedSearchParams = await searchParams;
  const config = findTaxonomyConfig(`/club/${slug}`);

  if (!config) {
    notFound();
  }

  const pageParam = typeof resolvedSearchParams.page === 'string' ? parseInt(resolvedSearchParams.page, 10) : 1;
  const currentPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  const [parties, carousels] = await Promise.all([
    getParties(),
    getCarousels(),
  ]);

  const filteredParties = filterPartiesByTaxonomy(parties, config!);

  const hotNowCarousel = findHotNowCarousel(carousels);

  const body = config?.body || buildClubBody(config?.label || slug);
  const faqItems = config?.faq || [];

  // The backend serves `location` as a plain string, so `services/api` can only ever
  // populate `location.name` — `address`/`geo` are undefined for every party in practice.
  // Gating the NightClub entity on address/geo therefore suppressed it on *all* club pages.
  // Prefer a party with real address/geo when one exists, else fall back to a usable name.
  const hasVenueName = (p: (typeof filteredParties)[number]) =>
    Boolean(p.location?.name) && p.location.name !== 'Location not specified';
  const venueParty =
    filteredParties.find((p) => p.location?.address || p.location?.geo) ||
    filteredParties.find(hasVenueName);

  const nightClubJsonLd = venueParty ? {
    '@context': 'https://schema.org',
    '@type': 'NightClub',
    'name': config?.label || slug,
    'url': `${BASE_URL}${config?.path || `/club/${slug}`}`,
    ...(config?.ogImage ? { 'image': config.ogImage } : {}),
    ...(config?.description ? { 'description': config.description } : {}),
    'address': {
      '@type': 'PostalAddress',
      'streetAddress': venueParty.location.address || venueParty.location.name,
      ...(venueParty.region && venueParty.region !== 'לא ידוע'
        ? { 'addressRegion': venueParty.region }
        : {}),
      'addressCountry': 'IL',
    },
    ...(venueParty.location.geo ? {
      'geo': {
        '@type': 'GeoCoordinates',
        'latitude': venueParty.location.geo.latitude,
        'longitude': venueParty.location.geo.longitude,
      },
    } : {}),
  } : null;

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    'name': config?.title,
    'description': config?.description,
    'numberOfItems': filteredParties.length,
    'itemListElement': filteredParties.slice(0, 20).map((p, i) => ({
      '@type': 'ListItem',
      'position': i + 1,
      'url': `${BASE_URL}/event/${p.slug}`,
      // Full Event nodes (not bare names) so the club listing is eligible for
      // event rich results the same way /event/[slug] pages are.
      'item': {
        '@type': 'Event',
        'name': p.name,
        'startDate': toIsraelISO(p.date),
        'url': `${BASE_URL}/event/${p.slug}`,
        ...(p.imageUrl ? { 'image': p.imageUrl } : {}),
        'eventStatus': `https://schema.org/${p.eventStatus ?? 'EventScheduled'}`,
        'eventAttendanceMode': `https://schema.org/${p.eventAttendanceMode ?? 'OfflineEventAttendanceMode'}`,
        'location': {
          '@type': 'Place',
          'name': p.location?.name || config?.label || slug,
          'address': {
            '@type': 'PostalAddress',
            'streetAddress': p.location?.address || p.location?.name || config?.label || slug,
            ...(p.region && p.region !== 'לא ידוע' ? { 'addressRegion': p.region } : {}),
            'addressCountry': 'IL',
          },
        },
      },
    })),
  };

  const faqJsonLd = faqItems.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  } : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': (config?.breadcrumbs || []).map((crumb, i) => ({
      '@type': 'ListItem',
      'position': i + 1,
      'name': crumb.label,
      ...(crumb.path ? { 'item': { '@type': 'Thing', '@id': `${BASE_URL}${crumb.path}`, 'name': crumb.label } } : {}),
    })),
  };

  return (
    <div className="space-y-10 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />}
      {nightClubJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(nightClubJsonLd) }} />}

      {config?.breadcrumbs && config.breadcrumbs.length > 0 && (
        <nav aria-label="פירורי לחם" className="mx-auto max-w-[1200px] px-4 pt-6 text-[13px] text-ink-3 sm:px-6" dir="rtl">
          <ol className="flex flex-wrap items-center gap-2">
            {config.breadcrumbs.map((crumb, idx) => (
              <li key={`${crumb.label}-${idx}`} className="flex items-center gap-2">
                {idx > 0 && <span aria-hidden>/</span>}
                {crumb.path ? (
                  <Link href={crumb.path} className="transition-colors hover:text-ink-2">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-ink-2">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      <PartyGrid
        parties={filteredParties}
        hotPartyIds={Array.from(new Set(hotNowCarousel?.partyIds || []))}
        showFilters={false}
        showSearch={false}
        title={config?.title || `מועדון ${config?.label || slug}`}
        description={config?.description || "כל האירועים הקרובים במועדון."}
        basePath={config?.path || `/club/${slug}`}
        currentPage={currentPage}
        paginationMode="query"
        syncNavigation
      />

      <section className="mx-4 max-w-[860px] rounded-[28px] bg-tile p-6 text-ink-2 sm:p-10 md:mx-auto">
        <h2 className="text-[24px] font-bold text-ink sm:text-[28px] mb-4">הכירו את המועדון</h2>
        <div className="space-y-4 leading-relaxed text-base text-ink-2">
          {body
            .split("\n\n")
            .filter(Boolean)
            .map((paragraph) => (
              <p key={paragraph.slice(0, 20)}>{paragraph}</p>
            ))}
        </div>
        {config?.relatedPaths && config.relatedPaths.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2.5 border-t border-hairline pt-5">
            {config.relatedPaths.map((rel) => (
              <Link
                key={rel.path}
                href={rel.path}
                className="rounded-full border border-hairline bg-tile-raised px-4 py-1.5 text-[14px] font-medium text-ink transition-colors hover:border-action/50 hover:text-link"
              >
                {rel.label}
              </Link>
            ))}
          </div>
        )}
      </section>

      {faqItems.length > 0 && (
        <section className="mx-4 max-w-[860px] rounded-[28px] bg-tile p-6 text-ink-2 sm:p-10 md:mx-auto">
          <h2 className="text-[24px] font-bold text-ink sm:text-[28px] mb-6">שאלות נפוצות</h2>
          <div className="space-y-6">
            {faqItems.map((item) => (
              <div key={item.question}>
                <h3 className="text-[17px] font-semibold text-ink mb-2">{item.question}</h3>
                <p className="text-ink-2 leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <ExploreMoreLinks context={{ kind: "city", slug: "tel-aviv" }} />
    </div>
  );
}
