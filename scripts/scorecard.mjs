#!/usr/bin/env node
// One table, ten mints, the same six readings each: the run that proves the tool
// works on tokens the people reading it already know, and prints "no data" where
// a host would not answer. Usage: node scripts/scorecard.mjs [--out demo/scorecard]

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { loadEnv, readConfig } from "../src/env.js";
import { investigate, verdictOf } from "../src/agent.js";

const MINTS = [
  ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "USDC"],
  ["EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", "WIF"],
  ["JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", "JUP"],
  ["DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", "BONK"],
  ["HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", "PYTH"],
  ["jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL", "JTO"],
  ["4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", "RAY"],
  ["85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ", "W"],
  ["MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5", "MEW"],
  ["2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv", "PENGU"],
];

const OUT_DIR = (() => {
  const at = process.argv.indexOf("--out");
  return at > 0 && process.argv[at + 1] ? process.argv[at + 1] : "demo/scorecard";
})();

function pctText(value, digits = 1) {
  return Number.isFinite(value) ? `${(value * 100).toFixed(digits)}%` : "no data";
}

function usdText(value) {
  if (!Number.isFinite(value)) return "no data";
  if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(2)}m`;
  if (Math.abs(value) >= 1e3) return `$${(value / 1e3).toFixed(1)}k`;
  return `$${value.toFixed(0)}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const cfg = readConfig(loadEnv(process.cwd()));
  const rows = [];
  for (const [mint, label] of MINTS) {
    const started = Date.now();
    let bundle;
    try {
      bundle = await investigate(cfg, mint, { onStep: () => {} });
    } catch (err) {
      rows.push({ mint, label, error: err.message });
      continue;
    }
    const verdict = verdictOf(bundle);
    const by = (tool) => bundle.evidence.find((item) => item.tool === tool && !item.missing);
    const holders = by("dd_holders");
    const pools = by("dd_pools");
    const flow = by("dd_flow");
    const authorities = by("dd_authorities");
    const token = by("dd_token");
    rows.push({
      mint,
      label: ((token && token.value.symbol) || label || "").replace(/^\$/, ""),
      verdict: verdict.level,
      points: verdict.points,
      measured: bundle.measured,
      missing: bundle.missing.map((item) => item.tool),
      wallets: holders ? holders.value.holders : null,
      top1: holders ? holders.value.top1Share : null,
      top10: holders ? holders.value.top10Share : null,
      holdersSource: holders ? holders.value.sources : null,
      liquidity: pools ? pools.value.liquidityUsd : null,
      deepest: pools ? pools.value.deepestPoolUsd : null,
      poolCount: pools ? pools.value.pools : null,
      depthPools: pools ? pools.value.depthPools : null,
      exit10k: flow && flow.value.exit ? flow.value.exit.usd10000.total : null,
      netUsd: flow ? flow.value.netUsd : null,
      tapeWallets: flow ? flow.value.wallets : null,
      topWallet: flow ? flow.value.topWalletShare : null,
      mintAuthority: authorities ? authorities.value.mintAuthority : null,
      freezeAuthority: authorities ? authorities.value.freezeAuthority : null,
      ms: Date.now() - started,
    });
    process.stderr.write(`${rows[rows.length - 1].label || mint}: ${verdict.summary} (${rows[rows.length - 1].ms} ms)\n`);
    await sleep(6000);
  }

  const head = "| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |";
  const rule = "|---|---|---|---|---|---|---|---|---|---|---|";
  const lines = rows.map((row) => {
    if (row.error) return `| ${row.label || row.mint} | run failed | — | — | — | — | — | — | — | — | — |`;
    const authorities = `${row.mintAuthority ? "live" : "none"} / ${row.freezeAuthority ? "live" : "none"}`;
    const covered = row.depthPools || row.poolCount;
    const ofAll = row.depthPools && row.poolCount > row.depthPools ? ` of ${row.poolCount}` : "";
    const depth = row.poolCount
      ? `${usdText(row.deepest)} in the deepest of ${covered}${ofAll}`
      : "no data";
    return `| ${row.label} | ${row.verdict} ${row.points >= 0 ? "+" : ""}${row.points} | ${row.measured}/6 | ${pctText(row.top10)} | ${pctText(row.top1)} | ${Number.isFinite(row.wallets) ? row.wallets.toLocaleString("en-US") : "no data"} | ${pctText(row.exit10k, 2)} | ${usdText(row.netUsd)} | ${Number.isFinite(row.tapeWallets) ? row.tapeWallets : "no data"} | ${authorities} | ${depth} |`;
  });

  const markdown = [
    "# Ten mints, the same six readings",
    "",
    `Run on ${new Date().toISOString()} with \`node scripts/scorecard.mjs\`. Every column is a number the tool`,
    "measured on this run; a cell that says no data is a reading a host refused, kept as no data.",
    "",
    "Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,",
    "a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at",
    "medium while any privilege is live, and scaled down when fewer than six signals were measured.",
    "",
    head,
    rule,
    ...lines,
    "",
    "Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`",
    "is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys",
    "minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets",
    "that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the",
    "single deepest indexed pool, which is the one the exit cost is computed against.",
    "",
    "What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),",
    "who the wallets belong to (an exchange custody account looks like a whale), and what the float will look",
    "like after the next unlock. Those stay unmeasured rather than guessed.",
    "",
  ].join("\n");

  const target = resolve(process.cwd(), OUT_DIR);
  mkdirSync(target, { recursive: true });
  writeFileSync(`${target}/scorecard.md`, markdown, "utf8");
  writeFileSync(
    `${target}/scorecard.json`,
    JSON.stringify({ ranAt: new Date().toISOString(), mints: rows }, null, 2),
    "utf8",
  );
  process.stdout.write(markdown);
}

main().catch((err) => {
  process.stderr.write(`scorecard failed: ${err.message}\n`);
  process.exit(1);
});