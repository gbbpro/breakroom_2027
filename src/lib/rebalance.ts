export type Stock = {
  locationId: number;
  quantity: number;
  par: number;
  /** Don't move stock in; this location's shortfall is ordered instead. */
  orderInstead?: boolean;
};
export type Move = { fromLocationId: number; toLocationId: number; quantity: number };

const EPS = 1e-9;

/**
 * Plans whole-unit moves for one item so that locations below par are topped up
 * from locations above par, without taking any location below its own par.
 * Whatever shortfall moves can't cover is what needs ordering.
 */
export function planItem(stock: Stock[]): { moves: Move[]; shortAfterMoves: number } {
  // Whole units a location can give away and still be at or above par.
  const givers = stock
    .map((s) => ({ id: s.locationId, spare: Math.floor(s.quantity - s.par + EPS) }))
    .filter((g) => g.spare >= 1)
    .sort((a, b) => b.spare - a.spare || a.id - b.id);
  // How far below par each location is (may be fractional).
  const takers = stock
    .map((s) => ({ id: s.locationId, need: s.par - s.quantity }))
    .filter((t) => t.need > EPS)
    .sort((a, b) => b.need - a.need || a.id - b.id);

  const moves: Move[] = [];
  const skipped = new Set(stock.filter((s) => s.orderInstead).map((s) => s.locationId));
  for (const taker of takers) {
    if (skipped.has(taker.id)) continue;
    for (const giver of givers) {
      if (taker.need <= EPS) break;
      if (giver.spare < 1) continue;
      // Whole units only: round the need up, but never take more than the giver can spare.
      const qty = Math.min(giver.spare, Math.ceil(taker.need - EPS));
      giver.spare -= qty;
      taker.need -= qty;
      moves.push({ fromLocationId: giver.id, toLocationId: taker.id, quantity: qty });
    }
  }
  const shortAfterMoves = takers.reduce((sum, t) => sum + Math.max(0, t.need), 0);
  return { moves, shortAfterMoves: Math.round(shortAfterMoves * 100) / 100 };
}
