# Ten mints, the same six readings

Run on 2026-12-05T01:10:21.881Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 39.2% | no data | 9,686,415 | 0.37% | $-11.8k | 75 | live / live | $13.55m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 45.3% | 15.4% | 264,903 | 0.61% | $-8.3k | 71 | none / none | $3.17m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | 24.8% | 825,151 | 1.05% | $-56.6k | 70 | none / none | $1.31m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.7% | 10.4% | 1,015,166 | 5.91% | $3.0k | 90 | none / none | $168.3k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.7% | 12.7% | 297,404 | 4.92% | $3.0k | 33 | none / none | $206.5k in the deepest of 20 |
| JTO | low +2 | 6/6 | 49.5% | 21.3% | 89,479 | 2.43% | $3.6k | 69 | none / none | $460.3k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 82.9% | 25.0% | 214,362 | 0.50% | $-9.5k | 41 | none / none | $4.99m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.5% | 11.7% | 99,996 | 10.29% | $-167 | 67 | none / none | $90.1k in the deepest of 19 of 20 |
| MEW | medium +0 | 6/6 | 77.3% | 38.1% | 156,483 | 0.50% | $-14.5k | 35 | none / none | $4.89m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 42.7% | 9.1% | 562,458 | 0.86% | $-8.7k | 56 | none / none | $1.77m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
