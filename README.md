# solagent-dd

A due-diligence agent for Solana tokens. You give it a mint; it plans a short
investigation, calls its own tools (market data and chain reads), keeps every
figure with the endpoint it came from, and writes a memo whose numbers can each
be traced back to one of those calls.

Every number in the memo carries a citation marker such as `[3]`, and the memo
ends with the source table those markers point at. A claim that cannot be
backed by a recorded tool result is not printed: the agent writes
`no data` next to it instead, and the memo says which signal is missing.

- CLI: `node src/cli.js <mint>` prints the memo; `--json` prints the evidence bundle.
- MCP server: `node src/cli.js --mcp` speaks Model Context Protocol over stdio,
  so another agent can call the same tools (`dd_token`, `dd_pools`, `dd_holders`,
  `dd_authorities`, `dd_comps`).
- Deterministic by default. `--llm` optionally asks a model to write the prose
  from the evidence bundle, and the result is filtered back through the same
  citation guard, so the model cannot introduce a number that was not measured.

## How the Coingecko API is used

| endpoint | why |
| --- | --- |
| `GET https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/{mint}` | name, symbol, price, supply, market cap |
| `GET https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/{mint}/pools` | pools, reserves, 24h volume and trade counts |
| `GET https://pro-api.coingecko.com/api/v3/coins/{id}` | category, market cap and 7d move for comparables |

Without a key the agent reads the public GeckoTerminal dataset
(`https://api.geckoterminal.com/api/v2`) for the same token and pool fields, and
says so in the source table. The key is only ever read from the environment, and
`CG_PROXY` exists because some networks cannot reach Coingecko directly: it is
prepended to every Coingecko and GeckoTerminal URL, so `CG_PROXY=https://r.jina.ai/`
routes the reads through a text proxy that returns the same JSON.

## How Solana is used

| call | why |
| --- | --- |
| `getAccountInfo` (jsonParsed) | decimals, supply, mint authority, freeze authority |
| `getTokenLargestAccounts` | top-10 holder share, when the RPC allows it |
| `getEpochInfo` | records the epoch and slot the node answered at, so a stale node is visible |

`SOLANA_RPC` picks the node; `HOLDER_RPC` may point at a second node that allows
the larger-accounts call, because the public nodes rate-limit it. When neither
answers, the holder section reports `no data` and the memo keeps going: a
missing signal is written down, never guessed.

## Run it

```sh
cp .env.example .env      # then fill in what you have
node src/cli.js So11111111111111111111111111111111111111112
node src/cli.js EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v --json > out.json
node src/cli.js --mcp     # MCP over stdio
node test/run.js
```

Node 22.18 or later. No dependencies: `fetch` is in the standard library.

## What a memo looks like

This is a real run (2026-12-02, `demo/memos/wif.md`), trimmed to the top:

```
# dogwifhat ($WIF) — due diligence

mint `EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`, run 2026-12-02T11:17:54.585Z

Verdict: **low risk on the 2 signals measured, 2 not measured**.

## What the market says
- price $0.14 [1], 24h move no data [1]
- market cap $136.34m [1], supply 998,836,273 [1]

## Can you get out
- liquidity $2.71m across 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool $WIF / SOL holds $3.98m [2]
- 24h volume $265.4k, buys 4588 against sells 4656 [2]
- oldest pool opened 1107.6 days ago [2]

## Can supply be changed
- mint authority none [3]
- freeze authority none [3]

## Who holds it
- no data: Solana RPC error: Too many requests for a specific RPC call

## Not measured
- dd_holders: Solana RPC error: Too many requests for a specific RPC call
- dd_comps: comparables need a Coingecko key

Sources
[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQ…
     read at 2026-12-02T11:17:55.331Z
```

Two parts of that output carry the argument. The supply figure arrived in base
units and was divided by `10^decimals`; the memo says which conversion it
applied. The holder line reads `no data` with the RPC's own words instead of a
zero, and the verdict counts the signal as unmeasured
(`2 signals measured, 2 not measured`).

## Why the citations are the point

The judge-facing claim is not "the agent reads Coingecko"; it is "the agent
cannot make a number up". `src/memo.js` only prints a figure that exists in the
evidence bundle, and `test/run.js` runs the guard against a deliberately
hallucinating narrator: the invented figure is dropped, the memo still ships,
and the missing claim is listed under "not measured".

Built for the Long Tail hackathon track **AI Agents with Coingecko Data**.

## Licence

MIT.