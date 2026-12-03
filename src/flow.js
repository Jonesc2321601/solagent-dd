// Flow reads the trade tape of the deepest pool: who arrived, who left, and
// what a given size would cost to exit. The tape is a sample, not the whole
// book, so the window it covers travels with every number.

import { getJson } from "./http.js";

const GECKO = "https://api.geckoterminal.com/api/v2";

function num(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Slippage on a constant-product pool, one side only: size / (reserve + size),
// then the pool fee on top. Stated as a formula in the memo so a reader can
// disagree with it instead of trusting it.
export function exitCost(sizeUsd, poolUsd, fee = 0.003) {
  if (!Number.isFinite(sizeUsd) || !Number.isFinite(poolUsd) || poolUsd <= 0) return null;
  const impact = sizeUsd / (poolUsd + sizeUsd);
  return { impact, fee, total: impact + fee };
}

export function summariseTrades(rows) {
  const trades = [];
  for (const row of rows || []) {
    const attr = row.attributes || row;
    const usd = num(attr.volume_in_usd);
    const at = Date.parse(attr.block_timestamp);
    if (usd === null || !Number.isFinite(at)) continue;
    trades.push({
      usd,
      at,
      kind: attr.kind === "sell" ? "sell" : "buy",
      wallet: String(attr.tx_from_address || ""),
      anomalous: Boolean(attr.is_anomalous),
    });
  }
  const kept = trades.filter((trade) => !trade.anomalous);
  const buys = kept.filter((trade) => trade.kind === "buy");
  const sells = kept.filter((trade) => trade.kind === "sell");
  const sum = (list) => list.reduce((total, trade) => total + trade.usd, 0);

  const volumeByWallet = new Map();
  const sidesByWallet = new Map();
  for (const trade of kept) {
    if (!trade.wallet) continue;
    volumeByWallet.set(trade.wallet, (volumeByWallet.get(trade.wallet) || 0) + trade.usd);
    const sides = sidesByWallet.get(trade.wallet) || new Set();
    sides.add(trade.kind);
    sidesByWallet.set(trade.wallet, sides);
  }

  const gross = sum(kept);
  const biggest = [...volumeByWallet.values()].sort((a, b) => b - a);
  const roundTrips = [...sidesByWallet.values()].filter((sides) => sides.size > 1).length;
  const sorted = kept.map((trade) => trade.usd).sort((a, b) => a - b);
  const times = kept.map((trade) => trade.at).sort((a, b) => a - b);
  const windowMinutes = times.length > 1 ? (times[times.length - 1] - times[0]) / 60000 : 0;
  const netUsd = sum(buys) - sum(sells);

  return {
    trades: kept.length,
    droppedAnomalous: trades.length - kept.length,
    buyUsd: sum(buys),
    sellUsd: sum(sells),
    netUsd,
    grossUsd: gross,
    netPerHourUsd: windowMinutes > 0 ? netUsd / (windowMinutes / 60) : null,
    wallets: volumeByWallet.size,
    roundTripShare: sidesByWallet.size ? roundTrips / sidesByWallet.size : null,
    topWalletShare: gross > 0 && biggest.length ? biggest[0] / gross : null,
    medianTradeUsd: sorted.length ? sorted[Math.floor(sorted.length / 2)] : null,
    largestTradeUsd: sorted.length ? sorted[sorted.length - 1] : null,
    windowMinutes,
    from: times.length ? new Date(times[0]).toISOString() : null,
    to: times.length ? new Date(times[times.length - 1]).toISOString() : null,
  };
}

export function flowSummary(rows, { poolName, poolUsd } = {}) {
  const base = summariseTrades(rows);
  if (!base.trades) return null;
  const sized = (size) => exitCost(size, poolUsd);
  return {
    ...base,
    pool: poolName || null,
    poolUsd: Number.isFinite(poolUsd) ? poolUsd : null,
    exit: {
      usd1000: sized(1000),
      usd10000: sized(10000),
      usd100000: sized(100000),
    },
  };
}

// The tape endpoint is the first thing the public host throttles, and a throttled
// tape is not an empty pool. It goes through the shared reader so it is paced and
// retried like every other call, and it waits longer than the others between
// attempts because this endpoint hands out a small budget.
export async function fetchTrades(cfg, poolAddress, { limit = 300 } = {}) {
  const url = `${GECKO}/networks/solana/pools/${poolAddress}/trades`;
  const body = await getJson(url, {
    headers: { accept: "application/json", "user-agent": "solagent-dd (+https://github.com/Jonesc2321601/solagent-dd)" },
    proxy: cfg.proxy,
    timeoutMs: cfg.timeoutMs,
    attempts: 4,
    retryAfter: 12000,
  });
  const rows = (body && body.data) || [];
  return rows.slice(0, limit);
}