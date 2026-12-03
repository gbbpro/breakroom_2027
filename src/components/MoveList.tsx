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

  // Quantities are what's on hand now; rows work out the after-move counts.
  const moves: PlannedMove[] = items.flatMap((item) => {
    const stock = new Map(item.byLocation.map((b) => [b.locationId, b]));
    return item.moves.map((m) => {
      const fromQty = stock.get(m.fromLocationId)?.quantity ?? 0;
      const toQty = stock.get(m.toLocationId)?.quantity ?? 0;
      const par = (id: number) => stock.get(id)?.par ?? 0;
      return {
        key: `${item.id}-${m.fromLocationId}-${m.toLocationId}`,
        itemId: item.id,
        itemName: item.name,
        category: item.category,
        quantity: m.quantity,
        from: { id: m.fromLocationId, name: name(m.fromLocationId), quantity: fromQty, par: par(m.fromLocationId) },
        to: { id: m.toLocationId, name: name(m.toLocationId), quantity: toQty, par: par(m.toLocationId) },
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

function postMove(m: PlannedMove, quantity: number) {
  return api("/api/moves", {
    method: "POST",
    body: { itemId: m.itemId, fromLocationId: m.from.id, toLocationId: m.to.id, quantity },
  });
}

/** A typed quantity if it's a whole number from 1 to max, otherwise null. */
function parseQty(value: string, max: number) {
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= max ? n : null;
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
  // Quantities someone typed over the suggestion, by move key.
  const [typed, setTyped] = useState<Record<string, string>>({});
  const all = pickup.drops.flatMap((d) => d.moves);
  const text = (m: PlannedMove) => typed[m.key] ?? String(m.quantity);
  const raw = (m: PlannedMove) => (/^\d+$/.test(text(m)) ? Number(text(m)) : 0);
  // The same item can go to several places; together they can't take more than is here.
  const others = (m: PlannedMove) =>
    all.filter((o) => o.itemId === m.itemId && o.key !== m.key).reduce((n, o) => n + raw(o), 0);
  const maxFor = (m: PlannedMove) => Math.floor(m.from.quantity + 1e-9) - others(m);
  const qty = (m: PlannedMove) => parseQty(text(m), maxFor(m));
  const sum = (moves: PlannedMove[]) => moves.reduce((n, m) => n + (qty(m) ?? 0), 0);
  const invalid = all.filter((m) => qty(m) === null);

  const setText = (m: PlannedMove, value: string) => {
    if (value === "" || /^\d+$/.test(value)) setTyped((t) => ({ ...t, [m.key]: value }));
  };
  const forget = (keys: string[]) =>
    setTyped((t) => Object.fromEntries(Object.entries(t).filter(([k]) => !keys.includes(k))));

  const markAll = async () => {
    if (invalid.length) {
      setError(`Fix the quantity for ${invalid.map((m) => m.itemName).join(", ")} first`);
      return;
    }
    if (!window.confirm(`Mark all ${pickup.count} moves from ${pickup.name} as done?`)) return;
    setBusy(true);
    setError(null);
    const done: string[] = [];
    try {
      for (const m of all) {
        await postMove(m, qty(m)!);
        done.push(m.key);
      }
    } catch (e) {
      setError((e as Error).message);
    }
    forget(done);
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
            {pickup.count} {pickup.count === 1 ? "item" : "items"} · {units(sum(all))} · to {pickup.drops.length}{" "}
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
            <small>{units(sum(d.moves))}</small>
          </div>
          <ul className="pick-rows">
            {d.moves.map((m) => (
              <MoveRow
                key={m.key}
                move={m}
                text={text(m)}
                quantity={qty(m)}
                max={maxFor(m)}
                leftHere={m.from.quantity - raw(m) - others(m)}
                onText={(v) => setText(m, v)}
                disabled={busy}
                onDone={() => {
                  forget([m.key]);
                  onMoved();
                }}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function MoveRow({
  move: m,
  text,
  quantity,
  max,
  leftHere,
  onText,
  disabled,
  onDone,
}: {
  move: PlannedMove;
  /** What's in the quantity box (defaults to the suggestion). */
  text: string;
  /** The parsed quantity, or null if it can't be moved. */
  quantity: number | null;
  /** Most that can go on this row, given the other rows for this item. */
  max: number;
  /** What the pickup location keeps after every move of this item from it. */
  leftHere: number;
  onText: (value: string) => void;
  disabled: boolean;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const move = () => {
    if (quantity === null) {
      setError(
        max < 1
          ? `${m.from.name} has nothing left after the other ${m.itemName} moves`
          : `Enter a whole number from 1 to ${max}`,
      );
      return;
    }
    run(() => postMove(m, quantity));
  };
  const q = quantity ?? 0;
  const changed = text !== String(m.quantity);
  const belowPar = leftHere < m.from.par - 1e-9;
  const skip = () => run(() => setOrderInstead(m.itemId, m.to.id, true));

  return (
    <li className="pick-row">
      <div className="pick-qty-box">
        <input
          className={`pick-qty${quantity === null ? " invalid" : ""}`}
          type="text"
          inputMode="numeric"
          value={text}
          onChange={(e) => onText(e.target.value)}
          onFocus={(e) => e.target.select()}
          disabled={busy || disabled}
          aria-label={`Quantity of ${m.itemName} to move to ${m.to.name} (suggested ${m.quantity})`}
        />
        {changed && (
          <button
            type="button"
            className="pick-qty-reset"
            onClick={() => onText(String(m.quantity))}
            title="Back to the suggested quantity"
          >
            sugg. {m.quantity}
          </button>
        )}
      </div>
      <div className="pick-item">
        <b>
          <span aria-hidden>{categoryIcon(m.category)}</span> {m.itemName}
        </b>
        <small>
          <span className={belowPar ? "warn" : undefined}>
            Here {formatQty(m.from.quantity)} → {formatQty(Math.max(0, leftHere))} / par{" "}
            {formatQty(m.from.par)}
            {belowPar && " · below par"}
          </span>
          <span className="sep"> · </span>
          <span>
            There {formatQty(m.to.quantity)} → {formatQty(m.to.quantity + q)} / par{" "}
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
          aria-label={`Mark ${q} ${m.itemName} moved to ${m.to.name}`}
        >
          {busy ? "…" : "✓ Moved"}
        </button>
      </div>
    </li>
  );
}
