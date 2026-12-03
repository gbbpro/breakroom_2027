"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { categoryIcon, formatQty } from "@/lib/categories";
import type { ItemSummary, LocationSummary } from "@/lib/types";

type Side = { id: number; name: string; quantity: number; par: number };
type PlannedMove = {
  key: string;
  itemId: number;
  itemName: string;
  category: string;
  quantity: number;
  from: Side;
  to: Side;
};
type Drop = { id: number; name: string; moves: PlannedMove[] };
type Pickup = { id: number; name: string; units: number; count: number; drops: Drop[] };

const units = (n: number) => `${n} ${n === 1 ? "unit" : "units"}`;

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, undefined, { numeric: true });

/**
 * Suggested moves as pick lists: one card per location to collect from,
 * split by where each item is going.
 */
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
  const moves: PlannedMove[] = items.flatMap((item) => {
    const running = new Map(item.byLocation.map((b) => [b.locationId, b.quantity]));
    const par = new Map(item.byLocation.map((b) => [b.locationId, b.par]));
    return item.moves.map((m) => {
      const fromQty = running.get(m.fromLocationId) ?? 0;
      const toQty = running.get(m.toLocationId) ?? 0;
      running.set(m.fromLocationId, fromQty - m.quantity);
      running.set(m.toLocationId, toQty + m.quantity);
      return {
        key: `${item.id}-${m.fromLocationId}-${m.toLocationId}`,
        itemId: item.id,
        itemName: item.name,
        category: item.category,
        quantity: m.quantity,
        from: { id: m.fromLocationId, name: name(m.fromLocationId), quantity: fromQty, par: par.get(m.fromLocationId) ?? 0 },
        to: { id: m.toLocationId, name: name(m.toLocationId), quantity: toQty, par: par.get(m.toLocationId) ?? 0 },
      };
    });
  });

  const skipped = items
    .flatMap((item) =>
      item.orderInstead.map((locationId) => ({
        itemId: item.id,
        itemName: item.name,
        locationId,
        locationName: name(locationId),
      })),
    )
    .sort((a, b) => a.locationName.localeCompare(b.locationName) || a.itemName.localeCompare(b.itemName));
  const skippedList = skipped.length > 0 && <SkippedList skipped={skipped} onChanged={onMoved} />;

  if (moves.length === 0)
    return (
      <>
        <div className="empty">
          <span className="chip chip-ok">Balanced</span>
          <p>No moves needed. Nothing that&apos;s short can be covered from another location.</p>
        </div>
        {skippedList}
      </>
    );

  // Group by where the stock is collected, then by where it's delivered.
  const pickups = new Map<number, Pickup>();
  for (const m of moves) {
    let p = pickups.get(m.from.id);
    if (!p) pickups.set(m.from.id, (p = { id: m.from.id, name: m.from.name, units: 0, count: 0, drops: [] }));
    let d = p.drops.find((x) => x.id === m.to.id);
    if (!d) p.drops.push((d = { id: m.to.id, name: m.to.name, moves: [] }));
    d.moves.push(m);
    p.units += m.quantity;
    p.count += 1;
  }
  const sorted = [...pickups.values()].sort((a, b) => b.units - a.units || byName(a, b));
  for (const p of sorted) {
    p.drops.sort(byName);
    for (const d of p.drops)
      d.moves.sort((a, b) => a.category.localeCompare(b.category) || a.itemName.localeCompare(b.itemName));
  }

  return (
    <div className="pick-list">
      {sorted.length > 1 && (
        <nav className="pick-jump" aria-label="Jump to a pickup location">
          {sorted.map((p) => (
            <a key={p.id} href={`#pickup-${p.id}`} className="chip">
              {p.name} <b>{p.units}</b>
            </a>
          ))}
        </nav>
      )}
      {sorted.map((p) => (
        <PickupCard key={p.id} pickup={p} onMoved={onMoved} />
      ))}
      {skippedList}
    </div>
  );
}

function postMove(m: PlannedMove) {
  return api("/api/moves", {
    method: "POST",
    body: { itemId: m.itemId, fromLocationId: m.from.id, toLocationId: m.to.id, quantity: m.quantity },
  });
}

function setOrderInstead(itemId: number, locationId: number, orderInstead: boolean) {
  return api("/api/moves/skip", { method: "POST", body: { itemId, locationId, orderInstead } });
}

type Skipped = { itemId: number; itemName: string; locationId: number; locationName: string };

/** Moves someone skipped, with an undo for each. */
function SkippedList({ skipped, onChanged }: { skipped: Skipped[]; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const undo = async (s: Skipped) => {
    setBusy(`${s.itemId}-${s.locationId}`);
    setError(null);
    try {
      await setOrderInstead(s.itemId, s.locationId, false);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  };

  return (
    <section className="card skip-card">
      <div>
        <span className="field-label">Ordering instead of moving</span>
        <p className="subtle" style={{ margin: "0.15rem 0 0" }}>
          These are on the order list. They come back here once the location is counted at par,
          or if you undo.
        </p>
      </div>
      {error && <p className="error-text">{error}</p>}
      <ul className="pick-rows">
        {skipped.map((s) => {
          const key = `${s.itemId}-${s.locationId}`;
          return (
            <li key={key} className="pick-row skip-row">
              <div className="pick-item">
                <b>{s.itemName}</b>
                <small>for {s.locationName}</small>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => undo(s)}
                disabled={busy !== null}
              >
                {busy === key ? "…" : "↺ Undo"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PickupCard({ pickup, onMoved }: { pickup: Pickup; onMoved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const all = pickup.drops.flatMap((d) => d.moves);

  const markAll = async () => {
    if (!window.confirm(`Mark all ${pickup.count} moves from ${pickup.name} as done?`)) return;
    setBusy(true);
    setError(null);
    try {
      for (const m of all) await postMove(m);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
    onMoved();
  };

  return (
    <section className="card pick-card" id={`pickup-${pickup.id}`}>
      <div className="pick-head">
        <div>
          <span className="field-label">Collect from</span>
          <h3 className="card-title">{pickup.name}</h3>
          <p className="subtle">
            {pickup.count} {pickup.count === 1 ? "item" : "items"} · {units(pickup.units)} · to {pickup.drops.length}{" "}
            {pickup.drops.length === 1 ? "location" : "locations"}
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={markAll} disabled={busy}>
          {busy ? "Saving…" : "✓ Mark all moved"}
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}

      {pickup.drops.map((d) => (
        <div key={d.id} className="pick-drop">
          <div className="pick-drop-head">
            <span className="move-arrow" aria-hidden>→</span>
            <b>{d.name}</b>
            <small>{units(d.moves.reduce((n, m) => n + m.quantity, 0))}</small>
          </div>
          <ul className="pick-rows">
            {d.moves.map((m) => (
              <MoveRow key={m.key} move={m} disabled={busy} onMoved={onMoved} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function MoveRow({
  move: m,
  disabled,
  onMoved,
}: {
  move: PlannedMove;
  disabled: boolean;
  onMoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      onMoved();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const move = () => run(() => postMove(m));
  const skip = () => run(() => setOrderInstead(m.itemId, m.to.id, true));

  return (
    <li className="pick-row">
      <span className="pick-qty">{m.quantity}</span>
      <div className="pick-item">
        <b>
          <span aria-hidden>{categoryIcon(m.category)}</span> {m.itemName}
        </b>
        <small>
          <span>
            Here {formatQty(m.from.quantity)} → {formatQty(m.from.quantity - m.quantity)} / par{" "}
            {formatQty(m.from.par)}
          </span>
          <span className="sep"> · </span>
          <span>
            There {formatQty(m.to.quantity)} → {formatQty(m.to.quantity + m.quantity)} / par{" "}
            {formatQty(m.to.par)}
          </span>
        </small>
        {error && <span className="error-text">{error}</span>}
      </div>
      <div className="pick-actions">
        <button
          className="btn btn-ghost btn-sm"
          onClick={skip}
          disabled={busy || disabled}
          title={`Order ${m.itemName} for ${m.to.name} instead of moving it`}
          aria-label={`Skip: order ${m.itemName} for ${m.to.name} instead`}
        >
          Skip
        </button>
        <button
          className="btn btn-success btn-sm"
          onClick={move}
          disabled={busy || disabled}
          aria-label={`Mark ${m.quantity} ${m.itemName} moved to ${m.to.name}`}
        >
          {busy ? "…" : "✓ Moved"}
        </button>
      </div>
    </li>
  );
}
