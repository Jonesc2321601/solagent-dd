// Rendering, and the guard that makes the memo trustworthy: every figure is
// printed from the evidence bundle, and any prose sentence carrying a number
// that the bundle does not already contain is dropped before it can ship.

const CITATION = /^\[(\d+)\]$/;

export function compactUsd(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "no data";
  const abs = Math.abs(value);
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(2)}b`;
  if (abs >= 1e6) return `$${(value / 1e6).toFixed(2)}m`;
  if (abs >= 1e3) return `$${(value / 1e3).toFixed(1)}k`;
  return `$${value.toFixed(2)}`;
}

export function pct(value, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "no data";
  return `${(value * 100).toFixed(digits)}%`;
}

export function days(hours) {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) return "no data";
  if (hours < 24) return `${hours.toFixed(1)} hours`;
  return `${(hours / 24).toFixed(1)} days`;
}

// Two decimals lose small ratios: 0.03 would print as "0x" and read as free.
function ratioText(ratio) {
  if (ratio >= 0.1) return `${number(ratio, 1)}x`;
  return `${Number(ratio.toPrecision(2))}x`;
}

function number(value, digits = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "no data";
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

// The source table: one row per tool call, missing ones included, because the
// point of the memo is that a reader can audit it.
function sourceTable(evidence) {
  const lines = ["Sources", ""];
  for (const item of evidence) {
    const head = `[${item.n}] ${item.label || item.tool} — ${item.endpoint}`;
    lines.push(head);
    if (item.crossEndpoint) lines.push(`     cross-checked on ${item.crossEndpoint}`);
    lines.push(item.missing ? `     no data: ${item.reason}` : `     read at ${item.at}`);
  }
  return lines;
}

export function renderMemo(bundle, verdict) {
  const by = (tool) => bundle.evidence.find((item) => item.tool === tool && !item.missing);
  const token = by("dd_token");
  const pools = by("dd_pools");
  const authorities = by("dd_authorities");
  const holders = by("dd_holders");
  const comps = by("dd_comps");
  const flow = by("dd_flow");

  const name = token ? `${token.value.name || token.value.symbol} (${token.value.symbol})` : bundle.mint;
  const lines = [];
  lines.push(`# ${name} — due diligence`);
  lines.push("");
  lines.push(`mint \`${bundle.mint}\`, run ${bundle.startedAt}`);
  lines.push("");
  lines.push(`Verdict: **${verdict.summary}**.`);
  if (verdict.reasons.length) {
    for (const reason of verdict.reasons) lines.push(`- ${reason}`);
  }
  lines.push("");

  lines.push("## What the market says");
  if (token) {
    lines.push(`- price ${compactUsd(token.value.priceUsd)} [${token.n}], 24h move ${token.value.priceChange24h === null ? "no data" : `${token.value.priceChange24h.toFixed(1)}%`} [${token.n}]`);
    const cross = token.value.crossCheck;
    if (cross && cross.missing) {
      lines.push(`- the second price host did not answer (${cross.reason}), so the price above is one host's word [${token.n}]`);
    } else if (cross) {
      const apart = cross.spread === null
        ? "which the first host gave no dollar price to compare with"
        : cross.spread === 0
          ? "the same to two decimals"
          : `${pct(cross.spread, 2)} apart from the figure above`;
      lines.push(`- a second host prices ${cross.pair}${cross.dexId ? ` on ${cross.dexId}` : ""} at ${compactUsd(cross.priceUsd)}, ${apart} [${token.n}]`);
    }
    lines.push(`- market cap ${compactUsd(token.value.marketCapUsd)} [${token.n}], supply ${number(token.value.totalSupply, 0)} [${token.n}]`);
    if (token.value.supplyConverted) lines.push(`  supply figure ${token.value.supplyConverted}`);
  } else {
    lines.push("- no data: no market endpoint answered (see Sources)");
  }
  if (comps) {
    lines.push(`- category ${comps.value.category || "unlabelled"}, ${comps.value.peers} peers measured [${comps.n}]`);
  }
  lines.push("");

  lines.push("## Can you get out");
  if (pools) {
    const liquidity = bundle.liquidityUsd ?? pools.value.liquidityUsd;
    const counted = Number.isFinite(pools.value.depthPools) ? pools.value.depthPools : pools.value.pools;
    const indexed = counted === pools.value.pools ? `${counted} pools` : `${counted} of ${pools.value.pools} pools`;
    lines.push(`- liquidity ${compactUsd(liquidity)} across ${indexed} [${pools.n}]`);
    if (bundle.liquidityBasis) lines.push(`  measured as ${bundle.liquidityBasis}`);
    lines.push(`- deepest pool ${pools.value.deepestPool || "unnamed"} holds ${compactUsd(pools.value.deepestPoolUsd)} [${pools.n}]`);
    if (Number.isFinite(pools.value.unbackedPools) && pools.value.unbackedPools > 0) {
      lines.push(`- ${pools.value.unbackedPools} other pools reported a reserve their own 24h volume cannot support, and are left out of every figure here [${pools.n}]`);
    }
    if (pools.value.deepestPoolTrusted === false) {
      lines.push("  no pool carried a reserve its trades support, so the pool named here is the busiest one and the exit cost is not measured");
    }
    if (liquidity && pools.value.deepestPoolUsd && pools.value.deepestPoolUsd > liquidity * 1.5) {
      lines.push("  the provider's pool reserve is larger than its own token reserve, so the two disagree; treat both figures as indicative and read the pool yourself before sizing a trade");
    }
    if (Number.isFinite(pools.value.volume24h)) {
      lines.push(`- 24h volume ${compactUsd(pools.value.volume24h)}, buys ${pools.value.buys24h} against sells ${pools.value.sells24h} [${pools.n}]`);
    }
    if (Number.isFinite(pools.value.oldestPoolHours)) {
      lines.push(`- oldest pool opened ${days(pools.value.oldestPoolHours)} ago [${pools.n}]`);
    }
    if (Number.isFinite(pools.value.lpLockedPct)) {
      lines.push(`- the LP of the deepest market is ${pct(pools.value.lpLockedPct)} locked [${pools.n}]`);
    }
  } else {
    lines.push("- no data: no pool endpoint answered, so exit liquidity is unknown");
  }
  lines.push("");

  lines.push("## Who is trading and what an exit costs");
  if (flow) {
    const f = flow.value;
    lines.push(`- deep pool tape ${f.pool || "unnamed"}: ${number(f.trades, 0)} trades over ${number(f.windowMinutes, 0)} minutes [${flow.n}]`);
    lines.push(`- bought ${compactUsd(f.buyUsd)}, sold ${compactUsd(f.sellUsd)}, net ${compactUsd(f.netUsd)}${f.netPerHourUsd === null ? "" : ` (${compactUsd(f.netPerHourUsd)} per hour)`} [${flow.n}]`);
    lines.push(`- ${number(f.wallets, 0)} wallets on the tape, largest one ${pct(f.topWalletShare)}, round trips ${pct(f.roundTripShare)} [${flow.n}]`);
    if (f.exit && f.exitTrusted === false) {
      lines.push(`- the exit cost is not measured: the pool's reported reserve is not backed by its volume [${flow.n}]`);
    }
    if (f.exit) {
      const row = (label, cost) => (cost
        ? `${label} exit costs ${pct(cost.total)} (${pct(cost.impact)} slippage plus ${pct(cost.fee)} fee) [${flow.n}]`
        : `${label} exit cost no data [${flow.n}]`);
      lines.push(`- ${row("$1,000", f.exit.usd1000)}`);
      lines.push(`- ${row("$10,000", f.exit.usd10000)}`);
      lines.push(`- ${row("$100,000", f.exit.usd100000)}`);
      lines.push("  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee");
    }
    if (f.droppedAnomalous) lines.push(`- ${number(f.droppedAnomalous, 0)} trades dropped as flagged anomalies [${flow.n}]`);
  } else {
    const reason = bundle.missing.find((item) => item.tool === "dd_flow");
    lines.push(`- no data: ${reason ? reason.reason : "no trade tape was read"}`);
  }
  lines.push("");

  lines.push("## What the category pays");
  if (comps) {
    const c = comps.value;
    if (c.ownMultiple !== null) {
      lines.push(`- this token costs ${number(c.ownMultiple, 1)}x its fully diluted value per dollar of daily volume [${comps.n}]`);
    } else {
      lines.push("- this token's multiple is not measured: the coin is filed without a value or a volume to divide [${comps.n}]");
    }
    if (c.medianMultiple !== null) {
      const label = c.categorySlug || c.category || "its category";
      lines.push(`- the median of ${c.peersWithBoth} of ${c.peers} tokens filed under ${label} costs ${number(c.medianMultiple, 1)}x [${comps.n}]`);
    }
    if (c.ratio !== null) {
      lines.push(`- the token costs ${ratioText(c.ratio)} what its own category pays, so ${c.ratio >= 2 ? "its growth is already in the price" : c.ratio <= 0.5 ? "the price asks less of it than of its peers" : "it is priced in line with its peers"} [${comps.n}]`);
      lines.push("  multiple is fully diluted value / 24h volume, the same division on both sides");
    }
    if (c.fdvUsd !== null) {
      lines.push(`- fully diluted value ${compactUsd(c.fdvUsd)}, 24h volume ${compactUsd(c.volume24hUsd)} [${comps.n}]`);
    }
  } else {
    const reason = bundle.missing.find((item) => item.tool === "dd_comps");
    lines.push(`- no data: ${reason ? reason.reason : "no comparable set was read"}`);
  }
  lines.push("");

  lines.push("## Can supply be changed");
  if (authorities) {
    lines.push(`- mint authority ${authorities.value.mintAuthority ? `\`${authorities.value.mintAuthority}\`` : "none"} [${authorities.n}]`);
    lines.push(`- freeze authority ${authorities.value.freezeAuthority ? `\`${authorities.value.freezeAuthority}\`` : "none"} [${authorities.n}]`);
    lines.push(`- node answered at epoch ${authorities.value.epoch}, slot ${number(authorities.value.slot, 0)} [${authorities.n}]`);
  } else {
    lines.push("- no data: the RPC did not return the mint account");
  }
  lines.push("");

  lines.push("## Who holds it");
  if (holders && holders.value.top10Share !== null) {
    const value = holders.value;
    if (value.holders !== null) {
      lines.push(`- ${number(value.holders, 0)} wallets hold this token [${holders.n}]`);
    }
    if (value.top1Share !== null) {
      lines.push(`- the largest account holds ${pct(value.top1Share)} of supply [${holders.n}]`);
    }
    if (value.top5Share !== null) {
      lines.push(`- the top 5 hold ${pct(value.top5Share)} [${holders.n}]`);
    }
    lines.push(`- the top 10 hold ${pct(value.top10Share)} [${holders.n}]`);
    if (value.top40Share !== null) {
      lines.push(
        `- the next 10 hold ${pct(value.nextTenShare)}, and the 40 largest hold ${pct(value.top40Share)} together [${holders.n}]`,
      );
    }
    if (value.restShare !== null) {
      lines.push(`- everyone outside the top 40 holds the remaining ${pct(value.restShare)} [${holders.n}]`);
    }
    if (value.developerShare !== null) {
      lines.push(`- the deployer holds ${pct(value.developerShare)} of supply [${holders.n}]`);
    }
    if (value.insiderWallets) {
      lines.push(`- ${number(value.insiderWallets, 0)} of the twenty largest accounts sit in a known insider cluster [${holders.n}]`);
    }
    if (value.sources && value.sources.length > 1) {
      const spread = value.spread === null ? "on one host only" : `within ${(value.spread * 100).toFixed(1)} points`;
      lines.push(`- two hosts read the top 10 independently: ${value.sources.join(", ")}, ${spread} [${holders.n}]`);
    }
    if (value.lastUpdated) {
      lines.push(`- the buckets were computed at ${value.lastUpdated} [${holders.n}]`);
    }
    if (value.accounts !== null) {
      const share = value.rpcShare === null || value.rpcShare === undefined
        ? "their share of supply could not be computed"
        : pct(value.rpcShare) + " of supply";
      lines.push(`- the node also returned the ${value.accounts} largest accounts, ${share} [${holders.n}]`);
    }
  } else {
    const reason = bundle.missing.find((item) => item.tool === "dd_holders");
    lines.push(`- no data: ${reason ? reason.reason : "holder balances were not read"}`);
  }
  lines.push("");

  if (bundle.missing.length) {
    lines.push("## Not measured");
    for (const item of bundle.missing) lines.push(`- ${item.tool}: ${item.reason}`);
    lines.push("");
  }

  lines.push(...sourceTable(bundle.evidence));
  lines.push("");
  lines.push("Every figure above is followed by the source it came from. Where a tool could not");
  lines.push("answer, the memo says no data instead of guessing.");
  return lines.join("\n");
}

// Numbers that the memo itself already contains: the allowed set for any prose
// that a model adds on top.
export function allowedNumbers(text) {
  const found = new Set();
  for (const match of text.matchAll(/\d[\d,]*\.?\d*/g)) {
    found.add(match[0].replace(/,/g, "").replace(/\.0+$/, ""));
    found.add(match[0]);
  }
  return found;
}

// Drop every sentence that carries a number the evidence does not support.
export function guardProse(prose, memoText) {
  const allowed = allowedNumbers(memoText);
  const kept = [];
  const dropped = [];
  for (const sentence of String(prose).split(/(?<=[.!?])\s+/)) {
    const clean = sentence.trim();
    if (!clean) continue;
    const numbers = [...clean.matchAll(/\d[\d,]*\.?\d*/g)].map((m) => m[0]);
    const bad = numbers.filter((value) => {
      const plain = value.replace(/,/g, "").replace(/\.0+$/, "");
      return !allowed.has(value) && !allowed.has(plain);
    });
    if (bad.length) dropped.push({ sentence: clean, numbers: bad });
    else kept.push(clean);
  }
  return { text: kept.join(" "), dropped };
}

export function citationMarkers(text) {
  return [...String(text).matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
}

export { CITATION };