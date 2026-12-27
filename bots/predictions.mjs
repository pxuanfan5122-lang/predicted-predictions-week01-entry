// Prediction-market bot — make.fun predicted-predictions-week-01.
// Seven-day race, MPPM(gamma=10) over UTC-day splits.
// Strategy: probability calibration / edge threshold. Only trade when the
// model probability beats the market price by a wide margin after spread,
// size with fractional Kelly, cap per-contract and gross exposure, and
// never chase thin or disputed markets. Binary contracts are fully
// collateralised: max loss per contract is its cost.

import { clamp, drawdownScale, makeLabel, dec } from "../lib/risk.mjs";

export const CONFIG = {
  minEdge: 0.07,        // modelProb - price must exceed 7 points
  maxSpread: 0.04,      // skip markets wider than 4 points
  minLiquidityUsd: 1000, // skip thin books: the venue caps opening size by
                         // recent volume, and thin books gap on exit
  kellyFraction: 0.25,  // quarter-Kelly
  nameCap: 0.03,        // max 3% equity per contract
  grossCap: 0.20,       // max 20% equity across contracts
  priceBand: [0.05, 0.95], // avoid near-certain / longshot tails
  haltDrawdown: 0.04,
  minTradeUsd: 50,
};

/** Fractional-Kelly fraction of equity for a binary contract. */
export function kellySize(modelProb, price, fraction = CONFIG.kellyFraction) {
  if (!(price > 0 && price < 1) || !(modelProb > price)) return 0;
  const b = (1 - price) / price;          // net odds
  const kelly = (modelProb * b - (1 - modelProb)) / b;
  return clamp(kelly * fraction, 0, 1);
}

/**
 * @param markets [{ symbol, price (YES 0..1), modelProb, spread, liquidityUsd, disputed? }]
 * @param positions { SYMBOL: current notional USD }
 * Orders are limit buys at price+0.01 (cross a little, never chase),
 * asset_class "prediction", labelled mf1.<commit8>.<n>.
 * Held contracts whose edge has flipped negative are sold down.
 */
export function decide({ equity, markets, positions = {}, drawdown = 0, commit8, seqStart = 0, config = CONFIG }) {
  const scale = drawdownScale(drawdown, config.haltDrawdown);
  const orders = [];
  let n = seqStart;
  let gross = Object.values(positions).reduce((a, v) => a + Math.abs(v), 0) / equity;
  const diagnostics = [];

  const ranked = markets
    .map((m) => ({ ...m, edge: m.modelProb - m.price }))
    .sort((a, b) => b.edge - a.edge);

  for (const m of ranked) {
    const held = positions[m.symbol] ?? 0;
    const tradeable =
      !m.disputed &&
      m.spread <= config.maxSpread &&
      m.liquidityUsd >= config.minLiquidityUsd &&
      m.price >= config.priceBand[0] && m.price <= config.priceBand[1];

    if (held > 0 && m.edge < -config.minEdge) {
      orders.push({
        client_order_id: makeLabel(commit8, n++),
        symbol: m.symbol, asset_class: "prediction", side: "sell",
        notional: dec(held), type: "limit",
        limit_price: dec(Math.max(0.01, m.price - 0.01), 4),
        time_in_force: "gtc",
      });
      gross -= held / equity;
      diagnostics.push({ symbol: m.symbol, action: "exit", edge: m.edge });
      continue;
    }

    if (!tradeable || m.edge < config.minEdge || scale === 0) continue;
    const weight = Math.min(
      kellySize(m.modelProb, m.price, config.kellyFraction),
      config.nameCap,
      Math.max(0, config.grossCap * scale - gross),
    );
    const notional = weight * equity - held;
    if (notional < config.minTradeUsd) continue;
    orders.push({
      client_order_id: makeLabel(commit8, n++),
      symbol: m.symbol, asset_class: "prediction", side: "buy",
      notional: dec(notional), type: "limit",
      limit_price: dec(Math.min(0.99, m.price + 0.01), 4),
      time_in_force: "gtc",
    });
    gross += notional / equity;
    diagnostics.push({ symbol: m.symbol, action: "buy", edge: m.edge, weight });
  }
  return { orders, diagnostics };
}
