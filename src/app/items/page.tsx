"use client";
import { useEffect, useMemo, useState } from "react";
import OrgGate from "@/components/OrgGate";
import { api } from "@/lib/api";
import { DEFAULT_CATEGORIES, categoryIcon, formatQty, money } from "@/lib/categories";
import type { ItemSummary, LocationSummary } from "@/lib/types";

export default function ItemsPage() {
  return (
    <OrgGate>
      <Items />
    </OrgGate>
  );
}

function Items() {
  const [items, setItems] = useState<ItemSummary[] | null>(null);
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [category, setCategory] = useState("All");

  const [version, setVersion] = useState(0);

  useEffect(() => {
    Promise.all([
      api<ItemSummary[]>("/api/items"),
      api<LocationSummary[]>("/api/locations"),
    ])
      .then(([its, locs]) => {
        setItems(its);
        setLocations(locs);
      })
      .catch((e) => setError(e.message));
  }, [version]);

  const categories = useMemo(
    () => [...new Set([...(items ?? []).map((i) => i.category), ...DEFAULT_CATEGORIES])],
    [items],
  );
  const filterOptions = ["All", ...new Set((items ?? []).map((i) => i.category))];
  const shown = (items ?? []).filter((i) => category === "All" || i.category === category);

  const done = () => {
    setEditingId(null);
    setVersion((v) => v + 1);
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Your <span className="accent">items</span>
          </h1>
          <p className="subtle">Tap a card to edit its name, category, price, and par level at each location.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditingId("new")}>
          + Add item
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      {items && items.length > 0 && (
        <div className="filters">
          {filterOptions.map((c) => (
            <button
              key={c}
              className={`filter${category === c ? " active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c === "All" ? "All" : `${categoryIcon(c)} ${c}`}
            </button>
          ))}
        </div>
      )}

      <datalist id="category-options">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      <div className="card-grid">
        {!items &&
          [0, 1, 2, 3].map((n) => <div key={n} className="skeleton" />)}

        {editingId === "new" && (
          <ItemEditor
            locations={locations}
            defaultCategory={category === "All" ? "" : category}
            onCancel={() => setEditingId(null)}
            onSaved={done}
          />
        )}

        {shown.map((item) =>
          editingId === item.id ? (
            <ItemEditor
              key={item.id}
              item={item}
              locations={locations}
              onCancel={() => setEditingId(null)}
              onSaved={done}
            />
          ) : (
            <ItemCard
              key={item.id}
              item={item}
              locations={locations}
              onEdit={() => setEditingId(item.id)}
            />
          ),
        )}

        {items && editingId !== "new" && (
          <button className="card-add" onClick={() => setEditingId("new")}>
            <span className="plus">+</span>
            Add item
          </button>
        )}
      </div>
    </div>
  );
}

function ItemCard({
  item,
  locations,
  onEdit,
}: {
  item: ItemSummary;
  locations: LocationSummary[];
  onEdit: () => void;
}) {
  const stockedAt = locations.filter((l) => item.locationIds.includes(l.id));
  return (
    <button className={`card clickable${item.belowPar ? " warn" : ""}`} onClick={onEdit}>
      <div className="card-top">
        <div>
          <div className="card-title">{item.name}</div>
          <span className="chip" style={{ marginTop: "0.4rem" }}>
            {categoryIcon(item.category)} {item.category}
          </span>
        </div>
        {item.belowPar ? (
          <span className="chip chip-warn">Below par</span>
        ) : item.par > 0 ? (
          <span className="chip chip-ok">Stocked</span>
        ) : null}
      </div>
      <div className="card-stats">
        <div className="card-stat">
          <b>{formatQty(item.total)}</b>
          <small>On hand</small>
        </div>
        <div className="card-stat">
          <b>{item.par > 0 ? formatQty(item.par) : "—"}</b>
          <small>Total par</small>
        </div>
        <div className="card-stat">
          <b>{money.format(item.price)}</b>
          <small>Unit price</small>
        </div>
      </div>
      {stockedAt.length === 0 ? (
        <p className="subtle" style={{ margin: 0, fontSize: "0.9rem" }}>
          Not stocked at any location
        </p>
      ) : (
        <ul className="loc-stock">
          {stockedAt.map((l) => {
            const b = item.byLocation.find((x) => x.locationId === l.id)!;
            const short = b.quantity < b.par;
            return (
              <li key={l.id} className={short ? "short" : undefined}>
                <span>{l.name}</span>
                <span>
                  {formatQty(b.quantity)}
                  <small> / {formatQty(b.par)}</small>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {item.moves.length > 0 && (
        <p className="move-hint">
          ⇄ {item.moves.length === 1 ? "A move" : `${item.moves.length} moves`} can cover this
          {item.order > 0 ? `, still order ${item.order}` : ""}
        </p>
      )}
    </button>
  );
}

function ItemEditor({
  item,
  locations,
  defaultCategory = "",
  onCancel,
  onSaved,
}: {
  item?: ItemSummary;
  locations: LocationSummary[];
  defaultCategory?: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState(item?.category ?? defaultCategory);
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [locationIds, setLocationIds] = useState<number[]>(
    item?.locationIds ?? locations.map((l) => l.id),
  );
  // Par level per location, as typed.
  const [pars, setPars] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      (item?.byLocation ?? []).map((b) => [b.locationId, b.par ? String(b.par) : ""]),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const removed = item ? item.locationIds.filter((id) => !locationIds.includes(id)) : [];
  const removedWithStock = item
    ? item.byLocation.filter((b) => removed.includes(b.locationId) && b.quantity > 0)
    : [];

  const toggle = (id: number) =>
    setLocationIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = {
        name,
        category,
        price: price === "" ? 0 : Number(price),
        locations: locationIds.map((locationId) => ({
          locationId,
          par: pars[locationId] ? Number(pars[locationId]) : 0,
        })),
      };
      if (item) await api(`/api/items/${item.id}`, { method: "PATCH", body });
      else await api("/api/items", { method: "POST", body });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!item) return;
    setBusy(true);
    try {
      await api(`/api/items/${item.id}`, { method: "DELETE" });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form className="card editing" onSubmit={save}>
      <div className="eyebrow">{item ? "Edit item" : "New item"}</div>
      <div className="field">
        <label htmlFor="item-name">Name</label>
        <input
          id="item-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Dark Roast"
          autoFocus
          required
          maxLength={80}
        />
      </div>
      <div className="field">
        <label htmlFor="item-category">Category</label>
        <input
          id="item-category"
          className="input"
          list="category-options"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Pick or type a new one"
          required
          maxLength={80}
        />
      </div>
      <div className="field">
        <label htmlFor="item-price">Unit price</label>
        <div className="input-prefix">
          <span>$</span>
          <input
            id="item-price"
            className="input"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
          />
        </div>
      </div>
      {locations.length > 0 && (
        <div className="field">
          <div className="par-head">
            <span className="field-label">Stocked at</span>
            <span className="field-label">Par</span>
          </div>
          <div className="par-list">
            {locations.map((l) => {
              const on = locationIds.includes(l.id);
              return (
                <div key={l.id} className="par-row">
                  <label className={`check${on ? " on" : ""}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(l.id)} />
                    {l.name}
                  </label>
                  <input
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    aria-label={`Par at ${l.name}`}
                    placeholder="0"
                    disabled={!on}
                    value={on ? (pars[l.id] ?? "") : ""}
                    onChange={(e) => setPars((p) => ({ ...p, [l.id]: e.target.value }))}
                  />
                </div>
              );
            })}
          </div>
          {removedWithStock.length > 0 && (
            <p className="error-text" style={{ fontSize: "0.85rem" }}>
              Unchecking a location clears this item&apos;s count there.
            </p>
          )}
        </div>
      )}

      {error && <p className="error-text">{error}</p>}

      <div className="card-actions">
        {item &&
          (confirmDelete ? (
            <button type="button" className="btn btn-danger btn-sm" onClick={remove} disabled={busy}>
              Confirm delete
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmDelete(true)}
              disabled={busy}
            >
              Delete
            </button>
          ))}
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "Saving…" : item ? "Save" : "Add item"}
        </button>
      </div>
    </form>
  );
}
