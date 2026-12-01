import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductBySlug } from "@/lib/products";
import { getCollectionInfo, getRelatedForProduct } from "@/lib/collections";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductCard } from "@/components/ProductCard";
import { JsonLd } from "@/components/JsonLd";
import {
  doomThemeActive,
  isDoomCollection,
  simpleShippingActive,
} from "@/lib/doom";
import { DoomSkin } from "@/components/doom/DoomSkin";
import {
  breadcrumbJsonLd,
  pageMetadata,
  productJsonLd,
  productMetaDescription,
  socialImage,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || !product.active) return { title: "Product" };
  return pageMetadata({
    title: `${product.name} — Hand-Painted Press-On Nails`,
    path: `/product/${product.slug}`,
    description: productMetaDescription(product),
    images: product.images.slice(0, 1).map(socialImage),
  });
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || !product.active) notFound();

  const [related, collection] = await Promise.all([
    getRelatedForProduct(product.id, product.collectionId),
    getCollectionInfo(product.collectionId),
  ]);
  // DOOM theme: full green-smoky page for DOOM Collection products.
  const themeOn = doomThemeActive();
  const doom = themeOn && collection !== null && isDoomCollection(collection);
  const cardWidth = "w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]";

  return (
    <DoomSkin on={doom}>
    <div className="relative mx-auto max-w-6xl px-5 py-10">
      <JsonLd data={productJsonLd(product)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
          { name: product.name, path: `/product/${product.slug}` },
        ])}
      />
      <nav className="mb-8 text-sm text-ink/50">
        <Link href="/shop" className="hover:text-royal">
          Shop
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink/70">{product.name}</span>
      </nav>

      <ProductDetail
        product={product}
        doomDivider={themeOn}
        doom={doom}
        hideDispatch={simpleShippingActive()}
      />

      {/* More from the same collection */}
      {related && (
        <section className="mt-14">
          <div
            className={
              doom
                ? "flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between"
                : "flex items-end justify-between gap-4"
            }
          >
            <div className="min-w-0">
              <p className="eyebrow text-royal">Collection</p>
              <h2 className="mt-2 text-3xl text-navy md:text-4xl">
                More from {related.name}
              </h2>
            </div>
            <Link
              href={`/collection/${related.slug}`}
              className={
                doom
                  ? "doom-metal shrink-0 px-5 py-2 text-sm"
                  : "hidden shrink-0 text-sm font-medium text-navy hover:text-royal sm:inline-flex"
              }
            >
              View all →
            </Link>
          </div>

          <div className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-1">
            {related.products.map((p) => (
              <div key={p.id} className={cardWidth}>
                <ProductCard product={p} />
              </div>
            ))}
            <Link
              href={`/collection/${related.slug}`}
              className={`group ${cardWidth}`}
              aria-label={`View all ${related.name}`}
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
      )}
    </div>
    </DoomSkin>
  );
}
