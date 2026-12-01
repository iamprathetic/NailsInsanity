import type { ReactNode } from "react";
import { DoomSmoke } from "@/components/doom/DoomSmoke";

// Wraps a whole page (or panel) in the green-smoky DOOM theme when `on`.
// The wrapper element is always rendered — only its classes change — so
// toggling the theme never remounts the page (no lost form input).
export function DoomSkin({
  on,
  className = "",
  children,
}: {
  on: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`${className} ${
        on ? "doom-zone doom-skin doom-section doom-page relative isolate" : ""
      }`}
    >
      {on && <DoomSmoke />}
      {children}
    </div>
  );
}
