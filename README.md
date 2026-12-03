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
  so another agent can call the same tools (`dd_token`, `dd_pools`, `dd_flow`,
  `dd_holders`, `dd_authorities`, `dd_comps`).
- Deterministic by default. `--llm` optionally asks a model to write the prose
  from the evidence bundle, and the result is filtered back through the same
  citation guard, so the model cannot introduce a number that was not measured.

## What changed in week 1

- `dd_flow` is new. It reads the trade tape of the deepest pool and prints the
  window it covers, then what leaving actually costs: `size / (deepest pool + size)`
  on a constant-product pool, plus the fee, at $1k, $10k and $100k.
- The tape section counts round trips and names the largest wallet's share of
  volume, because one wallet trading with itself turns volume into noise.
- Anomalous trades are dropped and the count is printed, so a clean tape cannot
  be mistaken for a quiet market.
- `examples/mcp-call.mjs` starts the server, lists the tools, and calls two of
  them, so "it works as an MCP tool" is a command rather than a claim.
- The test suite covers the flow maths offline: 12 assertions, no network.

Still not measured: holder concentration on a public RPC (rate-limited, the memo
says `no data` with the node's own words) and comparables, which need a Coingecko
key. Both are printed as missing and kept out of the score.

Two-minute walkthrough: `docs/demo.mp4`. The static page with both real memos is
`docs/index.html`.

## The investigation

| step | tool | the question it answers |
| --- | --- | --- |
| 1 | `dd_token` | what the market says this mint is |
| 2 | `dd_pools` | whether there is liquidity to get out of |
| 3 | `dd_flow` | whether money is arriving or leaving, and what an exit costs |
| 4 | `dd_authorities` | whether supply can still be changed |
| 5 | `dd_holders` | who holds the float |
| 6 | `dd_comps` | what same-category peers are worth (needs a Coingecko key) |

## How the Coingecko API is used

| endpoint | why |
| --- | --- |
| `GET https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/{mint}` | name, symbol, price, supply, market cap |
| `GET https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/{mint}/pools` | pools, reserves, 24h volume and trade counts |
| `GET https://pro-api.coingecko.com/api/v3/coins/{id}` | category, market cap and 7d move for comparables |
| `GET https://api.geckoterminal.com/api/v2/networks/solana/pools/{pool}/trades` | the tape of the deepest pool: buy and sell dollars, wallets, round trips, the window it covers |

The exit-cost figures come from that tape plus the pool reserve: slippage is
`size / (deepest pool + size)` on a constant-product pool, with the pool fee
added on top. The formula is printed in the memo, so a reader can disagree with
it instead of having to trust it. The public host allows roughly 30 calls a
minute, so `src/http.js` spaces calls 1.2 s apart; running the tool twice in a
row still returns numbers instead of rate-limit noise.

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

## Call it from another agent

`examples/mcp-call.mjs` is a complete MCP client: it starts the server, lists the
tools and calls two of them, using the same JSON-RPC over stdio any agent would.

```sh
node examples/mcp-call.mjs EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm
```

```
server: solagent-dd 0.1.0
tools: dd_token, dd_pools, dd_holders, dd_authorities, dd_flow, dd_comps

dd_flow (isError=false):
{
  "tool": "dd_flow",
  "endpoint": "https://api.geckoterminal.com/api/v2/networks/solana/pools/EP2ib6…/trades",
  "value": { "trades": 300, "buyUsd": 28217.1, … }
}
```

A tool that cannot read its data answers with `isError: true` and a `reason`,
so the calling agent can decide to continue with what it has instead of
inventing the missing number.

## What a memo looks like

This is a real run (2026-12-03, `demo/memos/wif.md`), trimmed:

```
# dogwifhat ($WIF) — due diligence

mint `EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`, run 2026-12-03T03:33:17.480Z

Verdict: **low risk on the 2 signals measured, 2 not measured**.
- one wallet is 56% of the volume on that tape

## What the market says
- price $0.14 [1], 24h move no data [1]
- market cap $137.42m [1], supply 998,836,267 [1]
  supply figure divided by 10^6 to leave base units

## Can you get out
- liquidity $2.69m across 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool $WIF / SOL holds $3.95m [2]
- 24h volume $273.1k, buys 4662 against sells 5082 [2]
- oldest pool opened 1108.3 days ago [2]

## Who is trading and what an exit costs
- deep pool tape $WIF / SOL: 300 trades over 402 minutes [3]
- bought $30.4k, sold $20.5k, net $10.0k ($1.5k per hour) [3]
- 27 wallets on the tape, largest one 55.9%, round trips 18.5% [3]
- $1,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $10,000 exit costs 0.6% (0.3% slippage plus 0.3% fee) [3]
- $100,000 exit costs 2.8% (2.5% slippage plus 0.3% fee) [3]

## Who holds it
- no data: Solana RPC error: Too many requests for a specific RPC call

## Not measured
- dd_holders: Solana RPC error: Too many requests for a specific RPC call
- dd_comps: comparables need a Coingecko key

Sources
[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQ…
     read at 2026-12-03T03:33:18.271Z
```

Three parts of that output carry the argument. The supply figure arrived in base
units and was divided by `10^decimals`; the memo says which conversion it
applied. The holder line reads `no data` with the RPC's own words instead of a
zero, and the verdict counts the signal as unmeasured (`2 signals measured, 2 not
measured`). And the flow numbers ship with the window they cover: 300 trades over
402 minutes is a sample of one pool, not the market, so the memo prints the
window next to the number instead of presenting it as a daily total.

## Why the citations are the point

The judge-facing claim is not "the agent reads Coingecko"; it is "the agent
cannot make a number up". `src/memo.js` only prints a figure that exists in the
evidence bundle, and `test/run.js` runs the guard against a deliberately
hallucinating narrator: the invented figure is dropped, the memo still ships,
and the missing claim is listed under "not measured".

Built for the Long Tail hackathon track **AI Agents with Coingecko Data**.

## Licence

MIT.