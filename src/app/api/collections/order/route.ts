import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";

// Set the order collections appear in on the homepage and in the nav's
// Collections menu (admin only). The client sends every collection id in the
// desired order.
//
// The database has no "position" column for collections, and the homepage
// already lists them oldest-first by `createdAt`. So the chosen order is
// saved by re-spacing each collection's createdAt one minute apart, starting
// from the earliest existing date. (createdAt isn't shown anywhere else.)
export async function PATCH(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let orderedIds: string[] = [];
  try {
    const body = await req.json();
    orderedIds = Array.isArray(body.orderedIds)
      ? body.orderedIds.filter((x: unknown) => typeof x === "string")
      : [];
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (orderedIds.length === 0 || orderedIds.length > 500) {
    return NextResponse.json({ error: "Missing data" }, { status: 400 });
  }

  // Only touch collections that actually exist.
  const existing = await prisma.collection.findMany({
    where: { id: { in: orderedIds } },
    select: { id: true },
  });
  const known = new Set(existing.map((c) => c.id));

  const ids = orderedIds.filter((id) => known.has(id));
  const earliest = await prisma.collection.findFirst({
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  const base = earliest?.createdAt.getTime() ?? Date.now();

  await prisma.$transaction(
    ids.map((id, index) =>
      prisma.collection.update({
        where: { id },
        data: { createdAt: new Date(base + index * 60_000) },
      })
    )
  );

  return NextResponse.json({ ok: true });
}
