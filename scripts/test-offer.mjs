// Verifies the "10% off above ₹3000" offer and restock-on-cancel against a
// running dev server. Uses a throwaway INACTIVE-named product and cleans up.
// Run: TEST_BASE_URL=http://localhost:3001 node --env-file=.env scripts/test-offer.mjs
//
// NOTE: this checks the demo-mode flow (no Razorpay keys). With live keys,
// only the create-order checks run; the confirm/cancel checks are skipped.

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const base = process.env.TEST_BASE_URL || "http://localhost:3001";
const username = process.env.ADMIN_USERNAME || "admin";
const password = process.env.ADMIN_PASSWORD || "";
const PREFIX = "ZZOFFER-";

const customer = {
  customerName: `${PREFIX}Buyer`,
  email: "t@example.com",
  phone: "9999999999",
  address: "1 St",
  city: "Pune",
  state: "MH",
  pincode: "411001",
};

async function cleanup() {
  await prisma.order.deleteMany({ where: { customerName: { startsWith: PREFIX } } });
  await prisma.product.deleteMany({ where: { name: { startsWith: PREFIX } } });
}

function check(ok, msg) {
  console.log(`${ok ? "✅" : "❌"} ${msg}`);
}

async function createOrder(productId, qty) {
  return fetch(`${base}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customer, items: [{ productId, size: "", qty }] }),
  }).then((r) => r.json());
}

try {
  await cleanup();
  const login = await fetch(`${base}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!login.ok) throw new Error(`login failed ${login.status}`);
  const cookie = login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

  // Throwaway product: ₹1500, 10 in stock.
  const product = await prisma.product.create({
    data: { name: `${PREFIX}Set`, slug: `${PREFIX.toLowerCase()}set`, price: 1500, stock: 10, active: true },
  });

  // 1 set = ₹1500 → below ₹3000, no offer.
  const below = await createOrder(product.id, 1);
  const o1 = await prisma.order.findUnique({ where: { reference: below.reference } });
  check(o1 && o1.discount === 0 && o1.total === 1500, `Below ₹3000: no offer, total ₹1500 (got ${o1?.total})`);

  // 2 sets = ₹3000 → offer applies: 10% = ₹300 → total ₹2700.
  const at = await createOrder(product.id, 2);
  const o2 = await prisma.order.findUnique({ where: { reference: at.reference } });
  check(o2 && o2.discount === 300 && o2.total === 2700, `At ₹3000: 10% off, total ₹2700 (got ${o2?.total})`);
  check(o2 && !o2.items.includes("MYSTERY"), "No mystery set added any more");
  check(o2 && o2.shippingFee === 0 && o2.shippingMethod === "free", "Shipping is free");

  if (!at.demo) {
    console.log("ℹ️  Razorpay is live — skipping confirm / cancel checks.");
  } else {
    // Confirm → stock 10 - 2 = 8.
    await fetch(`${base}/api/checkout/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: at.reference, demo: true }),
    });
    let p = await prisma.product.findUnique({ where: { id: product.id } });
    check(p.stock === 8, `Paid order takes stock: 10 → 8 (got ${p.stock})`);

    const setStatus = (status) =>
      fetch(`${base}/api/orders/${o2.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ status }),
      });

    await setStatus("cancelled");
    p = await prisma.product.findUnique({ where: { id: product.id } });
    check(p.stock === 10, `Cancel restocks: 8 → 10 (got ${p.stock})`);

    await setStatus("cancelled");
    p = await prisma.product.findUnique({ where: { id: product.id } });
    check(p.stock === 10, `Cancelling twice doesn't restock twice (got ${p.stock})`);

    await setStatus("paid");
    p = await prisma.product.findUnique({ where: { id: product.id } });
    check(p.stock === 8, `Un-cancelling takes stock again: 10 → 8 (got ${p.stock})`);

    await setStatus("shipped");
    p = await prisma.product.findUnique({ where: { id: product.id } });
    check(p.stock === 8, `Paid → shipped leaves stock alone (got ${p.stock})`);
  }
} catch (err) {
  console.error("❌", err.message);
} finally {
  await cleanup();
  console.log("🧹 Cleaned up test data.");
  await prisma.$disconnect();
}
