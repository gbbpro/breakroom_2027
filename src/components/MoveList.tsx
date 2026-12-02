"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { categoryIcon, formatQty } from "@/lib/categories";
import type { ItemSummary, LocationSummary } from "@/lib/types";

/** Suggested moves as cards, each with a "Mark as moved" button. */
export default function MoveList({
  items,
  locations,
  onMoved,
}: {
  items: ItemSummary[];
  locations: LocationSummary[];
  onMoved: () => void;
}) {
  const name = (id: number) => locations.find((l) => l.id === id)?.name ?? "Unknown";
  // Show each move's before/after counts as if the earlier moves for the same
  // item had already been made, so a location giving twice reads 5 → 3 → 2.
  const moves = items.flatMap((item) => {
    const running = new Map(item.byLocation.map((b) => [b.locationId, b.quantity]));
    const par = new Map(item.byLocation.map((b) => [b.locationId, b.par]));
    return item.moves.map((m) => {
      const fromQty = running.get(m.fromLocationId) ?? 0;
      const toQty = running.get(m.toLocationId) ?? 0;
      running.set(m.fromLocationId, fromQty - m.quantity);
      running.set(m.toLocationId, toQty + m.quantity);
      return {
        item,
        quantity: m.quantity,
        key: `${item.id}-${m.fromLocationId}-${m.toLocationId}`,
        from: { id: m.fromLocationId, name: name(m.fromLocationId), quantity: fromQty, par: par.get(m.fromLocationId) ?? 0 },
        to: { id: m.toLocationId, name: name(m.toLocationId), quantity: toQty, par: par.get(m.toLocationId) ?? 0 },
      };
    });
  });

  if (moves.length === 0)
    return (
      <div className="empty">
        <span className="chip chip-ok">Balanced</span>
        <p>No moves needed. Nothing that&apos;s short can be covered from another location.</p>
      </div>
    );

  return (
    <div className="card-grid">
      {moves.map((m) => (
        <MoveCard
          key={m.key}
          itemId={m.item.id}
          itemName={m.item.name}
          category={m.item.category}
          quantity={m.quantity}
          from={m.from}
          to={m.to}
          onMoved={onMoved}
        />
      ))}
    </div>
  );
}

type Side = { id: number; name: string; quantity: number; par: number };

function MoveCard({
  itemId,
  itemName,
  category,
  quantity,
  from,
  to,
  onMoved,
}: {
  itemId: number;
  itemName: string;
  category: string;
  quantity: number;
  from: Side;
  to: Side;
  onMoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const move = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/api/moves", {
        method: "POST",
        body: { itemId, fromLocationId: from.id, toLocationId: to.id, quantity },
      });
      onMoved();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="card move-card">
      <div className="card-top">
        <div>
          <div className="card-title">{itemName}</div>
          <span className="chip" style={{ marginTop: "0.4rem" }}>
            {categoryIcon(category)} {category}
          </span>
        </div>
        <div className="move-qty">
          <b>{quantity}</b>
          <small>to move</small>
        </div>
      </div>
      <div className="move-route">
        <div>
          <small>From</small>
          <b>{from.name}</b>
          <span>
            {formatQty(from.quantity)} → {formatQty(from.quantity - quantity)}
            <em> / par {formatQty(from.par)}</em>
          </span>
        </div>
        <span className="move-arrow" aria-hidden>→</span>
        <div>
          <small>To</small>
          <b>{to.name}</b>
          <span>
            {formatQty(to.quantity)} → {formatQty(to.quantity + quantity)}
            <em> / par {formatQty(to.par)}</em>
          </span>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
      <div className="card-actions">
        <button className="btn btn-success btn-sm" onClick={move} disabled={busy}>
          {busy ? "Saving…" : "✓ Mark as moved"}
        </button>
      </div>
    </div>
  );
}
