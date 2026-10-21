"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];

export function OrderStatusSelect({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [saving, setSaving] = useState(false);

  const [note, setNote] = useState("");

  async function update(next: string) {
    if (
      next === "cancelled" &&
      !confirm("Cancel this order? If it was paid, its items go back in stock.")
    ) {
      return;
    }
    setValue(next);
    setSaving(true);
    setNote("");
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setSaving(false);
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      const notes = [];
      if (json.restocked) notes.push("Items put back in stock");
      if (json.deducted) notes.push("Items taken out of stock");
      if (json.emailed) notes.push("Shipping email sent to customer");
      setNote(notes.join(" · "));
      router.refresh();
    } else {
      setValue(status); // revert on failure
      setNote(json.error || "Couldn't update the status");
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <select
        value={value}
        disabled={saving}
        onChange={(e) => update(e.target.value)}
        className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-navy outline-none focus:border-navy disabled:opacity-50"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </option>
        ))}
      </select>
      {note && <span className="text-[11px] text-ink/50">{note}</span>}
    </span>
  );
}
