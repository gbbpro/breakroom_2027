# Breakroom Inventory

Track breakroom supplies across locations: count what's on hand, set par levels and
prices, and get an order list with an estimated cost. Inventories are shared by a team
(a Clerk Organization), and every new team starts with one location and a few example
items that can be edited or deleted.

Built with Next.js 16, Clerk, Prisma 7 and Postgres (Neon in production).

## Pages

- **Overview** (`/`): totals per location, value on hand, and the order list with line costs
- **Locations** (`/locations`): location cards; add, rename, delete, or open one to count
- **Count** (`/locations/[id]`): enter counts for a location
- **Items** (`/items`): item cards; tap one to edit name, category, unit price, par and locations

## Setup

### 1. Clerk

1. In the Clerk dashboard, turn on **Organizations** (Configure → Organizations).
2. Copy the API keys into your environment:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...
```

Without keys, `npm run dev` runs Clerk in keyless mode, which is fine for trying things out.

### 2. Database

Set `DATABASE_URL` to a Postgres connection string. On Vercel, add Neon under
**Storage**; it sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you. Migrations use
the unpooled URL when it's present.

For local development any Postgres works, for example:

```
DATABASE_URL="postgresql://postgres@localhost:5432/breakroom"
```

### 3. Run

```bash
npm install
npx prisma migrate dev
npm run dev
```

`npm run build` generates the Prisma client, applies pending migrations, and builds the app,
so Vercel deploys keep the database schema up to date.
