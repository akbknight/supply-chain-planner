/* A stock room, simulated day by day. Works in the browser (window.Stock) and in Node (require). No dependencies. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.Stock = make();
})(typeof self === "undefined" ? this : self, function () {
  "use strict";
  const DAYS = 365, WARM_UP = 180;
  const ORDER_COST = 50; // dollars per order, made up
  const HOLDING = 0.2; // keeping something on the shelf costs a fifth of its price per year, made up

  /* Made-up supplies of a made-up embassy. use: units a day, wait: days until a delivery arrives.
     first: the reorder point in my first version. average: enough for the average use while waiting. */
  const ITEMS = [
    { name: "Office supplies", use: 18, wait: 7, price: 12, first: 120 },
    { name: "IT equipment", use: 1.2, wait: 21, price: 850, first: 10 },
    { name: "Security gear", use: 2.8, wait: 14, price: 220, first: 30 },
    { name: "Medical supplies", use: 6.5, wait: 10, price: 45, first: 75 },
    { name: "Radios and phones", use: 0.4, wait: 28, price: 1200, first: 8 },
    { name: "Vehicle parts", use: 2.1, wait: 18, price: 380, first: 25 },
    { name: "Forms and stationery", use: 32, wait: 5, price: 3, first: 200 },
    { name: "Building supplies", use: 11, wait: 8, price: 28, first: 100 },
  ].map((item) => ({ ...item, average: Math.ceil(item.use * item.wait - 1e-9), order: Math.max(1, Math.round(Math.sqrt((2 * item.use * DAYS * ORDER_COST) / (item.price * HOLDING)))) }));

  function random(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Chance of using 0, 1, 2 ... units, when units leave the shelf one by one and independently (a Poisson process). */
  const tables = new Map();
  function upTo(mean) {
    if (!tables.has(mean)) {
      const top = Math.ceil(mean + 10 * Math.sqrt(mean) + 10), table = new Float64Array(top + 1);
      let log = -mean, sum = 0;
      for (let k = 0; k <= top; k += 1) { if (k) log += Math.log(mean / k); sum += Math.exp(log); table[k] = sum; }
      tables.set(mean, table);
    }
    return tables.get(mean);
  }
  function draw(table, u) {
    let a = 0, b = table.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (table[m] < u) a = m + 1; else b = m; }
    return a;
  }

  /* One year. Every evening: if what's on the shelf plus what's on the way is at or below the reorder point, order.
     Requests that meet an empty shelf are lost, nobody waits for them. The shelf starts at a random height and
     half a year runs first without counting, so the year doesn't depend on the start. */
  function year(item, { reorder, demand = 1, late = 0, seed = 1, trace = false }) {
    const next = random(seed), table = upTo(item.use * demand), wait = item.wait + late;
    let shelf = reorder + 1 + Math.floor(next() * item.order), onTheWay = 0, empty = 0, missed = 0, orders = 0, total = 0, days = trace ? [] : null;
    const arrives = new Map();
    for (let d = -WARM_UP; d < DAYS; d += 1) {
      const delivery = arrives.get(d) || 0;
      shelf += delivery; onTheWay -= delivery;
      const wanted = draw(table, next()), taken = Math.min(shelf, wanted);
      shelf -= taken;
      if (d >= 0) {
        missed += wanted - taken; total += shelf;
        if (shelf === 0) empty += 1;
        if (trace) days.push(shelf);
      }
      while (shelf + onTheWay <= reorder) { if (d >= 0) orders += 1; onTheWay += item.order; arrives.set(d + 1 + wait, (arrives.get(d + 1 + wait) || 0) + item.order); }
    }
    return { empty, missed, orders, average: total / DAYS, days };
  }

  /* Many years with different luck. */
  function years(item, options, n = 1000) {
    let empty = 0, missed = 0, average = 0, orders = 0, clean = 0;
    for (let i = 0; i < n; i += 1) {
      const y = year(item, { ...options, seed: 1000 + i });
      empty += y.empty; missed += y.missed; average += y.average; orders += y.orders; if (!y.missed) clean += 1;
    }
    return { empty: empty / n, missed: missed / n, average: average / n, orders: orders / n, clean: clean / n, value: (average / n) * item.price };
  }

  return { DAYS, ITEMS, ORDER_COST, HOLDING, year, years };
});
