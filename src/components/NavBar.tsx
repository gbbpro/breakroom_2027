"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Breakroom = { id: number; name: string };

export default function NavBar() {
  const pathname = usePathname();
  const [breakrooms, setBreakrooms] = useState<Breakroom[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/breakrooms")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setBreakrooms(data);
      });
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <nav
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          background: "rgba(15,14,12,0.95)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid #2e2c29",
          height: "64px",
          display: "flex",
          alignItems: "center",
          padding: "0 1.25rem",
          justifyContent: "space-between",
        }}
      >
        <Link href="/" style={{ textDecoration: "none" }}>
          <span
            style={{
              fontFamily: "Syne, sans-serif",
              fontWeight: 800,
              fontSize: "1.2rem",
              color: "#d4a843",
              letterSpacing: "0.05em",
            }}
          >
            breakroom<span style={{ color: "#f5f0e8" }}>INV</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <div
          style={{
            display: "flex",
            gap: "0.4rem",
            alignItems: "center",
            flexWrap: "nowrap",
          }}
          className="desktop-nav"
        >
          {breakrooms.map((br) => (
            <Link
              key={br.id}
              href={`/breakroom/${br.id}`}
              style={{ textDecoration: "none" }}
            >
              <span
                style={{
                  fontFamily: "DM Mono, monospace",
                  fontSize: "0.7rem",
                  padding: "0.3rem 0.55rem",
                  borderRadius: "6px",
                  border: `1px solid ${pathname === `/breakroom/${br.id}` ? "#d4a843" : "#3d3b37"}`,
                  color:
                    pathname === `/breakroom/${br.id}` ? "#d4a843" : "#9e9890",
                  background:
                    pathname === `/breakroom/${br.id}`
                      ? "rgba(212,168,67,0.1)"
                      : "transparent",
                  display: "inline-block",
                  whiteSpace: "nowrap",
                }}
              >
                {br.name}
              </span>
            </Link>
          ))}
          <Link
            href="/admin"
            style={{ textDecoration: "none", marginLeft: "0.25rem" }}
          >
            <span
              style={{
                fontFamily: "Syne, sans-serif",
                fontWeight: 700,
                fontSize: "0.68rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                padding: "0.3rem 0.65rem",
                borderRadius: "6px",
                border: `1px solid ${pathname === "/admin" ? "#d4a843" : "#3d3b37"}`,
                color: pathname === "/admin" ? "#d4a843" : "#5c5a55",
                background:
                  pathname === "/admin"
                    ? "rgba(212,168,67,0.1)"
                    : "transparent",
                display: "inline-block",
              }}
            >
              ⚙ Admin
            </span>
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen((o) => !o)}
          style={{
            display: "none",
            background: "transparent",
            border: "1px solid #3d3b37",
            color: "#9e9890",
            borderRadius: "6px",
            padding: "0.4rem 0.6rem",
            cursor: "pointer",
            fontSize: "1.1rem",
          }}
          className="hamburger"
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </nav>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div
          style={{
            position: "fixed",
            top: "64px",
            left: 0,
            right: 0,
            zIndex: 49,
            background: "#0f0e0c",
            borderBottom: "1px solid #2e2c29",
            padding: "1rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
          }}
        >
          <Link href="/" style={{ textDecoration: "none" }}>
            <div style={mobileNavItem(pathname === "/")}>Dashboard</div>
          </Link>
          {breakrooms.map((br) => (
            <Link
              key={br.id}
              href={`/breakroom/${br.id}`}
              style={{ textDecoration: "none" }}
            >
              <div style={mobileNavItem(pathname === `/breakroom/${br.id}`)}>
                {br.name}
              </div>
            </Link>
          ))}
          <Link href="/admin" style={{ textDecoration: "none" }}>
            <div style={mobileNavItem(pathname === "/admin")}>⚙ Admin</div>
          </Link>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .hamburger { display: flex !important; }
        }
      `}</style>
    </>
  );
}

const mobileNavItem = (active: boolean): React.CSSProperties => ({
  padding: "0.75rem 1rem",
  borderRadius: "8px",
  fontFamily: "DM Mono, monospace",
  fontSize: "0.9rem",
  color: active ? "#d4a843" : "#f5f0e8",
  background: active ? "rgba(212,168,67,0.1)" : "transparent",
  border: `1px solid ${active ? "#d4a843" : "#2e2c29"}`,
});
