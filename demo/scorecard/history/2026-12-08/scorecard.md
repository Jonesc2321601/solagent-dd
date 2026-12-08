# Ten mints, the same six readings

Run on 2026-12-08T01:10:19.052Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 42.6% | no data | 9,684,591 | 0.37% | $-3.5k | 108 | live / live | $14.10m in the deepest of 1 of 20 |
| WIF | low +2 | 6/6 | 44.9% | 15.4% | 264,967 | 0.59% | $2.4k | 19 | none / none | $3.42m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | 24.8% | 824,921 | 1.02% | $-6.1k | 82 | none / none | $1.37m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 40.8% | 10.4% | 1,015,289 | 5.42% | $1.0k | 129 | none / none | $185.4k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.6% | 12.7% | 297,389 | 4.23% | $6.4k | 26 | none / none | $244.4k in the deepest of 20 |
| JTO | low +2 | 6/6 | 49.5% | 21.3% | 89,477 | 2.36% | $8.7k | 81 | none / none | $475.0k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 82.9% | 25.0% | 214,315 | 0.49% | $4.9k | 52 | none / none | $5.33m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.7% | 11.7% | 99,891 | 9.94% | $-1.3k | 85 | none / none | $93.8k in the deepest of 20 |
| MEW | medium +0 | 6/6 | 77.2% | 38.1% | 156,435 | 0.49% | $3.9k | 46 | none / none | $5.24m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 42.8% | 9.1% | 562,254 | 0.84% | $-289 | 52 | none / none | $1.84m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
