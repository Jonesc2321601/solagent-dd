// The agent's tools. Each one reads one thing, and returns it as evidence:
// { value, source } where source says where the bytes came from. A tool that
// cannot read anything returns { missing } instead of throwing, so the memo can
// print "no data" and keep the rest of the investigation.

import { getJson, rpcCall } from "./http.js";
import { flowSummary, fetchTrades } from "./flow.js";
import { readDistribution, distributionUrl } from "./holders.js";
import { readReport, reportUrl } from "./rugcheck.js";
import { readComps, HOST as COMPS_HOST } from "./comps.js";

const ONCHAIN = "https://pro-api.coingecko.com/api/v3/onchain";
const GECKO = "https://api.geckoterminal.com/api/v2";

function headers(cfg) {
  const head = { accept: "application/json" };
  if (cfg.key) {
    head[cfg.plan === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = cfg.key;
  }
  return head;
}

function missing(tool, reason, endpoint) {
  return { tool, missing: true, reason, endpoint };
}

function usd(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

// A pool's reserve only means something if trades support it. The index prices some
// pools absurdly (a meme pool quoting $8b of reserve on $591k of 24h volume), and
// sorting by that number picks the junk pool as the place where an exit happens.
// The rule: a reserve more than 200x the pool's own 24h volume is not depth.
const DEPTH_TO_VOLUME = 200;

export function depthTrusted(reserve, volume24h) {
  if (!Number.isFinite(reserve) || reserve <= 0) return false;
  if (!Number.isFinite(volume24h) || volume24h <= 0) return reserve <= 1_000_000;
  return reserve <= Math.max(volume24h * DEPTH_TO_VOLUME, 1_000_000);
}

function poolRows(pools) {
  const rows = (pools || []).map((pool) => {
    const attr = pool.attributes || pool;
    const created = attr.pool_created_at ? Date.parse(attr.pool_created_at) : NaN;
    const reserve = usd(Number(attr.reserve_in_usd));
    const volume24h = usd(Number((attr.volume_usd || {}).h24));
    return {
      name: attr.name || "",
      address: attr.address || "",
      reserve,
      volume24h,
      trusted: depthTrusted(reserve, volume24h),
      buys24h: Number(((attr.transactions || {}).h24 || {}).buys) || 0,
      sells24h: Number(((attr.transactions || {}).h24 || {}).sells) || 0,
      ageHours: Number.isFinite(created) ? Math.max(0, (Date.now() - created) / 3600000) : null,
    };
  });
  // The pool the tape is read from is the one with the most money it can actually
  // support. Ties and the all-untrusted case fall back to volume.
  return rows.sort((a, b) => {
    if (a.trusted !== b.trusted) return a.trusted ? -1 : 1;
    if (a.trusted) return (b.reserve || 0) - (a.reserve || 0);
    return (b.volume24h || 0) - (a.volume24h || 0);
  });
}

export async function ddToken(cfg, mint) {
  const attempts = [
    { base: ONCHAIN, url: `${ONCHAIN}/networks/solana/tokens/${mint}`, label: "coingecko onchain token", needsKey: true },
    { base: GECKO, url: `${GECKO}/networks/solana/tokens/${mint}`, label: "geckoterminal token, price cross-checked on dexscreener", needsKey: false },
  ];
  for (const attempt of attempts) {
    if (attempt.needsKey && !cfg.key) continue;
    try {
      const body = await getJson(attempt.url, { headers: headers(cfg), proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
      const attr = (body && (body.data && body.data.attributes)) || {};
      if (!attr.address) continue;
      const priceUsd = usd(Number(attr.price_usd));
      // The same token, at the same moment, on a second host. A single host can be
      // right about the token and wrong about the price (a stale pool, a pool the
      // other host does not index), and the memo should say so rather than print one
      // number as if two hosts had agreed on it.
      const cross = await readSecondPrice(cfg, mint, priceUsd);
      return {
        tool: "dd_token",
        endpoint: attempt.url,
        crossEndpoint: cross.endpoint,
        label: attempt.label,
        value: {
          mint: attr.address,
          name: attr.name || "",
          symbol: attr.symbol || "",
          priceUsd,
          crossCheck: cross.check,
          fdvUsd: usd(Number(attr.fdv_usd)),
          marketCapUsd: usd(Number(attr.market_cap_usd)),
          totalSupply: usd(Number(attr.total_supply)),
          priceChange24h: usd(Number((attr.price_change_percentage || {}).h24)),
          // Token-level reserve, already summed across pools by the data provider.
          // Pool reserves include the paired asset, which makes a naive sum lie.
          totalReserveUsd: usd(Number(attr.total_reserve_in_usd)),
          volume24hUsd: usd(Number((attr.volume_usd || {}).h24)),
        },
        at: new Date().toISOString(),
      };
    } catch (err) {
      if (attempt === attempts[attempts.length - 1]) return missing("dd_token", err.message, attempt.url);
    }
  }
  return missing("dd_token", "no market endpoint answered", attempts[0].url);
}

const DEXSCREENER = "https://api.dexscreener.com/latest/dex/tokens";

// Two hosts pricing the same token should agree to within a hair. Two percent is
// wide enough for the fee tier of the deepest pool and the moment between two
// reads, and narrow enough that a real disagreement cannot hide inside it.
export const PRICE_AGREEMENT = 0.02;

// The relative gap between two dollar prices per token, or null when either side
// has no usable number. A missing price is not a match and not a mismatch.
export function priceAgreement(primary, secondary) {
  if (!Number.isFinite(primary) || primary <= 0) return null;
  if (!Number.isFinite(secondary) || secondary <= 0) return null;
  const spread = Math.abs(primary - secondary) / Math.max(primary, secondary);
  return { spread: Number(spread.toFixed(6)), agree: spread <= PRICE_AGREEMENT };
}

// The pair a token is actually priced in: the one with the most money behind it,
// not the first one the host happened to list. Pairs with no dollar price are not
// candidates, because a price the host could not state cannot be compared.
export function bestPairPrice(pairs) {
  const rows = (pairs || []).filter((pair) => pair && Number(pair.priceUsd) > 0);
  if (!rows.length) return null;
  const money = (pair) => Number((pair.liquidity || {}).usd) || 0;
  const best = rows.reduce((a, b) => (money(b) > money(a) ? b : a));
  const liquidity = Number((best.liquidity || {}).usd);
  return {
    priceUsd: Number(best.priceUsd),
    pair: `${(best.baseToken || {}).symbol || "?"} / ${(best.quoteToken || {}).symbol || "?"}`,
    dexId: best.dexId || null,
    liquidityUsd: Number.isFinite(liquidity) ? liquidity : null,
  };
}

// A second read of the same mint on a host the pools step may already have used.
// It never throws: a cross-check that could not run is recorded as a reading that
// did not happen, and the price above stands as one host's word.
export async function readSecondPrice(cfg, mint, primaryPriceUsd) {
  const endpoint = `${DEXSCREENER}/${mint}`;
  try {
    const body = await getJson(endpoint, { headers: headers(cfg), proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
    const best = bestPairPrice((body && body.pairs) || []);
    if (!best) {
      return { endpoint, check: { missing: true, reason: "the second host listed no pair with a dollar price" } };
    }
    const agreement = priceAgreement(primaryPriceUsd, best.priceUsd);
    return {
      endpoint,
      check: {
        priceUsd: best.priceUsd,
        pair: best.pair,
        dexId: best.dexId,
        liquidityUsd: best.liquidityUsd,
        spread: agreement ? agreement.spread : null,
      },
    };
  } catch (err) {
    return { endpoint, check: { missing: true, reason: err.message } };
  }
}

// DexScreener pairs, mapped onto the row shape the depth rule and the memo already use.
export function rowsFromPairs(pairs) {
  return (pairs || [])
    .filter((pair) => pair && (pair.liquidity || pair.volume))
    .map((pair) => {
      const reserve = Number((pair.liquidity || {}).usd);
      const volume24h = Number((pair.volume || {}).h24);
      const base = (pair.baseToken || {}).symbol || "?";
      const quote = (pair.quoteToken || {}).symbol || "?";
      const created = pair.pairCreatedAt ? Number(pair.pairCreatedAt) : NaN;
      return {
        name: `${base} / ${quote}`,
        address: pair.pairAddress || "",
        reserve: Number.isFinite(reserve) && reserve > 0 ? reserve : null,
        volume24h: Number.isFinite(volume24h) && volume24h > 0 ? volume24h : null,
        trusted: depthTrusted(reserve, volume24h),
        buys24h: null,
        sells24h: null,
        ageHours: Number.isFinite(created) ? Math.max(0, (Date.now() - created) / 3600000) : null,
      };
    })
    .sort((a, b) => {
      if (a.trusted !== b.trusted) return a.trusted ? -1 : 1;
      if (a.trusted) return (b.reserve || 0) - (a.reserve || 0);
      return (b.volume24h || 0) - (a.volume24h || 0);
    });
}

async function readDexScreenerPools(cfg, mint) {
  const url = `${DEXSCREENER}/${mint}`;
  const body = await getJson(url, { headers: headers(cfg), proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
  return { url, rows: rowsFromPairs((body && body.pairs) || []) };
}

export async function ddPools(cfg, mint) {
  const attempts = [
    { url: `${ONCHAIN}/networks/solana/tokens/${mint}/pools?page=1`, label: "coingecko onchain pools", needsKey: true },
    { url: `${GECKO}/networks/solana/tokens/${mint}/pools?page=1`, label: "geckoterminal pools", needsKey: false },
  ];
  for (const attempt of attempts) {
    if (attempt.needsKey && !cfg.key) continue;
    try {
      const body = await getJson(attempt.url, { headers: headers(cfg), proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
      const rows = poolRows((body && body.data) || []);
      if (!rows.length) continue;
      const trusted = rows.filter((row) => row.trusted);
      const depthRows = trusted.length ? trusted : rows;
      const total = depthRows.reduce((sum, row) => sum + (row.reserve || 0), 0);
      const buys = rows.reduce((sum, row) => sum + row.buys24h, 0);
      const sells = rows.reduce((sum, row) => sum + row.sells24h, 0);
      const deepest = depthRows[0];
      return {
        tool: "dd_pools",
        endpoint: attempt.url,
        label: attempt.label,
        value: {
          pools: rows.length,
          depthPools: depthRows.length,
          unbackedPools: rows.length - depthRows.length,
          liquidityUsd: total,
          deepestPoolUsd: deepest.reserve,
          deepestPool: deepest.name,
          deepestPoolAddress: deepest.address,
          deepestPoolTrusted: Boolean(deepest.trusted),
          volume24h: rows.reduce((sum, row) => sum + (row.volume24h || 0), 0),
          buys24h: buys,
          sells24h: sells,
          oldestPoolHours: Math.max(...rows.map((row) => row.ageHours || 0)),
        },
        at: new Date().toISOString(),
      };
    } catch (err) {
      if (attempt === attempts[attempts.length - 1]) {
        // Second and third homes for the pool list: another data host, then the
        // risk report. Both carry depth and pool count but no trade tape, so the
        // exit cost stays measurable and the flow does not.
        try {
          const alternate = await readDexScreenerPools(cfg, mint);
          if (alternate.rows.length) {
            const trustedRows = alternate.rows.filter((row) => row.trusted);
            const depthRows = trustedRows.length ? trustedRows : alternate.rows;
            const deepest = depthRows[0];
            return {
              tool: "dd_pools",
              endpoint: alternate.url,
              label: "dexscreener pairs",
              value: {
                pools: alternate.rows.length,
                depthPools: depthRows.length,
                unbackedPools: alternate.rows.length - depthRows.length,
                liquidityUsd: depthRows.reduce((sum, row) => sum + (row.reserve || 0), 0),
                deepestPoolUsd: deepest.reserve,
                deepestPool: deepest.name,
                deepestPoolAddress: deepest.address,
                deepestPoolTrusted: Boolean(deepest.trusted),
                volume24h: alternate.rows.reduce((sum, row) => sum + (row.volume24h || 0), 0),
                buys24h: null,
                sells24h: null,
                oldestPoolHours: Math.max(...alternate.rows.map((row) => row.ageHours || 0)),
              },
              at: new Date().toISOString(),
            };
          }
        } catch {
          // Fall through to the risk report below.
        }
        try {
          const report = await readReport(cfg, mint);
          if (report.markets && report.markets.deepest) {
            return {
              tool: "dd_pools",
              endpoint: reportUrl(mint),
              label: "rugcheck markets, deepest market only",
              value: {
                pools: report.markets.count,
                liquidityUsd: report.totalLiquidityUsd,
                deepestPoolUsd: report.markets.deepest.usd,
                deepestPool: report.markets.deepest.marketType,
                deepestPoolAddress: null,
                volume24h: null,
                buys24h: null,
                sells24h: null,
                oldestPoolHours: null,
                lpLockedPct: report.markets.deepest.lpLockedPct,
              },
              at: new Date().toISOString(),
            };
          }
        } catch (second) {
          return missing("dd_pools", `${err.message}; ${second.message}`, attempt.url);
        }
        return missing("dd_pools", err.message, attempt.url);
      }
    }
  }
  return missing("dd_pools", "no pool endpoint answered", attempts[0].url);
}

export async function ddAuthorities(cfg, mint) {
  let reason = "mint account not found";
  try {
    const account = await rpcCall(cfg.rpc, "getAccountInfo", [mint, { encoding: "jsonParsed" }], { timeoutMs: cfg.timeoutMs });
    const info = account && account.value && account.value.data && account.value.data.parsed
      ? account.value.data.parsed.info
      : null;
    if (!info) reason = "the mint account is not on this node";
    if (info) {
      const epoch = await rpcCall(cfg.rpc, "getEpochInfo", [], { timeoutMs: cfg.timeoutMs });
      return {
        tool: "dd_authorities",
        endpoint: cfg.rpc,
        label: "solana rpc getAccountInfo",
        value: {
          owner: account.value.owner,
          decimals: info.decimals,
          supply: Number(info.supply) / Math.pow(10, info.decimals || 0),
          mintAuthority: info.mintAuthority || null,
          freezeAuthority: info.freezeAuthority || null,
          epoch: epoch ? epoch.epoch : null,
          slot: epoch ? epoch.absoluteSlot : null,
        },
        at: new Date().toISOString(),
      };
    }
  } catch (err) {
    reason = err.message;
  }

  // Same two authorities, read by a host that does not rate-limit the call.
  try {
    const report = await readReport(cfg, mint);
    return {
      tool: "dd_authorities",
      endpoint: reportUrl(mint),
      label: "rugcheck report, mint and freeze authority",
      value: {
        decimals: report.decimals,
        supply: report.supplyRaw && report.decimals !== null ? Number(report.supplyRaw) / Math.pow(10, report.decimals) : null,
        mintAuthority: report.mintAuthority,
        freezeAuthority: report.freezeAuthority,
        deployPlatform: null,
        slot: null,
      },
      at: new Date().toISOString(),
    };
  } catch (err) {
    return missing("dd_authorities", `${reason}; ${err.message}`, cfg.rpc);
  }
}

export async function ddHolders(cfg, mint, supply) {
  const nodes = [cfg.holderRpc, cfg.rpc].filter(Boolean);
  let largest = null;
  let lastReason = "no node configured";

  for (const node of nodes) {
    try {
      const body = await rpcCall(node, "getTokenLargestAccounts", [mint], { timeoutMs: cfg.timeoutMs });
      const rows = (body && body.value) || [];
      if (!rows.length) {
        lastReason = "no token accounts returned";
        continue;
      }
      const amounts = rows.map((row) => Number(row.amount) / Math.pow(10, row.decimals ?? 0));
      const total = amounts.reduce((sum, value) => sum + value, 0);
      largest = {
        node,
        accounts: rows.length,
        largestAmount: amounts[0] || null,
        share: supply && supply > 0 ? Math.min(1, total / supply) : null,
      };
      break;
    } catch (err) {
      lastReason = err.message;
    }
  }

  let distribution = null;
  let endpoint = distributionUrl(mint);
  try {
    const read = await readDistribution(cfg, mint);
    distribution = read.value;
    endpoint = read.url;
  } catch (err) {
    if (lastReason === "no node configured") lastReason = err.message;
  }

  // The second opinion: RugCheck answers with the twenty largest accounts by
  // address, which survives the hosts that refuse an RPC holder call.
  let second = null;
  let secondReason = null;
  try {
    second = await readReport(cfg, mint);
  } catch (err) {
    secondReason = err.message;
  }

  if (!distribution && !largest && !second) {
    return missing("dd_holders", `${lastReason}; ${secondReason || "the second source gave nothing"}`, endpoint);
  }

  const sources = [];
  if (largest) sources.push("solana rpc getTokenLargestAccounts");
  if (second) sources.push("rugcheck top holders");
  if (distribution) sources.push("geckoterminal holder buckets");

  const top10 = [];
  if (distribution) top10.push(distribution.top10Share);
  if (second && second.holders) top10.push(second.holders.top10Share);
  const spread = top10.length === 2 ? Number(Math.abs(top10[0] - top10[1]).toFixed(4)) : null;

  return {
    tool: "dd_holders",
    endpoint,
    label: sources.join(" + "),
    value: {
      holders: distribution ? distribution.holders : second ? second.totalHolders : null,
      top1Share: second && second.holders ? second.holders.top1Share : null,
      top5Share: second && second.holders ? second.holders.top5Share : null,
      top10Share: distribution ? distribution.top10Share : second && second.holders ? second.holders.top10Share : largest ? largest.share : null,
      top40Share: distribution ? distribution.top40Share : null,
      nextTenShare: distribution ? distribution.nextTenShare : null,
      nextTwentyShare: distribution ? distribution.nextTwentyShare : null,
      restShare: distribution ? distribution.restShare : null,
      lastUpdated: distribution ? distribution.lastUpdated : null,
      developerShare: distribution ? distribution.developerShare : second ? second.creatorShare : null,
      honeypot: distribution ? distribution.honeypot : null,
      gtScore: distribution ? distribution.gtScore : second ? second.score : null,
      accounts: largest ? largest.accounts : second && second.holders ? second.holders.count : null,
      largest: largest ? largest.largestAmount : null,
      rpcShare: largest && largest.share !== null ? largest.share : null,
      sources,
      spread: spread,
      insiderWallets: second && second.holders ? second.holders.insiders : null,
    },
    at: new Date().toISOString(),
  };
}

// Comparables read the token the same way it reads its peers: fully diluted
// value divided by 24h volume, on the public Coingecko API, no key required.
// The token is looked up by contract address, because symbols collide and mints
// do not.
export async function ddComps(cfg, mint) {
  const url = `${COMPS_HOST}/coins/solana/contract/${mint}`;
  let read;
  try {
    read = await readComps(cfg, mint);
  } catch (err) {
    return missing("dd_comps", err.message, url);
  }
  const { value, coinUrl, names } = read;
  const measured = value.ownMultiple !== null || value.medianMultiple !== null;
  if (!measured) {
    return missing("dd_comps", "coingecko filed the coin without a value and a volume to divide", coinUrl);
  }
  return {
    tool: "dd_comps",
    endpoint: coinUrl,
    label: `coingecko ${value.categorySlug || value.category || "coin"} comparables, ${value.peers} peers`,
    value: { ...value, peerNames: names.length ? names : null },
    at: new Date().toISOString(),
  };
}

export async function ddFlow(cfg, mint, pools) {
  if (!pools || pools.missing) return missing("dd_flow", "no pool was found to read a tape from", GECKO);
  if (!pools.value.deepestPoolAddress) {
    return missing("dd_flow", "the pool list carried no pool address", GECKO);
  }
  const url = `${GECKO}/networks/solana/pools/${pools.value.deepestPoolAddress}/trades`;
  try {
    const rows = await fetchTrades(cfg, pools.value.deepestPoolAddress);
    // A reserve the pool's volume cannot support would make the exit cost look free,
    // so the tape is still read and the cost is left unmeasured.
    const trustedDepth = pools.value.deepestPoolTrusted !== false;
    const value = flowSummary(rows, {
      poolName: pools.value.deepestPool,
      poolUsd: trustedDepth ? pools.value.deepestPoolUsd : null,
    });
    if (!value) return missing("dd_flow", "the tape carried no usable trades", url);
    return {
      tool: "dd_flow",
      endpoint: url,
      label: "geckoterminal trades of the deepest pool",
      value: { ...value, mint, exitTrusted: trustedDepth },
      at: new Date().toISOString(),
    };
  } catch (err) {
    return missing("dd_flow", err.message, url);
  }
}

export const TOOL_SPECS = [
  {
    name: "dd_token",
    description: "Price, supply, market cap and 24h move for one Solana mint, from Coingecko onchain data or GeckoTerminal.",
    inputSchema: { type: "object", properties: { mint: { type: "string" } }, required: ["mint"] },
    run: (cfg, { mint }) => ddToken(cfg, mint),
  },
  {
    name: "dd_pools",
    description: "Every pool for a Solana mint: reserves, 24h volume, buy and sell counts, oldest pool age.",
    inputSchema: { type: "object", properties: { mint: { type: "string" } }, required: ["mint"] },
    run: (cfg, { mint }) => ddPools(cfg, mint),
  },
  {
    name: "dd_holders",
    description: "Holder concentration: how many wallets hold the token, the share held by the top 10, 11-20 and 21-40, the deployer's share, and the timestamp the buckets were computed at.",
    inputSchema: { type: "object", properties: { mint: { type: "string" }, supply: { type: "number" } }, required: ["mint"] },
    run: (cfg, { mint, supply }) => ddHolders(cfg, mint, supply),
  },
  {
    name: "dd_authorities",
    description: "Mint and freeze authority, decimals and supply for a Solana mint, plus the epoch the node answered at.",
    inputSchema: { type: "object", properties: { mint: { type: "string" } }, required: ["mint"] },
    run: (cfg, { mint }) => ddAuthorities(cfg, mint),
  },
  {
    name: "dd_flow",
    description: "Trade tape of the deepest pool: buy and sell dollars, net flow per hour, wallet count, round-trip share, and what $1k, $10k and $100k would cost to exit.",
    inputSchema: { type: "object", properties: { mint: { type: "string" } }, required: ["mint"] },
    run: async (cfg, { mint }) => {
      const pools = await ddPools(cfg, mint);
      return ddFlow(cfg, mint, pools);
    },
  },
  {
    name: "dd_comps",
    description: "Comparables: the token's fully diluted value divided by its 24h volume, set against the median of the tokens Coingecko files in the same category.",
    inputSchema: { type: "object", properties: { mint: { type: "string" } }, required: ["mint"] },
    run: (cfg, { mint }) => ddComps(cfg, mint),
  },
];