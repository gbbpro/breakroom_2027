"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const CATEGORIES = ["Coffee", "Supplies", "Sweeteners", "Tea", "Creamer"];
const CATEGORY_ICONS: Record<string, string> = {
  Coffee: "☕",
  Supplies: "🍽️",
  Sweeteners: "🍬",
  Tea: "🫖",
  Creamer: "🥛",
};

type Breakroom = { id: number; name: string };
type ItemTotal = {
  id: number;
  name: string;
  category: string;
  par: number;
  total: number;
  order: number;
  belowPar: boolean;
  byBreakroom: {
    breakroomId: number;
    breakroomName: string;
    quantity: number;
  }[];
};

export default function Dashboard() {
  const [data, setData] = useState<ItemTotal[]>([]);
  const [breakrooms, setBreakrooms] = useState<Breakroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeTab, setActiveTab] = useState<"overview" | "order">("overview");

  useEffect(() => {
    Promise.all([
      fetch("/api/inventory/totals").then((r) => r.json()),
      fetch("/api/breakrooms").then((r) => r.json()),
    ]).then(([totals, brs]) => {
      if (Array.isArray(totals)) setData(totals);
      if (Array.isArray(brs)) setBreakrooms(brs);
      setLoading(false);
    });
  }, []);

  const categories = ["All", ...CATEGORIES];
  const belowParCount = data.filter((i) => i.belowPar).length;
  const orderItems = data.filter((i) => i.order > 0);

  let filtered =
    activeCategory === "All"
      ? data
      : data.filter((i) => i.category === activeCategory);

  const tabStyle = (active: boolean): React.CSSProperties => ({
    fontFamily: "Syne, sans-serif",
    fontWeight: 700,
    fontSize: "0.78rem",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    padding: "0.55rem 1.2rem",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    transition: "all 0.15s",
    background: active ? "#d4a843" : "transparent",
    color: active ? "#0f0e0c" : "#9e9890",
  });

  // Skeleton shimmer
  const shimmerCSS = `@keyframes shimmer { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }`;

  return (
    <div style={{ maxWidth: "1500px", margin: "0 auto", padding: "1.25rem" }}>
      {/* Header */}
      <style>{shimmerCSS}</style>
      <div
        style={{
          marginBottom: "1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "1rem",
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
            Inventory <span style={{ color: "#d4a843" }}>Overview</span>
          </h1>
          <p
            style={{
              color: "#9e9890",
              marginTop: "0.25rem",
              fontFamily: "DM Mono, monospace",
              fontSize: "0.75rem",
            }}
          >
            Total counts across all {breakrooms.length} breakrooms
          </p>
        </div>
      </div>

      {/* Quick links */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          marginBottom: "1.25rem",
          flexWrap: "wrap",
        }}
      >
        {breakrooms.map((br) => (
          <Link
            key={br.id}
            href={`/breakroom/${br.id}`}
            style={{ textDecoration: "none" }}
          >
            <div
              style={{
                background: "#1a1916",
                border: "1px solid #3d3b37",
                borderRadius: "8px",
                padding: "0.5rem 1rem",
                color: "#f5f0e8",
                fontFamily: "Syne, sans-serif",
                fontWeight: 600,
                fontSize: "0.8rem",
              }}
            >
              {br.name} →
            </div>
          </Link>
        ))}
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: "0.35rem",
          marginBottom: "1.25rem",
          background: "#1a1916",
          padding: "0.4rem",
          borderRadius: "10px",
          border: "1px solid #2e2c29",
          width: "fit-content",
        }}
      >
        <button
          style={tabStyle(activeTab === "overview")}
          onClick={() => setActiveTab("overview")}
        >
          📊 Overview
        </button>
        <button
          style={tabStyle(activeTab === "order")}
          onClick={() => setActiveTab("order")}
        >
          🛒 Order List
          {belowParCount > 0 && (
            <span
              style={{
                marginLeft: "0.5rem",
                background:
                  activeTab === "order" ? "rgba(0,0,0,0.2)" : "#8c4a4a",
                color: activeTab === "order" ? "#0f0e0c" : "#f5f0e8",
                fontFamily: "DM Mono, monospace",
                fontSize: "0.65rem",
                fontWeight: 700,
                padding: "0.1rem 0.45rem",
                borderRadius: "10px",
              }}
            >
              {belowParCount}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Skeleton quick links */}
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <div
                key={n}
                style={{
                  ...skeletonStyle,
                  width: "100px",
                  height: "36px",
                  borderRadius: "8px",
                }}
              />
            ))}
          </div>
          {/* Skeleton tabs */}
          <div
            style={{ display: "flex", gap: "0.35rem", width: "fit-content" }}
          >
            <div
              style={{
                ...skeletonStyle,
                width: "120px",
                height: "38px",
                borderRadius: "8px",
              }}
            />
            <div
              style={{
                ...skeletonStyle,
                width: "140px",
                height: "38px",
                borderRadius: "8px",
              }}
            />
          </div>
          {/* Skeleton table */}
          <div
            style={{
              background: "#1a1916",
              border: "1px solid #2e2c29",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            {/* Header row */}
            <div
              style={{
                display: "flex",
                gap: "1rem",
                padding: "0.75rem 1rem",
                borderBottom: "1px solid #2e2c29",
                background: "#242220",
              }}
            >
              {[180, 120, 60, 60, 60, 60, 60, 60, 60, 60].map((w, i) => (
                <div
                  key={i}
                  style={{
                    ...skeletonStyle,
                    width: w,
                    height: "14px",
                    borderRadius: "4px",
                    flexShrink: 0,
                  }}
                />
              ))}
            </div>
            {/* Body rows */}
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: "1rem",
                  padding: "0.65rem 1rem",
                  borderBottom: "1px solid #2e2c29",
                  background:
                    i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                }}
              >
                {[180, 120, 60, 60, 60, 60, 60, 60, 60, 60].map((w, j) => (
                  <div
                    key={j}
                    style={{
                      ...skeletonStyle,
                      width: w,
                      height: "14px",
                      borderRadius: "4px",
                      flexShrink: 0,
                      opacity: 0.6,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : activeTab === "order" ? (
        /* ORDER LIST TAB */
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
            maxWidth: "700px",
            margin: "0 auto",
          }}
        >
          {orderItems.length === 0 ? (
            <div
              style={{
                background: "#1a1916",
                border: "1px solid #2e2c29",
                borderRadius: "12px",
                padding: "3rem",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2rem", marginBottom: "0.75rem" }}>✓</div>
              <p
                style={{
                  fontFamily: "Syne, sans-serif",
                  fontWeight: 700,
                  fontSize: "1rem",
                  color: "#4a8c6a",
                  margin: 0,
                }}
              >
                All stocked up!
              </p>
              <p
                style={{
                  fontFamily: "DM Mono, monospace",
                  fontSize: "0.78rem",
                  color: "#5c5a55",
                  marginTop: "0.4rem",
                }}
              >
                No items are below par level.
              </p>
            </div>
          ) : (
            <>
              {/* Summary bar */}
              <div
                style={{
                  background: "rgba(140,74,74,0.1)",
                  border: "1px solid #8c4a4a",
                  borderRadius: "10px",
                  padding: "0.85rem 1.25rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <span
                  style={{
                    fontFamily: "DM Mono, monospace",
                    fontSize: "0.82rem",
                    color: "#c47a7a",
                  }}
                >
                  ⚠ <strong>{orderItems.length}</strong> item
                  {orderItems.length !== 1 ? "s" : ""} need to be ordered
                </span>
                <button
                  onClick={() => {
                    const lines = orderItems
                      .map((i) => `${i.name}: ${Math.ceil(i.order)}`)
                      .join("\n");
                    navigator.clipboard.writeText(lines);
                  }}
                  style={{
                    background: "transparent",
                    color: "#9e9890",
                    border: "1px solid #3d3b37",
                    fontFamily: "Syne, sans-serif",
                    fontWeight: 700,
                    fontSize: "0.68rem",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    padding: "0.35rem 0.8rem",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  📋 Copy List
                </button>
              </div>

              {/* Grouped by category */}
              {CATEGORIES.map((cat) => {
                const catItems = orderItems.filter((i) => i.category === cat);
                if (catItems.length === 0) return null;
                return (
                  <div
                    key={cat}
                    style={{
                      background: "#1a1916",
                      border: "1px solid #2e2c29",
                      borderRadius: "12px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "0.75rem 1.25rem",
                        borderBottom: "1px solid #2e2c29",
                        background: "#242220",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <span>{CATEGORY_ICONS[cat]}</span>
                      <span
                        style={{
                          fontFamily: "Syne, sans-serif",
                          fontWeight: 700,
                          fontSize: "0.72rem",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: "#9e9890",
                        }}
                      >
                        {cat}
                      </span>
                      <span
                        style={{
                          marginLeft: "auto",
                          fontFamily: "DM Mono, monospace",
                          fontSize: "0.7rem",
                          color: "#5c5a55",
                        }}
                      >
                        {catItems.length} item{catItems.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                    {catItems.map((item, i) => (
                      <div
                        key={item.id}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr auto auto auto",
                          alignItems: "center",
                          gap: "1rem",
                          padding: "0.85rem 1.25rem",
                          borderBottom:
                            i < catItems.length - 1
                              ? "1px solid #2e2c29"
                              : "none",
                          background:
                            i % 2 === 0
                              ? "transparent"
                              : "rgba(255,255,255,0.01)",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "0.88rem",
                            color: "#f5f0e8",
                          }}
                        >
                          {item.name}
                        </span>
                        <span
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "0.75rem",
                            color: "#5c5a55",
                            textAlign: "right",
                            whiteSpace: "nowrap",
                          }}
                        >
                          have {Math.ceil(item.total)}
                        </span>
                        <span
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontSize: "0.75rem",
                            color: "#5c5a55",
                            textAlign: "right",
                            whiteSpace: "nowrap",
                          }}
                        >
                          par {item.par}
                        </span>
                        <span
                          style={{
                            fontFamily: "DM Mono, monospace",
                            fontWeight: 300,
                            fontSize: "1rem",
                            color: "#f5f0e8",
                            textAlign: "right",
                            whiteSpace: "nowrap",
                            minWidth: "60px",
                          }}
                        >
                          order {Math.ceil(item.order)}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}

              {/* Handle custom categories not in default list */}
              {(() => {
                const customCatItems = orderItems.filter(
                  (i) => !CATEGORIES.includes(i.category),
                );
                if (customCatItems.length === 0) return null;
                const customCats = [
                  ...new Set(customCatItems.map((i) => i.category)),
                ];
                return customCats.map((cat) => {
                  const catItems = customCatItems.filter(
                    (i) => i.category === cat,
                  );
                  return (
                    <div
                      key={cat}
                      style={{
                        background: "#1a1916",
                        border: "1px solid #2e2c29",
                        borderRadius: "12px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          padding: "0.75rem 1.25rem",
                          borderBottom: "1px solid #2e2c29",
                          background: "#242220",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <span>📁</span>
                        <span
                          style={{
                            fontFamily: "Syne, sans-serif",
                            fontWeight: 700,
                            fontSize: "0.72rem",
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            color: "#9e9890",
                          }}
                        >
                          {cat}
                        </span>
                      </div>
                      {catItems.map((item, i) => (
                        <div
                          key={item.id}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr auto auto auto",
                            alignItems: "center",
                            gap: "1rem",
                            padding: "0.85rem 1.25rem",
                            borderBottom:
                              i < catItems.length - 1
                                ? "1px solid #2e2c29"
                                : "none",
                          }}
                        >
                          <span
                            style={{
                              fontFamily: "DM Mono, monospace",
                              fontSize: "0.88rem",
                              color: "#f5f0e8",
                            }}
                          >
                            {item.name}
                          </span>
                          <span
                            style={{
                              fontFamily: "DM Mono, monospace",
                              fontSize: "0.75rem",
                              color: "#5c5a55",
                              whiteSpace: "nowrap",
                            }}
                          >
                            have {item.total}
                          </span>
                          <span
                            style={{
                              fontFamily: "DM Mono, monospace",
                              fontSize: "0.75rem",
                              color: "#5c5a55",
                              whiteSpace: "nowrap",
                            }}
                          >
                            par {item.par}
                          </span>
                          <span
                            style={{
                              fontFamily: "Syne, sans-serif",
                              fontWeight: 800,
                              fontSize: "1rem",
                              color: "#c47a7a",
                              whiteSpace: "nowrap",
                            }}
                          >
                            order {item.order}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                });
              })()}
            </>
          )}
        </div>
      ) : (
        /* OVERVIEW TAB */
        <>
          {/* Category filter */}
          <div
            style={{
              display: "flex",
              gap: "0.4rem",
              marginBottom: "1.25rem",
              flexWrap: "wrap",
            }}
          >
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                style={{
                  background: activeCategory === cat ? "#d4a843" : "#1a1916",
                  color: activeCategory === cat ? "#0f0e0c" : "#9e9890",
                  border: `1px solid ${activeCategory === cat ? "#d4a843" : "#3d3b37"}`,
                  borderRadius: "6px",
                  padding: "0.35rem 0.85rem",
                  cursor: "pointer",
                  fontFamily: "Syne, sans-serif",
                  fontWeight: 700,
                  fontSize: "0.7rem",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  transition: "all 0.15s",
                }}
              >
                {cat === "All" ? "All" : `${CATEGORY_ICONS[cat]} ${cat}`}
              </button>
            ))}
          </div>

          <div
            style={{
              background: "#1a1916",
              border: "1px solid #2e2c29",
              borderRadius: "12px",
              overflowX: "auto",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "700px",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid #2e2c29" }}>
                  <th style={thStyle}>Item</th>
                  <th style={thStyle}>Category</th>
                  {breakrooms.map((br) => (
                    <th key={br.id} style={{ ...thStyle, textAlign: "center" }}>
                      {br.name}
                    </th>
                  ))}
                  <th
                    style={{
                      ...thStyle,
                      textAlign: "center",
                      color: "#d4a843",
                    }}
                  >
                    Total
                  </th>
                  <th
                    style={{
                      ...thStyle,
                      textAlign: "center",
                      color: "#9e9890",
                    }}
                  >
                    Par
                  </th>
                  <th
                    style={{
                      ...thStyle,
                      textAlign: "center",
                      color: "#c47a7a",
                    }}
                  >
                    Order
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, i) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: "1px solid #2e2c29",
                      background: item.belowPar
                        ? "rgba(140,74,74,0.08)"
                        : i % 2 === 0
                          ? "transparent"
                          : "rgba(255,255,255,0.01)",
                    }}
                  >
                    <td style={tdStyle}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        {item.belowPar && (
                          <span
                            style={{ color: "#c47a7a", fontSize: "0.7rem" }}
                          >
                            ⚠
                          </span>
                        )}
                        {item.name}
                      </div>
                    </td>
                    <td style={tdStyle}>
                      <span
                        style={{
                          fontFamily: "Syne, sans-serif",
                          fontSize: "0.62rem",
                          fontWeight: 700,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          padding: "0.15rem 0.45rem",
                          borderRadius: "4px",
                          background: "#242220",
                          color: "#9e9890",
                        }}
                      >
                        {CATEGORY_ICONS[item.category] || "📁"} {item.category}
                      </span>
                    </td>
                    {item.byBreakroom.map((br) => (
                      <td
                        key={br.breakroomId}
                        style={{
                          ...tdStyle,
                          textAlign: "center",
                          color: br.quantity === 0 ? "#5c5a55" : "#f5f0e8",
                        }}
                      >
                        {Math.ceil(br.quantity)}
                      </td>
                    ))}
                    <td
                      style={{
                        ...tdStyle,
                        textAlign: "center",
                        fontWeight: 700,
                        color: item.belowPar
                          ? "#c47a7a"
                          : item.total === 0
                            ? "#5c5a55"
                            : "#d4a843",
                      }}
                    >
                      {Math.ceil(item.total)}
                    </td>
                    <td
                      style={{
                        ...tdStyle,
                        textAlign: "center",
                        color: "#9e9890",
                      }}
                    >
                      {item.par > 0 ? item.par : "—"}
                    </td>
                    <td
                      style={{
                        ...tdStyle,
                        textAlign: "center",
                        fontWeight: 700,
                        color: item.order > 0 ? "#c47a7a" : "#5c5a55",
                      }}
                    >
                      {item.order > 0 ? Math.ceil(item.order) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: "0.75rem 0.85rem",
  textAlign: "left",
  fontFamily: "Syne, sans-serif",
  fontSize: "0.65rem",
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "#5c5a55",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "0.65rem 0.85rem",
  fontFamily: "DM Mono, monospace",
  fontSize: "0.85rem",
  color: "#f5f0e8",
  whiteSpace: "nowrap",
};
const skeletonStyle: React.CSSProperties = {
  background: "linear-gradient(90deg, #242220 25%, #2e2c29 50%, #242220 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.4s infinite",
};
