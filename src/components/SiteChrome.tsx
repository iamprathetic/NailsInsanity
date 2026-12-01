"use client";

import { usePathname } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { OfferReward } from "@/components/OfferReward";
import { useEffect, useRef } from "react";
import { doomThemeActive } from "@/lib/doom";
import { useNow } from "@/lib/useNow";

// The admin panel has its own layout, so we hide the storefront nav/footer
// there. Everything else gets the standard site chrome.
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  // DOOM theme (lib/doom.ts): green-smoke header, announcement bar and
  // footer. Re-checked at midnight IST, so it switches back by itself.
  const now = useNow("day");
  const doom = doomThemeActive(now);
  const ref = useRef<HTMLDivElement>(null);
  // Pages prerendered at build time may carry a stale class from the build
  // date; React doesn't patch attributes after hydration, so set it here.
  useEffect(() => {
    ref.current?.classList.toggle("doom-chrome", doom);
  }, [doom]);

  if (isAdmin) return <>{children}</>;

  return (
    // display: contents — no box of its own, so the sticky header and the
    // page layout behave exactly as before.
    <div
      ref={ref}
      className={doom ? "contents doom-chrome" : "contents"}
      suppressHydrationWarning
    >
      <Nav />
      <AnnouncementBar />
      <main className="flex-1">{children}</main>
      <Footer />
      <OfferReward />
    </div>
  );
}
