// Sample-data demo of the reporting pipeline. Every name, party and number here is invented.
(() => {
  // three "source files" that spell the same seat differently, as real files often do
  const RESULTS = [
    // seat, previous [Party A, B, C], latest [Party A, B, C], latest total as printed in the file
    ["RIVERSIDE", [61240, 54870, 12030], [70310, 66020, 9480], 145810],
    ["HILL-VIEW", [48110, 52980, 20450], [63900, 58720, 11240], 133860],
    ["OLD MARKET", [39870, 41220, 30110], [55480, 61930, 14020], 132430],
    ["LAKE TOWN", [72050, 36400, 8900], [69880, 51260, 10310], 131450],
  ];
  const BOOTHS = [
    ["1 - River side", 262, 241600],
    ["2 - Hill View", 248, 229450],
    ["3 - Oldmarket", 255, 233100],
    ["4 - Lake town", 231, 214800],
  ];
  const ROLL = [
    // seat, men, women, other (null = not published)
    ["Riverside ", 128900, 112660, 40],
    ["hill view", 121300, 108120, 30],
    ["Old  Market", 123450, 109250, null],
    ["Lake Town", 113200, 101575, 25],
  ];

  const key = (name) => name.toLowerCase().replace(/^\s*\d+\s*-/, "").replace(/[^a-z]/g, "");
  const n = (v) => (v == null ? "NA" : v.toLocaleString("en-IN"));
  const sum = (list) => (list.some((v) => v == null) ? null : list.reduce((a, b) => a + b, 0));

  // merge on the cleaned name, then check the figures against each other
  const seats = RESULTS.map(([name, prev, latest, printed]) => {
    const booth = BOOTHS.find((r) => key(r[0]) === key(name));
    const roll = ROLL.find((r) => key(r[0]) === key(name));
    const [, booths, electors] = booth, parts = roll.slice(1), rollTotal = sum(parts);
    const counted = sum(latest), checks = [];
    if (counted !== printed) checks.push(`Latest result: the party votes add up to ${n(counted)}, but the file prints ${n(printed)}.`);
    if (rollTotal == null) checks.push("Voter roll: one figure was not published, so its total is shown as NA.");
    else if (rollTotal !== electors) checks.push(`Electors: the booth summary says ${n(electors)}, the voter roll adds up to ${n(rollTotal)}.`);
    const title = { riverside: "Riverside", hillview: "Hill View", oldmarket: "Old Market", laketown: "Lake Town" }[key(name)];
    return { title,
      spellings: [name, booth[0], roll[0]], prev, latest, counted, booths, electors, parts, rollTotal, checks };
  });

  const box = document.getElementById("demo");
  box.hidden = false;
  box.innerHTML = `<p class="demo-note"><b>Sample data.</b> A simplified browser version of the idea. All places, parties and numbers are invented, and nothing is uploaded.</p>
    <label class="demo-pick">Choose a seat <select id="seat">${seats.map((s, i) => `<option value="${i}">${s.title}</option>`).join("")}</select></label>
    <div class="demo-step"><h4>1. The same seat, spelt three ways</h4><ul id="spell"></ul></div>
    <div class="demo-step"><h4>2. Checks after merging</h4><ul id="checks"></ul></div>
    <div id="report"></div>
    <button class="btn" type="button" id="print">Print or save as PDF</button>`;
  const $ = (id) => document.getElementById(id);

  const show = () => {
    const s = seats[$("seat").value];
    $("spell").innerHTML = ["Results file", "Booth summary", "Voter roll"].map((f, i) => `<li>${f}: <code>${s.spellings[i]}</code></li>`).join("") + `<li>Matched as <b>${s.title}</b></li>`;
    $("checks").innerHTML = (s.checks.length ? s.checks : ["All totals agree."]).map((c) => `<li class="${s.checks.length ? "warn" : "ok"}">${c}</li>`).join("");
    const top = (list) => list.indexOf(Math.max(...list));
    const rows = ["Party A", "Party B", "Party C"].map((p, i) =>
      `<tr><th>${p}</th><td class="${top(s.prev) === i ? "win" : ""}">${n(s.prev[i])}</td><td class="${top(s.latest) === i ? "win" : ""}">${n(s.latest[i])}</td></tr>`).join("");
    const margin = [...s.latest].sort((a, b) => b - a);
    $("report").innerHTML = `<div class="rep-head"><h3>${s.title}</h3><span>Sample data</span></div>
      <div class="rep-figs"><div><b>${n(s.electors)}</b>electors</div><div><b>${n(s.booths)}</b>booths</div>
      <div><b>${(100 * s.counted / s.electors).toFixed(1)}%</b>turnout</div><div><b>${n(margin[0] - margin[1])}</b>winning margin</div></div>
      <table><thead><tr><th>Votes</th><th>Previous</th><th>Latest</th></tr></thead><tbody>${rows}</tbody></table>
      <p>Voter roll: men ${n(s.parts[0])} · women ${n(s.parts[1])} · other ${n(s.parts[2])} · total ${n(s.rollTotal)}</p>`;
  };
  $("seat").onchange = show;
  // print only the report
  $("print").onclick = () => {
    const copy = $("report").cloneNode(true);
    copy.id = "printcopy";
    document.body.append(copy);
    document.body.classList.add("printing");
    addEventListener("afterprint", () => { copy.remove(); document.body.classList.remove("printing"); }, { once: true });
    print();
  };
  show();
})();
