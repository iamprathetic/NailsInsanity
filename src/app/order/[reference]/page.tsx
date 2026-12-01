import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatPrice, parseJsonArray } from "@/lib/format";
import { ButtonLink } from "@/components/Button";
import { shippingLabelFor } from "@/lib/site";
import {
  DOOM,
  doomThemeActive,
  isDoomCollection,
  simpleShippingActive,
} from "@/lib/doom";
import { DoomSkin } from "@/components/doom/DoomSkin";
import { isEmailConfigured } from "@/lib/email";
import { splitOrderDiscount } from "@/lib/offer";

// Order pages contain a customer's address — keep them out of search engines.
export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type LineItem = {
  productId?: string;
  name: string;
  size?: string;
  qty: number;
  price: number;
};

export default async function OrderPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const order = await prisma.order.findUnique({ where: { reference } });
  if (!order) notFound();

  const items = parseJsonArray<LineItem>(order.items);
  const split = splitOrderDiscount(order);

  // DOOM theme while it's on, if the order has a DOOM Collection product.
  let doom = false;
  if (doomThemeActive()) {
    const ids = [
      ...new Set(
        items.map((i) => i.productId).filter((id): id is string => Boolean(id))
      ),
    ];
    if (ids.length > 0) {
      const rows = await prisma.product.findMany({
        where: { id: { in: ids } },
        select: { collection: { select: { name: true, slug: true } } },
      });
      doom = rows.some((r) => r.collection && isDoomCollection(r.collection));
    }
  }
  const simple = simpleShippingActive() && order.shippingMethod !== "express";

  return (
    <DoomSkin on={doom}>
    <div className="relative mx-auto max-w-2xl px-5 py-14 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
          <path
            d="M5 13l4 4L19 7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <h1 className="mt-6 text-4xl text-navy">Thank you!</h1>
      <p className="mt-3 text-ink/70">
        Your order <span className="font-semibold text-navy">{order.reference}</span>{" "}
        has been placed.{" "}
        {isEmailConfigured() ? (
          <>
            We&rsquo;ve emailed a confirmation to{" "}
            <span className="font-medium text-navy">{order.email}</span>.
          </>
        ) : (
          "A confirmation will follow shortly."
        )}
      </p>

      <div className="mt-10 rounded-2xl border border-line bg-mist/50 p-6 text-left">
        <h2 className="font-display text-lg text-navy">Order summary</h2>
        <ul className="mt-4 space-y-3">
          {items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-3 text-sm">
              <span className="text-ink/70">
                {i.name}
                {i.size ? ` (${i.size})` : ""} × {i.qty}
              </span>
              <span className="text-navy">{formatPrice(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
          {split.offer > 0 && (
            <div className="flex justify-between">
              <dt className="text-ink/60">{split.offerLabel}</dt>
              <dd className="text-green-700">
                −{formatPrice(split.offer)}
              </dd>
            </div>
          )}
          {split.coupon > 0 && (
            <div className="flex justify-between">
              <dt className="text-ink/60">
                Coupon{order.couponCode ? ` (${order.couponCode})` : ""}
              </dt>
              <dd className="text-green-700">−{formatPrice(split.coupon)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-ink/60">
              {simple ? DOOM.simpleShipping.label : "Shipping"}
              {order.shippingMethod === "express" ? " (Express)" : ""}
            </dt>
            <dd className={order.shippingFee === 0 ? "text-green-700" : "text-navy"}>
              {order.shippingFee === 0
                ? simple
                  ? DOOM.simpleShipping.price
                  : "Free"
                : formatPrice(order.shippingFee)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
            <dt className="text-navy">Total</dt>
            <dd className="text-navy">{formatPrice(order.total)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-ink/60">
          Shipping to: {order.address}, {order.city}, {order.state} -{" "}
          {order.pincode}
        </p>
        {!simple && (
          <p className="mt-1 text-sm text-ink/60">
            {shippingLabelFor(order.shippingMethod)}
          </p>
        )}
      </div>

      <div className="mt-10">
        <ButtonLink href="/shop" size="lg">
          Continue shopping
        </ButtonLink>
      </div>
    </div>
    </DoomSkin>
  );
}
