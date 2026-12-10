// Offline tests. They pin the two things that make this tool worth trusting:
// a missing reading stays missing, and a sentence with an unsupported number
// never reaches the reader. No network is touched here.

import test from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { compactUsd, pct, days, renderMemo, guardProse, allowedNumbers } from "../src/memo.js";
import { verdictOf, PLAN } from "../src/agent.js";
import { serveMcp } from "../src/mcp.js";
import { parseArgs } from "../src/cli.js";
import { exitCost, summariseTrades, flowSummary } from "../src/flow.js";
import { parseDistribution } from "../src/holders.js";
import { isTransient } from "../src/http.js";
import { topShares, deepestMarket, summariseReport } from "../src/rugcheck.js";
import { depthTrusted, rowsFromPairs, priceAgreement, bestPairPrice, PRICE_AGREEMENT } from "../src/tools.js";
import { multiple, median, slugFor, summariseComps } from "../src/comps.js";
import { cacheFresh } from "../src/http.js";

const MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

function bundle(overrides = {}) {
  const evidence = [
    { n: 1, tool: "dd_token", label: "geckoterminal token", endpoint: "https://api.geckoterminal.com/x", at: "2026-12-02T10:00:00Z",
      value: { mint: MINT, name: "USD Coin", symbol: "USDC", priceUsd: 1.0001, marketCapUsd: 61000000000, totalSupply: 61000000000, fdvUsd: null, priceChange24h: 0.02 } },
    { n: 2, tool: "dd_pools", label: "geckoterminal pools", endpoint: "https://api.geckoterminal.com/x/pools", at: "2026-12-02T10:00:01Z",
      value: { pools: 12, liquidityUsd: 900000, deepestPoolUsd: 400000, deepestPool: "USDC / SOL", volume24h: 1200000, buys24h: 900, sells24h: 1000, oldestPoolHours: 5169.6 } },
    { n: 3, tool: "dd_authorities", label: "solana rpc getAccountInfo", endpoint: "https://api.mainnet-beta.solana.com", at: "2026-12-02T10:00:02Z",
      value: { owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", decimals: 6, supply: 61000000000, mintAuthority: null, freezeAuthority: null, epoch: 700, slot: 300000000 } },
    { n: 4, tool: "dd_holders", missing: true, reason: "429 Too many requests for a specific RPC call", endpoint: "https://api.mainnet-beta.solana.com" },
    { n: 5, tool: "dd_comps", missing: true, reason: "comparables need a Coingecko key", endpoint: "https://api.coingecko.com/api/v3/coins" },
  ];
  return {
    mint: MINT,
    startedAt: "2026-12-02T10:00:00Z",
    evidence,
    measured: evidence.filter((item) => !item.missing).length,
    missing: evidence.filter((item) => item.missing).map((item) => ({ tool: item.tool, reason: item.reason, endpoint: item.endpoint })),
    ...overrides,
  };
}

test("formatting keeps magnitudes honest", () => {
  assert.equal(compactUsd(900000), "$900.0k");
  assert.equal(compactUsd(4000000), "$4.00m");
  assert.equal(compactUsd(61000000000), "$61.00b");
  assert.equal(compactUsd(null), "no data");
  assert.equal(pct(0.65), "65.0%");
  assert.equal(days(5169.6), "215.4 days");
  assert.equal(days(4), "4.0 hours");
});

test("the memo cites every figure and keeps missing readings visible", () => {
  const memo = renderMemo(bundle(), verdictOf(bundle()));
  assert.match(memo, /USD Coin \(USDC\) — due diligence/);
  assert.match(memo, /liquidity \$900\.0k across 12 pools \[2\]/);
  assert.match(memo, /oldest pool opened 215\.4 days ago \[2\]/);
  assert.match(memo, /mint authority none \[3\]/);
  assert.match(memo, /no data: 429 Too many requests/);
  assert.match(memo, /## Not measured/);
  assert.match(memo, /\[5\] dd_comps — https:\/\/api\.coingecko\.com/);
  assert.doesNotMatch(memo, /\[4\] solana rpc getTokenLargestAccounts[\s\S]*read at/);
});

test("a missing signal is not a zero and not a pass", () => {
  const complete = verdictOf(bundle());
  assert.equal(complete.used, 2);
  assert.equal(complete.level, "low");
  assert.deepEqual(complete.unmeasured.sort(), ["dd_comps", "dd_holders"]);

  const blind = bundle({
    evidence: [{ n: 1, tool: "dd_token", missing: true, reason: "no market endpoint answered", endpoint: "x" }],
    measured: 0,
    missing: [{ tool: "dd_token", reason: "no market endpoint answered", endpoint: "x" }],
  });
  const verdict = verdictOf(blind);
  assert.equal(verdict.used, 0);
  assert.equal(verdict.summary, "nothing could be measured");
  assert.match(renderMemo(blind, verdict), /no data: no market endpoint answered/);
});

test("live mint authority and thin liquidity push the verdict to high", () => {
  const risky = bundle();
  risky.evidence[1].value.liquidityUsd = 9000;
  risky.evidence[1].value.oldestPoolHours = 3;
  risky.evidence[2].value.mintAuthority = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";
  const verdict = verdictOf(risky);
  assert.equal(verdict.level, "high");
  assert.ok(verdict.reasons.some((line) => /mint authority is still live/.test(line)));
  assert.ok(verdict.reasons.some((line) => /liquidity is only 9000 USD/.test(line)));
  assert.ok(verdict.reasons.some((line) => /oldest pool is under a day old/.test(line)));
});

test("a live mint is reported, not scored, when the peers all have one", () => {
  // A fiat-backed issuer is supposed to hold the mint key; a memecoin holding it
  // is a different fact. The category decides which one this is, and the delta
  // is exactly the two points the live mint used to cost.
  const base = () => {
    const item = bundle();
    item.evidence[1].value.liquidityUsd = 9000;
    item.evidence[2].value.mintAuthority = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";
    return item;
  };

  const stable = base();
  stable.evidence = [...stable.evidence, { n: 6, tool: "dd_comps", value: { categorySlug: "usd-stablecoin", ratio: 0.03 } }];
  const stableVerdict = verdictOf(stable);

  const meme = base();
  meme.evidence = [...meme.evidence, { n: 6, tool: "dd_comps", value: { categorySlug: "meme-token", ratio: 0.09 } }];
  const memeVerdict = verdictOf(meme);

  assert.equal(stableVerdict.points - memeVerdict.points, 2);
  assert.ok(stableVerdict.reasons.some((line) => /reported and not scored/.test(line)));
  assert.ok(!stableVerdict.reasons.some((line) => /supply can be increased/.test(line)));
  assert.ok(memeVerdict.reasons.some((line) => /supply can be increased/.test(line)));
});

test("prose with a number the memo does not contain is dropped whole", () => {
  const memo = renderMemo(bundle(), verdictOf(bundle()));
  const prose = "Liquidity sits at $900.0k across 12 pools. The token trades at $4.20 with a 900% gain. Supply cannot be changed.";
  const guarded = guardProse(prose, memo);
  assert.equal(guarded.dropped.length, 1);
  assert.match(guarded.dropped[0].sentence, /\$4\.20/);
  assert.match(guarded.text, /Liquidity sits at \$900\.0k/);
  assert.match(guarded.text, /Supply cannot be changed/);
  assert.doesNotMatch(guarded.text, /900%/);
});

test("the guard compares numbers, not strings", () => {
  const memo = "liquidity $900.0k across 12 pools";
  const allowed = allowedNumbers(memo);
  assert.ok(allowed.has("900.0k") || allowed.has("900"));
  const guarded = guardProse("There are 12 pools.", memo);
  assert.equal(guarded.dropped.length, 0);
});

test("the plan is the plan, and it always ends with the comparables", () => {
  assert.deepEqual(PLAN.map((step) => step.tool), ["dd_token", "dd_pools", "dd_flow", "dd_authorities", "dd_holders", "dd_comps"]);
});

test("cli parses a mint, flags and --key=value forms", () => {
  const parsed = parseArgs([MINT, "--json", "--rpc=https://example", "--prose", "hello"]);
  assert.equal(parsed.mint, MINT);
  assert.equal(parsed.json, true);
  assert.equal(parsed.rpc, "https://example");
  assert.equal(parsed.prose, "hello");
  assert.throws(() => parseArgs(["--nope"]), /unknown option/);
  assert.throws(() => parseArgs([MINT, "extra"]), /unexpected argument/);
});

test("the mcp server lists the six tools and refuses unknown ones", async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const chunks = [];
  output.on("data", (chunk) => chunks.push(chunk.toString("utf8")));
  const done = serveMcp({ input, output });

  input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" })}\n`);
  input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })}\n`);
  input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "nope" } })}\n`);
  input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 4, method: "bogus" })}\n`);
  input.end();
  await done;

  const replies = chunks.join("").trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(replies[0].result.serverInfo.name, "solagent-dd");
  assert.deepEqual(replies[1].result.tools.map((tool) => tool.name), ["dd_token", "dd_pools", "dd_holders", "dd_authorities", "dd_flow", "dd_comps"]);
  assert.equal(replies[2].error.code, -32602);
  assert.equal(replies[3].error.code, -32601);
});

test("exit cost grows with size and never returns a negative", () => {
  const small = exitCost(1000, 100000);
  const big = exitCost(100000, 100000);
  assert.ok(small.total > 0.003 && small.total < 0.02);
  assert.ok(big.total > small.total);
  assert.equal(exitCost(1000, 0), null);
});

test("the tape summary keeps buys and sells apart and drops flagged anomalies", () => {
  const rows = [
    { attributes: { kind: "buy", volume_in_usd: "60", block_timestamp: "2026-12-03T10:00:00Z", tx_from_address: "w1" } },
    { attributes: { kind: "sell", volume_in_usd: "40", block_timestamp: "2026-12-03T10:10:00Z", tx_from_address: "w2" } },
    { attributes: { kind: "buy", volume_in_usd: "500", block_timestamp: "2026-12-03T10:11:00Z", tx_from_address: "w3", is_anomalous: true } },
  ];
  const summary = summariseTrades(rows);
  assert.equal(summary.trades, 2);
  assert.equal(summary.droppedAnomalous, 1);
  assert.equal(summary.buyUsd, 60);
  assert.equal(summary.sellUsd, 40);
  assert.equal(summary.netUsd, 20);
  assert.equal(summary.wallets, 2);
  assert.equal(summary.roundTripShare, 0);
  assert.equal(Math.round(summary.windowMinutes), 10);
});

test("a tape where one wallet both bought and sold counts as a round trip", () => {
  const rows = [
    { attributes: { kind: "buy", volume_in_usd: "50", block_timestamp: "2026-12-03T10:00:00Z", tx_from_address: "same" } },
    { attributes: { kind: "sell", volume_in_usd: "50", block_timestamp: "2026-12-03T10:05:00Z", tx_from_address: "same" } },
  ];
  const summary = flowSummary(rows, { poolName: "X / USDC", poolUsd: 10000 });
  assert.equal(summary.roundTripShare, 1);
  assert.equal(summary.topWalletShare, 1);
  assert.ok(summary.exit.usd10000.total > summary.exit.usd1000.total);
});

test("holder buckets come through as shares of supply, not percentages", () => {
  const distribution = parseDistribution({
    holders: {
      count: 264846,
      distribution_percentage: { top_10: "45.2906", "11_20": "10.8361", "21_40": "13.6312", rest: "30.2421" },
      last_updated: "2026-12-03T08:09:49Z",
    },
    mint_authority: "no",
    freeze_authority: "no",
    developer_holding_percentage: 0,
    is_honeypot: "unknown",
    gt_score: 84,
  });
  assert.equal(distribution.holders, 264846);
  assert.ok(Math.abs(distribution.top10Share - 0.452906) < 1e-9);
  assert.ok(Math.abs(distribution.top40Share - 0.697579) < 1e-6);
  assert.equal(distribution.lastUpdated, "2026-12-03T08:09:49Z");
  assert.equal(distribution.mintAuthority, false);
  assert.equal(distribution.honeypot, "unknown");
});

test("token info without holder buckets is not turned into a zero", () => {
  assert.equal(parseDistribution({ holders: null }), null);
  assert.equal(parseDistribution({}), null);
  assert.equal(parseDistribution(null), null);
  const thin = parseDistribution({ holders: { count: 12, distribution_percentage: {} } });
  assert.equal(thin, null);
});

test("a reset connection is retried, a 404 is not", () => {
  assert.equal(isTransient(Object.assign(new Error("fetch failed"), { code: "ECONNRESET" })), true);
  assert.equal(isTransient(Object.assign(new Error("connect"), { cause: { code: "UND_ERR_CONNECT_TIMEOUT" } })), true);
  assert.equal(isTransient(new Error("fetch failed")), true);
  assert.equal(isTransient(new Error("HTTP 404 from https://api.example/x")), false);
  assert.equal(isTransient(new Error("that is not json")), false);
});

test("rugcheck holders become shares of supply with the biggest first", () => {
  const shares = topShares([
    { address: "a", pct: 15.4467, insider: false },
    { address: "b", pct: 10.9228, insider: true },
    { address: "c", pct: 3.0035, insider: false },
  ]);
  assert.equal(shares.count, 3);
  assert.equal(shares.insiders, 1);
  assert.ok(Math.abs(shares.top1Share - 0.154467) < 1e-6);
  assert.ok(Math.abs(shares.top5Share - 0.29373) < 1e-5);
  assert.equal(topShares([]), null);
  assert.equal(topShares(null), null);
});

test("the deepest market is picked by money, not by order", () => {
  const market = deepestMarket([
    { marketType: "raydium", pubkey: "p1", lp: { baseUSD: 10, quoteUSD: 5, lpLockedPct: 40 } },
    { marketType: "orca", pubkey: "p2", lp: { baseUSD: 900000, quoteUSD: 100000, lpLockedPct: 100 } },
    { marketType: "empty", pubkey: "p3", lp: null },
  ]);
  assert.equal(market.marketType, "orca");
  assert.equal(market.usd, 1000000);
  assert.ok(Math.abs(market.lpLockedPct - 1) < 1e-9);
  assert.equal(deepestMarket([]), null);
});

test("a report with no holders does not invent a concentration", () => {
  const summary = summariseReport({ token: { supply: "1000", decimals: 6 }, topHolders: [], markets: [], mintAuthority: null });
  assert.equal(summary.holders, null);
  assert.equal(summary.markets, null);
  assert.equal(summary.freezeAuthority, null);
});

test("a reserve the pool's own volume cannot support is not depth", () => {
  assert.equal(depthTrusted(17_500_000, 90_000_000), true);
  assert.equal(depthTrusted(8_051_218_405, 591_172), false);
  assert.equal(depthTrusted(3_790_000, 299_000), true);
  assert.equal(depthTrusted(0, 1_000_000), false);
  assert.equal(depthTrusted(null, 10), false);
  assert.equal(depthTrusted(500_000, null), true);
  assert.equal(depthTrusted(2_000_000, null), false);
});

test("a cached read expires, and a read without a timestamp never counts", () => {
  const now = 1_000_000;
  assert.equal(cacheFresh({ at: now - 1000, value: 1 }, now, 600000), true);
  assert.equal(cacheFresh({ at: now - 700000, value: 1 }, now, 600000), false);
  assert.equal(cacheFresh({ at: now - 1000, value: 1 }, now, 0), false);
  assert.equal(cacheFresh({ value: 1 }, now, 600000), false);
  assert.equal(cacheFresh(null, now, 600000), false);
});

test("pairs from the second host land in the same row shape, trusted first", () => {
  const rows = rowsFromPairs([
    { liquidity: { usd: 8_000_000_000 }, volume: { h24: 500_000 }, baseToken: { symbol: "MONERO" }, quoteToken: { symbol: "USDC" }, pairAddress: "a" },
    { liquidity: { usd: 4_000_000 }, volume: { h24: 900_000 }, baseToken: { symbol: "WIF" }, quoteToken: { symbol: "SOL" }, pairAddress: "b" },
  ]);
  assert.equal(rows[0].name, "WIF / SOL");
  assert.equal(rows[0].trusted, true);
  assert.equal(rows[1].trusted, false);
  assert.equal(rows[1].reserve, 8_000_000_000);
  assert.equal(rows[0].buys24h, null);
});

test("a multiple needs both sides, and the category slug falls back to a slug", () => {
  assert.equal(multiple(200, 10), 20);
  assert.equal(multiple(200, 0), null);
  assert.equal(multiple(null, 10), null);
  assert.equal(multiple("", 10), null);
  assert.equal(multiple(0, 10), null);
  assert.equal(slugFor("Decentralized Exchange (DEX)", [{ id: "decentralized-exchange", name: "Decentralized Exchange (DEX)" }]), "decentralized-exchange");
  assert.equal(slugFor("Meme", []), "meme");
  assert.equal(slugFor(null, []), null);
});

test("the median is the middle of an odd count and the mean of two in an even one", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
  assert.equal(median([null, undefined, NaN, 5]), 5);
});

test("comparables put the token against its own category, and the token is not its own peer", () => {
  const coin = {
    id: "jupiter-exchange-solana",
    symbol: "jup",
    categories: ["Decentralized Exchange (DEX)"],
    market_data: { fully_diluted_valuation: { usd: 1_475_231_426 }, total_volume: { usd: 43_948_520 }, market_cap: { usd: 900_000_000 } },
  };
  const peers = [
    { id: "jupiter-exchange-solana", fully_diluted_valuation: 1_475_231_426, total_volume: 43_948_520 },
    { id: "a", fully_diluted_valuation: 100, total_volume: 10 },
    { id: "b", fully_diluted_valuation: 300, total_volume: 10 },
    { id: "c", fully_diluted_valuation: 200, total_volume: 0 },
  ];
  const value = summariseComps({ coin, peers, categorySlug: "decentralized-exchange", peersWithBoth: 2 });
  assert.equal(value.peers, 4);
  assert.equal(value.ownMultiple, 33.57);
  assert.equal(value.medianMultiple, 20);
  assert.equal(value.ratio, 1.68);
  assert.equal(value.category, "Decentralized Exchange (DEX)");
  assert.equal(value.symbol, "JUP");
  assert.equal(value.peersWithBoth, 2);
});

test("a coin with no value or no volume reports a missing multiple, never a zero", () => {
  const value = summariseComps({
    coin: { id: "x", symbol: "x", categories: ["Meme"], market_data: { fully_diluted_valuation: { usd: 0 }, total_volume: { usd: 10 } } },
    peers: [],
    categorySlug: "meme",
    peersWithBoth: 0,
  });
  assert.equal(value.ownMultiple, null);
  assert.equal(value.medianMultiple, null);
  assert.equal(value.ratio, null);
  assert.equal(value.peers, 0);
});

// --- the price cross-check ------------------------------------------------------

function withCross(check, endpoint) {
  const base = bundle();
  const [token, ...rest] = base.evidence;
  return { ...base, evidence: [{ ...token, crossEndpoint: endpoint, value: { ...token.value, crossCheck: check } }, ...rest] };
}

test("two prices agree or they do not, and a missing price is neither", () => {
  assert.equal(PRICE_AGREEMENT, 0.02);
  assert.deepEqual(priceAgreement(1, 1), { spread: 0, agree: true });
  assert.equal(priceAgreement(1, 1.015).agree, true);
  assert.equal(priceAgreement(1, 1.05).agree, false);
  assert.equal(priceAgreement(1, 1.05).spread, 0.047619);
  assert.equal(priceAgreement(null, 1), null);
  assert.equal(priceAgreement(1, 0), null);
  assert.equal(priceAgreement(0, 1), null);
});

test("the cross-check reads the deepest pair, not the first one listed", () => {
  const best = bestPairPrice([
    { priceUsd: "0.5", liquidity: { usd: 1000 }, baseToken: { symbol: "WIF" }, quoteToken: { symbol: "SOL" }, dexId: "raydium" },
    { priceUsd: "0.501", liquidity: { usd: 900000 }, baseToken: { symbol: "WIF" }, quoteToken: { symbol: "USDC" }, dexId: "orca" },
    { priceUsd: null, liquidity: { usd: 5000000 }, baseToken: { symbol: "WIF" }, quoteToken: { symbol: "USDT" } },
  ]);
  assert.equal(best.dexId, "orca");
  assert.equal(best.pair, "WIF / USDC");
  assert.equal(best.priceUsd, 0.501);
  assert.equal(best.liquidityUsd, 900000);
  assert.equal(bestPairPrice([]), null);
  assert.equal(bestPairPrice([{ liquidity: { usd: 10 } }]), null);
});

test("the memo prints the second host's price and says where it read it", () => {
  const endpoint = "https://api.dexscreener.com/latest/dex/tokens/" + MINT;
  const agree = withCross({ priceUsd: 1.0002, pair: "USDC / USDT", dexId: "orca", liquidityUsd: 4000000, spread: 0.0001 }, endpoint);
  const memo = renderMemo(agree, verdictOf(agree));
  assert.match(memo, /a second host prices USDC \/ USDT on orca at \$1\.00, 0\.01% apart from the figure above \[1\]/);
  assert.match(memo, /\[1\] geckoterminal token — https:\/\/api\.geckoterminal\.com\/x\n     cross-checked on https:\/\/api\.dexscreener\.com\/latest\/dex\/tokens\//);
  // a cross-check that could not run leaves the price reading in place
  const quiet = renderMemo(withCross({ missing: true, reason: "429 Too many requests" }, endpoint), verdictOf(withCross({ missing: true, reason: "429 Too many requests" }, endpoint)));
  assert.match(quiet, /the second price host did not answer \(429 Too many requests\), so the price above is one host's word \[1\]/);
  assert.match(quiet, /\[1\] geckoterminal token — [^\n]*\n     cross-checked on [^\n]*\n     read at /);
});

test("a price split past two percent is named in the verdict, and a split under it is not", () => {
  const wide = withCross({ priceUsd: 1.05, pair: "USDC / USDT", dexId: "orca", liquidityUsd: 4000000, spread: 0.047619 }, "https://api.dexscreener.com/x");
  const verdict = verdictOf(wide);
  assert.ok(verdict.reasons.some((reason) => /two hosts price this token 4\.8% apart/.test(reason)));
  assert.equal(verdict.used, 2, "a reported reading does not become a scored signal");

  const tight = withCross({ priceUsd: 1.0002, pair: "USDC / USDT", dexId: "orca", liquidityUsd: 4000000, spread: 0.0001 }, "https://api.dexscreener.com/x");
  assert.ok(!verdictOf(tight).reasons.some((reason) => /two hosts price/.test(reason)));
});
