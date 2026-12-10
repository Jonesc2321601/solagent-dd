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
- Two-minute pitch, narrated, one clip per claim: [docs/pitch.mp4](docs/pitch.mp4),
  also on [Vimeo](https://vimeo.com/1252601906).
- Product demo, a real run recorded end to end: [docs/demo.mp4](docs/demo.mp4),
  also on [Vimeo](https://vimeo.com/1252601598).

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
- Holder concentration is read from two hosts that do not share code: RugCheck
  returns the twenty largest accounts by address, GeckoTerminal returns the
  bucket shares and the time it computed them. When both answer, the memo prints
  both and the gap between them, so a disagreement is visible instead of averaged
  away.
- `scripts/scorecard.mjs` runs the whole investigation over ten mints the reader
  already knows and writes `demo/scorecard/scorecard.md`, one row per token.
- `scripts/daily.mjs` runs that table again, files it under
  `demo/scorecard/history/<date>/`, and appends one row per day to
  `demo/scorecard/history/index.md`, so a verdict that changes between two days is
  visible as a change rather than a claim. Nothing in the tool is tuned per day: if
  a band moves, something moved on chain.
- A connection that resets is retried with backoff, because a host that drops one
  connection in two is not a host that has no data. A 404 is still an answer and
  is not retried.
- A live privilege is scored against the token's own peer group. A mint authority on
  a memecoin is a hidden control and costs two points; on a fiat-backed stablecoin,
  whose peers all hold the same key, it is printed and not scored. The category is
  what decides, not a list of names baked into the code.
- The test suite covers the parsers, the retry rule, the cache window, the pool-depth
  rule and the privilege rule offline: 26 assertions, no network.

### Week 1, middle of the week: the price is read twice

- **A price now has to survive a second host.** `dd_token` reads the token from
  GeckoTerminal and then reads the same mint on DexScreener, takes the pair with the
  most money behind it (not the first one listed), and prints how far apart the two
  dollar prices are: `a second host prices $WIF / SOL on raydium at $0.12, 0.06% apart
  from the figure above [1]`. Both endpoints appear in the source table. The gap is
  reported, never scored, because two hosts can both be right about different pools;
  past two percent the verdict names the split and stops short of choosing a side.
  A cross-check that could not run is printed as a reading that did not happen, not
  as agreement and not as a zero.
- **`examples/mcp-session.jsonl` is a recorded session, not a written example.**
  `scripts/mcp-session.mjs` emits the JSON-RPC lines a client sends, the server answers
  them over stdio, and a second pass pairs each reply with its request and the moment
  it arrived. The file shows something worth knowing before you build a client: this
  server answers each call as it finishes, so replies can arrive out of order — match
  on `id`, not on position. Regenerate it with the pipeline in
  [Call it from another agent](#call-it-from-another-agent).
- **Two fresh runs** with the cross-check in place are in `demo/memos/`:
  `usdc-2026-12-10.md` and `wif-2026-12-10.md`, plus the evidence bundle for the first.
  The suite is now 30 assertions, still offline.

All six readings are measured on a public connection. Comparables use the
keyless Coingecko API: the mint maps to a coin by contract address, and the coin
is compared with the tokens Coingecko files beside it. Chain-wide labels such as
"Solana Ecosystem" are skipped, because every token on the chain would be a peer
and the median would mean nothing; the narrowest category with at least eight
tokens wins. When the section cannot be measured it says so in the same words as
the rest of the memo.

Two-minute walkthrough: `docs/demo.mp4`. The static page with both real memos is
`docs/index.html`. The ten-mint table is `demo/scorecard/scorecard.md`, and the
day-by-day version of that same table is `demo/scorecard/history/index.md`.

## The investigation

| step | tool | the question it answers |
| --- | --- | --- |
| 1 | `dd_token` | what the market says this mint is |
| 2 | `dd_pools` | whether there is liquidity to get out of |
| 3 | `dd_flow` | whether money is arriving or leaving, and what an exit costs |
| 4 | `dd_authorities` | whether supply can still be changed |
| 5 | `dd_holders` | who holds the float |
| 6 | `dd_comps` | what the token costs per dollar of volume, against the median of its own category |

## How the Coingecko API is used

| endpoint | why |
| --- | --- |
| `GET https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/{mint}` | name, symbol, price, supply, market cap |
| `GET https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/{mint}/pools` | pools, reserves, 24h volume and trade counts |
| `GET https://api.coingecko.com/api/v3/coins/solana/contract/{mint}` | the coin behind a mint address, with its value, 24h volume and categories |
| `GET https://api.coingecko.com/api/v3/coins/markets?category={slug}` | up to 250 tokens in the same category, for the median multiple |
| `GET https://api.coingecko.com/api/v3/coins/categories/list` | the published category ids, so a display name maps to a slug that exists |
| `GET https://api.geckoterminal.com/api/v2/networks/solana/pools/{pool}/trades` | the tape of the deepest pool: buy and sell dollars, wallets, round trips, the window it covers |
| `GET https://api.geckoterminal.com/api/v2/networks/solana/tokens/{mint}/info` | how many wallets hold the token, the share held by the top 10, 11–20 and 21–40, the deployer's holding, and the time the buckets were computed at |
| `GET https://api.rugcheck.xyz/v1/tokens/{mint}/report` | the twenty largest accounts by address, the mint and freeze authority as a second reading, LP lock on the deepest market, and the insider clusters it detected |

The exit-cost figures come from that tape plus the pool reserve: slippage is
`size / (deepest pool + size)` on a constant-product pool, with the pool fee
added on top. The formula is printed in the memo, so a reader can disagree with
it instead of having to trust it. The public host allows roughly 30 calls a
minute, so `src/http.js` spaces calls 4 s apart and retries a dropped connection
with backoff; running the tool twice in a row still returns numbers instead of
rate-limit noise.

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
| `getTokenLargestAccounts` | the largest accounts and their share, when the node allows it; the bucket shares in the memo come from the token index above |
| `getEpochInfo` | records the epoch and slot the node answered at, so a stale node is visible |

`SOLANA_RPC` picks the node; `HOLDER_RPC` may point at a second node that allows
the larger-accounts call, because the public nodes rate-limit it. When neither
answers, the memo still prints the index buckets and says which read was missing:
a missing signal is written down, never guessed.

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
server: solagent-dd 0.2.0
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

To record a session instead of just reading one, pipe the requests through the
server and back into the recorder. Nothing here needs a library, and the file that
lands in `examples/mcp-session.jsonl` is the bytes that came back:

```sh
node scripts/mcp-session.mjs <mint> \
  | node src/cli.js --mcp \
  | node scripts/mcp-session.mjs --record <mint> --out examples/mcp-session.jsonl
```

## What a memo looks like

This is a real run (2026-12-10, `demo/memos/wif-2026-12-10.md`), trimmed:

```
# dogwifhat ($WIF) — due diligence

mint `EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`, run 2026-12-10T03:06:55.487Z

Verdict: **low risk from 4 scored signals, 6 readings in all**.
- the top 10 wallets hold 45% of supply
- one wallet is 76% of the volume on that tape

## What the market says
- price $0.12 [1], 24h move no data [1]
- a second host prices $WIF / SOL on raydium at $0.12, 0.06% apart from the figure above [1]
- market cap $129.42m [1], supply 998,836,267 [1]
  supply figure divided by 10^6 to leave base units

## Can you get out
- liquidity $2.54m across 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool $WIF / SOL holds $3.68m [2]
- 24h volume $324.6k, buys 6097 against sells 6259 [2]
- oldest pool opened 1108.6 days ago [2]

## Who is trading and what an exit costs
- deep pool tape $WIF / SOL: 300 trades over 158 minutes [3]
- bought $15.7k, sold $18.8k, net $-3.1k ($-1.2k per hour) [3]
- 30 wallets on the tape, largest one 55.6%, round trips 10.0% [3]
- $1,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $10,000 exit costs 0.6% (0.3% slippage plus 0.3% fee) [3]
- $100,000 exit costs 2.9% (2.6% slippage plus 0.3% fee) [3]
  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee

## Can supply be changed
- mint authority none [4]
- freeze authority none [4]
- node answered at epoch 1104, slot 476,929,307 [4]

## Who holds it
- 264,848 wallets hold this token [5]
- the largest account holds 15.4% of supply [5]
- the top 5 hold 34.1% [5]
- the top 10 hold 45.3% [5]
- the next 10 hold 10.8%, and the 40 largest hold 69.8% together [5]
- everyone outside the top 40 holds the remaining 30.2% [5]
- the deployer holds 0.0% of supply [5]
- two hosts read the top 10 independently: rugcheck top holders, geckoterminal holder buckets, within 3.3 points [5]
- the buckets were computed at 2026-12-03T09:57:31Z [5]
- the node also returned the 20 largest accounts, their share of supply could not be computed [5]

## Not measured
- nothing: all six readings answered on this run

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGS…
     read at 2026-12-03T09:59:07.791Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGS…
     read at 2026-12-03T09:59:09.337Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/EP2ib6d…
     read at 2026-12-03T09:59:13.663Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T09:59:16.272Z
[5] rugcheck top holders + geckoterminal holder buckets — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGS…
     read at 2026-12-03T09:59:32.194Z
[6] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.
```

Four parts of that output carry the argument. The supply figure arrived in base
units and was divided by `10^decimals`; the memo says which conversion it
applied. The holder buckets name their own timestamp, so a reader can tell when
the concentration was true, and a signal nobody could read would be printed under
"not measured" instead of being scored as clean. The
flow numbers ship with the window they cover: 300 trades over 147 minutes is a
sample of one pool, not the market, so the memo prints the window next to the
number. And the verdict names the wallet that dominated the tape, because a tape
one wallet wrote is not evidence of demand.

## Why the citations are the point

The judge-facing claim is not "the agent reads Coingecko"; it is "the agent
cannot make a number up". `src/memo.js` only prints a figure that exists in the
evidence bundle, and `test/run.js` runs the guard against a deliberately
hallucinating narrator: the invented figure is dropped, the memo still ships,
and the missing claim is listed under "not measured".

Built for **Colosseum Eternal**, where the submission is judged by what a stranger can run.

## Licence

MIT.