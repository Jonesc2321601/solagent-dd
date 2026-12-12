# Ten mints, the same six readings

Run on 2026-12-12T01:12:45.133Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 42.8% | no data | 9,679,630 | 0.30% | $407 | 72 | live / live | $803.24m in the deepest of 2 of 20 |
| WIF | low +2 | 6/6 | 44.9% | no data | 264,899 | 0.61% | $-13.9k | 23 | none / none | $3.25m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | no data | 824,525 | 1.03% | $17.5k | 73 | none / none | $1.35m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.4% | no data | 1,015,285 | 5.27% | $2.8k | 119 | none / none | $191.0k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.6% | 12.7% | 297,467 | 4.10% | $4.0k | 13 | none / none | $252.8k in the deepest of 20 |
| JTO | low +2 | 6/6 | 53.2% | 21.3% | 89,429 | 2.47% | $-7.9k | 66 | none / none | $451.5k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 83.0% | no data | 214,355 | 0.49% | $3.1k | 28 | none / none | $5.23m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.7% | 11.7% | 99,870 | 10.04% | $267 | 74 | none / none | $92.6k in the deepest of 20 |
| MEW | medium +0 | 6/6 | 77.4% | 38.7% | 156,451 | 0.49% | $-20.2k | 31 | none / none | $5.24m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 42.8% | 9.1% | 562,095 | 0.86% | $-15.1k | 39 | none / none | $1.79m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
