"use client";
import {
  OrganizationList,
  SignInButton,
  SignUpButton,
  useAuth,
} from "@clerk/nextjs";

/**
 * Renders its children only for a signed-in user with an active organization.
 * Children are re-mounted when the organization changes so their data reloads.
 */
export default function OrgGate({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, orgId } = useAuth();

  if (!isLoaded) return <div className="page"><div className="skeleton" /></div>;
  if (!isSignedIn) return <Landing />;
  if (!orgId) {
    return (
      <div className="center-screen">
        <div>
          <h1 className="page-title">Choose a <span className="accent">team</span></h1>
          <p className="subtle">
            Inventory is shared by everyone in a team. Create one, or open a team you were invited to.
          </p>
        </div>
        <OrganizationList
          hidePersonal
          afterCreateOrganizationUrl="/"
          afterSelectOrganizationUrl="/"
        />
      </div>
    );
  }
  return <div key={orgId}>{children}</div>;
}

function Landing() {
  return (
    <div className="center-screen">
      <p className="eyebrow">Breakroom inventory</p>
      <h1 className="hero-title">
        Never run out of <span className="accent">coffee</span> again.
      </h1>
      <p className="hero-copy">
        Count supplies at each location, set par levels, and get an order list with costs.
        Shared with your whole team.
      </p>
      <div className="hero-actions">
        <SignUpButton>
          <button className="btn btn-primary">Create an account</button>
        </SignUpButton>
        <SignInButton>
          <button className="btn btn-ghost">Sign in</button>
        </SignInButton>
      </div>
      <div className="feature-list">
        <div className="card"><b>Your locations</b><p>Add every breakroom, kitchen or closet you stock.</p></div>
        <div className="card"><b>Your items</b><p>Prices and par levels for each item, editable any time.</p></div>
        <div className="card"><b>Order list</b><p>See what&apos;s below par and what the order will cost.</p></div>
      </div>
    </div>
  );
}
