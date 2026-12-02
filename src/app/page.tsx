"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useOrganization } from "@clerk/nextjs";
import OrgGate from "@/components/OrgGate";
import MoveList from "@/components/MoveList";
import { api } from "@/lib/api";
import { categoryIcon, formatQty, money } from "@/lib/categories";
import type { ItemSummary, LocationSummary } from "@/lib/types";

export default function Home() {
  return (
    <OrgGate>
      <Dashboard />
    </OrgGate>
  );
}

function Dashboard() {
  const { organization } = useOrganization();
  const [items, setItems] = useState<ItemSummary[] | null>(null);
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("All");
  const [tab, setTab] = useState<"overview" | "order">("overview");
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
    () => ["All", ...new Set((items ?? []).map((i) => i.category))],
    [items],
  );

  if (error) return <div className="page"><p className="error-text">{error}</p></div>;

  const all = items ?? [];
  const shown = category === "All" ? all : all.filter((i) => i.category === category);
  const orderItems = all.filter((i) => i.order > 0);
  const moveCount = all.reduce((n, i) => n + i.moves.length, 0);
  const belowPar = all.filter((i) => i.belowPar).length;
  const totalValue = all.reduce((s, i) => s + i.value, 0);
  const orderTotal = orderItems.reduce((s, i) => s + i.orderCost, 0);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">{organization?.name}</p>
          <h1 className="page-title">
            Inventory <span className="accent">overview</span>
          </h1>
          <p className="subtle">
            Totals across {locations.length} location{locations.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="field-label">Items tracked</span>
          <b>{items ? all.length : "–"}</b>
        </div>
        <div className={`stat ${belowPar ? "warn" : "ok"}`}>
          <span className="field-label">Below par</span>
          <b>{items ? belowPar : "–"}</b>
        </div>
        <div className={`stat${moveCount ? " ok" : ""}`}>
          <span className="field-label">Moves suggested</span>
          <b>{items ? moveCount : "–"}</b>
        </div>
        <div className="stat">
          <span className="field-label">Value on hand</span>
          <b>{items ? money.format(totalValue) : "–"}</b>
        </div>
        <div className="stat">
          <span className="field-label">Estimated order</span>
          <b>{items ? money.format(orderTotal) : "–"}</b>
        </div>
      </div>

      {locations.length > 0 && (
        <div className="loc-links">
          {locations.map((l) => (
            <Link key={l.id} href={`/locations/${l.id}`} className="btn btn-ghost btn-sm">
              Count {l.name} →
            </Link>
          ))}
        </div>
      )}

      <div className="tabs" role="tablist">
        <button
          className={`tab${tab === "overview" ? " active" : ""}`}
          onClick={() => setTab("overview")}
        >
          Overview
        </button>
        <button
          className={`tab${tab === "order" ? " active" : ""}`}
          onClick={() => setTab("order")}
        >
          Move &amp; order
          {moveCount > 0 && <span className="count ok">{moveCount}</span>}
          {orderItems.length > 0 && <span className="count">{orderItems.length}</span>}
        </button>
      </div>

      {!items ? (
        <div className="skeleton" style={{ minHeight: 320 }} />
      ) : all.length === 0 ? (
        <div className="empty">
          No items yet. <Link href="/items">Add your first item →</Link>
        </div>
      ) : tab === "overview" ? (
        <>
          <div className="filters">
            {categories.map((c) => (
              <button
                key={c}
                className={`filter${category === c ? " active" : ""}`}
                onClick={() => setCategory(c)}
              >
                {c === "All" ? "All" : `${categoryIcon(c)} ${c}`}
              </button>
            ))}
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  {locations.map((l) => (
                    <th key={l.id} className="num">{l.name}</th>
                  ))}
                  <th className="num">Total</th>
                  <th className="num">Par</th>
                  <th className="num">Unit price</th>
                  <th className="num">Value</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((item) => (
                  <tr key={item.id} className={item.belowPar ? "warn" : undefined}>
                    <td className="strong">{item.name}</td>
                    <td>
                      <span className="chip">
                        {categoryIcon(item.category)} {item.category}
                      </span>
                    </td>
                    {locations.map((l) => {
                      const entry = item.byLocation.find((b) => b.locationId === l.id);
                      if (!entry)
                        return (
                          <td key={l.id} className="num muted" title="Not stocked here">
                            ·
                          </td>
                        );
                      const short = entry.quantity < entry.par;
                      return (
                        <td
                          key={l.id}
                          className={`num${short ? " short" : entry.quantity ? "" : " muted"}`}
                        >
                          {formatQty(entry.quantity)}
                          {entry.par > 0 && <small> / {formatQty(entry.par)}</small>}
                        </td>
                      );
                    })}
                    <td className="num strong">
                      {item.belowPar ? (
                        <span className="chip chip-warn">{formatQty(item.total)}</span>
                      ) : (
                        formatQty(item.total)
                      )}
                    </td>
                    <td className="num muted">{item.par > 0 ? formatQty(item.par) : "—"}</td>
                    <td className="num">{money.format(item.price)}</td>
                    <td className="num">{money.format(item.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <section className="section">
            <h2 className="section-title">⇄ Move first</h2>
            <p className="subtle">
              Stock that&apos;s above par in one location and short in another.
            </p>
            <MoveList items={all} locations={locations} onMoved={() => setVersion((v) => v + 1)} />
          </section>

          <section className="section">
            <h2 className="section-title">Order</h2>
            <p className="subtle">What&apos;s still short after the moves above.</p>
            {orderItems.length === 0 ? (
              <div className="empty">
                <span className="chip chip-ok">Nothing to order</span>
                <p>Every location is at par, or can be once the moves are done.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Category</th>
                      <th className="num">On hand</th>
                      <th className="num">Total par</th>
                      <th className="num">Order qty</th>
                      <th className="num">Unit price</th>
                      <th className="num">Line cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderItems.map((item) => (
                      <tr key={item.id}>
                        <td className="strong">{item.name}</td>
                        <td>
                          <span className="chip">
                            {categoryIcon(item.category)} {item.category}
                          </span>
                        </td>
                        <td className="num">{formatQty(item.total)}</td>
                        <td className="num muted">{formatQty(item.par)}</td>
                        <td className="num strong">{item.order}</td>
                        <td className="num">{money.format(item.price)}</td>
                        <td className="num strong">{money.format(item.orderCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={6}>Estimated total</td>
                      <td className="num">{money.format(orderTotal)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
