"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { autoOfferFor, type AutoOffer } from "@/lib/offer";
import { useNow } from "@/lib/useNow";
import { doomThemeActive, simpleShippingActive } from "@/lib/doom";
import { shippingMethods } from "@/lib/site";

export type CartItem = {
  productId: string;
  name: string;
  slug: string;
  price: number; // whole rupees
  size: string; // "" if the product has no sizes
  qty: number;
  stock: number;
  image: string; // first product image URL or ""
  // Set when added from a DOOM Collection product page (the server's answer
  // from /api/products/stock takes priority once it arrives).
  doom?: boolean;
};

export type AppliedCoupon = { code: string; discount: number };

type CouponResult = { ok: boolean; message: string };

type CartContextValue = {
  items: CartItem[];
  count: number;
  total: number;
  // Automatic offer — the bigger of the DOOM countdown % and "10% off above
  // ₹3000" (see lib/offer.ts): whether one applies, its amount in rupees
  // (0 when none), and its details for labels ("Doomsday offer (16% off)").
  offerUnlocked: boolean;
  offerDiscount: number;
  offer: AutoOffer;
  // DOOM theme: true while the theme is on AND the cart holds at least one
  // DOOM Collection product (cart, mini-cart and checkout go green-smoky).
  hasDoom: boolean;
  // Show the simple "Standard — Free" shipping row (lib/doom.ts).
  simpleShipping: boolean;
  hydrated: boolean;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, size: string) => void;
  setQty: (productId: string, size: string, qty: number) => void;
  clear: () => void;
  stockUpdated: boolean;
  refreshCartStock: () => Promise<void>;
  // Shipping method chosen ("free" | "express"), shared between cart & checkout.
  shippingMethod: string;
  setShippingMethod: (id: string) => void;
  // Coupon applied in the cart, read-only at checkout.
  coupon: AppliedCoupon | null;
  applyCoupon: (code: string) => Promise<CouponResult>;
  removeCoupon: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "ni_cart_v1";
const SHIPPING_KEY = "ni_shipping_v1";
const COUPON_KEY = "ni_coupon_v1";

function sameLine(a: CartItem, productId: string, size: string) {
  return a.productId === productId && a.size === size;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [stockUpdated, setStockUpdated] = useState(false);
  const [shippingMethod, setShippingMethod] = useState("free");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  // Re-renders at midnight IST so the countdown discount updates by itself.
  const today = useNow("day");
  // productId → in the DOOM Collection? (from the server)
  const [doomIds, setDoomIds] = useState<Record<string, boolean>>({});

  // Load persisted cart + shipping + coupon choice on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
      const savedShipping = localStorage.getItem(SHIPPING_KEY);
      // Ignore a saved method that no longer exists (e.g. the retired
      // "express" option).
      if (savedShipping && shippingMethods.some((m) => m.id === savedShipping))
        setShippingMethod(savedShipping);
      const savedCoupon = localStorage.getItem(COUPON_KEY);
      if (savedCoupon) setCoupon(JSON.parse(savedCoupon));
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  // Persist whenever the cart changes (after initial hydration).
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage full / unavailable */
    }
  }, [items, hydrated]);

  // Persist the shipping choice so it carries from cart to checkout.
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(SHIPPING_KEY, shippingMethod);
    } catch {
      /* storage full / unavailable */
    }
  }, [shippingMethod, hydrated]);

  // Persist the applied coupon so it carries from cart to checkout.
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      /* storage full / unavailable */
    }
  }, [coupon, hydrated]);

  // Keep an applied coupon's discount in sync with the cart. The discount is
  // worked out from the subtotal at the moment it's applied, so re-check it
  // whenever the cart changes — otherwise the total shown could differ from
  // what the server actually charges.
  const couponCode = coupon?.code;
  useEffect(() => {
    if (!hydrated || !couponCode) return;
    if (items.length === 0) {
      setCoupon(null);
      return;
    }
    const qty = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/coupon/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: couponCode, qty, subtotal }),
        });
        if (!res.ok) return; // rate-limited / network: keep what we have
        const data = await res.json();
        if (cancelled) return;
        if (data.ok) setCoupon({ code: data.code, discount: data.discount });
        else setCoupon(null);
      } catch {
        /* keep the current coupon on network errors */
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [items, hydrated, couponCode]);

  // Ask the server which cart products are in the DOOM Collection whenever
  // the set of products changes (only while the theme is on).
  const themeOn = doomThemeActive(today);
  const idKey = [...new Set(items.map((i) => i.productId))].sort().join(",");
  useEffect(() => {
    if (!hydrated || !themeOn || !idKey) return;
    const ids = idKey.split(",");
    if (ids.every((id) => id in doomIds)) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/products/stock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        });
        if (!res.ok) return;
        const rows: { id: string; doom?: boolean }[] = await res.json();
        if (cancelled || !Array.isArray(rows)) return;
        setDoomIds((prev) => {
          const next = { ...prev };
          for (const id of ids) next[id] = false;
          for (const r of rows) next[r.id] = Boolean(r.doom);
          return next;
        });
      } catch {
        /* keep the local flags on network errors */
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey, hydrated, themeOn]);

  async function refreshCartStock() {
  if (items.length === 0) return;

  try {
    const res = await fetch("/api/products/stock", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ids: items.map((i) => i.productId),
      }),
    });

    if (!res.ok) return;

    const latest: {
      id: string;
      stock: number;
    }[] = await res.json();

    const stockMap = new Map(
      latest.map((p) => [p.id, p.stock])
    );

    // Only touch state when something actually changed. (Always setting a
    // new array re-rendered the cart, which re-ran this check in a loop.)
    let changed = false;
    items.forEach((item) => {
      const latestStock = stockMap.get(item.productId);
      if (latestStock === undefined) return;
      if (Math.min(item.qty, latestStock) !== item.qty || latestStock !== item.stock)
        changed = true;
    });

    if (changed) {
      // Apply to the latest cart (it may have changed while we were fetching).
      setItems((prev) =>
        prev
          .map((item) => {
            const latestStock = stockMap.get(item.productId);
            if (latestStock === undefined) return item;
            return {
              ...item,
              stock: latestStock,
              qty: Math.min(item.qty, latestStock),
            };
          })
          .filter((i) => i.qty > 0)
      );
    }
    setStockUpdated(changed);
  } catch {
    // ignore
  }
}

  // Validates a code against the current cart and, if valid, applies it.
  async function applyCoupon(code: string): Promise<CouponResult> {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    try {
      const res = await fetch("/api/coupon/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, qty: count, subtotal: total }),
      });
      const data = await res.json();
      if (data.ok) {
        setCoupon({ code: data.code, discount: data.discount });
        return { ok: true, message: data.message };
      }
      setCoupon(null);
      return { ok: false, message: data.message || "Invalid coupon." };
    } catch {
      return { ok: false, message: "Could not check that coupon. Try again." };
    }
  }

  function removeCoupon() {
    setCoupon(null);
  }

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const offer = autoOfferFor(total, today);

    return {
      items,
      count,
      total,
      offerUnlocked: offer.amount > 0,
      offerDiscount: offer.amount,
      offer,
      hasDoom:
        doomThemeActive(today) &&
        items.some((i) => doomIds[i.productId] ?? Boolean(i.doom)),
      simpleShipping: simpleShippingActive(today),
      stockUpdated,
      refreshCartStock,
      hydrated,
      shippingMethod,
      setShippingMethod,
      coupon,
      applyCoupon,
      removeCoupon,
      addItem: (item) =>
        setItems((prev) => {
          const idx = prev.findIndex((p) =>
            sameLine(p, item.productId, item.size)
          );
          if (idx === -1) return [...prev,{ ...item, qty: Math.min(item.qty, item.stock), },];
          const next = [...prev];
          const newQty= Math.min(next[idx].qty + item.qty, next[idx].stock);
          next[idx] = { ...next[idx], qty: newQty,};
          return next;
        }),
      removeItem: (productId, size) =>
        setItems((prev) =>
          prev.filter((p) => !sameLine(p, productId, size))
        ),
      setQty: (productId, size, qty) =>
        setItems((prev) =>
          prev
            .map((p) =>
              sameLine(p, productId, size)
                ? { ...p, qty: Math.max(1, Math.min(qty, p.stock)), }
                : p
            )
            .filter((p) => p.qty > 0)
        ),
      clear: () => {
        setItems([]);
        setCoupon(null);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, hydrated, stockUpdated, refreshCartStock, shippingMethod, coupon, today, doomIds]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
