"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Breakroom = { id: number; name: string };
type Item = {
  id: number;
  name: string;
  category: string;
  par: number;
  sortOrder: number;
};

const DEFAULT_CATEGORIES = [
  "Coffee",
  "Supplies",
  "Sweeteners",
  "Tea",
  "Creamer",
];
const CATEGORY_ICONS: Record<string, string> = {
  Coffee: "☕",
  Supplies: "🍽️",
  Sweeteners: "🍬",
  Tea: "🫖",
  Creamer: "🥛",
};

export default function AdminPage() {
  const [breakrooms, setBreakrooms] = useState<Breakroom[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<Record<number, string>>({});
  const [savingBr, setSavingBr] = useState<number | null>(null);
  const [savedBr, setSavedBr] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"breakrooms" | "items" | "pars">(
    "breakrooms",
  );

  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [selectedBreakrooms, setSelectedBreakrooms] = useState<number[]>([]);
  const [addingItem, setAddingItem] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const [parValues, setParValues] = useState<Record<number, string>>({});
  const [savingPar, setSavingPar] = useState<number | null>(null);
  const [savedPar, setSavedPar] = useState<number | null>(null);

  // Rename state
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [savingRename, setSavingRename] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/breakrooms").then((r) => r.json()),
      fetch("/api/admin/items").then((r) => r.json()),
    ]).then(([brs, its]) => {
      setBreakrooms(brs);
      setItems(its);
      const names: Record<number, string> = {};
      brs.forEach((br: Breakroom) => {
        names[br.id] = br.name;
      });
      setEditing(names);
      setSelectedBreakrooms(brs.map((br: Breakroom) => br.id));
      const pars: Record<number, string> = {};
      its.forEach((it: Item) => {
        pars[it.id] = String(it.par);
      });
      setParValues(pars);
      setLoading(false);
    });
  }, []);

  const handleSaveBr = async (id: number) => {
    const name = editing[id]?.trim();
    if (!name) return;
    setSavingBr(id);
    const res = await fetch("/api/admin/breakrooms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name }),
    });
    if (res.ok) {
      const updated = await res.json();
      setBreakrooms((prev) => prev.map((br) => (br.id === id ? updated : br)));
      setSavedBr(id);
      setTimeout(() => setSavedBr(null), 2000);
    }
    setSavingBr(null);
  };

  const handleSavePar = async (id: number) => {
    setSavingPar(id);
    const res = await fetch("/api/admin/items", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, par: parseFloat(parValues[id]) || 0 }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, ...updated } : i)),
      );
      setSavedPar(id);
      setTimeout(() => setSavedPar(null), 2000);
    }
    setSavingPar(null);
  };

  const handleSaveAllPars = async () => {
    for (const item of items) await handleSavePar(item.id);
  };

  const handleRename = async (id: number) => {
    if (!renameValue.trim()) return;
    setSavingRename(id);
    const res = await fetch("/api/admin/items", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name: renameValue.trim() }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, name: renameValue.trim() } : i)),
      );
      setRenamingId(null);
      setRenameValue("");
    }
    setSavingRename(null);
  };

  const handleAddItem = async () => {
    const name = newName.trim();
    const category = (
      newCategory === "__custom__" ? customCategory : newCategory
    ).trim();
    if (!name || !category || selectedBreakrooms.length === 0) return;
    setAddingItem(true);
    const res = await fetch("/api/admin/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        breakroomIds: selectedBreakrooms,
      }),
    });
    if (res.ok) {
      const item = await res.json();
      setItems((prev) =>
        [...prev, item].sort(
          (a, b) =>
            a.category.localeCompare(b.category) ||
            a.sortOrder - b.sortOrder ||
            a.name.localeCompare(b.name),
        ),
      );
      setParValues((prev) => ({ ...prev, [item.id]: "0" }));
      setNewName("");
      setNewCategory("");
      setCustomCategory("");
    }
    setAddingItem(false);
  };

  const handleDeleteItem = async (id: number) => {
    setDeletingId(id);
    await fetch("/api/admin/items", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setItems((prev) => prev.filter((i) => i.id !== id));
    setDeletingId(null);
    setConfirmDelete(null);
  };

  const toggleBreakroom = (id: number) => {
    setSelectedBreakrooms((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id],
    );
  };

  const allCategories = [
    ...new Set([...DEFAULT_CATEGORIES, ...items.map((i) => i.category)]),
  ];
  const groupedItems = allCategories
    .map((cat) => ({
      category: cat,
      items: items.filter((i) => i.category === cat),
    }))
    .filter((g) => g.items.length > 0);

  const tabStyle = (active: boolean): React.CSSProperties => ({
    fontFamily: "Syne, sans-serif",
    fontWeight: 700,
    fontSize: "0.75rem",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    padding: "0.55rem 1.1rem",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    transition: "all 0.15s",
    background: active ? "#d4a843" : "transparent",
    color: active ? "#0f0e0c" : "#9e9890",
  });

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "1.25rem" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <Link
          href="/"
          style={{
            color: "#9e9890",
            textDecoration: "none",
            fontFamily: "DM Mono, monospace",
            fontSize: "0.8rem",
          }}
        >
          ← Dashboard
        </Link>
        <h1
          style={{
            fontSize: "clamp(1.4rem, 4vw, 2rem)",
            fontWeight: 800,
            color: "#f5f0e8",
            margin: "0.5rem 0 0.25rem",
          }}
        >
          Admin <span style={{ color: "#d4a843" }}>Settings</span>
        </h1>
        <p
          style={{
            color: "#9e9890",
            fontFamily: "DM Mono, monospace",
            fontSize: "0.75rem",
            margin: 0,
          }}
        >
          Manage breakroom names, items and par levels
        </p>
      </div>

      <div
        style={{
          display: "flex",
          gap: "0.35rem",
          marginBottom: "1.5rem",
          background: "#1a1916",
          padding: "0.4rem",
          borderRadius: "10px",
          border: "1px solid #2e2c29",
          width: "fit-content",
        }}
      >
        <button
          style={tabStyle(activeTab === "breakrooms")}
          onClick={() => setActiveTab("breakrooms")}
        >
          🏢 Breakrooms
        </button>
        <button
          style={tabStyle(activeTab === "items")}
          onClick={() => setActiveTab("items")}
        >
          📦 Items
        </button>
        <button
          style={tabStyle(activeTab === "pars")}
          onClick={() => setActiveTab("pars")}
        >
          🎯 Par Levels
        </button>
      </div>

      {loading ? (
        <div
          style={{
            color: "#9e9890",
            fontFamily: "DM Mono, monospace",
            padding: "2rem 0",
          }}
        >
          Loading...
        </div>
      ) : activeTab === "breakrooms" ? (
        <div
          style={{
            background: "#1a1916",
            border: "1px solid #2e2c29",
            borderRadius: "12px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "0.85rem 1.25rem",
              borderBottom: "1px solid #2e2c29",
              background: "#242220",
            }}
          >
            <span style={sectionHeader}>Breakroom Names</span>
          </div>
          {breakrooms.map((br, i) => (
            <div
              key={br.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.85rem 1.25rem",
                borderBottom:
                  i < breakrooms.length - 1 ? "1px solid #2e2c29" : "none",
                background:
                  i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
              }}
            >
              <div
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "8px",
                  background: "#242220",
                  border: "1px solid #3d3b37",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "Syne, sans-serif",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  color: "#d4a843",
                  flexShrink: 0,
                }}
              >
                {br.id}
              </div>
              <input
                type="text"
                value={editing[br.id] ?? br.name}
                onChange={(e) =>
                  setEditing((prev) => ({ ...prev, [br.id]: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSaveBr(br.id);
                }}
                style={inputStyle}
                onFocus={(e) => (e.target.style.borderColor = "#d4a843")}
                onBlur={(e) => (e.target.style.borderColor = "#3d3b37")}
              />
              <button
                onClick={() => handleSaveBr(br.id)}
                disabled={savingBr === br.id || editing[br.id] === br.name}
                style={{
                  background: savedBr === br.id ? "#4a8c6a" : "#d4a843",
                  color: "#0f0e0c",
                  fontFamily: "Syne, sans-serif",
                  fontWeight: 700,
                  fontSize: "0.7rem",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  padding: "0.45rem 0.9rem",
                  borderRadius: "6px",
                  border: "none",
                  cursor:
                    editing[br.id] === br.name ? "not-allowed" : "pointer",
                  opacity: editing[br.id] === br.name ? 0.4 : 1,
                  transition: "all 0.15s",
                  whiteSpace: "nowrap",
                }}
              >
                {savingBr === br.id
                  ? "..."
                  : savedBr === br.id
                    ? "✓ Saved"
                    : "Save"}
              </button>
            </div>
          ))}
        </div>
      ) : activeTab === "pars" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <p
              style={{
                color: "#9e9890",
                fontFamily: "DM Mono, monospace",
                fontSize: "0.75rem",
                margin: 0,
              }}
            >
              Set the minimum stock level for each item across all breakrooms
              combined.
            </p>
            <button
              onClick={handleSaveAllPars}
              style={{
                background: "#d4a843",
                color: "#0f0e0c",
                fontFamily: "Syne, sans-serif",
                fontWeight: 700,
                fontSize: "0.72rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                padding: "0.5rem 1.1rem",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Save All
            </button>
          </div>
          {groupedItems.map(({ category, items: catItems }) => (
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
                  padding: "0.7rem 1.25rem",
                  borderBottom: "1px solid #2e2c29",
                  background: "#242220",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <span>{CATEGORY_ICONS[category] || "📁"}</span>
                <span style={sectionHeader}>{category}</span>
              </div>
              {catItems.map((item, i) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1.25rem",
                    borderBottom:
                      i < catItems.length - 1 ? "1px solid #2e2c29" : "none",
                    background:
                      i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                  }}
                >
                  <span
                    style={{
                      flex: 1,
                      fontFamily: "DM Mono, monospace",
                      fontSize: "0.88rem",
                      color: "#f5f0e8",
                    }}
                  >
                    {item.name}
                  </span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "DM Mono, monospace",
                        fontSize: "0.72rem",
                        color: "#5c5a55",
                      }}
                    >
                      par
                    </span>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={parValues[item.id] ?? "0"}
                      onChange={(e) =>
                        setParValues((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSavePar(item.id);
                      }}
                      style={{
                        ...inputStyle,
                        width: "80px",
                        textAlign: "center",
                        padding: "0.4rem 0.5rem",
                      }}
                      onFocus={(e) => (e.target.style.borderColor = "#d4a843")}
                      onBlur={(e) => (e.target.style.borderColor = "#3d3b37")}
                    />
                    <button
                      onClick={() => handleSavePar(item.id)}
                      style={{
                        background:
                          savedPar === item.id ? "#4a8c6a" : "#242220",
                        color: savedPar === item.id ? "#f5f0e8" : "#9e9890",
                        border: `1px solid ${savedPar === item.id ? "#4a8c6a" : "#3d3b37"}`,
                        fontFamily: "Syne, sans-serif",
                        fontWeight: 700,
                        fontSize: "0.68rem",
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        padding: "0.4rem 0.75rem",
                        borderRadius: "6px",
                        cursor: "pointer",
                        transition: "all 0.15s",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {savingPar === item.id
                        ? "..."
                        : savedPar === item.id
                          ? "✓"
                          : "Save"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        /* ITEMS TAB */
        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}
        >
          {/* Add new item */}
          <div
            style={{
              background: "#1a1916",
              border: "1px solid #2e2c29",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "0.85rem 1.25rem",
                borderBottom: "1px solid #2e2c29",
                background: "#242220",
              }}
            >
              <span style={sectionHeader}>＋ Add New Item</span>
            </div>
            <div
              style={{
                padding: "1.25rem",
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              <div
                style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
              >
                <div style={{ flex: 1, minWidth: "160px" }}>
                  <label style={labelStyle}>Item Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Oat Milk"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    style={inputStyle}
                    onFocus={(e) => (e.target.style.borderColor = "#d4a843")}
                    onBlur={(e) => (e.target.style.borderColor = "#3d3b37")}
                  />
                </div>
                <div style={{ flex: 1, minWidth: "160px" }}>
                  <label style={labelStyle}>Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    style={{ ...inputStyle, cursor: "pointer" }}
                  >
                    <option value="">Select category...</option>
                    {allCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_ICONS[cat] || "📁"} {cat}
                      </option>
                    ))}
                    <option value="__custom__">＋ New category...</option>
                  </select>
                </div>
              </div>
              {newCategory === "__custom__" && (
                <div>
                  <label style={labelStyle}>New Category Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Snacks"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    style={inputStyle}
                    onFocus={(e) => (e.target.style.borderColor = "#d4a843")}
                    onBlur={(e) => (e.target.style.borderColor = "#3d3b37")}
                  />
                </div>
              )}
              <div>
                <label style={labelStyle}>Add to Breakrooms</label>
                <div
                  style={{
                    display: "flex",
                    gap: "0.4rem",
                    flexWrap: "wrap",
                    marginTop: "0.4rem",
                  }}
                >
                  <button
                    onClick={() =>
                      setSelectedBreakrooms(breakrooms.map((b) => b.id))
                    }
                    style={smallBtnStyle}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setSelectedBreakrooms([])}
                    style={smallBtnStyle}
                  >
                    None
                  </button>
                  {breakrooms.map((br) => (
                    <button
                      key={br.id}
                      onClick={() => toggleBreakroom(br.id)}
                      style={{
                        ...smallBtnStyle,
                        background: selectedBreakrooms.includes(br.id)
                          ? "rgba(212,168,67,0.15)"
                          : "transparent",
                        border: `1px solid ${selectedBreakrooms.includes(br.id) ? "#d4a843" : "#3d3b37"}`,
                        color: selectedBreakrooms.includes(br.id)
                          ? "#d4a843"
                          : "#9e9890",
                      }}
                    >
                      {br.name}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleAddItem}
                disabled={
                  addingItem ||
                  !newName.trim() ||
                  !newCategory ||
                  (newCategory === "__custom__" && !customCategory.trim()) ||
                  selectedBreakrooms.length === 0
                }
                style={{
                  background: "#d4a843",
                  color: "#0f0e0c",
                  fontFamily: "Syne, sans-serif",
                  fontWeight: 700,
                  fontSize: "0.78rem",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  padding: "0.65rem 1.4rem",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  alignSelf: "flex-start",
                  opacity: addingItem ? 0.6 : 1,
                }}
              >
                {addingItem ? "Adding..." : "＋ Add Item"}
              </button>
            </div>
          </div>

          {/* Existing items with rename + reorder */}
          <div
            style={{
              background: "#1a1916",
              border: "1px solid #2e2c29",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "0.85rem 1.25rem",
                borderBottom: "1px solid #2e2c29",
                background: "#242220",
              }}
            >
              <span style={sectionHeader}>Current Items ({items.length})</span>
            </div>
            {groupedItems.map(({ category, items: catItems }) => (
              <div key={category}>
                <div
                  style={{
                    padding: "0.6rem 1.25rem",
                    background: "#1e1d1b",
                    borderBottom: "1px solid #2e2c29",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                  }}
                >
                  <span>{CATEGORY_ICONS[category] || "📁"}</span>
                  <span style={sectionHeader}>{category}</span>
                </div>
                {catItems.map((item, i) => (
                  <div
                    key={item.id}
                    style={{
                      borderBottom: "1px solid #2e2c29",
                      background:
                        i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                    }}
                  >
                    {renamingId === item.id ? (
                      /* Rename mode */
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.65rem 1.25rem",
                        }}
                      >
                        <input
                          autoFocus
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleRename(item.id);
                            if (e.key === "Escape") {
                              setRenamingId(null);
                              setRenameValue("");
                            }
                          }}
                          style={{ ...inputStyle, flex: 1 }}
                          onFocus={(e) =>
                            (e.target.style.borderColor = "#d4a843")
                          }
                          onBlur={(e) =>
                            (e.target.style.borderColor = "#3d3b37")
                          }
                        />
                        <button
                          onClick={() => handleRename(item.id)}
                          style={{
                            background: "#d4a843",
                            color: "#0f0e0c",
                            fontFamily: "Syne, sans-serif",
                            fontWeight: 700,
                            fontSize: "0.68rem",
                            letterSpacing: "0.06em",
                            textTransform: "uppercase",
                            padding: "0.4rem 0.8rem",
                            borderRadius: "6px",
                            border: "none",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {savingRename === item.id ? "..." : "Save"}
                        </button>
                        <button
                          onClick={() => {
                            setRenamingId(null);
                            setRenameValue("");
                          }}
                          style={{
                            background: "transparent",
                            color: "#9e9890",
                            fontFamily: "DM Mono, monospace",
                            fontSize: "0.8rem",
                            padding: "0.4rem 0.6rem",
                            borderRadius: "6px",
                            border: "1px solid #3d3b37",
                            cursor: "pointer",
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      /* Normal mode */
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          padding: "0.65rem 1.25rem",
                          gap: "0.5rem",
                        }}
                      >
                        {/* Item name */}
                        <span
                          style={{
                            flex: 1,
                            fontFamily: "DM Mono, monospace",
                            fontSize: "0.88rem",
                            color: "#f5f0e8",
                          }}
                        >
                          {item.name}
                        </span>

                        {/* Rename button */}
                        <button
                          onClick={() => {
                            setRenamingId(item.id);
                            setRenameValue(item.name);
                          }}
                          style={{
                            background: "transparent",
                            color: "#5c5a55",
                            fontFamily: "DM Mono, monospace",
                            fontSize: "0.78rem",
                            padding: "0.3rem 0.6rem",
                            borderRadius: "6px",
                            border: "1px solid transparent",
                            cursor: "pointer",
                            transition: "all 0.15s",
                            whiteSpace: "nowrap",
                          }}
                          onMouseEnter={(e) => {
                            (e.target as HTMLElement).style.color = "#d4a843";
                            (e.target as HTMLElement).style.borderColor =
                              "#d4a843";
                          }}
                          onMouseLeave={(e) => {
                            (e.target as HTMLElement).style.color = "#5c5a55";
                            (e.target as HTMLElement).style.borderColor =
                              "transparent";
                          }}
                        >
                          ✎ Rename
                        </button>

                        {/* Delete */}
                        {confirmDelete === item.id ? (
                          <div
                            style={{
                              display: "flex",
                              gap: "0.4rem",
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                fontFamily: "DM Mono, monospace",
                                fontSize: "0.72rem",
                                color: "#9e9890",
                              }}
                            >
                              Remove?
                            </span>
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              style={{
                                background: "#8c4a4a",
                                color: "#f5f0e8",
                                fontFamily: "Syne, sans-serif",
                                fontWeight: 700,
                                fontSize: "0.68rem",
                                letterSpacing: "0.06em",
                                textTransform: "uppercase",
                                padding: "0.3rem 0.6rem",
                                borderRadius: "6px",
                                border: "none",
                                cursor: "pointer",
                              }}
                            >
                              {deletingId === item.id ? "..." : "Yes"}
                            </button>
                            <button
                              onClick={() => setConfirmDelete(null)}
                              style={{
                                background: "transparent",
                                color: "#9e9890",
                                fontFamily: "Syne, sans-serif",
                                fontWeight: 700,
                                fontSize: "0.68rem",
                                padding: "0.3rem 0.6rem",
                                borderRadius: "6px",
                                border: "1px solid #3d3b37",
                                cursor: "pointer",
                              }}
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDelete(item.id)}
                            style={{
                              background: "transparent",
                              color: "#5c5a55",
                              fontFamily: "DM Mono, monospace",
                              fontSize: "0.78rem",
                              padding: "0.3rem 0.6rem",
                              borderRadius: "6px",
                              border: "1px solid transparent",
                              cursor: "pointer",
                              transition: "all 0.15s",
                            }}
                            onMouseEnter={(e) => {
                              (e.target as HTMLElement).style.color = "#8c4a4a";
                              (e.target as HTMLElement).style.borderColor =
                                "#8c4a4a";
                            }}
                            onMouseLeave={(e) => {
                              (e.target as HTMLElement).style.color = "#5c5a55";
                              (e.target as HTMLElement).style.borderColor =
                                "transparent";
                            }}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const sectionHeader: React.CSSProperties = {
  fontFamily: "Syne, sans-serif",
  fontWeight: 700,
  fontSize: "0.72rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "#5c5a55",
};
const labelStyle: React.CSSProperties = {
  display: "block",
  fontFamily: "Syne, sans-serif",
  fontWeight: 700,
  fontSize: "0.68rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "#5c5a55",
  marginBottom: "0.35rem",
};
const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "#0f0e0c",
  border: "1px solid #3d3b37",
  color: "#f5f0e8",
  fontFamily: "DM Mono, monospace",
  fontSize: "0.88rem",
  padding: "0.5rem 0.75rem",
  borderRadius: "6px",
  outline: "none",
  boxSizing: "border-box",
};
const smallBtnStyle: React.CSSProperties = {
  fontFamily: "DM Mono, monospace",
  fontSize: "0.72rem",
  padding: "0.3rem 0.65rem",
  borderRadius: "6px",
  border: "1px solid #3d3b37",
  background: "transparent",
  color: "#9e9890",
  cursor: "pointer",
  transition: "all 0.15s",
};
