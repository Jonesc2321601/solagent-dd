# dogwifhat ($WIF) — due diligence

mint `EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`, run 2026-12-03T09:59:00.140Z

Verdict: **low risk on the 3 signals measured, 1 not measured**.
- the top 10 wallets hold 45% of supply
- one wallet is 56% of the volume on that tape

## What the market says
- price $0.13 [1], 24h move no data [1]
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
- dd_comps: comparables need a Coingecko key

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm
     read at 2026-12-03T09:59:07.791Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm/pools?page=1
     read at 2026-12-03T09:59:09.337Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKkirfPm5eyMx/trades
     read at 2026-12-03T09:59:13.663Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T09:59:16.272Z
[5] rugcheck top holders + geckoterminal holder buckets — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm/info
     read at 2026-12-03T09:59:32.194Z
[6] dd_comps — https://api.coingecko.com/api/v3/coins
     no data: comparables need a Coingecko key

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.