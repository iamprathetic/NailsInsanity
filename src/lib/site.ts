// Central brand / site configuration. Edit these once and they update
// everywhere (nav, footer, metadata, contact page, etc.).

// Public address of the live site (no trailing slash). Used for canonical
// links, the sitemap, social previews and links inside emails. Override with
// NEXT_PUBLIC_SITE_URL (e.g. for a staging deployment).
const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://nailsinsanity.com"
).replace(/\/+$/, "");

export const site = {
  name: "Nails Insanity",
  tagline: "Hand Painted Press On Nails",
  url: siteUrl,
  // Default description for Google and link previews (~150 characters).
  description:
    "Hand-painted, reusable press-on nails made for modern women. 24 nails in every set, multiple shapes, free pan-India shipping. Shop Nails Insanity.",
  keywords: [
    "press on nails",
    "press-on nails India",
    "hand painted nails",
    "reusable nails",
    "fake nails",
    "nail art",
    "French tip press on nails",
    "cat eye nails",
    "glitter nails",
    "Nails Insanity",
  ],
  // Shown in the footer and Contact page. Update with the owner's real details.
  contact: {
    email: "Nailsinsanity@gmail.com",
    phone: "9013202408",
    phoneDisplay: "+91 9013202408",
    phoneE164: "+919013202408", // for tel: links
    instagram: "https://instagram.com/nailsinsanity",
    whatsapp: "919013202408", // with country code, for wa.me links
    address: "BE-15-B Hari Nagar, New Delhi 110064",
  },
  // Free shipping across India on every order.
  shipping: {
    freeIndia: true,
  },
  currency: {
    code: "INR",
    symbol: "₹", // ₹
    locale: "en-IN",
  },
} as const;

export const nav = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Contact", href: "/contact" },
] as const;

export const footerPolicies = [
  { label: "About Us", href: "/about" },
  { label: "Privacy Policy", href: "/store-policy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Shipping & Return", href: "/shipping-return" },
  { label: "Contact Us", href: "/contact" },
] as const;

// Shipping: free across India on every order. Timings are shown on the
// product page, cart, checkout, order confirmation and policy pages — edit
// them here once.
export const shippingTimes = {
  dispatch: "7–14 days", // order placed → dispatched
  delivery: "3–7 days", // dispatched → delivered
} as const;

// One-line summary, e.g. "Dispatched within 7–14 days · delivered 3–7 days
// after dispatch".
export const shippingEta = `Dispatched within ${shippingTimes.dispatch} · delivered ${shippingTimes.delivery} after dispatch`;

// Shipping methods offered at checkout. `fee` is in whole rupees. Only free
// pan-India shipping is offered; to bring back a paid option, add it here
// (and allow its id in the create-order API).
export const shippingMethods = [
  {
    id: "free",
    label: "Free pan-India shipping",
    eta: shippingEta,
    fee: 0,
  },
] as const;

export type ShippingMethodId = (typeof shippingMethods)[number]["id"];

// Server-safe lookup of a shipping fee (defaults to free / 0).
export function shippingFeeFor(id: string): number {
  return shippingMethods.find((m) => m.id === id)?.fee ?? 0;
}

// Human label for an order's shipping method. Older orders may still be
// "express" from when that option existed.
export function shippingLabelFor(method: string): string {
  if (method === "express") return "Express shipping (legacy order)";
  return `Free pan-India shipping · ${shippingEta}`;
}
