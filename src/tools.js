// The agent's tools. Each one reads one thing, and returns it as evidence:
// { value, source } where source says where the bytes came from. A tool that
// cannot read anything returns { missing } instead of throwing, so the memo can
// print "no data" and keep the rest of the investigation.

import { getJson, rpcCall } from "./http.js";
import { flowSummary, fetchTrades } from "./flow.js";
import { readDistribution, distributionUrl } from "./holders.js";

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

function poolRows(pools) {
  const rows = (pools || []).map((pool) => {
    const attr = pool.attributes || pool;
    const created = attr.pool_created_at ? Date.parse(attr.pool_created_at) : NaN;
    return {
      name: attr.name || "",
      address: attr.address || "",
      reserve: usd(Number(attr.reserve_in_usd)),
      volume24h: usd(Number((attr.volume_usd || {}).h24)),
      buys24h: Number(((attr.transactions || {}).h24 || {}).buys) || 0,
      sells24h: Number(((attr.transactions || {}).h24 || {}).sells) || 0,
      ageHours: Number.isFinite(created) ? Math.max(0, (Date.now() - created) / 3600000) : null,
    };
  });
  return rows.sort((a, b) => (b.reserve || 0) - (a.reserve || 0));
}

export async function ddToken(cfg, mint) {
  const attempts = [
    { base: ONCHAIN, url: `${ONCHAIN}/networks/solana/tokens/${mint}`, label: "coingecko onchain token", needsKey: true },
    { base: GECKO, url: `${GECKO}/networks/solana/tokens/${mint}`, label: "geckoterminal token", needsKey: false },
  ];
  for (const attempt of attempts) {
    if (attempt.needsKey && !cfg.key) continue;
    try {
      const body = await getJson(attempt.url, { headers: headers(cfg), proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
      const attr = (body && (body.data && body.data.attributes)) || {};
      if (!attr.address) continue;
      return {
        tool: "dd_token",
        endpoint: attempt.url,
        label: attempt.label,
        value: {
          mint: attr.address,
          name: attr.name || "",
          symbol: attr.symbol || "",
          priceUsd: usd(Number(attr.price_usd)),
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
      const total = rows.reduce((sum, row) => sum + (row.reserve || 0), 0);
      const buys = rows.reduce((sum, row) => sum + row.buys24h, 0);
      const sells = rows.reduce((sum, row) => sum + row.sells24h, 0);
      return {
        tool: "dd_pools",
        endpoint: attempt.url,
        label: attempt.label,
        value: {
          pools: rows.length,
          liquidityUsd: total,
          deepestPoolUsd: rows[0].reserve,
          deepestPool: rows[0].name,
          deepestPoolAddress: rows[0].address,
          volume24h: rows.reduce((sum, row) => sum + (row.volume24h || 0), 0),
          buys24h: buys,
          sells24h: sells,
          oldestPoolHours: Math.max(...rows.map((row) => row.ageHours || 0)),
        },
        at: new Date().toISOString(),
      };
    } catch (err) {
      if (attempt === attempts[attempts.length - 1]) return missing("dd_pools", err.message, attempt.url);
    }
  }
  return missing("dd_pools", "no pool endpoint answered", attempts[0].url);
}

export async function ddAuthorities(cfg, mint) {
  try {
    const account = await rpcCall(cfg.rpc, "getAccountInfo", [mint, { encoding: "jsonParsed" }], { timeoutMs: cfg.timeoutMs });
    const info = account && account.value && account.value.data && account.value.data.parsed
      ? account.value.data.parsed.info
      : null;
    if (!info) return missing("dd_authorities", "mint account not found", cfg.rpc);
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
  } catch (err) {
    return missing("dd_authorities", err.message, cfg.rpc);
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

  if (!distribution && !largest) return missing("dd_holders", lastReason, endpoint);

  return {
    tool: "dd_holders",
    endpoint,
    label: distribution ? "geckoterminal token info, holder buckets" : "solana rpc getTokenLargestAccounts",
    value: {
      holders: distribution ? distribution.holders : null,
      top10Share: distribution ? distribution.top10Share : largest ? largest.share : null,
      top40Share: distribution ? distribution.top40Share : null,
      nextTenShare: distribution ? distribution.nextTenShare : null,
      nextTwentyShare: distribution ? distribution.nextTwentyShare : null,
      restShare: distribution ? distribution.restShare : null,
      lastUpdated: distribution ? distribution.lastUpdated : null,
      developerShare: distribution ? distribution.developerShare : null,
      honeypot: distribution ? distribution.honeypot : null,
      gtScore: distribution ? distribution.gtScore : null,
      accounts: largest ? largest.accounts : null,
      largest: largest ? largest.largestAmount : null,
      rpcShare: largest && largest.share !== null ? largest.share : null,
    },
    at: new Date().toISOString(),
  };
}

export async function ddComps(cfg, id) {
  if (!cfg.key) return missing("dd_comps", "comparables need a Coingecko key", "https://api.coingecko.com/api/v3/coins");
  const base = cfg.plan === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
  const url = `${base}/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`;
  try {
    const body = await getJson(url, { headers: headers(cfg), proxy: cfg.proxy, timeoutMs: cfg.timeoutMs });
    const market = body.market_data || {};
    return {
      tool: "dd_comps",
      endpoint: url,
      label: "coingecko coin",
      value: {
        coingeckoId: body.id,
        category: body.categories && body.categories[0] ? body.categories[0] : null,
        marketCapUsd: usd(market.market_cap ? market.market_cap.usd : null),
        volume24hUsd: usd(market.total_volume ? market.total_volume.usd : null),
        change7d: usd(market.price_change_percentage_7d),
      },
      at: new Date().toISOString(),
    };
  } catch (err) {
    return missing("dd_comps", err.message, url);
  }
}

export async function ddFlow(cfg, mint, pools) {
  if (!pools || pools.missing) return missing("dd_flow", "no pool was found to read a tape from", GECKO);
  if (!pools.value.deepestPoolAddress) {
    return missing("dd_flow", "the pool list carried no pool address", GECKO);
  }
  const url = `${GECKO}/networks/solana/pools/${pools.value.deepestPoolAddress}/trades`;
  try {
    const rows = await fetchTrades(cfg, pools.value.deepestPoolAddress);
    const value = flowSummary(rows, {
      poolName: pools.value.deepestPool,
      poolUsd: pools.value.deepestPoolUsd,
    });
    if (!value) return missing("dd_flow", "the tape carried no usable trades", url);
    return {
      tool: "dd_flow",
      endpoint: url,
      label: "geckoterminal trades of the deepest pool",
      value: { ...value, mint },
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
    description: "Same-category comparables from Coingecko: market cap, 24h volume and 7d move for a Coingecko coin id.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    run: (cfg, { id }) => ddComps(cfg, id),
  },
];