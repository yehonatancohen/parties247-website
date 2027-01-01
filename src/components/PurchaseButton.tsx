// src/app/events/[slug]/PurchaseButton.tsx
"use client";

import { useEffect, useState } from "react";
import { trackPartyRedirect, trackBuyClickWithCoupon, trackWhatsappClick } from "@/lib/analytics";
import { trackPurchaseButtonClick } from "@/lib/gtm";
import { PURCHASE_BUTTON_ID } from "@/lib/partyDescription";
import { SOCIAL_LINKS } from "@/data/constants";
import { WhatsAppIcon } from "./Icons";

export default function PurchaseButton({
  partyId,
  slug,
  href,
  partyName,
  price,
  soldOut = false,
  couponCode,
  showPriceInLabel = true,
}: {
  partyId: string;
  slug: string;
  href: string;
  partyName?: string;
  price?: number;
  soldOut?: boolean;
  /** Discount code for this party — copied to the clipboard on click. */
  couponCode?: string;
  /** Off when the price is already stated right above the button. */
  showPriceInLabel?: boolean;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [couponCopied, setCouponCopied] = useState(false);

  // `window.location.href = href` navigates the same tab to GoOut, so hitting the
  // browser's back button afterwards restores this page from bfcache — with
  // `isLoading` still frozen `true` from right before the navigation. Without this,
  // the "מעביר אותך ל-Go-Out" overlay is stuck on screen forever after going back.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setIsLoading(false);
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  if (soldOut) {
    return (
      <div id={PURCHASE_BUTTON_ID} className="flex w-full cursor-not-allowed select-none items-center justify-center gap-2.5 rounded-full bg-tile-raised px-6 py-4 text-center text-[19px] font-semibold text-ink-3">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
        <span>הכרטיסים אזלו</span>
      </div>
    );
  }

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackPurchaseButtonClick(partyName, partyId, price, 'main');

    if (couponCode) {
      trackBuyClickWithCoupon(partyId);
      try {
        navigator.clipboard?.writeText(couponCode).then(() => setCouponCopied(true));
      } catch {
        // Clipboard access denied/unavailable — the visible badge with a manual
        // copy button (DiscountCodeReveal) is still there as a fallback.
      }
    }

    if (href.includes('go-out.co') || href.includes('go-out.co.il')) {
      e.preventDefault();
      setIsLoading(true);
      setTimeout(() => {
        // Fire right before the actual navigation, not at click time, so a
        // "purchase" is only recorded if the user actually stuck around
        // long enough to be redirected (e.g. didn't back out or background
        // the tab during the loading screen).
        trackPartyRedirect(partyId, slug);
        window.location.href = href;
      }, 400);
    } else {
      trackPartyRedirect(partyId, slug);
    }
  };

  return (
    <>
      <a
        id={PURCHASE_BUTTON_ID}
        href={href}
        target={href.includes('go-out') ? "_self" : "_blank"}
        rel="noopener noreferrer"
        onClick={handleClick}
        className="relative flex w-full items-center justify-center rounded-full bg-action px-6 py-4 text-center text-[18px] font-semibold text-on-action transition-colors duration-200 hover:bg-action-hover active:scale-[0.99] sm:text-[19px]"
      >
        <span className="flex items-center gap-2.5">
          <span>
            {price && showPriceInLabel ? `לרכישת כרטיסים החל מ-${price} ₪` : 'מעבר לרכישת כרטיסים'}
          </span>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
        </span>
      </a>
      {couponCode && (
        <p className="mt-2 text-right text-[13px] font-medium text-link">
          הנחה עם קוד בקופה, הקוד מועתק אוטומטית בלחיצה
        </p>
      )}

      {/* Modern Loading Overlay for go-out */}
      {isLoading && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stage/80 backdrop-blur-md transition-opacity duration-300" dir="rtl">
          <div className="mx-4 flex max-w-sm flex-col items-center gap-6 rounded-[28px] border border-hairline bg-tile p-8 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
            <div className="relative">
              {/* Spinner */}
              <div className="w-16 h-16 rounded-full border-[3px] border-hairline border-t-action animate-spin"></div>
              {/* Secure Lock Icon inside spinner */}
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="w-5 h-5 text-action" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
            </div>

            <div className="flex flex-col gap-2 text-center">
              <h3 className="text-[21px] font-semibold text-ink">
                מעביר אותך ל-Go-Out
              </h3>
              <p className="text-ink-2">
                לרכישת כרטיסים מאובטחת...
              </p>
              {couponCode && couponCopied && (
                <p className="text-[14px] font-semibold text-link">
                  הקוד {couponCode} הועתק, הדבק אותו בקופה
                </p>
              )}
            </div>

            <a
              href={SOCIAL_LINKS.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackWhatsappClick('a')}
              className="flex items-center gap-2 text-[14px] text-ink-3 transition-colors hover:text-ink"
            >
              <WhatsAppIcon className="w-4 h-4" />
              רוצה לשמוע ראשון על ההפקות הבאות?
            </a>
          </div>
        </div>
      )}
    </>
  );
}
