declare global {
    interface Window {
        dataLayer: Record<string, unknown>[];
    }
}

export function pushToDataLayer(event: Record<string, unknown>): void {
    if (typeof window === 'undefined') return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(event);
}

export type BuyButtonPosition = 'main' | 'sticky';

export function trackPurchaseButtonClick(
    partyName: string | undefined,
    partyId: string | undefined,
    price: number | undefined,
    buttonPosition: BuyButtonPosition,
): void {
    pushToDataLayer({
        event: 'purchase_button_click',
        party_name: partyName,
        party_id: partyId,
        price: price,
        button_position: buttonPosition,
        // First path segment: "event", "archive"...
        page_type: window.location.pathname.split('/')[1] || 'home',
    });
}
