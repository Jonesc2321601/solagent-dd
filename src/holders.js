// Holder concentration without a keyed RPC.
//
// The public Solana nodes refuse getTokenLargestAccounts and getProgramAccounts,
// so bucket shares come from GeckoTerminal's token info, which reports the share
// held by the top 10, 11-20 and 21-40 wallets, the total wallet count, and the
// timestamp it computed them at. The buckets are measurement, not estimate, and
// the memo prints the timestamp so a reader can tell how stale they are.

import { getJson } from "./http.js";

const GECKO = "https://api.geckoterminal.com/api/v2";

function toShare(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(1, Math.max(0, parsed / 100));
}

function toBool(value) {
  if (value === "yes") return true;
  if (value === "no") return false;
  return null;
}

export function parseDistribution(attributes) {
  if (!attributes || typeof attributes !== "object") return null;
  const holders = attributes.holders;
  if (!holders || typeof holders !== "object") return null;

  const buckets = holders.distribution_percentage || {};
  const top10Share = toShare(buckets.top_10);
  const nextTenShare = toShare(buckets["11_20"]);
  const nextTwentyShare = toShare(buckets["21_40"]);
  const restShare = toShare(buckets.rest);
  const parts = [top10Share, nextTenShare, nextTwentyShare].filter((value) => value !== null);
  if (!parts.length) return null;

  const count = Number(holders.count);
  const score = Number(attributes.gt_score);

  return {
    holders: Number.isFinite(count) ? count : null,
    top10Share,
    nextTenShare,
    nextTwentyShare,
    top40Share: top10Share === null ? null : parts.reduce((sum, value) => sum + value, 0),
    restShare,
    lastUpdated: typeof holders.last_updated === "string" ? holders.last_updated : null,
    developerShare: toShare(attributes.developer_holding_percentage),
    mintAuthority: toBool(attributes.mint_authority),
    freezeAuthority: toBool(attributes.freeze_authority),
    honeypot: typeof attributes.is_honeypot === "string" ? attributes.is_honeypot : null,
    gtScore: Number.isFinite(score) ? score : null,
  };
}

export function distributionUrl(mint) {
  return `${GECKO}/networks/solana/tokens/${mint}/info`;
}

export async function readDistribution(cfg, mint) {
  const url = distributionUrl(mint);
  const body = await getJson(url, {
    headers: { accept: "application/json" },
    proxy: cfg.proxy,
    timeoutMs: cfg.timeoutMs,
    label: "token info",
  });
  const attributes = body && body.data ? body.data.attributes : null;
  const value = parseDistribution(attributes);
  if (!value) throw new Error("the token info carried no holder distribution");
  return { url, value };
}