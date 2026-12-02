"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  OrganizationSwitcher,
  Show,
  SignInButton,
  UserButton,
  useOrganization,
} from "@clerk/nextjs";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/locations", label: "Locations" },
  { href: "/items", label: "Items" },
  { href: "/transfers", label: "Moves" },
  { href: "/activity", label: "Activity" },
];

const switcherAppearance = {
  elements: {
    organizationSwitcherTrigger: { color: "#f3e4c9", padding: "6px 8px" },
  },
};

export default function NavBar() {
  const pathname = usePathname();
  const { organization } = useOrganization();
  // Close the mobile menu whenever the route changes.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const menuOpen = openFor === pathname;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const links = LINKS.map((l) => (
    <Link
      key={l.href}
      href={l.href}
      className={`nav-link${isActive(l.href) ? " active" : ""}`}
    >
      {l.label}
    </Link>
  ));

  return (
    <>
      <nav className="nav">
        <Link href="/" className="nav-brand" title={organization?.name}>
          <span aria-hidden>☕</span>
          {organization ? (
            <span>{organization.name}</span>
          ) : (
            <span>
              breakroom<span className="accent">INV</span>
            </span>
          )}
        </Link>

        <Show when="signed-in">
          <div className="nav-links">{links}</div>
        </Show>

        <div className="nav-right">
          <Show when="signed-in">
            <div className="nav-links">
              <OrganizationSwitcher
                hidePersonal
                afterCreateOrganizationUrl="/"
                afterSelectOrganizationUrl="/"
                appearance={switcherAppearance}
              />
            </div>
            <UserButton />
            <button
              className="btn-icon nav-menu-btn"
              aria-label="Menu"
              aria-expanded={menuOpen}
              onClick={() => setOpenFor(menuOpen ? null : pathname)}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </Show>
          <Show when="signed-out">
            <SignInButton>
              <button className="btn btn-ghost btn-sm">Sign in</button>
            </SignInButton>
          </Show>
        </div>
      </nav>

      {menuOpen && (
        <Show when="signed-in">
          <div className="mobile-menu">
            {links}
            <div className="mobile-org">
              <OrganizationSwitcher
                hidePersonal
                afterCreateOrganizationUrl="/"
                afterSelectOrganizationUrl="/"
                appearance={switcherAppearance}
              />
            </div>
          </div>
        </Show>
      )}
    </>
  );
}
