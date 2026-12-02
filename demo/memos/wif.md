# dogwifhat ($WIF) — due diligence

mint `EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`, run 2026-12-02T11:17:54.585Z

Verdict: **low risk on the 2 signals measured, 2 not measured**.

## What the market says
- price $0.14 [1], 24h move no data [1]
- market cap $136.34m [1], supply 998,836,273 [1]
  supply figure divided by 10^6 to leave base units

## Can you get out
- liquidity $2.71m across 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool $WIF / SOL holds $3.98m [2]
- 24h volume $265.4k, buys 4588 against sells 4656 [2]
- oldest pool opened 1107.6 days ago [2]

## Can supply be changed
- mint authority none [3]
- freeze authority none [3]
- node answered at epoch 1103, slot 476,548,786 [3]

## Who holds it
- no data: Solana RPC error: Too many requests for a specific RPC call

## Not measured
- dd_holders: Solana RPC error: Too many requests for a specific RPC call
- dd_comps: comparables need a Coingecko key

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm
     read at 2026-12-02T11:17:55.331Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm/pools?page=1
     read at 2026-12-02T11:17:55.945Z
[3] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-02T11:17:56.356Z
[4] dd_holders — https://api.mainnet-beta.solana.com
     no data: Solana RPC error: Too many requests for a specific RPC call
[5] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.