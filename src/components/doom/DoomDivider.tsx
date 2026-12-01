import { DoomRune } from "@/components/doom/DoomRune";

// Thin forged-metal line with rivets and a small glowing rune in the middle.
export function DoomDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`doom-divider ${className}`} role="presentation">
      <span className="doom-divider-line" />
      <span className="doom-rivet" />
      <DoomRune />
      <span className="doom-rivet" />
      <span className="doom-divider-line doom-divider-line--r" />
    </div>
  );
}
