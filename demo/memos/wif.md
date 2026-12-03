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
  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee

## Can supply be changed
- mint authority none [4]
- freeze authority none [4]
- node answered at epoch 1103, slot 476,821,495 [4]

## Who holds it
- no data: Solana RPC error: Too many requests for a specific RPC call

## Not measured
- dd_holders: Solana RPC error: Too many requests for a specific RPC call
- dd_comps: comparables need a Coingecko key

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm
     read at 2026-12-03T03:33:21.168Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm/pools?page=1
     read at 2026-12-03T03:33:22.741Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKkirfPm5eyMx/trades
     read at 2026-12-03T03:33:25.176Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T03:33:27.116Z
[5] dd_holders — https://api.mainnet-beta.solana.com
     no data: Solana RPC error: Too many requests for a specific RPC call
[6] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.