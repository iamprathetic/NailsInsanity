"use client";

import {
  DOOM,
  DOOM_RELEASE_MS,
  doomPercentAt,
} from "@/lib/doom";
import { useMounted, useNow } from "@/lib/useNow";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

// Live clock to the release (ticks every second) plus the daily offer line,
// which changes by itself at midnight IST.
export function DoomCountdown() {
  const now = useNow("second");
  const mounted = useMounted();
  const left = Math.max(0, DOOM_RELEASE_MS - now);
  const percent = doomPercentAt(now);

  if (left === 0) {
    return (
      <div key={mounted ? "c" : "s"} className="text-center">
        <h1 className="doom-title text-4xl md:text-6xl">Doomsday is here</h1>
        <p className="mt-3 text-sm text-emerald-100/80 md:text-base">
          The {DOOM.sectionTitle} is live — shop the sets below.
        </p>
      </div>
    );
  }

  const s = Math.floor(left / 1000);
  const units = [
    { label: "Days", value: Math.floor(s / 86400) },
    { label: "Hours", value: Math.floor((s % 86400) / 3600) },
    { label: "Minutes", value: Math.floor((s % 3600) / 60) },
    { label: "Seconds", value: s % 60 },
  ];

  return (
    <div key={mounted ? "c" : "s"} className="text-center">
      <h1 className="doom-title text-3xl md:text-5xl">Countdown to Doomsday</h1>
      <div
        className="mt-6 flex items-start justify-center gap-1.5 sm:gap-3"
        role="timer"
        aria-label="Time left until Doomsday"
      >
        {units.map((u, i) => (
          <div key={u.label} className="flex items-start gap-1.5 sm:gap-3">
            {i > 0 && (
              <span className="doom-colon pt-2 text-2xl sm:text-4xl" aria-hidden>
                :
              </span>
            )}
            <div className="doom-digit">
              <span
                className="block font-mono text-3xl font-semibold tabular-nums sm:text-5xl"
                suppressHydrationWarning
              >
                {pad(u.value)}
              </span>
              <span className="mt-1 block text-[10px] uppercase tracking-[0.2em] text-emerald-100/70 sm:text-xs">
                {u.label}
              </span>
            </div>
          </div>
        ))}
      </div>
      {/* Daily offer — the % changes at midnight IST (16% on 1 Dec, 15% on
          2 Dec …), so it says "today" rather than a days-left count that
          would differ from the clock's whole days. */}
      {percent > 0 && (
        <p
          className="doom-offer mx-auto mt-6 max-w-md text-base font-semibold sm:text-lg"
          suppressHydrationWarning
        >
          {percent}% OFF everything today — only till midnight
        </p>
      )}
    </div>
  );
}
