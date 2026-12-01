import { doomPercentAt } from "@/lib/doom";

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

export type AutoOffer = {
  kind: "doom" | "threshold" | null;
  percent: number;
  amount: number; // whole rupees, 0 when no offer applies
  label: string; // e.g. "Doomsday offer (16% off)"
};

// The automatic (non-coupon) discount for a cart: WHICHEVER IS BIGGER of the
// DOOM countdown % (see lib/doom.ts) and the 10%-above-₹3000 offer — never
// both. `now` decides the countdown %; the create-order API passes the
// server's clock, so the browser can't change it.
export function autoOfferFor(subtotal: number, now: number = Date.now()): AutoOffer {
  const doomPercent = doomPercentAt(now);
  const doomAmount =
    subtotal > 0 ? Math.round((subtotal * doomPercent) / 100) : 0;
  const thresholdAmount = offerDiscountFor(subtotal);
  if (doomAmount > 0 && doomAmount >= thresholdAmount) {
    return {
      kind: "doom",
      percent: doomPercent,
      amount: doomAmount,
      label: `Doomsday offer (${doomPercent}% off)`,
    };
  }
  if (thresholdAmount > 0) {
    return {
      kind: "threshold",
      percent: OFFER_PERCENT,
      amount: thresholdAmount,
      label: `Offer (${OFFER_PERCENT}% off)`,
    };
  }
  return { kind: null, percent: 0, amount: 0, label: "" };
}

// Orders store ONE combined `discount` (automatic offer + coupon) — the
// database has no separate column for the offer. The offer is worked out
// purely from the product subtotal and the order date (createdAt decides
// whether the DOOM countdown % applied), so the split can be recalculated
// for display. Orders from the old "free mystery set" promotion never had
// the offer, so their whole discount is the coupon.
export function splitOrderDiscount(order: {
  items: string;
  discount: number;
  createdAt?: Date | string | null;
}): { offer: number; coupon: number; offerLabel: string } {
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
  const created = order.createdAt ? new Date(order.createdAt).getTime() : NaN;
  const auto = autoOfferFor(subtotal, Number.isFinite(created) ? created : 0);
  const offer = legacy ? 0 : Math.min(order.discount, auto.amount);
  return {
    offer,
    coupon: Math.max(0, order.discount - offer),
    offerLabel: auto.label || "Offer discount",
  };
}
