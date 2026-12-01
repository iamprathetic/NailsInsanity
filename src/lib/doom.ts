// ── DOOM theme settings ──────────────────────────────────────────────────
// A time-limited, ORIGINAL "Doom-inspired" theme (no Marvel artwork) counting
// down to Avengers: Doomsday's release in India. Everything about it lives
// here. Pure and client-safe (no database / server imports).
//
// Timeline (all India time, IST):
//   • before the release day  → countdown hero, DOOM section first, smoky
//                               styling, and the countdown discount
//                               (whole days left = % off, e.g. 1 Dec = 16%)
//   • release day (17 Dec)    → "Doomsday is here" hero, DOOM section still
//                               first, NO countdown discount
//   • from 18 Dec 00:00 IST   → everything switches back automatically
//
// Set `enabled: false` to switch the whole theme (and its discount) off
// immediately.

export const DOOM = {
  // Master on/off switch.
  enabled: true,
  // When the theme (and the countdown discount) starts.
  startsAt: "2026-12-01T00:00:00+05:30",
  // Release date/time in India. The countdown ticks down to this moment.
  releaseAt: "2026-12-17T00:00:00+05:30",
  // Hero background photo (Cloudinary; resized/optimised on delivery).
  heroImage:
    "https://res.cloudinary.com/mgu8lzct/image/upload/IMG_0715_ep8a7m.png",
  // Section title on the homepage.
  sectionTitle: "DOOM Collection",
  // The admin collection to feature. Matched by slug OR by name (case-
  // insensitive), so renaming one of them in Admin doesn't break it.
  collectionSlug: "doom-collection",
  collectionName: "DOOM Collection",
  // Shown under the countdown.
  disclaimer: "Not affiliated with or endorsed by Marvel or Disney.",
  // Temporary shipping wording while the theme is on (to 17 Dec inclusive):
  // cart / checkout / order page show a simple "Standard — Free" row instead
  // of the dispatch + delivery times, and product pages hide the dispatch
  // bullet. From 18 Dec (or with enabled: false) the normal wording returns.
  // Policy pages, emails and Telegram alerts always keep the normal wording.
  simpleShipping: { enabled: true, label: "Standard", price: "Free" },
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

const START_MS = Date.parse(DOOM.startsAt);
const RELEASE_MS = Date.parse(DOOM.releaseAt);

export const DOOM_RELEASE_MS = RELEASE_MS;

// Days since the epoch, counted on the Indian calendar.
function istDay(ms: number): number {
  return Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
}

// Start of the next IST calendar day, as a timestamp.
export function nextIstMidnight(now: number = Date.now()): number {
  return (istDay(now) + 1) * DAY_MS - IST_OFFSET_MS;
}

export type DoomPhase = "off" | "countdown" | "release-day";

// Which part of the theme is active at a given moment.
export function doomPhase(now: number = Date.now()): DoomPhase {
  if (!DOOM.enabled) return "off";
  if (now < START_MS) return "off";
  if (now < RELEASE_MS) return "countdown";
  // Release day = the IST calendar day of the release.
  if (istDay(now) === istDay(RELEASE_MS)) return "release-day";
  return "off";
}

export function doomThemeActive(now: number = Date.now()): boolean {
  return doomPhase(now) !== "off";
}

// Whole IST calendar days left until the release (0 on/after release day).
export function doomDaysLeft(now: number = Date.now()): number {
  return Math.max(0, istDay(RELEASE_MS) - istDay(now));
}

// Countdown discount % for a moment in time (0 when not in the countdown).
// 1 Dec = 16%, 2 Dec = 15% … 16 Dec = 1%, nothing from 17 Dec.
export function doomPercentAt(now: number = Date.now()): number {
  if (doomPhase(now) !== "countdown") return 0;
  return doomDaysLeft(now);
}

// "16 days to Doomsday" / "1 day to Doomsday"
export function doomDaysLabel(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"} to Doomsday`;
}

// Whether to show the simple "Standard — Free" shipping row (see above).
export function simpleShippingActive(now: number = Date.now()): boolean {
  return DOOM.simpleShipping.enabled && doomThemeActive(now);
}

export function isDoomCollection(c: { name: string; slug: string }): boolean {
  return (
    c.slug === DOOM.collectionSlug ||
    c.name.trim().toLowerCase() === DOOM.collectionName.toLowerCase()
  );
}
