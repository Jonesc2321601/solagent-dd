# USD Coin (USDC) — due diligence

mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, run 2026-12-03T03:33:29.395Z

Verdict: **high risk on the 1 signal measured, 4 not measured**.
- the mint authority is still live, so supply can be increased
- the freeze authority is still live, so balances can be frozen

## What the market says
- price $1.00 [1], 24h move no data [1]
- market cap $68.71b [1], supply 8,120,269,613 [1]
  supply figure divided by 10^6 to leave base units

## Can you get out
- no data: no pool endpoint answered, so exit liquidity is unknown

## Who is trading and what an exit costs
- no data: no pool was found to read a tape from

## Can supply be changed
- mint authority `BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG` [4]
- freeze authority `7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar` [4]
- node answered at epoch 1103, slot 476,821,576 [4]

## Who holds it
- no data: Solana RPC error: Too many requests for a specific RPC call

## Not measured
- dd_pools: HTTP 429 from https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
- dd_flow: no pool was found to read a tape from
- dd_holders: Solana RPC error: Too many requests for a specific RPC call
- dd_comps: comparables need a Coingecko key

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
     read at 2026-12-03T03:33:31.948Z
[2] dd_pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
     no data: HTTP 429 from https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?page=1
[3] dd_flow — https://api.geckoterminal.com/api/v2
     no data: no pool was found to read a tape from
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T03:33:44.789Z
[5] dd_holders — https://api.mainnet-beta.solana.com
     no data: Solana RPC error: Too many requests for a specific RPC call
[6] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.