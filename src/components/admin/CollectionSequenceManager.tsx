"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Item = { id: string; name: string; productCount: number };

// Lets the owner set the order collections appear in on the homepage and in
// the nav's Collections menu, using up/down arrows. Saves automatically.
export function CollectionSequenceManager({ initial }: { initial: Item[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function persist(next: Item[]) {
    const prev = items;
    setItems(next);
    setSaving(true);
    setError("");
    const res = await fetch("/api/collections/order", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: next.map((i) => i.id) }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      setItems(prev);
      setError("Couldn't save the new order. Please try again.");
      return;
    }
    router.refresh();
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    persist(next);
  }

  return (
    <div className="rounded-2xl border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <div>
          <h2 className="font-display text-lg text-navy">Collection order</h2>
          <p className="text-xs text-ink/50">
            Order on the homepage and in the Collections menu. Best Sellers and
            Featured always show first.
          </p>
        </div>
        <span className="shrink-0 text-xs text-ink/50">
          {saving ? "Saving…" : `${items.length} collection${items.length !== 1 ? "s" : ""}`}
        </span>
      </div>

      {error && <p className="px-5 pt-3 text-sm text-red-600">{error}</p>}

      <ul>
        {items.map((it, i) => (
          <li
            key={it.id}
            className="flex items-center gap-3 border-b border-line px-5 py-2.5 last:border-b-0"
          >
            <span className="w-5 shrink-0 text-center text-xs text-ink/40">
              {i + 1}
            </span>
            <span className="flex-1 truncate text-sm text-navy">{it.name}</span>
            <span className="hidden shrink-0 text-xs text-ink/40 sm:inline">
              {it.productCount === 0
                ? "not on homepage — no visible products"
                : `${it.productCount} product${it.productCount !== 1 ? "s" : ""}`}
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0 || saving}
                aria-label={`Move ${it.name} up`}
                className="rounded-md border border-line px-2.5 py-1 text-sm text-navy hover:bg-mist disabled:opacity-30"
              >
                ↑
              </button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === items.length - 1 || saving}
                aria-label={`Move ${it.name} down`}
                className="rounded-md border border-line px-2.5 py-1 text-sm text-navy hover:bg-mist disabled:opacity-30"
              >
                ↓
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
