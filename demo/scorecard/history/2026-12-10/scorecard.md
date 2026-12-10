# Ten mints, the same six readings

Run on 2026-12-10T01:11:15.504Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 43.1% | no data | 9,682,105 | 0.30% | $331 | 3 | live / live | $876.26m in the deepest of 3 of 20 |
| WIF | low +2 | 6/6 | 44.9% | no data | 264,951 | 0.60% | $950 | 25 | none / none | $3.38m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | no data | 824,806 | 1.00% | $126.8k | 74 | none / none | $1.41m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 41.0% | no data | 1,015,419 | 5.40% | $1.1k | 137 | none / none | $186.0k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.6% | 12.7% | 297,542 | 4.07% | $20.6k | 19 | none / none | $255.5k in the deepest of 20 |
| JTO | low +2 | 6/6 | 53.5% | 21.3% | 89,466 | 2.39% | $6.9k | 61 | none / none | $468.0k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 83.0% | no data | 214,335 | 0.49% | $11.3k | 39 | none / none | $5.37m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.7% | 11.7% | 99,876 | 9.94% | $455 | 80 | none / none | $93.7k in the deepest of 20 |
| MEW | medium +0 | 6/6 | 77.4% | 38.2% | 156,437 | 0.48% | $-2.3k | 39 | none / none | $5.40m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 43.0% | 9.1% | 562,273 | 0.84% | $3.5k | 48 | none / none | $1.84m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
