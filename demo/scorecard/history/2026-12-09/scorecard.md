# Ten mints, the same six readings

Run on 2026-12-09T01:16:55.659Z with `node scripts/scorecard.mjs`. Every column is a number the tool
measured on this run; a cell that says no data is a reading a host refused, kept as no data.

Verdict points: a token starts at 0, a live privilege or a concentrated float takes points away,
a deep float with no live privilege adds one. The verdict is the band the points fall in, capped at
medium while any privilege is live, and scaled down when fewer than six signals were measured.

| token | verdict | measured | top 10 | top 1 | wallets | $10k exit | net on tape | tape wallets | mint / freeze | deepest pool |
|---|---|---|---|---|---|---|---|---|---|---|
| USDC | low +2 | 6/6 | 45.0% | no data | 9,685,723 | 0.30% | $-66.3k | 7 | live / live | $866.91m in the deepest of 2 of 20 |
| WIF | low +2 | 6/6 | 44.9% | no data | 264,952 | 0.59% | $-7.4k | 20 | none / none | $3.40m in the deepest of 20 |
| JUP | medium +0 | 6/6 | 64.7% | no data | 824,837 | 1.02% | $-31.2k | 86 | none / none | $1.38m in the deepest of 20 |
| Bonk | low +2 | 6/6 | 41.0% | no data | 1,015,302 | 5.44% | $-10.9k | 128 | none / none | $184.7k in the deepest of 20 |
| PYTH | low +2 | 6/6 | 45.6% | 12.7% | 297,401 | 4.19% | $4.7k | 23 | none / none | $247.1k in the deepest of 20 |
| JTO | low +2 | 6/6 | 53.6% | 21.3% | 89,460 | 2.42% | $-10.3k | 66 | none / none | $462.0k in the deepest of 20 |
| RAY | medium +0 | 6/6 | 82.9% | no data | 214,305 | 0.49% | $-13.0k | 52 | none / none | $5.33m in the deepest of 20 |
| W | medium +1 | 6/6 | 35.7% | 11.7% | 99,885 | 10.12% | $-1.1k | 63 | none / none | $91.8k in the deepest of 20 |
| MEW | medium +0 | 6/6 | 77.4% | 38.1% | 156,434 | 0.49% | $-12.3k | 54 | none / none | $5.32m in the deepest of 18 of 20 |
| PENGU | low +2 | 6/6 | 42.9% | 9.1% | 562,278 | 0.84% | $-1.0k | 85 | none / none | $1.85m in the deepest of 19 of 20 |

Columns: `top 10` and `top 1` are shares of supply from the holder sources named in the JSON; `$10k exit`
is the round trip cost of selling $10,000 into the deepest pool, slippage plus fee; `net on tape` is buys
minus sells over the trade tape the tool read, not a market-wide flow; `tape wallets` is how many wallets
that tape contained, and the largest one's share is in the JSON; `deepest pool` is the reserve of the
single deepest indexed pool, which is the one the exit cost is computed against.

What this table cannot tell you: whether the volume was real (a wash trader pays the same fee twice),
who the wallets belong to (an exchange custody account looks like a whale), and what the float will look
like after the next unlock. Those stay unmeasured rather than guessed.
