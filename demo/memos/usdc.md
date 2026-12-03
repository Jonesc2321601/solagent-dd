# USD Coin (USDC) — due diligence

mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, run 2026-12-03T08:16:31.857Z

Verdict: **high risk on the 3 signals measured, 1 not measured**.
- the mint authority is still live, so supply can be increased
- the freeze authority is still live, so balances can be frozen
- the top 10 wallets hold 37% of supply
- one wallet is 98% of the volume on that tape

## What the market says
- price $1.00 [1], 24h move no data [1]
- market cap $68.54b [1], supply 8,233,104,270 [1]
  supply figure divided by 10^6 to leave base units

## Can you get out
- liquidity $302.09m across 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool GRAM / USDC holds $9.24b [2]
  the provider's pool reserve is larger than its own token reserve, so the two disagree; treat both figures as indicative and read the pool yourself before sizing a trade
- 24h volume $94.19m, buys 52589 against sells 45071 [2]
- oldest pool opened 216.3 days ago [2]

## Who is trading and what an exit costs
- deep pool tape GRAM / USDC: 11 trades over 554 minutes [3]
- bought $28.4k, sold $28.4k, net $35.55 ($3.85 per hour) [3]
- 4 wallets on the tape, largest one 97.8%, round trips 75.0% [3]
- $1,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $10,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $100,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee

## Can supply be changed
- mint authority `BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG` [4]
- freeze authority `7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar` [4]
- node answered at epoch 1103, slot 476,900,703 [4]

## Who holds it
- 9,631,911 wallets hold this token [5]
- the top 10 hold 37.5%, the next 10 hold 5.3%, 10 to 40 hold 47.9% together [5]
- everyone outside the top 40 holds the remaining 52.1% [5]
- the deployer holds 0.0% of supply [5]
- the buckets were computed at 2026-12-03T08:05:09Z [5]

## Not measured
- dd_comps: comparables need a Coingecko key

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
     read at 2026-12-03T08:16:41.460Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
     read at 2026-12-03T08:16:44.980Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/6fYS7zGwvUX8sPj2tjPkhkoMNESCuzMa3xMP6mZ3KsqL/trades
     read at 2026-12-03T08:16:48.317Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T08:16:53.686Z
[5] geckoterminal token info, holder buckets — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/info
     read at 2026-12-03T08:16:59.289Z
[6] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.
