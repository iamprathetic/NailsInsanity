import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

// Friendly 404 — e.g. an old product link after a design sells out and is
// removed — that sends shoppers back into the store instead of a dead end.
export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <p className="eyebrow text-royal">404</p>
      <h1 className="mt-3 text-4xl text-navy md:text-5xl">
        This page has gone missing
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm text-ink/60">
        The design you&rsquo;re looking for may have sold out or moved. Browse
        the full collection — there&rsquo;s plenty more to fall in love with.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <ButtonLink href="/shop" size="lg">
          Shop all nails
        </ButtonLink>
        <ButtonLink href="/" size="lg" variant="outline">
          Back to home
        </ButtonLink>
      </div>
    </div>
  );
}
