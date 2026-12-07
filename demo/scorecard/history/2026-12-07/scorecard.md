# Ten mints, the same six readings

Run on 2026-12-07T01:09:47.245Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 39.9% | no data | 9,686,796 | 0.37% | $-51.3k | 84 | live / live | $14.07m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 44.8% | 15.4% | 265,000 | 0.58% | $1.6k | 116 | none / none | $3.53m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | 24.8% | 825,000 | 1.00% | $21.4k | 68 | none / none | $1.42m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.8% | 10.4% | 1,015,218 | 5.45% | $1.2k | 135 | none / none | $184.3k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.7% | 12.7% | 297,388 | 4.13% | $4.1k | 22 | none / none | $251.4k in the deepest of 20 |
| JTO | low +2 | 6/6 | 49.5% | 21.3% | 89,464 | 2.35% | $-7.1k | 97 | none / none | $476.6k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 82.9% | 25.0% | 214,396 | 0.48% | $-19.3k | 32 | none / none | $5.40m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.7% | 11.7% | 99,897 | 9.61% | $610 | 86 | none / none | $97.4k in the deepest of 19 of 20 |
| MEW | medium +0 | 6/6 | 77.4% | 38.3% | 156,439 | 0.49% | $14.0k | 56 | none / none | $5.37m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 42.8% | 9.1% | 562,366 | 0.83% | $525 | 60 | none / none | $1.89m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
