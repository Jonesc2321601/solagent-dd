# Ten mints, the same six readings

Run on 2026-12-03T14:19:03.898Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 35.5% | no data | 9,628,571 | 0.36% | $-3.2k | 104 | live / live | $16.79m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 45.3% | 15.4% | 264,886 | 0.57% | $-8.6k | 29 | none / none | $3.75m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.6% | no data | 825,247 | 0.95% | $-23.5k | 60 | none / none | $1.52m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.6% | no data | 1,021,266 | 4.92% | $-1.8k | 92 | none / none | $206.6k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.7% | 12.7% | 297,474 | 3.96% | $3.4k | 24 | none / none | $262.9k in the deepest of 20 |
| JTO | low +2 | 6/6 | 49.2% | 21.3% | 89,449 | 1.90% | $4.3k | 60 | none / none | $615.7k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 82.9% | no data | 214,454 | 0.48% | $39.1k | 28 | none / none | $5.57m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.2% | 11.7% | 100,023 | 9.15% | $858 | 59 | none / none | $102.9k in the deepest of 19 of 20 |
| MEW | medium +0 | 6/6 | 76.8% | 38.3% | 156,504 | 0.47% | $-7.3k | 34 | none / none | $6.00m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 44.9% | no data | 562,459 | 0.75% | $-2.3k | 55 | none / none | $2.20m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
