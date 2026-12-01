import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { isDoomCollection } from "@/lib/doom";

export async function POST(req: Request) {
  if (!rateLimit(`products-stock:${clientIp(req)}`, 60, 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  try {
    const { ids } = await req.json();

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json([]);
    }
    if (ids.length > 200) {
      return NextResponse.json({ error: "Too many ids" }, { status: 400 });
    }

    const products = await prisma.product.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        stock: true,
        collection: { select: { name: true, slug: true } },
      },
    });

    // `doom`: whether the product is in the DOOM Collection (used to switch
    // the cart / checkout to the DOOM theme — see lib/doom.ts).
    return NextResponse.json(
      products.map((p) => ({
        id: p.id,
        stock: p.stock,
        doom: p.collection ? isDoomCollection(p.collection) : false,
      }))
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}