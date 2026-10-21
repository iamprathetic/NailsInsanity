import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { parseJsonArray } from "@/lib/format";

// A product shaped for the UI, with images/sizes parsed from their JSON
// string columns into real arrays.
export type ProductView = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  sizes: string[];
  images: string[];
  stock: number;
  active: boolean;
  featured: boolean;
  bestSeller: boolean;
  sortOrder: number;
  collectionId: string | null;
};

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  sizes: string;
  images: string;
  stock: number;
  active: boolean;
  featured: boolean;
  bestSeller: boolean;
  sortOrder: number;
  collectionId: string | null;
};

export function toProductView(row: ProductRow): ProductView {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: row.price,
    sizes: parseJsonArray(row.sizes),
    images: parseJsonArray(row.images),
    stock: row.stock,
    active: row.active,
    featured: row.featured,
    bestSeller: row.bestSeller,
    sortOrder: row.sortOrder,
    collectionId: row.collectionId,
  };
}

export async function getActiveProducts(): Promise<ProductView[]> {
  const rows = await prisma.product.findMany({
    where: { active: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toProductView);
}

// Products the owner flagged as best sellers. Pass no limit to get all of them
// (used by the dedicated /best-sellers page).
export async function getBestSellers(limit?: number): Promise<ProductView[]> {
  const rows = await prisma.product.findMany({
    where: { active: true, bestSeller: true },
    orderBy: { createdAt: "desc" },
    ...(limit ? { take: limit } : {}),
  });
  return rows.map(toProductView);
}

// Products the owner ticked "Featured" — shown as a row near the top of the
// homepage and on /featured. Pass no limit to get all of them.
export async function getFeaturedProducts(
  limit?: number
): Promise<ProductView[]> {
  const rows = await prisma.product.findMany({
    where: { active: true, featured: true },
    orderBy: { createdAt: "desc" },
    ...(limit ? { take: limit } : {}),
  });
  return rows.map(toProductView);
}

// Wrapped in React's cache() so the page and its metadata share one query.
export const getProductBySlug = cache(
  async (slug: string): Promise<ProductView | null> => {
    const row = await prisma.product.findUnique({ where: { slug } });
    return row ? toProductView(row) : null;
  }
);

// Matches active products by name or description (case-insensitive).
export async function searchProducts(
  query: string,
  limit?: number
): Promise<ProductView[]> {
  const q = query.trim();
  if (!q) return [];
  const rows = await prisma.product.findMany({
    where: {
      active: true,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: { createdAt: "desc" },
    ...(limit ? { take: limit } : {}),
  });
  return rows.map(toProductView);
}
