# When to order more

A stock planner for a made-up embassy: eight supplies, one year, simulated day by day. See it at https://akbknight.github.io/supply-chain-planner/

Ordering in time for average use sounds right. In 2,000 simulated years it leaves the IT shelf empty 32 days a year, because in about half of all waits people use more than the average.

## What I found

- In my first version five of the eight reorder points were lower than what people use while they wait for a delivery. The worst shelf was empty 188 days a year.
- Four cheap supplies cost $2,580 more on the shelf in total to almost never run out. The four expensive ones cost $33,559. Make the cheap ones safe and think about the others.

Safe means at least 95 of 100 years without running out.

## Run it

```
npm test              # Node 20 or newer, nothing to install
npm run compare       # finds the safe reorder points again, writes data/results.json
npm start             # opens the page on your computer
```

## Files

| File | What it does |
| --- | --- |
| `src/stock.js` | The supplies and the simulation |
| `src/page.js`, `index.html` | The page |
| `scripts/compare.js` | Finds the safe reorder points |
| `tests/stock.test.js` | The simulation, the safe points, and the numbers in the page's text |
| `assets/` | Styles and charts shared with my other project pages |

## Limits

Supplies, prices, the $50 per order and the 20% a year for storage are made up. Use is random but calm (a Poisson process). Real use comes in waves, and then the safe numbers are too low. Anyone who finds the shelf empty gives up, nobody waits.
