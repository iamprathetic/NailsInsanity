// Small original glowing sigil (geometric — not any existing logo/mark).
export function DoomRune({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width="22"
      height="22"
      aria-hidden
      className={`doom-rune ${className}`}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 2 L28 16 L16 30 L4 16 Z" />
        <path d="M16 8 L16 24" />
        <path d="M10 13 L16 18 L22 13" />
        <circle cx="16" cy="16" r="2.2" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}
