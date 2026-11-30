(() => {
  // Jasper’s Examples snapshot, captured from the existing lab, weight and wearable series.
  const metrics = [
    {"id":"ldl","label":"LDL cholesterol","unit":"mmol/L","points":[["2025-05-22",3.34],["2026-05-11",3.61],["2026-11-18",2.98]],"summary":"Above lab limit of 2.58","href":"examples.html#labs"},
    {"id":"creatinine","label":"Creatinine","unit":"µmol/L","points":[["2025-05-22",113.6],["2026-05-11",99.2],["2026-11-18",119.4]],"summary":"Above lab limit of 105","href":"examples.html#labs"},
    {"id":"uric","label":"Uric acid","unit":"µmol/L","points":[["2025-05-22",520],["2026-05-11",328],["2026-11-18",541]],"summary":"Above lab limit of 470","href":"examples.html#labs"},
    {"id":"weight","label":"Weight","unit":"kg","points":[["2026-09-01",88.1],["2026-09-03",86.5],["2026-09-03",87.8],["2026-09-03",87.4],["2026-09-08",87.6],["2026-09-10",87.4],["2026-09-10",85.7],["2026-09-11",87.2],["2026-09-11",86.4],["2026-09-14",86.8],["2026-09-15",85.2],["2026-09-15",86.8],["2026-09-17",86],["2026-09-17",87],["2026-09-18",86],["2026-09-18",85.9],["2026-09-21",85.8],["2026-09-24",86],["2026-09-24",85.4],["2026-09-24",86.1],["2026-09-27",84.9],["2026-09-27",85.1],["2026-09-29",85.2],["2026-10-01",85.7],["2026-10-01",85.6],["2026-10-13",87.5],["2026-10-15",85.8],["2026-10-20",84.5],["2026-10-20",85.4],["2026-10-22",84.5],["2026-11-04",84],["2026-11-05",84.4],["2026-11-10",83.1],["2026-11-11",84.8],["2026-11-11",83.2],["2026-11-12",82.9],["2026-11-12",82.6],["2026-11-13",84.4],["2026-11-13",82.8],["2026-11-14",83],["2026-11-14",84.6],["2026-11-15",83.6],["2026-11-15",82.7],["2026-11-16",82.7],["2026-11-16",84.4],["2026-11-17",82.6],["2026-11-18",82],["2026-11-19",82.1],["2026-11-20",82.2],["2026-11-21",81.5],["2026-11-22",82.3],["2026-11-26",81.9]],"summary":"Recorded weigh-ins","href":"examples.html#body"},
    {"id":"sleep","label":"Sleep","unit":"h","points":[["2026-11-13",6.1],["2026-11-14",7],["2026-11-15",6.8],["2026-11-16",7.6],["2026-11-17",6.5],["2026-11-18",6.7],["2026-11-19",6.4],["2026-11-20",6.7],["2026-11-21",6.7],["2026-11-22",6.1],["2026-11-23",6.1],["2026-11-24",5.3],["2026-11-25",6.1],["2026-11-26",5.7]],"summary":"Simulated wearable data","href":"examples.html#wear"},
    {"id":"rhr","label":"Resting heart rate","unit":"bpm","points":[["2026-11-13",55],["2026-11-14",55],["2026-11-15",55],["2026-11-16",55],["2026-11-17",55],["2026-11-18",55],["2026-11-19",54],["2026-11-20",55],["2026-11-21",54],["2026-11-22",55],["2026-11-23",55],["2026-11-24",55],["2026-11-25",56],["2026-11-26",56]],"summary":"Simulated · 7-day average","href":"examples.html#wear"},
    {"id":"hrv","label":"Heart rate variability","unit":"ms","points":[["2026-11-13",48],["2026-11-14",48],["2026-11-15",49],["2026-11-16",51],["2026-11-17",51],["2026-11-18",52],["2026-11-19",53],["2026-11-20",53],["2026-11-21",55],["2026-11-22",55],["2026-11-23",52],["2026-11-24",53],["2026-11-25",53],["2026-11-26",53]],"summary":"Simulated · 7-day average","href":"examples.html#wear"},
    {"id":"vo2","label":"VO₂ max","unit":"ml/kg/min","points":[["2026-11-13",44.7],["2026-11-14",44.7],["2026-11-15",44.7],["2026-11-16",44.7],["2026-11-17",44.9],["2026-11-18",44.9],["2026-11-19",44.9],["2026-11-20",44.9],["2026-11-21",44.9],["2026-11-22",44.9],["2026-11-23",44.9],["2026-11-24",45.3],["2026-11-25",45.3],["2026-11-26",45.3]],"summary":"Simulated wearable data","href":"examples.html#wear"}
  ];
  const root = document.querySelector("[data-health-dashboard]");
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const formatDate = value => date.format(new Date(value));
  const tabs = root.querySelector(".dashboard-metrics");
  const heading = root.querySelector(".dashboard-trend :is(h2, h4)");
  const status = root.querySelector(".dashboard-status");
  const reading = root.querySelector(".dashboard-reading");
  const figure = root.querySelector(".dashboard-chart");
  const dates = root.querySelector(".dashboard-dates");
  const source = root.querySelector(".dashboard-source");
  let activeMetric = metrics[0];

  function svgElement(tag, attributes, content) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function renderTrend(index) {
    const { label, points, unit } = activeMetric;
    const [selectedDate, value] = points[index];
    reading.textContent = value + " " + unit;

    const values = points.map(([, value]) => value);
    const lower = Math.min(...values);
    const upper = Math.max(...values);
    const padding = (upper - lower || upper * .08 || 1) * .15;
    const bottom = lower - padding;
    const top = upper + padding;
    const first = Date.parse(points[0][0]);
    const duration = Date.parse(points.at(-1)[0]) - first || 1;
    const minX = 49;
    const maxX = 515;
    const minY = 13;
    const maxY = 154;
    const plotted = points.map(([day, value]) => [
      minX + (Date.parse(day) - first) / duration * (maxX - minX),
      maxY - (value - bottom) / (top - bottom) * (maxY - minY),
    ]);
    const svg = svgElement("svg", { viewBox: "0 0 527 168", role: "img", "aria-label": label + " from " + formatDate(points[0][0]) + " to " + formatDate(points.at(-1)[0]) + ". Selected reading: " + value + " " + unit + " on " + formatDate(selectedDate) + "." });
    for (const fraction of [0, .5, 1]) {
      const y = minY + fraction * (maxY - minY);
      const tick = Number((top - fraction * (top - bottom)).toPrecision(4));
      svg.append(svgElement("line", { x1: minX, y1: y, x2: maxX, y2: y, class: "dashboard-gridline" }));
      svg.append(svgElement("text", { x: minX - 7, y: y + 4, "text-anchor": "end", class: "dashboard-axis" }, tick));
    }
    svg.append(svgElement("polyline", { points: plotted.map(pair => pair.join(",")).join(" "), class: "dashboard-line" }));
    plotted.forEach(([x, y], i) => {
      svg.append(svgElement("circle", { cx: x, cy: y, r: i === index ? 5 : 2, class: i === index ? "dashboard-dot selected" : "dashboard-dot" }));
    });
    figure.replaceChildren(svg);
  }

  function selectMetric(metric) {
    activeMetric = metric;
    for (const button of tabs.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.metric === metric.id));
    }
    heading.textContent = metric.label + " trend";
    status.textContent = metric.summary;
    source.href = metric.href;
    dates.replaceChildren(...metric.points.map(([day, value], index) =>
      new Option(formatDate(day) + " · " + value + " " + metric.unit, String(index))
    ).reverse());
    renderTrend(metric.points.length - 1);
  }

  for (const metric of metrics) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.metric = metric.id;
    const label = document.createElement("span");
    label.textContent = metric.label;
    const value = document.createElement("strong");
    value.textContent = metric.points.at(-1)[1] + " ";
    const unit = document.createElement("small");
    unit.textContent = metric.unit;
    value.append(unit);
    button.append(label, value);
    button.addEventListener("click", () => selectMetric(metric));
    tabs.querySelector(metric.href.endsWith("#wear") ? ".dashboard-wearables" : ".dashboard-recorded").append(button);
  }
  dates.addEventListener("change", () => renderTrend(Number(dates.value)));
  selectMetric(activeMetric);
})();
