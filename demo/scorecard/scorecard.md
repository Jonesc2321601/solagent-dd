# Ten mints, the same six readings

Run on 2026-12-03T12:19:24.842Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | high -1 | 6/6 | 36.5% | no data | 9,629,299 | 0.36% | $-18.3k | 111 | live / live | $16.90m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 45.3% | 15.4% | 264,856 | 0.57% | $15.7k | 21 | none / none | $3.66m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.6% | 24.8% | 825,240 | 0.97% | $29.4k | 76 | none / none | $1.47m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.5% | 10.4% | 1,021,249 | 5.07% | $1.0k | 95 | none / none | $199.4k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.7% | 12.7% | 297,479 | 4.15% | $7.4k | 13 | none / none | $249.4k in the deepest of 20 |
| JTO | low +2 | 6/6 | 49.2% | 21.3% | 89,449 | 2.01% | $520 | 80 | none / none | $574.9k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 82.9% | 25.0% | 214,487 | 0.49% | $-54.2k | 43 | none / none | $5.35m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.2% | 11.7% | 100,026 | 9.34% | $-1.5k | 67 | none / none | $100.7k in the deepest of 19 of 20 |
| MEW | medium +0 | 6/6 | 76.8% | 38.3% | 156,503 | 0.48% | $7.5k | 45 | none / none | $5.68m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 44.9% | 9.1% | 562,461 | 0.78% | $-3.9k | 56 | none / none | $2.08m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
