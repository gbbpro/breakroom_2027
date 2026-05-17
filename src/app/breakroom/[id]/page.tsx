"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";

const CATEGORY_ICONS: Record<string, string> = {
  Coffee: "☕",
  Supplies: "🍽️",
  Sweeteners: "🍬",
  Tea: "🫖",
  Creamer: "🥛",
};

type InventoryEntry = {
  id: number;
  itemId: number;
  quantity: number;
  updatedAt: string;
  item: { id: number; name: string; category: string };
};

type Breakroom = {
  id: number;
  name: string;
  inventory: InventoryEntry[];
};

function formatTimestamp(iso: string) {
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(2);
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${mm}/${dd}/${yy} — ${hh}:${min}`;
}

export default function BreakroomPage() {
  const params = useParams();
  const id = params.id as string;
  const [breakroom, setBreakroom] = useState<Breakroom | null>(null);
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/inventory/breakroom/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.inventory) return;
        setBreakroom(d);
        const q: Record<number, string> = {};
        let latest: string | null = null;
        d.inventory.forEach((inv: InventoryEntry) => {
          q[inv.itemId] = String(inv.quantity);
          if (!latest || inv.updatedAt > latest) latest = inv.updatedAt;
        });
        setQuantities(q);
        setLastUpdated(latest);
        setLoading(false);
      });
  }, [id]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    const updates = Object.entries(quantities).map(([itemId, qty]) => ({
      itemId: parseInt(itemId),
      quantity: parseFloat(qty) || 0,
    }));
    const res = await fetch(`/api/inventory/breakroom/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updates }),
    });
    if (res.ok) {
      const now = new Date().toISOString();
      setLastUpdated(now);
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [id, quantities]);

  const updateQty = (itemId: number, val: string) => {
    if (val === "" || /^\d*\.?\d*$/.test(val)) {
      setQuantities((prev) => ({ ...prev, [itemId]: val }));
    }
  };

  const stepQty = (itemId: number, dir: 1 | -1) => {
    const current = parseFloat(quantities[itemId]) || 0;
    const next = Math.max(0, Math.round((current + dir * 0.25) * 100) / 100);
    setQuantities((prev) => ({ ...prev, [itemId]: String(next) }));
  };

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "60vh",
          color: "#9e9890",
          fontFamily: "DM Mono, monospace",
        }}
      >
        Loading...
      </div>
    );

  const allCategories = [
    ...new Set(breakroom!.inventory.map((inv) => inv.item.category)),
  ];
  const byCategory = allCategories.map((cat) => ({
    category: cat,
    items: breakroom!.inventory.filter((inv) => inv.item.category === cat),
  }));

  return (
    <div style={{ maxWidth: "700px", margin: "0 auto", padding: "1rem" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: "1.5rem",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "clamp(1.4rem, 4vw, 2rem)",
              fontWeight: 800,
              color: "#f5f0e8",
              margin: 0,
            }}
          >
            {breakroom?.name}
          </h1>
          {lastUpdated && (
            <p
              style={{
                color: "#5c5a55",
                marginTop: "0.3rem",
                fontFamily: "DM Mono, monospace",
                fontSize: "0.72rem",
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
              }}
            >
              <span style={{ color: "#3d3b37" }}>⏱</span>
              Last saved:{" "}
              <span style={{ color: "#9e9890" }}>
                {formatTimestamp(lastUpdated)}
              </span>
            </p>
          )}
          <p
            style={{
              color: "#9e9890",
              marginTop: "0.2rem",
              fontFamily: "DM Mono, monospace",
              fontSize: "0.72rem",
            }}
          >
            Tap +/− or type to update counts
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            background: saved ? "#4a8c6a" : "#d4a843",
            color: "#0f0e0c",
            fontFamily: "Syne, sans-serif",
            fontWeight: 700,
            fontSize: "0.8rem",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            padding: "0.7rem 1.5rem",
            borderRadius: "8px",
            border: "none",
            cursor: saving ? "not-allowed" : "pointer",
            transition: "all 0.2s",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {saving ? "Saving..." : saved ? "✓ Saved!" : "Save Changes"}
        </button>
      </div>

      {/* Categories */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {byCategory.map(({ category, items }) => (
          <div
            key={category}
            style={{
              background: "#1a1916",
              border: "1px solid #2e2c29",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "0.75rem 1rem",
                borderBottom: "1px solid #2e2c29",
                background: "#242220",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <span>{CATEGORY_ICONS[category] || "📁"}</span>
              <span
                style={{
                  fontFamily: "Syne, sans-serif",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#9e9890",
                }}
              >
                {category}
              </span>
            </div>
            {items.map((inv, i) => (
              <div
                key={inv.itemId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.75rem 1rem",
                  gap: "0.75rem",
                  borderBottom:
                    i < items.length - 1 ? "1px solid #2e2c29" : "none",
                  background:
                    i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                }}
              >
                <span
                  style={{
                    fontFamily: "DM Mono, monospace",
                    fontSize: "0.85rem",
                    color: "#f5f0e8",
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {inv.item.name}
                </span>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    flexShrink: 0,
                  }}
                >
                  <button
                    onClick={() => stepQty(inv.itemId, -1)}
                    style={qtyBtnStyle}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    inputMode="decimal"
                    value={quantities[inv.itemId] ?? "0"}
                    onChange={(e) => updateQty(inv.itemId, e.target.value)}
                    style={{
                      background: "#0f0e0c",
                      border: "1px solid #3d3b37",
                      color: "#f5f0e8",
                      fontFamily: "DM Mono, monospace",
                      fontSize: "1rem",
                      textAlign: "center",
                      padding: "0.35rem 0.25rem",
                      borderRadius: "6px",
                      width: "64px",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={() => stepQty(inv.itemId, 1)}
                    style={qtyBtnStyle}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: "1.5rem",
          display: "flex",
          justifyContent: "flex-end",
          paddingBottom: "2rem",
        }}
      >
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            background: saved ? "#4a8c6a" : "#d4a843",
            color: "#0f0e0c",
            fontFamily: "Syne, sans-serif",
            fontWeight: 700,
            fontSize: "0.8rem",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            padding: "0.7rem 1.8rem",
            borderRadius: "8px",
            border: "none",
            cursor: saving ? "not-allowed" : "pointer",
            transition: "all 0.2s",
          }}
        >
          {saving ? "Saving..." : saved ? "✓ Saved!" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

const qtyBtnStyle: React.CSSProperties = {
  background: "#242220",
  border: "1px solid #3d3b37",
  color: "#9e9890",
  width: "36px",
  height: "36px",
  borderRadius: "6px",
  cursor: "pointer",
  fontSize: "1.2rem",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  transition: "all 0.15s",
  fontFamily: "DM Mono, monospace",
  flexShrink: 0,
};
