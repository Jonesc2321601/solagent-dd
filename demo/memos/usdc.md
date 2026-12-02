# USD Coin (USDC) — due diligence

mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, run 2026-12-02T11:17:52.904Z

Verdict: **high risk on the 2 signals measured, 2 not measured**.
- the mint authority is still live, so supply can be increased
- the freeze authority is still live, so balances can be frozen

## What the market says
- price $1.00 [1], 24h move no data [1]
- market cap $68.70b [1], supply 8,367,327,147 [1]
  supply figure divided by 10^6 to leave base units

## Can you get out
- liquidity $313.88m across 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool GRAM / USDC holds $9.94b [2]
  the provider's pool reserve is larger than its own token reserve, so the two disagree; treat both figures as indicative and read the pool yourself before sizing a trade
- 24h volume $83.07m, buys 42138 against sells 39774 [2]
- oldest pool opened 215.5 days ago [2]

## Can supply be changed
- mint authority `BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG` [3]
- freeze authority `7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar` [3]
- node answered at epoch 1103, slot 476,548,776 [3]

## Who holds it
- no data: Solana RPC error: Too many requests for a specific RPC call

## Not measured
- dd_holders: Solana RPC error: Too many requests for a specific RPC call
- dd_comps: comparables need a Coingecko key

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
     read at 2026-12-02T11:17:53.596Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
     read at 2026-12-02T11:17:54.032Z
[3] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-02T11:17:54.450Z
[4] dd_holders — https://api.mainnet-beta.solana.com
     no data: Solana RPC error: Too many requests for a specific RPC call
[5] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.