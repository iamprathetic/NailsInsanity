import { NextResponse } from "next/server";
import { Prisma, type Order } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { parseJsonArray } from "@/lib/format";
import { MYSTERY_PRODUCT_ID } from "@/lib/mystery";
import { sendOrderShipped } from "@/lib/email";

const ALLOWED_STATUSES = [
  "pending",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
];

// Statuses where the order's items should be taken out of stock. "pending"
// (never paid) and "cancelled" orders don't hold stock.
const HOLDS_STOCK = ["paid", "shipped", "delivered"];

class NotFound extends Error {}
class Conflict extends Error {}

// Update an order's status (admin only). Keeps stock in sync: cancelling (or
// moving back to pending) a paid order puts its items back in stock, and
// re-activating a cancelled order takes them out again. Whether an order
// currently "holds" stock is decided by its status (paid / shipped /
// delivered hold it — stock is taken when payment is confirmed), so stock
// only moves when a change crosses that line, and repeating a change does
// nothing.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  let status = "";
  try {
    const body = await req.json();
    status = typeof body.status === "string" ? body.status : "";
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  let restocked = false;
  let deducted = false;
  // Set when this change marks the order as shipped, so we can email the
  // customer once the database update has succeeded.
  let shippedOrder: Order | null = null;

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) throw new NotFound();
      if (status === "shipped" && order.status !== "shipped") {
        shippedOrder = { ...order, status };
      }

      const shouldHold = HOLDS_STOCK.includes(status);
      const heldBefore = HOLDS_STOCK.includes(order.status);
      const needsChange = shouldHold !== heldBefore;

      // Only update if the status is still what we just read (guards against
      // two quick status changes both adjusting stock).
      const flipped = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status },
      });
      if (flipped.count === 0) throw new Conflict();
      if (!needsChange) return;

      type LineItem = { productId: string; qty: number };
      for (const item of parseJsonArray<LineItem>(order.items)) {
        // The old free mystery set isn't a real product.
        if (!item.productId || item.productId === MYSTERY_PRODUCT_ID) continue;
        const qty = Math.max(0, Math.floor(Number(item.qty) || 0));
        if (qty === 0) continue;
        // updateMany: skip quietly if the product has since been deleted.
        await tx.product.updateMany({
          where: { id: item.productId },
          data: {
            stock: shouldHold ? { decrement: qty } : { increment: qty },
          },
        });
      }
      if (shouldHold) deducted = true;
      else restocked = true;
    });
  } catch (err) {
    if (err instanceof Conflict) {
      return NextResponse.json(
        { error: "This order was just updated elsewhere. Refresh and try again." },
        { status: 409 }
      );
    }
    if (err instanceof NotFound) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    console.error("Failed to update order:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }

  // "Your order has shipped" email (skipped quietly if email isn't set up).
  let emailed = false;
  if (shippedOrder) emailed = await sendOrderShipped(shippedOrder);

  return NextResponse.json({ ok: true, restocked, deducted, emailed });
}
