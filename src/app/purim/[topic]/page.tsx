import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import HolidayPage from '@/components/HolidayPage';
import { BASE_URL } from '@/data/constants';
import { getHolidayWindow } from '@/lib/holidays';
import { PURIM, getPurimParties, purimNightNames } from '@/lib/purim';
import { MIN_INDEXED_PARTIES, PURIM_TOPICS, topicLinks, topicParties, topicSummary } from '@/lib/purimTopics';

export const revalidate = 60;
export const dynamicParams = false;

type Props = { params: Promise<{ topic: string }> };

export const generateStaticParams = () => PURIM_TOPICS.map(({ slug }) => ({ topic: slug }));

const findTopic = async (params: Props['params']) => {
  const { topic: slug } = await params;
  return PURIM_TOPICS.find((t) => t.slug === slug) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = await findTopic(params);
  const { year } = getHolidayWindow(PURIM);
  const path = `/purim/${topic.slug}`;
  const count = topicParties(topic, await getPurimParties()).length;
  const title = topic.title(year);
  const description = topic.description(year);
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(count < MIN_INDEXED_PARTIES && { robots: { index: false, follow: true } }),
    openGraph: {
      title,
      description,
      url: `${BASE_URL}${path}`,
      type: 'website',
      images: [{ url: `${BASE_URL}/purim-hero.png`, width: 1200, height: 630, alt: title }],
    },
  };
}

export default async function PurimTopicPage({ params }: Props) {
  const topic = await findTopic(params);
  const window = getHolidayWindow(PURIM);
  const { year } = window;
  const all = await getPurimParties();
  const parties = topicParties(topic, all);
  const siblings = PURIM_TOPICS.filter((t) => t !== topic && topicParties(t, all).length > 0);

  return (
    <HolidayPage
      def={PURIM}
      window={window}
      parties={parties}
      path={`/purim/${topic.slug}`}
      parent={{ href: '/purim', label: `מסיבות פורים ${year}` }}
      topicLabel={topic.label}
      heroImage="/purim-hero.png"
      heroTitle={`${topic.heading ?? `מסיבות ${topic.label}`} ${year}`}
      heroSubtitle={topic.heroSubtitle}
      introHeading={topic.introHeading}
      introParagraphs={[
        ...topic.intro(window),
        <React.Fragment key="more">
          מחפשים משהו אחר? הנה <Link href="/purim" className="text-link underline-offset-4 hover:underline">כל מסיבות פורים {year}</Link>
          {siblings.map((t) => (
            <React.Fragment key={t.slug}>
              {', '}
              <Link href={`/purim/${t.slug}`} className="text-link underline-offset-4 hover:underline">{t.linkLabel}</Link>
            </React.Fragment>
          ))}
          .
        </React.Fragment>,
      ]}
      showDates
      nightNames={purimNightNames(window)}
      topicLinks={topicLinks(all, topic)}
      comparison={{
        heading: `השוואת מחירים: מסיבות ${topic.label} ${year}`,
        footerLinks: [{ href: '/purim', label: `לכל מסיבות פורים ${year}` }],
      }}
      summary={topicSummary(topic, parties, year)}
      faqs={topic.faqs(window, parties)}
    />
  );
}
