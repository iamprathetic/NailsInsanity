// Drifting green smoke — pure CSS (soft radial gradients moved with
// transforms only, so it stays smooth on phones). Animation is switched off
// for visitors who prefer reduced motion (see globals.css).
export function DoomSmoke() {
  return (
    <div className="doom-smoke" aria-hidden>
      <span className="doom-smoke-a" />
      <span className="doom-smoke-b" />
      <span className="doom-smoke-c" />
    </div>
  );
}
