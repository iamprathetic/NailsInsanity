"use client";

import { useEffect, useState } from "react";
import { nextIstMidnight } from "@/lib/doom";

// Current time for client components that show time-dependent text.
//  • "second" → re-renders every second (countdown clock)
//  • "day"    → re-renders at each midnight IST (daily offer text)
// It also refreshes as soon as the page mounts (so server-rendered or
// prerendered text is corrected to the visitor's clock) and when a phone
// wakes the tab up again. Text rendered from this value should carry
// suppressHydrationWarning, since the server's clock may differ slightly.
export function useNow(mode: "second" | "day"): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => setNow(Date.now());

    const schedule = () => {
      if (mode === "second") {
        // Align ticks to the start of each second.
        timer = setTimeout(() => {
          tick();
          schedule();
        }, 1000 - (Date.now() % 1000) + 5);
      } else {
        timer = setTimeout(() => {
          tick();
          schedule();
        }, Math.max(1000, nextIstMidnight() - Date.now() + 50));
      }
    };

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (timer) clearTimeout(timer);
      tick();
      schedule();
    };

    tick();
    schedule();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [mode]);

  return now;
}

// false during the server render / hydration pass, true right after. Use it
// as a `key` on time-dependent text so the browser re-renders it from its
// own clock: with suppressHydrationWarning React keeps the server's text,
// and a key change forces it to be replaced.
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
