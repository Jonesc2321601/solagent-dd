# USD Coin (USDC) — due diligence

mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, run 2026-12-03T10:01:02.097Z

Verdict: **high risk on the 3 signals measured, 1 not measured**.
- the mint authority is still live, so supply can be increased
- the freeze authority is still live, so balances can be frozen
- the top 10 wallets hold 37% of supply

## What the market says
- price $1.00 [1], 24h move no data [1]
- market cap $68.48b [1], supply 8,134,820,965 [1]
  supply figure divided by 10^6 to leave base units

## Can you get out
- liquidity $297.93m across 1 of 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool SOL / USDC holds $17.19m [2]
- 19 other pools reported a reserve their own 24h volume cannot support, and are left out of every figure here [2]
- 24h volume $111.60m, buys 59125 against sells 51637 [2]
- oldest pool opened 216.4 days ago [2]

## Who is trading and what an exit costs
- deep pool tape SOL / USDC: 300 trades over 1 minutes [3]
- bought $404.7k, sold $378.3k, net $26.4k ($2.57m per hour) [3]
- 103 wallets on the tape, largest one 25.0%, round trips 9.7% [3]
- $1,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $10,000 exit costs 0.4% (0.1% slippage plus 0.3% fee) [3]
- $100,000 exit costs 0.9% (0.6% slippage plus 0.3% fee) [3]
  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee

## Can supply be changed
- mint authority `BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG` [4]
- freeze authority `7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar` [4]
- node answered at epoch 1104, slot 476,929,883 [4]

## Who holds it
- 9,630,139 wallets hold this token [5]
- the top 10 hold 36.6% [5]
- the next 10 hold 5.6%, and the 40 largest hold 47.6% together [5]
- everyone outside the top 40 holds the remaining 52.4% [5]
- the deployer holds 0.0% of supply [5]
- two hosts read the top 10 independently: rugcheck top holders, geckoterminal holder buckets, on one host only [5]
- the buckets were computed at 2026-12-03T09:58:47Z [5]

## Not measured
- dd_comps: comparables need a Coingecko key

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
     read at 2026-12-03T10:01:06.884Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
     read at 2026-12-03T10:01:08.954Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE/trades
     read at 2026-12-03T10:01:13.900Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T10:01:18.441Z
[5] rugcheck top holders + geckoterminal holder buckets — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/info
     read at 2026-12-03T10:01:28.791Z
[6] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.