"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import OrgGate from "@/components/OrgGate";
import MoveList from "@/components/MoveList";
import { api } from "@/lib/api";
import type { ItemSummary, LocationSummary } from "@/lib/types";

export default function TransfersPage() {
  return (
    <OrgGate>
      <Transfers />
    </OrgGate>
  );
}

function Transfers() {
  const [items, setItems] = useState<ItemSummary[] | null>(null);
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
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

  const noPars = items !== null && items.every((i) => i.par === 0);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Move <span className="accent">stock</span>
          </h1>
          <p className="subtle">
            Top up locations that are below par from ones that have extra, before ordering more.
            Moves never take a location below its own par.
          </p>
        </div>
        <Link href="/activity?type=move" className="btn btn-ghost btn-sm">
          Move history →
        </Link>
      </div>

      {error && <p className="error-text">{error}</p>}

      {!items ? (
        <div className="card-grid">
          {[0, 1, 2].map((n) => (
            <div key={n} className="skeleton" />
          ))}
        </div>
      ) : noPars ? (
        <div className="empty">
          Set a par level for each location on your <Link href="/items">items</Link> to get move
          suggestions.
        </div>
      ) : (
        <MoveList items={items} locations={locations} onMoved={() => setVersion((v) => v + 1)} />
      )}
    </div>
  );
}
