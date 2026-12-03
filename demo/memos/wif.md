# dogwifhat ($WIF) — due diligence

mint `EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`, run 2026-12-03T14:05:46.977Z

Verdict: **low risk from 4 scored signals, 6 readings in all**.
- the top 10 wallets hold 45% of supply
- one wallet is 69% of the volume on that tape
- the token is priced at 0.08x its category, which the market rarely leaves alone

## What the market says
- price $0.13 [1], 24h move no data [1]
- market cap $133.12m [1], supply 998,836,267 [1]
  supply figure divided by 10^6 to leave base units
- category Meme, 250 peers measured [6]

## Can you get out
- liquidity $2.57m across 20 pools [2]
  measured as token-level reserve across all pools
- deepest pool $WIF / SOL holds $3.75m [2]
- 24h volume $398.9k, buys 7765 against sells 8041 [2]
- oldest pool opened 1108.7 days ago [2]

## Who is trading and what an exit costs
- deep pool tape $WIF / SOL: 300 trades over 60 minutes [3]
- bought $12.8k, sold $21.4k, net $-8.6k ($-8.7k per hour) [3]
- 29 wallets on the tape, largest one 68.7%, round trips 10.3% [3]
- $1,000 exit costs 0.3% (0.0% slippage plus 0.3% fee) [3]
- $10,000 exit costs 0.6% (0.3% slippage plus 0.3% fee) [3]
- $100,000 exit costs 2.9% (2.6% slippage plus 0.3% fee) [3]
  slippage is size / (deepest pool + size) on a constant-product pool, plus the pool fee

## What the category pays
- this token costs 2.7x its fully diluted value per dollar of daily volume [6]
- the median of 236 of 250 tokens filed under meme-token costs 34.8x [6]
- the token costs 0.08x what its own category pays, so the price asks less of it than of its peers [6]
  multiple is fully diluted value / 24h volume, the same division on both sides
- fully diluted value $134.02m, 24h volume $49.24m [6]

## Can supply be changed
- mint authority none [4]
- freeze authority none [4]
- node answered at epoch 1104, slot 476,998,233 [4]

## Who holds it
- 264,886 wallets hold this token [5]
- the largest account holds 15.4% of supply [5]
- the top 5 hold 34.0% [5]
- the top 10 hold 45.3% [5]
- the next 10 hold 10.8%, and the 40 largest hold 69.8% together [5]
- everyone outside the top 40 holds the remaining 30.2% [5]
- the deployer holds 0.0% of supply [5]
- two hosts read the top 10 independently: rugcheck top holders, geckoterminal holder buckets, within 3.4 points [5]
- the buckets were computed at 2026-12-03T14:05:09Z [5]
- the node also returned the 20 largest accounts, their share of supply could not be computed [5]

Sources

[1] geckoterminal token — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm
     read at 2026-12-03T14:05:52.759Z
[2] geckoterminal pools — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm/pools?page=1
     read at 2026-12-03T14:05:54.593Z
[3] geckoterminal trades of the deepest pool — https://api.geckoterminal.com/api/v2/networks/solana/pools/EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKkirfPm5eyMx/trades
     read at 2026-12-03T14:06:00.245Z
[4] solana rpc getAccountInfo — https://api.mainnet-beta.solana.com
     read at 2026-12-03T14:06:05.239Z
[5] rugcheck top holders + geckoterminal holder buckets — https://api.geckoterminal.com/api/v2/networks/solana/tokens/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm/info
     read at 2026-12-03T14:06:28.338Z
[6] coingecko meme-token comparables, 250 peers — https://api.coingecko.com/api/v3/coins/solana/contract/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false
     read at 2026-12-03T14:06:45.039Z

Every figure above is followed by the source it came from. Where a tool could not
answer, the memo says no data instead of guessing.