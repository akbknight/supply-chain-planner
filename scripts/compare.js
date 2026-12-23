// Finds a safe reorder point for every item and writes data/results.json.   node scripts/compare.js
const fs = require("node:fs"), path = require("node:path");
const S = require("../src/stock.js");
const YEARS = 2000, SAFE = 0.95;
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const items = S.ITEMS.map((item) => {
  const look = (reorder) => { const y = S.years(item, { reorder }, YEARS); return { reorder, empty: round(y.empty), clean: round(y.clean, 3), value: Math.round(y.value) }; };
  let safe = item.average;
  while (S.years(item, { reorder: safe }, 200).clean < SAFE - 0.05) safe += 1;
  while (S.years(item, { reorder: safe }, YEARS).clean < SAFE) safe += 1;
  return { name: item.name, use: item.use, wait: item.wait, price: item.price, order: item.order, first: look(item.first), average: look(item.average), safe: look(safe) };
});
const sum = (k) => items.reduce((n, i) => n + i[k].value, 0);
const total = { first: sum("first"), average: sum("average"), safe: sum("safe") };
fs.writeFileSync(path.join(__dirname, "../data/results.json"), JSON.stringify({ years: YEARS, safeMeans: SAFE, items, total }, null, 1) + "\n");
console.table(items.map((i) => ({ item: i.name, order: i.order, first: `${i.first.reorder}: ${i.first.empty} d`, average: `${i.average.reorder}: ${i.average.empty} d`, safe: `${i.safe.reorder}: ${i.safe.empty} d`, extra: i.safe.value - i.average.value })));
console.log(total);
