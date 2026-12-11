# Ten mints, the same six readings

Run on 2026-12-11T01:12:30.839Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 42.8% | no data | 9,641,358 | 0.37% | $78.4k | 122 | live / live | $14.28m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 44.9% | no data | 264,951 | 0.60% | $5.0k | 20 | none / none | $3.31m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | no data | 824,806 | 1.03% | $-51.8k | 80 | none / none | $1.36m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 41.0% | no data | 1,015,419 | 5.31% | $2.5k | 126 | none / none | $189.7k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.6% | 12.7% | 297,542 | 4.13% | $-2.0k | 19 | none / none | $251.4k in the deepest of 20 |
| JTO | low +2 | 6/6 | 53.5% | 21.3% | 89,466 | 2.39% | $-5.0k | 77 | none / none | $468.6k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 83.0% | no data | 214,335 | 0.49% | $4.4k | 49 | none / none | $5.27m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.7% | 11.7% | 99,876 | 10.00% | $-749 | 86 | none / none | $93.1k in the deepest of 19 of 20 |
| MEW | medium +0 | 6/6 | 77.4% | 38.2% | 156,437 | 0.49% | $1.8k | 54 | none / none | $5.21m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 43.0% | 9.1% | 562,273 | 0.85% | $558 | 47 | none / none | $1.80m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
