import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ProductCard } from "@/components/ProductCard";
import { getFeaturedProducts } from "@/lib/products";

export const metadata: Metadata = pageMetadata({
  title: "Featured",
  path: "/featured",
  description:
    "Handpicked hand-painted press-on nail sets we love right now. Reusable, 24 nails per set, free pan-India shipping.",
});
export const dynamic = "force-dynamic";

export default async function FeaturedPage() {
  const products = await getFeaturedProducts();

  return (
    <div className="mx-auto max-w-6xl px-5 pt-16 pb-8">
      <header className="text-center">
        <p className="eyebrow text-royal">Handpicked</p>
        <h1 className="mt-2 text-4xl text-navy md:text-5xl">Featured</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink/60">
          Handpicked hand painted press-on sets we love right now. Free pan-India shipping.
        </p>
      </header>

      {products.length > 0 ? (
        <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <p className="mt-14 text-center text-sm text-ink/60">
          No featured designs yet.
        </p>
      )}
    </div>
  );
}
