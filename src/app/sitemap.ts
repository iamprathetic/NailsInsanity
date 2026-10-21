import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

// /sitemap.xml — every public page, product and collection, so Google finds
// new designs quickly. Built fresh on each request (it's tiny), so products
// the owner adds appear straight away.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { path: "/", priority: 1, changeFrequency: "daily" as const },
    { path: "/shop", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/best-sellers", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/featured", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/about", priority: 0.4, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.4, changeFrequency: "monthly" as const },
    { path: "/shipping-return", priority: 0.3, changeFrequency: "monthly" as const },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" as const },
    { path: "/store-policy", priority: 0.2, changeFrequency: "yearly" as const },
  ].map((p) => ({
    url: `${site.url}${p.path === "/" ? "" : p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  try {
    const [products, collections] = await Promise.all([
      prisma.product.findMany({
        where: { active: true },
        select: { slug: true, updatedAt: true, images: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.collection.findMany({
        where: { products: { some: { active: true } } },
        select: { slug: true, createdAt: true },
      }),
    ]);

    return [
      ...staticPages,
      ...collections.map((c) => ({
        url: `${site.url}/collection/${c.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...products.map((p) => {
        let images: string[] = [];
        try {
          const parsed = JSON.parse(p.images);
          if (Array.isArray(parsed)) images = parsed.filter((x) => typeof x === "string");
        } catch {
          /* ignore bad data */
        }
        return {
          url: `${site.url}/product/${p.slug}`,
          lastModified: p.updatedAt,
          changeFrequency: "weekly" as const,
          priority: 0.8,
          // Helps the product photos show up in Google Images.
          images: images
            .slice(0, 3)
            .map((src) => (src.startsWith("http") ? src : `${site.url}${src}`)),
        };
      }),
    ];
  } catch (err) {
    console.error("Sitemap: could not load products", err);
    return staticPages;
  }
}
