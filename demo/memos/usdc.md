# USD Coin (USDC) — due diligence

mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, run 2026-12-03T14:06:45.098Z

Verdict: **low risk from 4 scored signals, 6 readings in all**.
- the mint authority is live, which is how a fiat-backed issuer creates supply, so it is reported and not scored
- the freeze authority is live too: the issuer can freeze balances, which is standard for a regulated stablecoin
- the top 10 wallets hold 35% of supply
- the token is priced at 0.03x its category, which the market rarely leaves alone

## What the market says
- price $1.00 [1], 24h move no data [1]
- market cap $68.40b [1], supply 7,904,544,968 [1]
  supply figure divided by 10^6 to leave base units
- category USD Stablecoin, 156 peers measured [6]

## Can you get out
- liquidity $301.59m across 1 of 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool SOL / USDC holds $16.79m [2]
- 19 other pools reported a reserve their own 24h volume cannot support, and are left out of every figure here [2]
- 24h volume $150.47m, buys 80294 against sells 64818 [2]
- oldest pool opened 216.6 days ago [2]

## Who is trading and what an exit costs
- deep pool tape SOL / USDC: 300 trades over 2 minutes [3]
- bought $209.0k, sold $212.3k, net $-3.2k ($-89.6k per hour) [3]
- 104 wallets on the tape, largest one 33.2%, round trips 13.5% [3]
- $1,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $10,000 exit costs 0.4% (0.1% slippage plus 0.3% fee) [3]
- $100,000 exit costs 0.9% (0.6% slippage plus 0.3% fee) [3]
  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee

## What the category pays
- this token costs 2.8x its fully diluted value per dollar of daily volume [6]
- the median of 133 of 156 tokens filed under usd-stablecoin costs 81x [6]
- the token costs 0.03x what its own category pays, so the price asks less of it than of its peers [6]
  multiple is fully diluted value / 24h volume, the same division on both sides
- fully diluted value $68.43b, 24h volume $24.80b [6]

## Can supply be changed
- mint authority `BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG` [4]
- freeze authority `7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar` [4]
- node answered at epoch 1104, slot 476,998,497 [4]

## Who holds it
- 9,628,571 wallets hold this token [5]
- the top 10 hold 35.5% [5]
- the next 10 hold 5.1%, and the 40 largest hold 45.8% together [5]
- everyone outside the top 40 holds the remaining 54.2% [5]
- the deployer holds 0.0% of supply [5]
- two hosts read the top 10 independently: rugcheck top holders, geckoterminal holder buckets, on one host only [5]
- the buckets were computed at 2026-12-03T13:58:55Z [5]

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
     read at 2026-12-03T14:06:49.660Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
     read at 2026-12-03T14:06:51.579Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE/trades
     read at 2026-12-03T14:06:58.341Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T14:07:03.289Z
[5] rugcheck top holders + geckoterminal holder buckets — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/info
     read at 2026-12-03T14:07:15.325Z
[6] coingecko usd-stablecoin comparables, 156 peers — https://api.coingecko.com/api/v3/coins/solana/contract/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false
     read at 2026-12-03T14:07:39.360Z

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.