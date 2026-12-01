"use client";

import { shippingMethods } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { DOOM } from "@/lib/doom";

export function ShippingMethodSelector({
  value,
  onChange,
  simple = false,
}: {
  value: string;
  onChange: (id: string) => void;
  // Temporary simple "Standard — Free" row, no dispatch/delivery line
  // (see simpleShipping in lib/doom.ts).
  simple?: boolean;
}) {
  return (
    <div>
      <h2 className="font-display text-xl text-navy">Shipping</h2>
      <div
        className={`mt-3 grid gap-3 ${
          shippingMethods.length > 1 ? "sm:grid-cols-2" : ""
        }`}
      >
        {shippingMethods.map((m) => {
          const selected = value === m.id;
          return (
            <button
              type="button"
              key={m.id}
              onClick={() => onChange(m.id)}
              className={`rounded-2xl border p-4 text-left transition-colors ${
                selected
                  ? "border-navy bg-navy/5"
                  : "border-line hover:border-navy/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-navy">
                  {simple ? DOOM.simpleShipping.label : m.label}
                </span>
                <span className="text-sm font-medium text-navy">
                  {simple && m.fee === 0
                    ? DOOM.simpleShipping.price
                    : m.fee === 0
                      ? "Free"
                      : formatPrice(m.fee)}
                </span>
              </div>
              {!simple && <p className="mt-1 text-xs text-ink/60">{m.eta}</p>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
