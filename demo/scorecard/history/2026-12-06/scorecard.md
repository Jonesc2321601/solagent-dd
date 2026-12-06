# Ten mints, the same six readings

Run on 2026-12-06T01:10:22.792Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 39.3% | no data | 9,695,182 | 0.37% | $-56.0k | 115 | live / live | $13.55m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 44.8% | 15.4% | 264,867 | 0.60% | $-9.0k | 19 | none / none | $3.34m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | 24.8% | 825,109 | 1.05% | $19.8k | 64 | none / none | $1.32m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.8% | 10.4% | 1,015,131 | 5.76% | $-2.2k | 90 | none / none | $173.3k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.7% | 12.7% | 297,396 | 4.36% | $-6.6k | 15 | none / none | $236.5k in the deepest of 20 |
| JTO | low +2 | 6/6 | 49.5% | 21.3% | 89,462 | 2.41% | $-2.2k | 74 | none / none | $463.9k in the deepest of 19 of 20 |
| RAY | medium +0 | 6/6 | 83.0% | 25.0% | 214,336 | 0.50% | $7.3k | 40 | none / none | $5.02m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.7% | 11.7% | 99,907 | 10.14% | $718 | 63 | none / none | $91.6k in the deepest of 19 of 20 |
| MEW | medium +0 | 6/6 | 77.3% | 38.1% | 156,448 | 0.50% | $7.7k | 45 | none / none | $5.05m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 42.7% | 9.1% | 562,352 | 0.84% | $-18.4k | 49 | none / none | $1.83m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
