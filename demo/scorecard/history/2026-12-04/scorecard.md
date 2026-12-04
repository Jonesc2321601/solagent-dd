# Ten mints, the same six readings

Run on 2026-12-04T13:35:54.072Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 33.3% | no data | 9,650,269 | 0.36% | $-120.2k | 104 | live / live | $16.94m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 45.2% | 15.4% | 264,868 | 0.56% | $17.5k | 16 | none / none | $3.80m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.6% | 24.8% | 825,195 | 0.94% | $-23.3k | 69 | none / none | $1.55m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.7% | 10.4% | 1,015,143 | 5.11% | $-62 | 111 | none / none | $197.7k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.7% | 12.7% | 297,445 | 4.03% | $12.7k | 15 | none / none | $258.0k in the deepest of 20 |
| JTO | low +2 | 6/6 | 49.2% | 21.3% | 89,459 | 2.04% | $-3.0k | 76 | none / none | $563.6k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 82.9% | 25.0% | 214,380 | 0.48% | $7.3k | 42 | none / none | $5.52m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.5% | 11.7% | 100,002 | 9.32% | $-680 | 61 | none / none | $100.9k in the deepest of 19 of 20 |
| MEW | medium +0 | 6/6 | 76.9% | 38.1% | 156,486 | 0.47% | $8.0k | 34 | none / none | $5.91m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 45.0% | 9.1% | 562,433 | 0.77% | $22.4k | 50 | none / none | $2.12m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
