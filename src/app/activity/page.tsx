"use client";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import OrgGate from "@/components/OrgGate";
import { api } from "@/lib/api";
import { formatQty } from "@/lib/categories";
import type { ActivityEntry } from "@/lib/types";

export default function ActivityPage() {
  return (
    <OrgGate>
      <Suspense>
        <Activity />
      </Suspense>
    </OrgGate>
  );
}

type Filter = "all" | "count" | "move";

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Activity() {
  const params = useSearchParams();
  const initial = params.get("type");
  const [filter, setFilter] = useState<Filter>(
    initial === "count" || initial === "move" ? initial : "all",
  );
  const [entries, setEntries] = useState<ActivityEntry[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const url = useCallback(
    (before?: number) => {
      const q = new URLSearchParams();
      if (filter !== "all") q.set("type", filter);
      if (before) q.set("before", String(before));
      return `/api/activity?${q}`;
    },
    [filter],
  );

  useEffect(() => {
    api<{ entries: ActivityEntry[]; hasMore: boolean }>(url())
      .then((d) => {
        setEntries(d.entries);
        setHasMore(d.hasMore);
      })
      .catch((e) => setError(e.message));
  }, [url]);

  const loadMore = async () => {
    if (!entries?.length) return;
    setLoadingMore(true);
    try {
      const d = await api<{ entries: ActivityEntry[]; hasMore: boolean }>(
        url(entries[entries.length - 1].id),
      );
      setEntries([...entries, ...d.entries]);
      setHasMore(d.hasMore);
    } catch (e) {
      setError((e as Error).message);
    }
    setLoadingMore(false);
  };

  const choose = (f: Filter) => {
    setEntries(null);
    setFilter(f);
  };

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Activity <span className="accent">log</span>
          </h1>
          <p className="subtle">Every count, move and skipped move, with who did it and when.</p>
        </div>
      </div>

      <div className="filters">
        {(
          [
            ["all", "All"],
            ["count", "Counts"],
            ["move", "Moves"],
          ] as const
        ).map(([f, label]) => (
          <button
            key={f}
            className={`filter${filter === f ? " active" : ""}`}
            onClick={() => choose(f)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="error-text">{error}</p>}

      {!entries ? (
        <div className="skeleton" style={{ minHeight: 300 }} />
      ) : entries.length === 0 ? (
        <div className="empty">Nothing here yet. Counts and moves will show up as people save them.</div>
      ) : (
        <>
          <ul className="activity">
            {entries.map((e) => (
              <li key={e.id} className="activity-entry">
                {e.type === "skip" ? (
                  <>
                    <span className="activity-icon skip" aria-hidden>⤼</span>
                    <p>
                      <b>{e.userName}</b> chose to order <b>{e.itemName}</b> for{" "}
                      {e.locationName} instead of moving it
                    </p>
                    <p className="activity-meta">{formatWhen(e.createdAt)}</p>
                  </>
                ) : e.type === "move" ? (
                  <>
                    <span className="activity-icon move" aria-hidden>⇄</span>
                    <p>
                      <b>{e.userName}</b> moved <b>{formatQty(e.quantity ?? 0)} {e.itemName}</b>{" "}
                      from {e.locationName} to {e.toLocationName}
                    </p>
                    <p className="activity-meta">{formatWhen(e.createdAt)}</p>
                  </>
                ) : (
                  <>
                    <span className="activity-icon" aria-hidden>✎</span>
                    <p>
                      <b>{e.userName}</b> counted <b>{e.locationName}</b>
                      {e.changes && e.changes.length === 0 && " (no changes)"}
                    </p>
                    <p className="activity-meta">
                      {formatWhen(e.createdAt)}
                      {e.changes && e.changes.length > 0 &&
                        ` · ${e.changes.length} item${e.changes.length === 1 ? "" : "s"} changed`}
                    </p>
                    {e.changes && e.changes.length > 0 && (
                      <ul className="activity-changes">
                        {e.changes.map((c, i) => (
                          <li key={i}>
                            {c.itemName}: {formatQty(c.before)} → {formatQty(c.after)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="save-bar" style={{ justifyContent: "center" }}>
              <button className="btn btn-ghost" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load older"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
