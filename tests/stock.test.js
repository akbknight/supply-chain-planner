const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const S = require("../src/stock.js"), results = require("../data/results.json");
const page = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const item = (name) => S.ITEMS.find((i) => i.name === name), row = (name) => results.items.find((i) => i.name === name);

test("the same seed gives the same year", () => assert.deepEqual(S.year(S.ITEMS[1], { reorder: 26, trace: true }), S.year(S.ITEMS[1], { reorder: 26, trace: true })));

test("the shelf never goes below zero and empty days are counted right", () => {
  for (const it of S.ITEMS) {
    const y = S.year(it, { reorder: it.average, demand: 1.7, late: 5, trace: true });
    assert.equal(y.days.length, 365);
    assert.ok(Math.min(...y.days) >= 0);
    assert.equal(y.empty, y.days.filter((v) => v === 0).length);
    assert.ok(Math.abs(y.average - y.days.reduce((a, b) => a + b) / 365) < 1e-9);
  }
});

test("average use over many years is the average it was given", () => {
  // With a huge reorder point nothing is ever missed, so everything ordered is everything used.
  const it = { ...item("Office supplies") }, y = S.years(it, { reorder: 2000 }, 400);
  assert.equal(y.missed, 0);
  assert.ok(Math.abs((y.orders * it.order) / (it.use * 365) - 1) < 0.01);
});

test("order sizes follow the economic order quantity", () => {
  for (const it of S.ITEMS) assert.equal(it.order, Math.round(Math.sqrt((2 * it.use * 365 * 50) / (0.2 * it.price))));
  assert.equal(item("IT equipment").order, 16);
});

test("a higher reorder point, less use or faster delivery never makes it worse", () => {
  const it = item("Vehicle parts"), base = S.years(it, { reorder: 40 }, 300).empty;
  assert.ok(S.years(it, { reorder: 50 }, 300).empty < base);
  assert.ok(S.years(it, { reorder: 40, demand: 1.5 }, 300).empty > base);
  assert.ok(S.years(it, { reorder: 40, late: 7 }, 300).empty > base);
});

test("safe means 95 of 100 years, and one less isn't enough", () => {
  for (const r of results.items) {
    const it = item(r.name);
    assert.ok(S.years(it, { reorder: r.safe.reorder }, results.years).clean >= 0.95, r.name);
    assert.ok(S.years(it, { reorder: r.safe.reorder - 1 }, results.years).clean < 0.95, r.name);
  }
});

test("five of the first eight reorder points didn't cover average use", () => {
  assert.equal(S.ITEMS.filter((i) => i.first < i.use * i.wait).length, 5);
  assert.ok(page.includes("Five of my first eight"));
});

test("the numbers in the text are the numbers in the results", () => {
  const extra = results.items.map((r) => r.safe.value - r.average.value).sort((a, b) => a - b), sum = (l) => l.reduce((a, b) => a + b);
  const it = row("IT equipment"), radios = row("Radios and phones"), usd = (v) => "$" + v.toLocaleString("en-US");
  for (const text of [`empty ${Math.round(it.average.empty)} days a year</h1>`, `cost ${usd(sum(extra.slice(0, 4)))} more`, `other four cost ${usd(sum(extra.slice(4)))}`, `${Math.round(radios.average.empty)} days without one worth ${usd(radios.safe.value - radios.average.value)}`, `empty ${Math.round(it.first.empty)} days a year.</p>`]) assert.ok(page.includes(text), text);
});
