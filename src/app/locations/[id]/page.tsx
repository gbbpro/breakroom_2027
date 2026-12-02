"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import OrgGate from "@/components/OrgGate";
import { api } from "@/lib/api";
import { categoryIcon, formatQty, money } from "@/lib/categories";
import type { LocationInventory } from "@/lib/types";

export default function CountPage() {
  return (
    <OrgGate>
      <Count />
    </OrgGate>
  );
}

function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Count() {
  const { id } = useParams<{ id: string }>();
  const [location, setLocation] = useState<LocationInventory | null>(null);
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<LocationInventory>(`/api/locations/${id}/inventory`)
      .then((d) => {
        setLocation(d);
        const q: Record<number, string> = {};
        for (const inv of d.inventory) q[inv.itemId] = String(inv.quantity);
        setQuantities(q);
        setLastUpdated(d.countedAt);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const save = useCallback(async () => {
    setStatus("saving");
    setError(null);
    try {
      const updates = Object.entries(quantities).map(([itemId, qty]) => ({
        itemId: Number(itemId),
        quantity: parseFloat(qty) || 0,
      }));
      await api(`/api/locations/${id}/inventory`, { method: "PUT", body: { updates } });
      setLastUpdated(new Date().toISOString());
      setDirty(false);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch (e) {
      setError((e as Error).message);
      setStatus("idle");
    }
  }, [id, quantities]);

  const setQty = (itemId: number, val: string) => {
    if (val === "" || /^\d*\.?\d*$/.test(val)) {
      setQuantities((prev) => ({ ...prev, [itemId]: val }));
      setDirty(true);
    }
  };

  const step = (itemId: number, dir: 1 | -1) => {
    const current = parseFloat(quantities[itemId]) || 0;
    const next = Math.max(0, Math.round((current + dir * 0.25) * 100) / 100);
    setQty(itemId, String(next));
  };

  if (error && !location)
    return (
      <div className="page page-narrow">
        <p className="error-text">{error}</p>
        <Link href="/locations" className="btn btn-ghost btn-sm" style={{ marginTop: "1rem" }}>
          ← All locations
        </Link>
      </div>
    );

  if (!location)
    return (
      <div className="page page-narrow">
        <div className="skeleton" style={{ minHeight: 400 }} />
      </div>
    );

  const categories = [...new Set(location.inventory.map((inv) => inv.item.category))];
  const value = location.inventory.reduce(
    (sum, inv) => sum + (parseFloat(quantities[inv.itemId]) || 0) * inv.item.price,
    0,
  );

  const saveButton = (
    <button
      className={`btn ${status === "saved" ? "btn-success" : "btn-primary"}`}
      onClick={save}
      disabled={status === "saving"}
    >
      {status === "saving" ? "Saving…" : status === "saved" ? "✓ Saved" : "Save counts"}
    </button>
  );

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <div>
          <Link href="/locations" className="eyebrow" style={{ textDecoration: "none" }}>
            ← Locations
          </Link>
          <h1 className="page-title">{location.name}</h1>
          <p className="subtle">
            {lastUpdated ? `Last saved ${formatTimestamp(lastUpdated)}` : "Not counted yet"}
            {" · "}
            {money.format(value)} on hand
            {dirty && " · unsaved changes"}
          </p>
        </div>
        {location.inventory.length > 0 && saveButton}
      </div>

      {error && <p className="error-text" style={{ marginBottom: "1rem" }}>{error}</p>}

      {location.inventory.length === 0 ? (
        <div className="empty">
          No items are stocked here yet. <Link href="/items">Add or assign items →</Link>
        </div>
      ) : (
        <>
          {categories.map((cat) => (
            <section key={cat} className="count-group">
              <div className="count-group-head">
                <span aria-hidden>{categoryIcon(cat)}</span>
                <span className="field-label">{cat}</span>
              </div>
              {location.inventory
                .filter((inv) => inv.item.category === cat)
                .map((inv) => (
                  <div key={inv.itemId} className="count-row">
                    <label className="count-name" htmlFor={`qty-${inv.itemId}`}>
                      {inv.item.name}
                      <small>
                        {inv.par > 0 ? `Par ${formatQty(inv.par)} · ` : ""}
                        {money.format(inv.item.price)} each
                      </small>
                    </label>
                    <div className="count-ctrl">
                      <button
                        type="button"
                        className="btn-icon"
                        aria-label={`Decrease ${inv.item.name}`}
                        onClick={() => step(inv.itemId, -1)}
                      >
                        −
                      </button>
                      <input
                        id={`qty-${inv.itemId}`}
                        className="input"
                        type="number"
                        step="0.25"
                        min="0"
                        inputMode="decimal"
                        value={quantities[inv.itemId] ?? "0"}
                        onChange={(e) => setQty(inv.itemId, e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-icon"
                        aria-label={`Increase ${inv.item.name}`}
                        onClick={() => step(inv.itemId, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
            </section>
          ))}
          <div className="save-bar">{saveButton}</div>
        </>
      )}
    </div>
  );
}
