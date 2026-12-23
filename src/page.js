(async function () {
  "use strict";
  const S = window.Stock, { lineChart, barList, table, range } = window.GB, $ = (id) => document.getElementById(id);
  const results = await (await fetch("data/results.json")).json();
  const usd = (v) => "$" + Math.round(v).toLocaleString("en-US");
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const dates = Array.from({ length: S.DAYS }, (_, d) => { const m = STARTS.findLastIndex((s) => s <= d); return `${MONTHS[m]} ${d - STARTS[m] + 1}`; });
  const state = { i: 1, reorder: results.items[1].average.reorder, demand: 1, late: 0, seed: 7 };

  $("item").innerHTML = S.ITEMS.map((x, i) => `<option value="${i}">${x.name}</option>`).join("");
  $("item").value = state.i;
  const paintReorder = range($("reorder"), $("reorder-out"), (v) => `${v} left`, (v) => { state.reorder = v; draw(); });
  const paintDemand = range($("demand"), $("demand-out"), (v) => (v === 1 ? "as usual" : `${v.toFixed(1)} times as much`), (v) => { state.demand = v; draw(); });
  const paintLate = range($("late"), $("late-out"), (v) => (v === 0 ? "on time" : v === 1 ? "1 day late" : `${v} days late`), (v) => { state.late = v; draw(); });

  function pick(i) {
    const r = results.items[i], safe = r.safe.reorder;
    state.i = i; state.reorder = r.average.reorder;
    $("reorder").max = Math.round(safe * 2.2 / (safe > 60 ? 10 : 5)) * (safe > 60 ? 10 : 5);
    $("reorder").value = state.reorder;
    $("jump").innerHTML = [["first", "My first version"], ["average", "Average use"], ["safe", "Safe"]].map(([k, name]) => `<button type="button" class="link" data-to="${r[k].reorder}">${name}, ${r[k].reorder}</button>`).join("");
    paintReorder();
    draw();
  }

  /* A step that gives six to ten bars. */
  function scale(top) {
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((s) => top / s <= 9) || 2000;
    return { min: 0, max: Math.ceil(top / step) * step, step, fmt: (v) => v.toLocaleString("en-US"), every: 2, zero: true };
  }

  function draw() {
    const item = S.ITEMS[state.i], { reorder, demand, late, seed } = state;
    const one = S.year(item, { reorder, demand, late, seed, trace: true }), many = S.years(item, { reorder, demand, late }, 300);
    $("empty").textContent = many.empty < 0.5 ? (many.empty < 0.05 ? "0" : "Under 1") : Math.round(many.empty);
    $("empty").parentElement.classList.toggle("no", many.empty >= 0.5);
    $("clean").textContent = `${Math.round(many.clean * 100)} of 100`;
    $("value").textContent = usd(many.value);
    const gone = one.days.map((v) => (v === 0 ? 0 : null)), days = one.days.filter((v) => v === 0).length;
    lineChart($("chart"), {
      x: dates, height: 380, y: scale(Math.max(...one.days, reorder) * 1.02), label: `${item.name} on the shelf over one made-up year`,
      series: [{ name: "On the shelf", values: one.days, color: "var(--ink)", width: 2.5 }, { name: "", values: dates.map(() => reorder), color: "var(--green)", width: 2, dash: "7 6" }, { name: "", values: gone, color: "var(--red)", width: 9 }],
      ticks: STARTS.map((i, m) => ({ i, label: MONTHS[m] })).filter((_, m) => m % 2 === 0),
      tip: (i) => `<b>${dates[i]}</b><br>${one.days[i] === 0 ? "Empty" : `${one.days[i].toLocaleString("en-US")} on the shelf`}`,
    });
    $("said").textContent = `${item.name} in one made-up year. ${days === 0 ? "The shelf never went empty." : `The shelf was empty on ${days} ${days === 1 ? "day" : "days"}.`} A delivery brings ${item.order.toLocaleString("en-US")} and takes ${item.wait + late} days.`;
  }

  $("item").addEventListener("change", () => pick(Number($("item").value)));
  $("jump").addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) { state.reorder = Number(b.dataset.to); $("reorder").value = state.reorder; paintReorder(); draw(); } });
  $("again").addEventListener("click", () => { state.seed += 1; draw(); });
  $("reset").addEventListener("click", () => { $("demand").value = state.demand = 1; $("late").value = state.late = 0; paintDemand(); paintLate(); draw(); });
  pick(state.i);

  const extra = results.items.map((r) => ({ name: r.name, v: r.safe.value - r.average.value })).sort((a, b) => a.v - b.v);
  barList($("extra"), extra.map((r, i) => ({ ...r, win: i < 4 })), { fmt: usd });
  const days = (v) => (v === 0 ? "0" : v < 1 ? "under 1" : Math.round(v).toLocaleString("en-US"));
  table($("all"), [{ name: "Supply" }, { name: "Used a day", right: true }, { name: "Days to wait", right: true }, { name: "First version", right: true }, { name: "Days empty", right: true }, { name: "Average use", right: true }, { name: "Days empty", right: true }, { name: "Safe", right: true }, { name: "Days empty", right: true }],
    results.items.map((r) => [r.name, r.use, r.wait, r.first.reorder, days(r.first.empty), r.average.reorder, days(r.average.empty), r.safe.reorder, days(r.safe.empty)]));
})();
