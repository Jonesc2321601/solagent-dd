# Ten mints, the same six readings

Run on 2026-12-03T09:56:39.398Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | high -1 | 5/6 | 37.4% | no data | 9,630,484 | 0.36% | $78.1k | 74 | live / live | $17.43m in the deepest of 1 of 20 |
| WIF | low +2 | 5/6 | 45.3% | 15.4% | 264,849 | 0.57% | $518 | 26 | none / none | $3.70m in the deepest of 20 |
| JUP | medium +0 | 5/6 | 64.6% | no data | 825,253 | 0.97% | $-7.9k | 63 | none / none | $1.49m in the deepest of 20 |
| Bonk | low +2 | 5/6 | 40.5% | no data | 1,021,258 | 5.05% | $57 | 89 | none / none | $200.7k in the deepest of 20 |
| PYTH | low +2 | 5/6 | 45.6% | 12.7% | 297,480 | 4.03% | $-10.1k | 19 | none / none | $257.9k in the deepest of 20 |
| JTO | low +2 | 5/6 | 49.2% | 21.3% | 89,443 | 1.93% | $6.4k | 91 | none / none | $601.6k in the deepest of 20 |
| RAY | medium +0 | 5/6 | 82.9% | no data | 214,479 | 0.49% | $-5.8k | 38 | none / none | $5.38m in the deepest of 20 |
| W | medium +1 | 5/6 | 35.2% | no data | 100,024 | 9.40% | $-1.4k | 62 | none / none | $99.9k in the deepest of 19 of 20 |
| MEW | medium +0 | 5/6 | 76.8% | no data | 156,509 | 0.47% | $10.6k | 54 | none / none | $5.84m in the deepest of 18 of 20 |
| PENGU | low +2 | 5/6 | 44.8% | no data | 562,454 | 0.77% | $-31.8k | 57 | none / none | $2.13m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
