// RugCheck is the second opinion. GeckoTerminal answers with buckets, RugCheck
// answers with the twenty largest accounts by address, plus the mint and freeze
// authority it read itself. A number two hosts agree on is worth more than a
// number one host gave, so both are kept and the memo prints where each came from.

import { getJson } from "./http.js";

export const HOST = "https://api.rugcheck.xyz/v1";

// RugCheck returns fractions of supply as percentages with a lot of digits.
export function toShare(pct) {
  const value = Number(pct);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(value / 100, 1);
}

export function topShares(holders, sizes = [1, 5, 10]) {
  const rows = Array.isArray(holders) ? holders.filter((row) => row && typeof row.pct !== "undefined") : [];
  if (rows.length === 0) return null;
  const shares = rows.map((row) => toShare(row.pct)).sort((a, b) => b - a);
  const out = { count: shares.length, insiders: rows.filter((row) => row.insider === true).length };
  for (const size of sizes) {
    out[`top${size}Share`] = Number(shares.slice(0, size).reduce((sum, share) => sum + share, 0).toFixed(6));
  }
  return out;
}

// A mint can have hundreds of indexed markets. The deepest one is the only one
// whose depth means anything, so the rest are dropped at the door.
export function deepestMarket(markets) {
  const rows = Array.isArray(markets) ? markets : [];
  let best = null;
  for (const market of rows) {
    const lp = market && market.lp;
    if (!lp) continue;
    const usd = Number(lp.baseUSD || 0) + Number(lp.quoteUSD || 0);
    if (!Number.isFinite(usd) || usd <= 0) continue;
    if (!best || usd > best.usd) {
      best = {
        usd: Number(usd.toFixed(2)),
        marketType: market.marketType || null,
        pubkey: lp.lpMint && lp.lpMint !== "11111111111111111111111111111111" ? lp.lpMint : market.pubkey || null,
        lpLockedPct: typeof lp.lpLockedPct === "number" ? toShare(lp.lpLockedPct) : null,
      };
    }
  }
  return best;
}

export function summariseReport(report) {
  if (!report || typeof report !== "object") return null;
  const token = report.token || {};
  const shares = topShares(report.topHolders);
  const market = deepestMarket(report.markets);
  const risks = Array.isArray(report.risks)
    ? report.risks.slice(0, 8).map((risk) => ({ name: risk.name || "", level: risk.level || "", score: risk.score ?? null }))
    : [];
  return {
    symbol: report.tokenMeta?.symbol || null,
    name: report.tokenMeta?.name || null,
    decimals: typeof token.decimals === "number" ? token.decimals : null,
    supplyRaw: token.supply ? String(token.supply) : null,
    mintAuthority: report.mintAuthority || null,
    freezeAuthority: report.freezeAuthority || null,
    totalHolders: Number.isFinite(report.totalHolders) ? report.totalHolders : null,
    holders: shares,
    markets: market ? { count: Array.isArray(report.markets) ? report.markets.length : 0, deepest: market } : null,
    totalLiquidityUsd: Number.isFinite(report.totalMarketLiquidity) ? report.totalMarketLiquidity : null,
    risks,
    score: Number.isFinite(report.score_normalised) ? report.score_normalised : null,
    creator: report.creator || null,
    creatorShare: typeof report.creatorBalance === "number" && token.supply ? Number((report.creatorBalance / token.supply).toFixed(6)) : null,
  };
}

export function reportUrl(mint) {
  return `${HOST}/tokens/${mint}/report`;
}

export async function readReport(cfg, mint) {
  const payload = await getJson(reportUrl(mint), {
    headers: { accept: "application/json", "user-agent": "solagent-dd (+https://github.com/Jonesc2321601/solagent-dd)" },
    proxy: cfg.rugcheckProxy || "",
    timeoutMs: cfg.timeoutMs,
  });
  const summary = summariseReport(payload);
  if (!summary) throw new Error("RugCheck returned no report");
  return summary;
}