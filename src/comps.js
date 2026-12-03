// What the category pays, measured the same way for the token and its peers.
//
// The only number here that is not a price: fully diluted value divided by 24h
// volume. It answers "how many days of trading does the market charge for this
// token", so a token can be compared with the tokens Coingecko files it next to
// without pretending that market cap means the same thing across sectors.

import { getJson } from "./http.js";

export const HOST = "https://api.coingecko.com/api/v3";

const HEADERS = { accept: "application/json" };

export function positiveNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

// Fully diluted value per dollar of daily volume. Null when either side is
// missing: a multiple built on a missing volume is not a number, it is a guess.
export function multiple(fdv, volume24h) {
  const f = positiveNumber(fdv);
  const v = positiveNumber(volume24h);
  if (f === null || v === null) return null;
  return f / v;
}

export function median(values) {
  const clean = values.filter((n) => typeof n === "number" && Number.isFinite(n)).sort((a, b) => a - b);
  if (clean.length === 0) return null;
  const mid = Math.floor(clean.length / 2);
  return clean.length % 2 === 1 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
}

// Coingecko indexes categories by a slug ("decentralized-exchange"), while a
// coin carries the display name ("Decentralized Exchange (DEX)"). Prefer the
// published list, fall back to a slug the API is likely to accept.
export function slugFor(category, categories = []) {
  if (!category) return null;
  const hit = categories.find((entry) => String(entry.name || "").toLowerCase() === String(category).toLowerCase());
  // The published list calls the field category_id; older payloads used id.
  if (hit && (hit.category_id || hit.id)) return hit.category_id || hit.id;
  return String(category)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function summariseComps({ coin, peers, categorySlug, peersWithBoth = 0 }) {
  const market = (coin && coin.market_data) || {};
  const fdvUsd = positiveNumber(market.fully_diluted_valuation && market.fully_diluted_valuation.usd);
  const volume24hUsd = positiveNumber(market.total_volume && market.total_volume.usd);
  const marketCapUsd = positiveNumber(market.market_cap && market.market_cap.usd);
  const own = multiple(fdvUsd, volume24hUsd);
  const peerMultiples = (peers || [])
    .filter((row) => !coin || row.id !== coin.id)
    .map((row) => multiple(row.fully_diluted_valuation, row.total_volume));
  const peerMedian = median(peerMultiples);
  return {
    coingeckoId: (coin && coin.id) || null,
    symbol: (coin && coin.symbol) ? String(coin.symbol).toUpperCase() : null,
    category: (coin && Array.isArray(coin.categories) && coin.categories[0]) || null,
    categorySlug: categorySlug || null,
    peers: (peers || []).length,
    peersWithBoth,
    fdvUsd,
    volume24hUsd,
    marketCapUsd,
    ownMultiple: own === null ? null : Math.round(own * 100) / 100,
    medianMultiple: peerMedian === null ? null : Math.round(peerMedian * 100) / 100,
    ratio: own === null || peerMedian === null ? null : Math.round((own / peerMedian) * 100) / 100,
  };
}

async function readCategories(cfg) {
  try {
    const body = await getJson(`${HOST}/coins/categories/list`, { headers: HEADERS, proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
    return Array.isArray(body) ? body : [];
  } catch {
    return [];
  }
}

// A token is filed on Coingecko by contract address for its chain, which is the
// only mapping that cannot collide: symbols are reused, mints are not.
export async function readComps(cfg, mint) {
  const coinUrl = `${HOST}/coins/solana/contract/${mint}?localization=false&tickers=false&market_data=true`
    + "&community_data=false&developer_data=false&sparkline=false";
  const coin = await getJson(coinUrl, { headers: HEADERS, proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
  if (!coin || !coin.id) throw new Error("coingecko answered without a coin id");

  const categories = await readCategories(cfg);
  const names = Array.isArray(coin.categories) ? coin.categories.slice(0, 3) : [];

  // A coin carries several labels ("Solana Ecosystem", "Meme", "Dog-Themed").
  // The broadest one is useless for comparison, so try each and keep the
  // narrowest set that still has enough tokens to take a median from. A category
  // with two peers is a story, not a benchmark.
  const MIN_PEERS = 8;
  // "Solana Ecosystem" and friends are chain labels, not sectors: every token on
  // the chain is a peer, so the median is meaningless. Skip them unless the coin
  // carries nothing else.
  const CHAIN_LABELS = new Set([
    "solana-ecosystem", "ethereum-ecosystem", "binance-smart-chain", "polygon-ecosystem",
    "arbitrum-ecosystem", "base-ecosystem", "sui-ecosystem", "aptos-ecosystem",
    "made-in-usa", "proof-of-stake-pos", "smart-contract-platform",
  ]);
  let slug = null;
  let peers = [];
  let peersWithBoth = 0;
  let chosen = null;
  for (const name of names) {
    const candidate = slugFor(name, categories);
    if (!candidate) continue;
    if (CHAIN_LABELS.has(candidate)) continue;
    const peerUrl = `${HOST}/coins/markets?vs_currency=usd&category=${encodeURIComponent(candidate)}`
      + "&order=market_cap_desc&per_page=250&page=1";
    let rows = [];
    try {
      const body = await getJson(peerUrl, { headers: HEADERS, proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
      if (Array.isArray(body)) rows = body;
    } catch {
      continue;
    }
    if (rows.length < MIN_PEERS) continue;
    const both = rows.filter((row) => multiple(row.fully_diluted_valuation, row.total_volume) !== null).length;
    if (chosen === null || rows.length < peers.length) {
      chosen = name;
      slug = candidate;
      peers = rows;
      peersWithBoth = both;
    }
    if (rows.length <= MIN_PEERS + 4) break;
  }
  let fellBack = false;
  if (!chosen && names[0]) {
    const first = slugFor(names[0], categories);
    if (first) {
      const peerUrl = `${HOST}/coins/markets?vs_currency=usd&category=${encodeURIComponent(first)}`
        + "&order=market_cap_desc&per_page=250&page=1";
      try {
        const body = await getJson(peerUrl, { headers: HEADERS, proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
        if (Array.isArray(body)) {
          peers = body;
          peersWithBoth = body.filter((row) => multiple(row.fully_diluted_valuation, row.total_volume) !== null).length;
          slug = first;
          fellBack = true;
        }
      } catch { }
    }
  }
  const name = chosen || (names[0] || null);

  const value = summariseComps({ coin: { ...coin, categories: name ? [name] : coin.categories }, peers, categorySlug: slug, peersWithBoth });
  value.chainLabel = fellBack;
  return { value, coinUrl, peerCount: peers.length, names: peers.slice(0, 5).map((row) => row.symbol && row.symbol.toUpperCase()) };
}