import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/LegalPage";
import { shippingTimes } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Shipping & Return",
  path: "/shipping-return",
  description:
    "Free pan-India shipping. Orders are dispatched within 7–14 days and delivered 3–7 days after dispatch. Read our shipping and return policy.",
});

export default function ShippingReturnPage() {
  return (
    <LegalPage title="Shipping & Return">
      <h2>Shipping Policy</h2>
      <p>
        <strong>Free Pan-India Shipping:</strong> Shipping is free on every
        order, anywhere in India.
      </p>
      <p>
        <strong>Dispatch Time:</strong> Your order will be dispatched within{" "}
        {shippingTimes.dispatch} of placing your order.
      </p>
      <p>
        <strong>Delivery Time:</strong> Once dispatched, your order will be
        delivered within {shippingTimes.delivery}, depending on your location.
      </p>
      <p>
        <strong>Shipping Regions:</strong> We currently ship across India only.
      </p>

      <h2>Payment Policy</h2>
      <p>
        <strong>No Cash on Delivery (COD):</strong> We do not offer COD as a
        payment option. All orders must be paid for in advance through the
        available online payment methods.
      </p>

      <h2>Cancellation and Return Policy</h2>
      <p>
        <strong>No Cancellations or Returns:</strong> We do not accept
        cancellations, returns, or exchanges. Please ensure that you review your
        order carefully before completing your purchase.
      </p>

      <h2>Claims for Damaged or Defective Products</h2>
      <p>
        <strong>Report Within 24 Hours:</strong> In the rare event that you
        receive a damaged or defective product, please contact us within 24
        hours of delivery.
      </p>
      <p>
        <strong>Unboxing Video Required for Claims:</strong> An unboxing video
        is required as proof for any claim related to product damage. Claims
        made after 24 hours of delivery, or without an unboxing video, will
        not be accepted.
      </p>

      <h2>Customer Support</h2>
      <p>
        For any queries or concerns, feel free to contact our customer support
        team. We are here to assist you and ensure a smooth shopping experience.
      </p>
    </LegalPage>
  );
}
