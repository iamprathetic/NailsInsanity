import type { Order } from "@prisma/client";
import { site, shippingLabelFor, shippingTimes } from "@/lib/site";
import { formatPrice, parseJsonArray } from "@/lib/format";
import { splitOrderDiscount } from "@/lib/offer";

// Customer emails (order confirmation + "your order has shipped"), sent
// through Resend (https://resend.com — free for 3,000 emails/month).
//
// Setup: set RESEND_API_KEY and EMAIL_FROM in the environment (see README).
// If RESEND_API_KEY is missing, emails are silently skipped — the order flow
// never depends on email working.

type LineItem = { productId?: string; name: string; size?: string; qty: number; price: number };

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function fromAddress(): string {
  return process.env.EMAIL_FROM || `${site.name} <orders@nailsinsanity.com>`;
}

function replyTo(): string {
  return process.env.EMAIL_REPLY_TO || site.contact.email;
}

// Sends one email. Never throws; returns whether it was accepted.
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  // Same key within 24h = Resend won't send a duplicate.
  idempotencyKey?: string;
  tag?: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;

  const bcc = process.env.ORDER_EMAIL_BCC?.trim();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [opts.to],
        reply_to: replyTo(),
        ...(bcc ? { bcc: [bcc] } : {}),
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        ...(opts.tag ? { tags: [{ name: "type", value: opts.tag }] } : {}),
      }),
    });
    if (!res.ok) {
      console.error("Email send failed:", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (err) {
    console.error("Email send failed:", err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// ── Templates ─────────────────────────────────────────────────────────────

// Escape customer-entered text before putting it in HTML.
function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const NAVY = "#16256b";
const INK = "#131832";
const MUTED = "#5b6075";
const LINE = "#e6e9f5";
const MIST = "#f5f7fd";
const GREEN = "#15803d";

function orderUrl(order: Order): string {
  return `${site.url}/order/${encodeURIComponent(order.reference)}`;
}

function firstName(order: Order): string {
  return order.customerName.trim().split(/\s+/)[0] || "there";
}

function subtotalOf(items: LineItem[]): number {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

function itemsTableHtml(order: Order): string {
  const items = parseJsonArray<LineItem>(order.items);
  const split = splitOrderDiscount(order);
  const rows = items
    .map(
      (i) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid ${LINE};color:${INK};font-size:14px;">
          ${esc(i.name)}${i.size ? ` <span style="color:${MUTED};">(${esc(i.size)})</span>` : ""}
          <span style="color:${MUTED};"> × ${esc(i.qty)}</span>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid ${LINE};color:${INK};font-size:14px;white-space:nowrap;">
          ${i.price === 0 ? `<span style="color:${GREEN};">FREE</span>` : esc(formatPrice(i.price * i.qty))}
        </td>
      </tr>`
    )
    .join("");

  const line = (label: string, value: string, color = INK, bold = false) => `
      <tr>
        <td style="padding:5px 0;color:${bold ? INK : MUTED};font-size:${bold ? 16 : 14}px;${bold ? "font-weight:bold;" : ""}">${label}</td>
        <td align="right" style="padding:5px 0;color:${color};font-size:${bold ? 16 : 14}px;${bold ? "font-weight:bold;" : ""}white-space:nowrap;">${value}</td>
      </tr>`;

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      ${rows}
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:10px;">
      ${line("Subtotal", esc(formatPrice(subtotalOf(items))))}
      ${split.offer > 0 ? line(esc(split.offerLabel), `−${esc(formatPrice(split.offer))}`, GREEN) : ""}
      ${split.coupon > 0 ? line(`Coupon${order.couponCode ? ` (${esc(order.couponCode)})` : ""}`, `−${esc(formatPrice(split.coupon))}`, GREEN) : ""}
      ${line("Shipping", order.shippingFee === 0 ? "Free" : esc(formatPrice(order.shippingFee)), order.shippingFee === 0 ? GREEN : INK)}
      <tr><td colspan="2" style="border-top:1px solid ${LINE};padding-top:6px;"></td></tr>
      ${line("Total paid", esc(formatPrice(order.total)), INK, true)}
    </table>`;
}

function addressHtml(order: Order): string {
  return `${esc(order.customerName)}<br>${esc(order.address)}<br>${esc(order.city)}, ${esc(order.state)} – ${esc(order.pincode)}<br>${esc(order.phone)}`;
}

function layout(opts: { preheader: string; heading: string; intro: string; body: string; order: Order }): string {
  const whatsapp = site.contact.whatsapp ? `https://wa.me/${site.contact.whatsapp}` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(opts.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${MIST};font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MIST};">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${LINE};border-radius:16px;overflow:hidden;">
        <tr><td align="center" style="padding:24px 24px 8px;">
          <a href="${site.url}" style="text-decoration:none;">
            <img src="${site.url}/logo.png" width="180" alt="${esc(site.name)}" style="display:block;border:0;width:180px;height:auto;">
          </a>
        </td></tr>
        <tr><td style="padding:8px 28px 0;">
          <h1 style="margin:16px 0 8px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;color:${NAVY};">${esc(opts.heading)}</h1>
          <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:${INK};">${opts.intro}</p>
          <p style="margin:0 0 18px;font-size:13px;color:${MUTED};">Order <strong style="color:${NAVY};">${esc(opts.order.reference)}</strong></p>
          ${opts.body}
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;">
            <tr><td style="background:${NAVY};border-radius:999px;">
              <a href="${orderUrl(opts.order)}" style="display:inline-block;padding:12px 26px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;">View your order</a>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:20px 28px 26px;border-top:1px solid ${LINE};margin-top:16px;">
          <p style="margin:0;font-size:13px;line-height:1.6;color:${MUTED};">
            Questions? Just reply to this email${whatsapp ? `, or message us on <a href="${whatsapp}" style="color:${NAVY};">WhatsApp</a>` : ""}${site.contact.instagram ? ` or <a href="${site.contact.instagram}" style="color:${NAVY};">Instagram</a>` : ""}.
          </p>
          <p style="margin:10px 0 0;font-size:12px;line-height:1.6;color:${MUTED};">
            Received a damaged product? Contact us within 24 hours of delivery with an unboxing video.
          </p>
          <p style="margin:14px 0 0;font-size:12px;color:${MUTED};">© ${new Date().getFullYear()} ${esc(site.name)} · ${esc(site.contact.address)}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function itemsText(order: Order): string {
  const items = parseJsonArray<LineItem>(order.items);
  const split = splitOrderDiscount(order);
  const lines = items.map(
    (i) => `• ${i.name}${i.size ? ` (${i.size})` : ""} × ${i.qty} — ${i.price === 0 ? "FREE" : formatPrice(i.price * i.qty)}`
  );
  return [
    ...lines,
    "",
    `Subtotal: ${formatPrice(subtotalOf(items))}`,
    ...(split.offer > 0 ? [`${split.offerLabel}: −${formatPrice(split.offer)}`] : []),
    ...(split.coupon > 0 ? [`Coupon${order.couponCode ? ` (${order.couponCode})` : ""}: −${formatPrice(split.coupon)}`] : []),
    `Shipping: ${order.shippingFee === 0 ? "Free" : formatPrice(order.shippingFee)}`,
    `Total paid: ${formatPrice(order.total)}`,
  ].join("\n");
}

export function orderConfirmationEmail(order: Order) {
  const subject = `Order confirmed — ${order.reference} | ${site.name}`;
  const html = layout({
    order,
    preheader: `Thank you! Your order ${order.reference} is confirmed. Dispatch within ${shippingTimes.dispatch}.`,
    heading: "Thank you for your order!",
    intro: `Hi ${esc(firstName(order))}, we&rsquo;ve received your payment and your order is confirmed. Your hand-painted set${parseJsonArray<LineItem>(order.items).length > 1 ? "s are" : " is"} now being prepared with care.`,
    body: `
      ${itemsTableHtml(order)}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;background:${MIST};border-radius:12px;">
        <tr><td style="padding:16px 18px;">
          <p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${NAVY};font-weight:bold;">Shipping to</p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:${INK};">${addressHtml(order)}</p>
          <p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:${INK};">
            <strong>${esc(shippingLabelFor(order.shippingMethod).split(" · ")[0])}</strong><br>
            Dispatched within <strong>${esc(shippingTimes.dispatch)}</strong>, then delivered within <strong>${esc(shippingTimes.delivery)}</strong> of dispatch. We&rsquo;ll email you when it ships.
          </p>
        </td></tr>
      </table>`,
  });
  const text = [
    `Hi ${firstName(order)},`,
    "",
    `Thank you for your order! Your payment was received and order ${order.reference} is confirmed.`,
    "",
    itemsText(order),
    "",
    "Shipping to:",
    `${order.customerName}, ${order.address}, ${order.city}, ${order.state} – ${order.pincode}`,
    "",
    `Free pan-India shipping. Dispatched within ${shippingTimes.dispatch}, then delivered within ${shippingTimes.delivery} of dispatch. We'll email you when it ships.`,
    "",
    `View your order: ${orderUrl(order)}`,
    "",
    `Questions? Reply to this email or WhatsApp us at ${site.contact.phoneDisplay}.`,
    `— ${site.name}`,
  ].join("\n");
  return { subject, html, text };
}

export function orderShippedEmail(order: Order) {
  const subject = `Your order is on its way — ${order.reference} | ${site.name}`;
  const html = layout({
    order,
    preheader: `Good news — order ${order.reference} has been dispatched. Expect delivery within ${shippingTimes.delivery}.`,
    heading: "Your order has shipped! 💅",
    intro: `Hi ${esc(firstName(order))}, good news — your order has been dispatched and should reach you within <strong>${esc(shippingTimes.delivery)}</strong>.`,
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:18px;background:${MIST};border-radius:12px;">
        <tr><td style="padding:16px 18px;">
          <p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${NAVY};font-weight:bold;">Delivering to</p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:${INK};">${addressHtml(order)}</p>
        </td></tr>
      </table>
      ${itemsTableHtml(order)}
      <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:${MUTED};">
        Tip: please record an unboxing video when you open your parcel — we need it for any damage claim (within 24 hours of delivery).
      </p>`,
  });
  const text = [
    `Hi ${firstName(order)},`,
    "",
    `Good news — your order ${order.reference} has been dispatched and should reach you within ${shippingTimes.delivery}.`,
    "",
    "Delivering to:",
    `${order.customerName}, ${order.address}, ${order.city}, ${order.state} – ${order.pincode}`,
    "",
    itemsText(order),
    "",
    "Tip: please record an unboxing video when you open your parcel — we need it for any damage claim (within 24 hours of delivery).",
    "",
    `View your order: ${orderUrl(order)}`,
    `— ${site.name}`,
  ].join("\n");
  return { subject, html, text };
}

// Convenience wrappers used by the API routes.
export async function sendOrderConfirmation(order: Order): Promise<boolean> {
  const { subject, html, text } = orderConfirmationEmail(order);
  return sendEmail({
    to: order.email,
    subject,
    html,
    text,
    idempotencyKey: `order-confirmed-${order.reference}`,
    tag: "order_confirmed",
  });
}

export async function sendOrderShipped(order: Order): Promise<boolean> {
  const { subject, html, text } = orderShippedEmail(order);
  return sendEmail({
    to: order.email,
    subject,
    html,
    text,
    idempotencyKey: `order-shipped-${order.reference}`,
    tag: "order_shipped",
  });
}
