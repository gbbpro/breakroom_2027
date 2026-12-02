"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import OrgGate from "@/components/OrgGate";
import { api } from "@/lib/api";
import { money } from "@/lib/categories";
import type { LocationSummary } from "@/lib/types";

export default function LocationsPage() {
  return (
    <OrgGate>
      <Locations />
    </OrgGate>
  );
}

function Locations() {
  const [locations, setLocations] = useState<LocationSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);

  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<LocationSummary[]>("/api/locations")
      .then(setLocations)
      .catch((e) => setError(e.message));
  }, [version]);

  const done = () => {
    setEditingId(null);
    setVersion((v) => v + 1);
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Your <span className="accent">locations</span>
          </h1>
          <p className="subtle">Each breakroom, kitchen or supply closet you count.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditingId("new")}>
          + Add location
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="card-grid">
        {!locations && [0, 1, 2].map((n) => <div key={n} className="skeleton" />)}

        {editingId === "new" && (
          <LocationEditor onCancel={() => setEditingId(null)} onSaved={done} />
        )}

        {locations?.map((loc) =>
          editingId === loc.id ? (
            <LocationEditor
              key={loc.id}
              location={loc}
              onCancel={() => setEditingId(null)}
              onSaved={done}
            />
          ) : (
            <LocationCard key={loc.id} location={loc} onEdit={() => setEditingId(loc.id)} />
          ),
        )}

        {locations && editingId !== "new" && (
          <button className="card-add" onClick={() => setEditingId("new")}>
            <span className="plus">+</span>
            Add location
          </button>
        )}
      </div>
    </div>
  );
}

function formatDate(iso: string | null) {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function LocationCard({ location, onEdit }: { location: LocationSummary; onEdit: () => void }) {
  return (
    <div className="card">
      <div className="card-top">
        <div className="card-title">{location.name}</div>
        <button className="btn btn-ghost btn-sm" onClick={onEdit}>
          Edit
        </button>
      </div>
      <div className="card-stats two">
        <div className="card-stat">
          <b>{location.itemCount}</b>
          <small>Items</small>
        </div>
        <div className="card-stat">
          <b>{money.format(location.value)}</b>
          <small>On hand</small>
        </div>
      </div>
      <p className="subtle" style={{ margin: 0, fontSize: "0.9rem" }}>
        Last counted: {formatDate(location.lastCounted)}
      </p>
      <div className="card-actions">
        <Link href={`/locations/${location.id}`} className="btn btn-primary btn-sm">
          Count inventory →
        </Link>
      </div>
    </div>
  );
}

function LocationEditor({
  location,
  onCancel,
  onSaved,
}: {
  location?: LocationSummary;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(location?.name ?? "");
  const [addAllItems, setAddAllItems] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (location)
        await api(`/api/locations/${location.id}`, { method: "PATCH", body: { name } });
      else await api("/api/locations", { method: "POST", body: { name, addAllItems } });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!location) return;
    setBusy(true);
    try {
      await api(`/api/locations/${location.id}`, { method: "DELETE" });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form className="card editing" onSubmit={save}>
      <div className="eyebrow">{location ? "Edit location" : "New location"}</div>
      <div className="field">
        <label htmlFor="loc-name">Name</label>
        <input
          id="loc-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. 2nd Floor Kitchen"
          autoFocus
          required
          maxLength={80}
        />
      </div>
      {!location && (
        <label className={`check${addAllItems ? " on" : ""}`} style={{ alignSelf: "flex-start" }}>
          <input
            type="checkbox"
            checked={addAllItems}
            onChange={(e) => setAddAllItems(e.target.checked)}
          />
          Stock all existing items here
        </label>
      )}
      {location && confirmDelete && (
        <p className="error-text" style={{ fontSize: "0.9rem" }}>
          This deletes the location and its counts. Items stay.
        </p>
      )}
      {error && <p className="error-text">{error}</p>}
      <div className="card-actions">
        {location &&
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
          {busy ? "Saving…" : location ? "Save" : "Add location"}
        </button>
      </div>
    </form>
  );
}
