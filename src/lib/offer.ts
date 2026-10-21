// "10% off on orders above ₹3000" — the site-wide automatic offer.
// Change the numbers here and they update everywhere (announcement bar, cart,
// checkout, the unlock popup, and the server-side order total).

// Minimum cart subtotal (whole rupees) that unlocks the offer.
export const OFFER_MIN_SUBTOTAL = 3000;

// Percentage taken off the subtotal once unlocked.
export const OFFER_PERCENT = 10;

// Customer-facing headline (used in the scrolling announcement bar).
export const OFFER_HEADLINE = `${OFFER_PERCENT}% off on orders above ₹${OFFER_MIN_SUBTOTAL.toLocaleString(
  "en-IN"
)}`;

export function offerUnlocked(subtotal: number): boolean {
  return subtotal >= OFFER_MIN_SUBTOTAL;
}

// Offer discount in whole rupees for a given product subtotal (0 if the
// subtotal is below the threshold). Used by both the cart UI and — as the
// source of truth — the create-order API.
export function offerDiscountFor(subtotal: number): number {
  if (!offerUnlocked(subtotal)) return 0;
  return Math.round((subtotal * OFFER_PERCENT) / 100);
}

// How many more rupees the customer needs to add to unlock the offer.
export function amountToUnlock(subtotal: number): number {
  return Math.max(0, OFFER_MIN_SUBTOTAL - subtotal);
}

// Orders store ONE combined `discount` (offer + coupon) — the database has no
// separate column for the offer. Because the offer is worked out purely from
// the product subtotal, the split can be recalculated for display. Orders
// from the old "free mystery set" promotion never had the offer, so their
// whole discount is the coupon.
export function splitOrderDiscount(order: {
  items: string;
  discount: number;
}): { offer: number; coupon: number } {
  let items: { productId?: string; price?: number; qty?: number }[] = [];
  try {
    const parsed = JSON.parse(order.items);
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    /* bad data: treat as no items */
  }
  const legacy = items.some((i) => i.productId === "MYSTERY");
  const subtotal = items.reduce(
    (sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 0),
    0
  );
  const offer = legacy ? 0 : Math.min(order.discount, offerDiscountFor(subtotal));
  return { offer, coupon: Math.max(0, order.discount - offer) };
}
