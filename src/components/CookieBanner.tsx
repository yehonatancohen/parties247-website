"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link'
import { ADMIN_USER_KEY, COOKIE_CONSENT_KEY, grantAnalyticsConsent, hasAnalyticsConsent, initializeAnalytics, isAdminUser } from '../lib/analytics';

// The strip is in the server HTML so it takes its own space from the first paint. For
// visitors who already accepted, this hides it before paint, so nothing jumps.
const HIDE_IF_ACCEPTED = `try{if(localStorage.getItem('${COOKIE_CONSENT_KEY}')==='true'||localStorage.getItem('${ADMIN_USER_KEY}')==='true')document.documentElement.classList.add('cookies-ok')}catch(e){}`;

const CookieBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (isAdminUser() || hasAnalyticsConsent()) {
      setIsVisible(false);
    }
  }, []);

  const handleAccept = () => {
    setIsVisible(false);
    grantAnalyticsConsent();
    initializeAnalytics();
  };

  if (!isVisible) {
    return null;
  }

  // A slim strip under the header, never at the bottom: there it covered the event
  // page's sticky buy bar on every first visit (2027-01 CRO audit, 17 of 17 pages).
  return (
    <>
    <script dangerouslySetInnerHTML={{ __html: HIDE_IF_ACCEPTED }} />
    <div
      role="region"
      aria-label="הודעת עוגיות"
      className="cookie-strip font-apple sticky top-12 z-30 border-b border-hairline bg-tile/95 text-ink backdrop-blur-xl"
      dir="rtl"
    >
      <div className="mx-auto flex max-w-[1024px] items-center gap-3 px-4 py-2 sm:px-6">
        <p className="flex-1 text-[13px] leading-snug text-ink-2">
          אנחנו משתמשים בעוגיות כדי לשפר את האתר ולנתח את תנועת הגולשים.{' '}
          <Link href="/privacy" className="whitespace-nowrap text-link hover:underline underline-offset-2">
            למדיניות הפרטיות
          </Link>
        </p>
        <button
          type="button"
          onClick={handleAccept}
          className="min-h-[44px] shrink-0 rounded-full bg-action px-5 text-[14px] font-medium text-on-action transition-colors hover:bg-action-hover"
        >
          אישור
        </button>
      </div>
    </div>
    </>
  );
};

export default CookieBanner;
