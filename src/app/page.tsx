import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata, siteJsonLd } from "@/lib/seo";
import { ProductCard } from "@/components/ProductCard";
import { getHomeSections } from "@/lib/collections";
import { doomThemeActive, isDoomCollection, DOOM } from "@/lib/doom";
import { DoomHero } from "@/components/doom/DoomHero";
import { DoomDivider } from "@/components/doom/DoomDivider";
import { DoomSmoke } from "@/components/doom/DoomSmoke";
import type { ReactNode } from "react";
import {
  getBestSellers,
  getFeaturedProducts,
  type ProductView,
} from "@/lib/products";

export const metadata: Metadata = pageMetadata({ path: "/" });

// Render on demand so newly-added products / collections always show up.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ collections, uncategorized }, bestSellers, featured] =
    await Promise.all([
      getHomeSections(),
      getBestSellers(),
      getFeaturedProducts(),
    ]);
  // DOOM theme (lib/doom.ts): decided on every request from the clock, so it
  // switches itself off after release day with no redeploy.
  const doomOn = doomThemeActive();
  const doomCollection = doomOn ? collections.find(isDoomCollection) : undefined;
  // While the theme is on, the DOOM collection gets its own section at the
  // top instead of a normal row (no duplicate).
  const otherCollections = doomCollection
    ? collections.filter((c) => c !== doomCollection)
    : collections;

  const sections: { key: string; node: ReactNode }[] = [];
  if (featured.length > 0)
    sections.push({
      key: "featured",
      node: (
        <ProductSection
          eyebrow="Handpicked"
          title="Featured"
          products={featured}
          href="/featured"
        />
      ),
    });
  if (bestSellers.length > 0)
    sections.push({
      key: "best",
      node: (
        <ProductSection
          eyebrow="Collection"
          title="Best Sellers"
          products={bestSellers}
          href="/best-sellers"
        />
      ),
    });
  for (const c of otherCollections)
    sections.push({
      key: c.id,
      node: (
        <ProductSection
          eyebrow="Collection"
          title={c.name}
          products={c.products}
          href={`/collection/${c.slug}`}
        />
      ),
    });
  if (uncategorized.length > 0)
    sections.push({
      key: "more",
      node: (
        <ProductSection
          eyebrow="The Collection"
          title={collections.length ? "More designs" : "Latest designs"}
          products={uncategorized}
          href="/shop"
        />
      ),
    });

  const isEmpty =
    collections.length === 0 &&
    uncategorized.length === 0 &&
    bestSellers.length === 0 &&
    featured.length === 0;

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      {/* ── Hero ─────────────────────────────────────────────── */}
      {doomOn ? (
        <DoomHero showButton={Boolean(doomCollection)} />
      ) : (
      <section className="relative overflow-hidden bg-gradient-to-b from-mist to-white">
        <div className="mx-auto max-w-6xl px-5 pt-16 pb-8 text-center md:pt-20 md:pb-10">
          <p className="eyebrow animate-fade-up text-royal">
            Hand Painted Press On Nails
          </p>
          <h1 className="animate-fade-up mx-auto mt-4 max-w-3xl text-5xl leading-[1.05] text-navy md:text-7xl">
            Made for
            <br />
            <span className="italic text-royal">modern women.</span>
          </h1>
          <p className="animate-fade-up mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink/70 md:text-lg">
            Hand-painted reusable press-on nails for women who value quality,
            convenience, and flexibility.
          </p>
        </div>
      </section>
      )}

      {/* ── DOOM Collection (theme on only) ──────────────────── */}
      {doomCollection && (
        <section
          id="doom-collection"
          className="doom-zone doom-section relative isolate scroll-mt-16 overflow-hidden"
        >
          <DoomSmoke />
          <div className="relative pt-12">
            <ProductSection
              eyebrow="Limited edition"
              title={DOOM.sectionTitle}
              products={doomCollection.products}
              href={`/collection/${doomCollection.slug}`}
              doom
            />
          </div>
        </section>
      )}

      {/* ── Collection sections ──────────────────────────────── */}
      {isEmpty ? (
        <section className="mx-auto max-w-6xl px-5 pt-8 pb-20">
          <div className="rounded-3xl border border-dashed border-line bg-mist/50 px-6 py-20 text-center">
            <h3 className="font-display text-2xl text-navy">
              New designs dropping soon
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink/60">
              Our latest hand-painted sets are on their way. Check back shortly —
              or follow along on Instagram for first looks.
            </p>
          </div>
        </section>
      ) : (
        <div className={doomOn ? "pt-8" : undefined}>
          {sections.map((sec) => (
            <div key={sec.key}>
              {doomOn && <DoomDivider className="mx-auto mb-10 max-w-6xl px-5" />}
              {sec.node}
            </div>
          ))}
        </div>
      )}

      {/* ── Brand strip ──────────────────────────────────────── */}
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-4xl px-5 py-20 text-center">
          <p className="eyebrow text-white/60">Nails Insanity</p>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl leading-snug text-white md:text-4xl">
            At Nails Insanity, we believe beauty should be flexible. That&rsquo;s
            why every hand-painted set is designed to be worn when you want, and
            reused whenever you want.
          </h2>
        </div>
      </section>
    </>
  );
}

function ProductSection({
  eyebrow,
  title,
  products,
  href,
  doom = false,
}: {
  eyebrow: string;
  title: string;
  products: ProductView[];
  href: string;
  // DOOM styling: metallic "View all" button/card (inside a .doom-zone).
  doom?: boolean;
}) {
  // Card width per breakpoint — items scroll horizontally with snap.
  const cardWidth = "w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]";
  // Show the first 6 (owner-ordered) on the homepage; the rest live behind
  // the "View all" collection page.
  const preview = products.slice(0, 6);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-3 pb-14">
      <div
        className={
          doom
            ? "flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between"
            : "flex items-end justify-between gap-4"
        }
      >
        <div className="min-w-0">
          <p className="eyebrow text-royal">{eyebrow}</p>
          <h2
            className={
              doom
                ? "mt-2 whitespace-nowrap text-[2rem] leading-tight text-navy sm:text-4xl"
                : "mt-2 text-4xl text-navy"
            }
          >
            {title}
          </h2>
        </div>
        <Link
          href={href}
          className={
            doom
              ? "doom-metal shrink-0 px-5 py-2 text-sm"
              : "hidden shrink-0 text-sm font-medium text-navy hover:text-royal sm:inline-flex"
          }
        >
          View all →
        </Link>
      </div>

      {/* Horizontal scroller (scrollbar hidden) */}
      <div className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-1">
        {preview.map((p) => (
          <div key={p.id} className={cardWidth}>
            <ProductCard product={p} />
          </div>
        ))}

        {/* View all card at the end of the strip */}
        <Link
          href={href}
          className={`group ${cardWidth}`}
          aria-label={`View all ${title}`}
        >
          <div
            className={
              doom
                ? "doom-metal doom-metal-card flex aspect-[4/5] flex-col items-center justify-center"
                : "flex aspect-[4/5] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-mist/40 text-navy transition-colors group-hover:border-navy group-hover:text-royal"
            }
          >
            <span className="text-3xl leading-none">→</span>
            <span className="mt-2 text-sm font-medium">View all</span>
          </div>
        </Link>
      </div>
    </section>
  );
}
