import { DOOM } from "@/lib/doom";
import { cloudinaryUrl } from "@/lib/cloudinaryUrl";
import { DoomCountdown } from "@/components/doom/DoomCountdown";
import { DoomSmoke } from "@/components/doom/DoomSmoke";
import { DoomRune } from "@/components/doom/DoomRune";

// Full-width DOOM hero at the very top of the homepage (theme on only).
export function DoomHero({ showButton }: { showButton: boolean }) {
  // The source photo is ~3.4 MB — let Cloudinary resize + compress it
  // (f_auto,q_auto) and give the browser a few widths to choose from.
  const widths = [640, 960, 1400, 2000];
  const srcSet = widths
    .map((w) => `${cloudinaryUrl(DOOM.heroImage, w)} ${w}w`)
    .join(", ");

  return (
    <section className="doom-zone doom-hero relative isolate overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={cloudinaryUrl(DOOM.heroImage, 1400)}
        srcSet={srcSet}
        sizes="100vw"
        alt=""
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="doom-hero-shade absolute inset-0 -z-10" aria-hidden />
      <DoomSmoke />

      <div className="relative mx-auto flex min-h-[78vh] max-w-4xl flex-col items-center justify-center px-5 py-16 text-center md:min-h-[82vh]">
        <p className="eyebrow flex items-center gap-2 text-emerald-200/90">
          <DoomRune />
          {DOOM.sectionTitle}
          <DoomRune />
        </p>
        <div className="mt-5 w-full">
          <DoomCountdown />
        </div>
        <p className="mt-4 text-[11px] text-white/60">{DOOM.disclaimer}</p>
        {showButton && (
          <a href="#doom-collection" className="doom-metal mt-7 px-8 py-3.5 text-base">
            Shop The DOOM Collection
          </a>
        )}
      </div>
    </section>
  );
}
