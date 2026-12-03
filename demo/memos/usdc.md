# USD Coin (USDC) — due diligence

mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, run 2026-12-03T12:28:53.142Z

Verdict: **high risk from 4 scored signals, 6 readings in all**.
- the mint authority is still live, so supply can be increased
- the freeze authority is still live, so balances can be frozen
- the top 10 wallets hold 36% of supply
- the token is priced at 0.03x its category, which the market rarely leaves alone

## What the market says
- price $1.00 [1], 24h move no data [1]
- market cap $68.57b [1], supply 8,016,326,632 [1]
  supply figure divided by 10^6 to leave base units
- category USD Stablecoin, 156 peers measured [6]

## Can you get out
- liquidity $298.87m across 1 of 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool SOL / USDC holds $16.21m [2]
- 19 other pools reported a reserve their own 24h volume cannot support, and are left out of every figure here [2]
- 24h volume $134.33m, buys 72834 against sells 59084 [2]
- oldest pool opened 216.5 days ago [2]

## Who is trading and what an exit costs
- deep pool tape SOL / USDC: 300 trades over 2 minutes [3]
- bought $115.6k, sold $70.7k, net $44.9k ($1.72m per hour) [3]
- 116 wallets on the tape, largest one 40.3%, round trips 4.3% [3]
- $1,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $10,000 exit costs 0.4% (0.1% slippage plus 0.3% fee) [3]
- $100,000 exit costs 0.9% (0.6% slippage plus 0.3% fee) [3]
  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee

## What the category pays
- this token costs 3.2x its fully diluted value per dollar of daily volume [6]
- the median of 133 of 156 tokens filed under usd-stablecoin costs 98.5x [6]
- the token costs 0.03x what its own category pays, so the price asks less of it than of its peers [6]
  multiple is fully diluted value / 24h volume, the same division on both sides
- fully diluted value $68.37b, 24h volume $21.41b [6]

## Can supply be changed
- mint authority `BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG` [4]
- freeze authority `7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar` [4]
- node answered at epoch 1104, slot 476,971,030 [4]

## Who holds it
- 9,629,056 wallets hold this token [5]
- the top 10 hold 35.9% [5]
- the next 10 hold 5.2%, and the 40 largest hold 46.3% together [5]
- everyone outside the top 40 holds the remaining 53.7% [5]
- the deployer holds 0.0% of supply [5]
- two hosts read the top 10 independently: rugcheck top holders, geckoterminal holder buckets, on one host only [5]
- the buckets were computed at 2026-12-03T12:22:29Z [5]

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
     read at 2026-12-03T12:28:53.145Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
     read at 2026-12-03T12:28:53.146Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE/trades
     read at 2026-12-03T12:28:53.149Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T12:28:54.760Z
[5] rugcheck top holders + geckoterminal holder buckets — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/info
     read at 2026-12-03T12:28:54.981Z
[6] coingecko usd-stablecoin comparables, 156 peers — https://api.coingecko.com/api/v3/coins/solana/contract/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false
     read at 2026-12-03T12:28:54.987Z

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.