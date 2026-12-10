// The planner. It is a short, fixed investigation with one rule that matters:
// a step that cannot read its data is recorded as missing, never as a zero.
// The memo then prints "no data" and names the reason, so a reader can tell a
// clean token from an unmeasured one.

import { ddToken, ddPools, ddAuthorities, ddHolders, ddComps, ddFlow, PRICE_AGREEMENT } from "./tools.js";

export const PLAN = [
  { tool: "dd_token", ask: "what the market says this mint is" },
  { tool: "dd_pools", ask: "whether there is liquidity to get out of" },
  { tool: "dd_flow", ask: "whether money is arriving or leaving, and what an exit costs" },
  { tool: "dd_authorities", ask: "whether supply can still be changed" },
  { tool: "dd_holders", ask: "who holds the float", needsSupply: true },
  { tool: "dd_comps", ask: "what the token's own category pays for a dollar of volume", optional: true },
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
  const pools = await run({ tool: "dd_pools", ask: PLAN[1].ask, run: () => ddPools(cfg, mint) });
  await run({ tool: "dd_flow", ask: PLAN[2].ask, run: () => ddFlow(cfg, mint, pools) });
  const authorities = await run({ tool: "dd_authorities", ask: PLAN[3].ask, run: () => ddAuthorities(cfg, mint) });

  const supply = authorities.missing ? null : authorities.value.supply;
  await run({ tool: "dd_holders", ask: PLAN[4].ask, run: () => ddHolders(cfg, mint, supply) });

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

  const poolEvidence = evidence.find((item) => item.tool === "dd_pools" && !item.missing);
  const tokenLevel = token && !token.missing ? token.value.totalReserveUsd : null;
  const liquidityUsd = tokenLevel ?? (poolEvidence ? poolEvidence.value.liquidityUsd : null);
  const liquidityBasis = tokenLevel !== null && tokenLevel !== undefined
    ? "token-level reserve across all pools"
    : poolEvidence ? "sum of pool reserves, which counts the paired asset too" : "unknown";

  await run({ tool: "dd_comps", ask: PLAN[5].ask, run: () => ddComps(cfg, mint) });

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
  // The category is read early: a live mint is normal for a token whose peers
  // all have one, and a hidden control for a token whose peers do not.
  const comps = get("dd_comps");
  const stablecoinPeer = /stable/.test(String(comps?.value?.categorySlug || ""));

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
      if (stablecoinPeer) {
        reasons.push("the mint authority is live, which is how a fiat-backed issuer creates supply, so it is reported and not scored");
      } else {
        points -= 2;
        reasons.push("the mint authority is still live, so supply can be increased");
      }
    }
    if (authorities.value.freezeAuthority) {
      if (stablecoinPeer) {
        reasons.push("the freeze authority is live too: the issuer can freeze balances, which is standard for a regulated stablecoin");
      } else {
        points -= 1;
        reasons.push("the freeze authority is still live, so balances can be frozen");
      }
    }
  }

  if (holders && holders.value.top10Share !== null) {
    used += 1;
    const value = holders.value;
    if (value.top10Share > 0.6) {
      points -= 2;
      reasons.push(`the top 10 wallets hold ${Math.round(value.top10Share * 100)}% of supply`);
    } else if (value.top10Share > 0.3) {
      reasons.push(`the top 10 wallets hold ${Math.round(value.top10Share * 100)}% of supply`);
    } else {
      points += 1;
    }
    if (value.top40Share !== null && value.top40Share > 0.85) {
      reasons.push(`the top 40 wallets hold ${Math.round(value.top40Share * 100)}% between them`);
    }
    if (value.developerShare !== null && value.developerShare > 0.05) {
      points -= 1;
      reasons.push(`the deployer still holds ${Math.round(value.developerShare * 100)}% of supply`);
    }
    if (value.holders !== null && value.holders < 500) {
      points -= 1;
      reasons.push(`only ${value.holders} wallets hold this token`);
    }
    if (value.insiderWallets) {
      reasons.push(`${value.insiderWallets} of the twenty largest accounts sit in a known insider cluster`);
    }
    if (value.spread !== null && value.spread > 0.1) {
      reasons.push(`the two hosts disagree on the top 10 by ${Math.round(value.spread * 100)} points, so read the accounts yourself before sizing`);
    }
  }

  // Flow and exit cost are reported but not scored: they describe the tape we
  // happened to read, which is a sample. They still change the reasons, because
  // a token whose exit costs a tenth of the position is not tradable at size.
  const flow = get("dd_flow");
  let flowNote = null;
  if (flow) {
    const exit10k = flow.value.exit ? flow.value.exit.usd10000 : null;
    if (exit10k && exit10k.total > 0.05) {
      reasons.push(`a $10,000 exit costs about ${(exit10k.total * 100).toFixed(1)}% of the position in the deepest pool`);
    }
    if (flow.value.grossUsd > 0 && flow.value.netUsd < -0.3 * flow.value.grossUsd) {
      reasons.push(`sellers took ${Math.round((-flow.value.netUsd / flow.value.grossUsd) * 100)}% of the tape's volume in the ${Math.round(flow.value.windowMinutes)} minutes it covers`);
    }
    if (flow.value.topWalletShare !== null && flow.value.topWalletShare > 0.5 && flow.value.wallets > 2) {
      reasons.push(`one wallet is ${Math.round(flow.value.topWalletShare * 100)}% of the volume on that tape`);
    }
    flowNote = {
      windowMinutes: flow.value.windowMinutes,
      trades: flow.value.trades,
      netUsd: flow.value.netUsd,
      topWalletShare: flow.value.topWalletShare,
      exit10k: exit10k ? exit10k.total : null,
    };
  }

  // Price agreement across two hosts is reported, not scored: both numbers can be
  // right about different pools. Past two percent it is a real disagreement, and
  // the reader has to know which host they are trusting before sizing a trade.
  const token = get("dd_token");
  const cross = token && token.value ? token.value.crossCheck : null;
  if (cross && !cross.missing && cross.spread !== null && cross.spread > PRICE_AGREEMENT) {
    reasons.push(`two hosts price this token ${(cross.spread * 100).toFixed(1)}% apart, so one of them is reading a pool the other is not`);
  }

  if (comps && comps.value.ratio !== null) {
    used += 1;
    const ratio = comps.value.ratio;
    if (ratio >= 2) {
      points -= 1;
      reasons.push(`the token costs ${ratio}x what its own category pays per dollar of daily volume`);
    } else if (ratio <= 0.5) {
      reasons.push(`the token is priced at ${ratio}x its category, which the market rarely leaves alone`);
    }
  }

  const level = points >= 2 ? "low" : points >= 0 ? "medium" : "high";
  const unmeasured = bundle.missing.map((item) => item.tool);
  const readings = bundle.evidence.filter((item) => !item.missing).length;
  const summary = used === 0
    ? "nothing could be measured"
    : `${level} risk from ${used} scored signal${used === 1 ? "" : "s"}, ${readings} reading${readings === 1 ? "" : "s"} in all` +
      (unmeasured.length ? `, ${unmeasured.length} not measured` : "");


  return { level, points, used, summary, reasons, unmeasured, flow: flowNote };
}