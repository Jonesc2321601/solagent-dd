// The planner. It is a short, fixed investigation with one rule that matters:
// a step that cannot read its data is recorded as missing, never as a zero.
// The memo then prints "no data" and names the reason, so a reader can tell a
// clean token from an unmeasured one.

import { ddToken, ddPools, ddAuthorities, ddHolders, ddComps } from "./tools.js";

export const PLAN = [
  { tool: "dd_token", ask: "what the market says this mint is" },
  { tool: "dd_pools", ask: "whether there is liquidity to get out of" },
  { tool: "dd_authorities", ask: "whether supply can still be changed" },
  { tool: "dd_holders", ask: "who holds the float", needsSupply: true },
  { tool: "dd_comps", ask: "what same-category peers are worth", needsId: true, optional: true },
];

// Run the plan. `onStep` is called before and after each step so the CLI can
// show the agent working, and so the MCP caller sees the same trace.
export async function investigate(cfg, mint, options = {}) {
  const { onStep = () => {}, id = "" } = options;
  const evidence = [];
  const startedAt = new Date().toISOString();

  const run = async (step) => {
    const n = evidence.length + 1;
    onStep({ phase: "start", n, tool: step.tool, ask: step.ask });
    const result = await step.run();
    const item = { n, tool: step.tool, ask: step.ask, ...result };
    evidence.push(item);
    onStep({ phase: "done", n, tool: step.tool, missing: Boolean(item.missing), reason: item.reason || null });
    return item;
  };

  const token = await run({ tool: "dd_token", ask: PLAN[0].ask, run: () => ddToken(cfg, mint) });
  await run({ tool: "dd_pools", ask: PLAN[1].ask, run: () => ddPools(cfg, mint) });
  const authorities = await run({ tool: "dd_authorities", ask: PLAN[2].ask, run: () => ddAuthorities(cfg, mint) });

  const supply = authorities.missing ? null : authorities.value.supply;
  await run({ tool: "dd_holders", ask: PLAN[3].ask, run: () => ddHolders(cfg, mint, supply) });

  // Two corrections that keep the memo from printing nonsense: a provider's
  // total_supply may arrive in base units, and a sum of pool reserves counts the
  // paired asset too. Both are fixed from evidence, never by guessing.
  if (token && !token.missing && authorities && !authorities.missing) {
    const decimals = authorities.value.decimals;
    const raw = token.value.totalSupply;
    if (Number.isFinite(decimals) && raw && raw > 1e12) {
      token.value.totalSupply = raw / Math.pow(10, decimals);
      token.value.supplyConverted = `divided by 10^${decimals} to leave base units`;
    }
  }

  const pools = evidence.find((item) => item.tool === "dd_pools" && !item.missing);
  const tokenLevel = token && !token.missing ? token.value.totalReserveUsd : null;
  const liquidityUsd = tokenLevel ?? (pools ? pools.value.liquidityUsd : null);
  const liquidityBasis = tokenLevel !== null && tokenLevel !== undefined
    ? "token-level reserve across all pools"
    : pools ? "sum of pool reserves, which counts the paired asset too" : "unknown";

  const coingeckoId = token.missing ? "" : token.value.mint === mint ? id : "";
  await run({ tool: "dd_comps", ask: PLAN[4].ask, run: () => ddComps(cfg, coingeckoId) });

  return {
    mint,
    startedAt,
    finishedAt: new Date().toISOString(),
    evidence,
    liquidityUsd,
    liquidityBasis,
    measured: evidence.filter((item) => !item.missing).length,
    missing: evidence.filter((item) => item.missing).map((item) => ({
      tool: item.tool, reason: item.reason, endpoint: item.endpoint,
    })),
  };
}

// A verdict is deliberately mechanical: it names the signals it used and the
// ones it could not, and it never claims more than the evidence holds.
export function verdictOf(bundle) {
  const get = (tool) => bundle.evidence.find((item) => item.tool === tool && !item.missing);
  const pools = get("dd_pools");
  const authorities = get("dd_authorities");
  const holders = get("dd_holders");

  const reasons = [];
  let points = 0;
  let used = 0;

  if (pools) {
    used += 1;
    const liquidity = bundle.liquidityUsd ?? pools.value.liquidityUsd ?? 0;
    if (liquidity >= 500000) points += 2;
    else if (liquidity >= 50000) points += 1;
    else reasons.push(`liquidity is only ${Math.round(liquidity)} USD`);
    if (pools.value.oldestPoolHours !== null && pools.value.oldestPoolHours < 24) {
      points -= 1;
      reasons.push("the oldest pool is under a day old");
    }
  }

  if (authorities) {
    used += 1;
    if (authorities.value.mintAuthority) {
      points -= 2;
      reasons.push("the mint authority is still live, so supply can be increased");
    }
    if (authorities.value.freezeAuthority) {
      points -= 1;
      reasons.push("the freeze authority is still live, so balances can be frozen");
    }
  }

  if (holders && holders.value.top10Share !== null) {
    used += 1;
    if (holders.value.top10Share > 0.6) {
      points -= 2;
      reasons.push(`the top 10 accounts hold ${Math.round(holders.value.top10Share * 100)}% of supply`);
    } else if (holders.value.top10Share > 0.3) {
      reasons.push(`the top 10 accounts hold ${Math.round(holders.value.top10Share * 100)}% of supply`);
    } else {
      points += 1;
    }
  }

  const level = points >= 2 ? "low" : points >= 0 ? "medium" : "high";
  const unmeasured = bundle.missing.map((item) => item.tool);
  const summary = used === 0
    ? "nothing could be measured"
    : `${level} risk on the ${used} signal${used === 1 ? "" : "s"} measured` +
      (unmeasured.length ? `, ${unmeasured.length} not measured` : "");

  return { level, points, used, summary, reasons, unmeasured };
}