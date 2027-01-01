/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next streams page metadata into <body> for clients it doesn't know as bots,
  // so link-preview fetchers and SEO/AI crawlers outside its list saw a page with
  // no description / canonical / og:image in <head>. Every page here is a landing
  // page: always render metadata in <head>.
  htmlLimitedBots: /.*/,

  // 1. Configure Images
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.cloudfront.net', // The wildcard * allows any subdomain
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com', // You were using Unsplash in your examples too
      },
      {
        protocol: 'https',
        hostname: '*.vercel-storage.com', // Common if you use Vercel Blob
      },
      // Add other domains here if needed (e.g., pngimg.com from your HTML dump)
      {
        protocol: 'https',
        hostname: 'pngimg.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ibb.co',
      },
      {
        protocol: 'https',
        hostname: 'static.vecteezy.com',
      },
      {
        protocol: 'https',
        hostname: 'images.go-out.co',
      }
    ],
    qualities: [25, 40, 50, 75],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
  },

  // 2. Redirect legacy duplicate club pages to the canonical /club/[slug] pages
  async redirects() {
    return [
      {
        source: encodeURI('/זאנרים/היפ-הופ'),
        destination: '/genre/hip-hop-music',
        permanent: true,
      },
      // Old yearly Sylvester URL; /sylvester is the one page that rolls every year.
      {
        source: encodeURI('/מתי/חגים/סילבסטר-2026'),
        destination: '/sylvester',
        permanent: true,
      },
      // Old taxonomy URL that rendered a generic noindex page.
      {
        source: encodeURI('/מתי/חגים/פורים'),
        destination: '/purim',
        permanent: true,
      },
      // Merged 2026-12-14: both pages ranked ~7-12 for the same Sylvester queries.
      // Halloween reached the top 3 with a single page, so Sylvester gets one too.
      {
        source: '/parties/sylvester-parties-tel-aviv',
        destination: '/sylvester',
        permanent: true,
      },
      // Old home-page chip pointed here; the genre page is /genre/trance-music.
      {
        source: '/genre/trance',
        destination: '/genre/trance-music',
        permanent: true,
      },
      {
        source: '/jimmy-who',
        destination: '/club/jimmy-who',
        permanent: true,
      },
      {
        source: '/moon-child',
        destination: '/club/moon-child',
        permanent: true,
      },
      // The Jerusalem page had no parties; every Haoman 17 listing is the Tel Aviv club.
      {
        source: '/club/haoman-17',
        destination: '/club/haoman-17-tel-aviv',
        permanent: true,
      },
      // The admin dashboard moved to its own app/subdomain so it stops
      // polluting this site's analytics (GTM/GA/Clarity).
      {
        source: '/admin',
        destination: 'https://admin.parties247.co.il/',
        permanent: true,
      },
      {
        source: '/admin/analytics',
        destination: 'https://admin.parties247.co.il/analytics',
        permanent: true,
      },
      {
        source: '/admin/audit-log',
        destination: 'https://admin.parties247.co.il/audit-log',
        permanent: true,
      },
      {
        source: '/admin/:path*',
        destination: 'https://admin.parties247.co.il/',
        permanent: true,
      },
    ];
  },

  // 3. Configure Hebrew URL Rewrites
  async rewrites() {
    return [
      {
        source: '/כתבות',
        destination: '/articles',
      },
      {
        source: '/כתבות/:slug',
        destination: '/articles/:slug',
      },
    ];
  },
};

export default nextConfig;
