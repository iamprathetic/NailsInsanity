import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { customerSchema, checkoutItemSchema } from "@/lib/validation";
import {
  isRazorpayConfigured,
  getRazorpayClient,
} from "@/lib/razorpay";
import { autoOfferFor } from "@/lib/offer";
import { shippingFeeFor } from "@/lib/site";
import { evaluateCoupon } from "@/lib/coupon";
import { clientIp, rateLimit } from "@/lib/rateLimit";

const bodySchema = z.object({
  customer: customerSchema,
  items: z.array(checkoutItemSchema).min(1),
  shippingMethod: z.string().optional(),
  couponCode: z.string().optional().nullable(),
});

// Short, human-friendly order reference, e.g. NI-8F3K2A91. Uses the full
// 5 random bytes (40 bits) unsliced — this reference is also the only key
// needed to view the order's shipping address at /order/<reference>, so it
// needs real entropy rather than a short, guessable code.
function makeReference(): string {
  const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
  return `NI-${raw}`;
}

export async function POST(req: Request) {
  // 10 order attempts per 10 minutes per IP — generous enough for a
  // customer retrying after a typo or a network hiccup, but blocks
  // scripted spam of DB rows / Razorpay orders.
  if (!rateLimit(`create-order:${clientIp(req)}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill in all shipping details correctly." },
      { status: 400 }
    );
  }
  const { customer, items, couponCode } = parsed.data;

  // Recompute everything from the database — never trust prices from the client.
  const ids = [...new Set(items.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lineItems: {
    productId: string;
    name: string;
    size: string;
    qty: number;
    price: number;
  }[] = [];
  let subtotal = 0;

  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product || !product.active) {
      return NextResponse.json(
        { error: "One of the items is no longer available." },
        { status: 400 }
      );
    }
    if (product.stock < item.qty) {
      return NextResponse.json(
        { error: `"${product.name}" is out of stock.` },
        { status: 400 }
      );
    }
    lineItems.push({
      productId: product.id,
      name: product.name,
      size: item.size,
      qty: item.qty,
      price: product.price,
    });
    subtotal += product.price * item.qty;
  }

  if (subtotal <= 0) {
    return NextResponse.json({ error: "Invalid order total." }, { status: 400 });
  }

  const paidQty = lineItems.reduce((n, i) => n + i.qty, 0);

  // Automatic offer: the bigger of the DOOM countdown % (from the server's
  // clock, in IST) and "10% off above ₹3000" — never both. Computed here on
  // the server from the authoritative subtotal so it can't be manipulated by
  // the client.
  const offerDiscount = autoOfferFor(subtotal, Date.now()).amount;

  // Shipping is free across India. (`shippingMethod` is still accepted in the
  // request for compatibility, but only "free" exists now.)
  const method = "free";
  const shippingFee = shippingFeeFor(method);

  // Re-validate the coupon against the authoritative subtotal + quantity, so a
  // customer can't fake a discount by editing the request.
  let discount = 0;
  let appliedCoupon: string | null = null;
  if (couponCode) {
    const result = await evaluateCoupon(couponCode, paidQty, subtotal);
    if (result.ok) {
      discount = result.discount;
      appliedCoupon = result.code;
    }
  }

  const grandTotal =
    Math.max(0, subtotal - offerDiscount - discount) + shippingFee;
  const reference = makeReference();

  // Persist the order in a pending state.
  const order = await prisma.order.create({
    data: {
      reference,
      customerName: customer.customerName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      items: JSON.stringify(lineItems),
      shippingMethod: method,
      shippingFee,
      couponCode: appliedCoupon,
      // Offer + coupon combined (there's no separate column for the offer;
      // see splitOrderDiscount in lib/offer.ts for how it's shown).
      discount: offerDiscount + discount,
      total: grandTotal,
      status: "pending",
    },
  });

  // Demo mode: no Razorpay keys yet — the client will confirm directly.
  if (!isRazorpayConfigured()) {
    return NextResponse.json({ demo: true, reference, amount: grandTotal });
  }

  // Real payment: create a matching Razorpay order (amount in paise).
  try {
    const rzp = getRazorpayClient();
    const rzpOrder = await rzp.orders.create({
      amount: grandTotal * 100,
      currency: "INR",
      receipt: reference,
    });
    await prisma.order.update({
      where: { id: order.id },
      data: { razorpayOrderId: rzpOrder.id },
    });

    return NextResponse.json({
      demo: false,
      reference,
      amount: grandTotal,
      razorpayOrderId: rzpOrder.id,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Razorpay order creation failed:", err);
    return NextResponse.json(
      { error: "Payment gateway error. Please try again." },
      { status: 502 }
    );
  }
}
