"use client";

// Site-wide scrolling promo/announcement bar shown above the nav.
// During the DOOM countdown it shows "16% OFF everything — 16 days to
// Doomsday" (updating at midnight IST); otherwise the 10% offer.
import { OFFER_HEADLINE } from "@/lib/offer";
import { doomDaysLabel, doomPercentAt } from "@/lib/doom";
import { useMounted, useNow } from "@/lib/useNow";

export function AnnouncementBar() {
  const now = useNow("day");
  const mounted = useMounted();
  const doomPercent = doomPercentAt(now);
  const MESSAGES = [
    doomPercent > 0
      ? `${doomPercent}% OFF everything — ${doomDaysLabel(doomPercent)}`
      : OFFER_HEADLINE,
  ];
  // Repeat the messages enough times to fill the width, then duplicate the
  // whole strip so the marquee loops seamlessly at -50%.
  const strip = [];
  for (let r = 0; r < 6; r++) {
    for (let m = 0; m < MESSAGES.length; m++) {
      strip.push(
        <span key={`${r}-${m}`} className="mx-8 inline-flex items-center gap-2">
          <span aria-hidden suppressHydrationWarning>
            {doomPercent > 0 ? "⚡" : "✨"}
          </span>
          <span suppressHydrationWarning>{MESSAGES[m]}</span>
        </span>
      );
    }
  }

  return (
    <div
      key={mounted ? "client" : "server"}
      className={`announce-bar relative overflow-hidden text-white ${
        doomPercent > 0 ? "doom-announce" : "bg-navy"
      }`}
      suppressHydrationWarning
    >
      <span className="chrome-smoke" aria-hidden />
      <div className="flex w-max animate-marquee whitespace-nowrap py-2 text-xs font-medium tracking-wide sm:text-sm">
        <div className="flex">{strip}</div>
        <div className="flex" aria-hidden>
          {strip}
        </div>
      </div>
    </div>
  );
}
