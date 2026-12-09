"use strict";
const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  vial: "m8 3 8 0 M9 3v4L5.6 16a3.5 3.5 0 0 0 3.3 5h6.2a3.5 3.5 0 0 0 3.3-5L15 7V3 M8 13h8",
  box: "m3 7 9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 4l9 5",
  trail: "M5 6h13m-4-4 4 4-4 4 M19 18H6m4-4-4 4 4 4",
  pulse: "M2 12h5l3-8 4 16 3-8h5",
  shield: "m12 2 8 4v6c0 5-5 9-8 10-3-1-8-5-8-10V6z M8.5 12l2.5 2.5 4.5-5",
  team: "M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M16 4a4 4 0 0 1 0 7m2 4c2 0 3 2 3 4",
  db: "M20 5c0 2-3.6 3-8 3S4 7 4 5s3.6-3 8-3 8 1 8 3z M4 5v13c0 2 3.6 3.5 8 3.5s8-1.5 8-3.5V5 M4 12c0 2 4 3 8 3s8-1 8-3",
  search: "M15.5 15.5 21 21 M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  temp: "M9 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0z M12 9v8 M17.5 5h3m-3 4h2",
  storage: "M3 3h18v8H3z M3 13h18v8H3z M6 7h1m-1 10h1 M11 7h6m-6 10h6",
  arrow: "m9 5 7 7-7 7",
  close: "m6 6 12 12 M18 6 6 18",
  plus: "M12 5v14 M5 12h14",
  leaf: "M12 3v4m0 10v4M3 12h4m10 0h4 M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3",
  calendar: "M4 6h16v15H4z M8 3v6m8-6v6 M4 11h16",
  code: "m8 7-5 5 5 5 m8-10 5 5-5 5 M14 4l-4 16",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3",
  book: "M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15",
  download: "M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5",
  flask: "M8 3h8 M9 3v6l-6 10a1 1 0 0 0 1 2h16a1 1 0 0 0 1-2L15 9V3 M7 15h10",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2",
  bars: "M4 20h17 M7 16v-5m5 5V4m5 12V8",
  reset: "M4 10a8 8 0 1 1 0 5 M4 4v6h6",
  tag: "M3 3h8l10 10-8 8L3 11z M7 7h.01",
  pin: "M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0z M14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  arrowup: "M6 18 18 6 M6 6h12v12",
  list: "M8 6h13M8 12h13M8 18h13 M3 6h.1m-.1 6h.1m-.1 6h.1",
};
const icon = (k, n = 19) =>
  '<svg aria-hidden="true" width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const $ = (s) => document.querySelector(s);
const pages = {
  overview: ["Overview", "grid"],
  specimens: ["Specimen registry", "vial"],
  storage: ["Storage map", "box"],
  custody: ["Chain of custody", "trail"],
  telemetry: ["Thermal telemetry", "pulse"],
  consent: ["Consent view", "shield"],
  protocols: ["Clinical protocols", "book"],
  sql: ["SQL workbench", "code"],
};
const dq = (id) => "Dewar " + String(id).padStart(2, "0");
const nice = (v) =>
  v
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (c) => c.toUpperCase());
const fmtDate = (s, short = false) =>
  new Date(s.slice(0, 10) + "T12:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    ...(short ? {} : { year: "numeric" }),
  });
const badge = (s) =>
  '<span class="badge ' +
  esc(s.toLowerCase()) +
  '">' +
  esc(nice(s)) +
  "</span>";
const button = (label, doWhat, ico = "", cls = "btn") =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  doWhat +
  '">' +
  (ico ? icon(ico, 16) : "") +
  label +
  "</button>";
const sel = (id, label, opts) =>
  '<select id="' + id + '" aria-label="' + label + '">' + opts + "</select>";
const opt = (v, t, chosen = false) =>
  '<option value="' +
  esc(v) +
  '" ' +
  (chosen ? "selected" : "") +
  ">" +
  esc(t) +
  "</option>";
const opts = (obj, val) =>
  Object.entries(obj)
    .map(([v, t]) => opt(v, t, v === val))
    .join("");
const sectionHead = (name, sub, action = "") =>
  '<div class="panel-head"><div><h2>' +
  name +
  "</h2><p>" +
  sub +
  "</p></div>" +
  action +
  "</div>";
const table = (heads, rows, msg = "No matching records.") =>
  '<div class="table-scroll"><table><thead><tr>' +
  heads.map((h) => "<th>" + h + "</th>").join("") +
  "</tr></thead><tbody>" +
  (rows.length
    ? rows.join("")
    : '<tr><td colspan="' +
      heads.length +
      '" class="empty">' +
      msg +
      "</td></tr>") +
  "</tbody></table></div>";
const row = (cols) =>
  "<tr>" + cols.map((c) => "<td>" + c + "</td>").join("") + "</tr>";
const repo = "https://github.com/FaizuddinSafa-24/CryoMatrix-RDBMS-Project";
let data,
  page = "overview",
  filterText = "",
  filterType = "",
  filterStatus = "",
  chartDewar = 4,
  chartDay = "",
  storageDewar = 1,
  toastTimer;
let pending = false;
const specimen = (id) => byId(data.specimens, "specimen_id", id);
const dewar = (id) => byId(data.dewars, "dewar_id", id);
const loc = (id) => byId(data.slots, "slot_id", id);
const researcher = (id) => byId(data.researchers, "researcher_id", id);
const protocol = (id) => byId(data.protocols, "protocol_id", id);
const vialLink = (v) =>
  '<button class="vial-link" data-vial="' +
  v.specimen_id +
  '">' +
  esc(v.vial_barcode) +
  "</button>";
function toast(msg) {
  $("#toast").textContent = msg;
  $("#toast").classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("on"), 4400);
}
function navLinks(keys) {
  return keys
    .map(
      (k) =>
        '<a href="#' +
        k +
        '" ' +
        (k === page ? 'class="active" aria-current="page"' : "") +
        ">" +
        icon(pages[k][1]) +
        pages[k][0] +
        "</a>",
    )
    .join("");
}
function shell() {
  $("#sidebar").innerHTML =
    '<a class="brand" href="#overview"><img src="' +
    (window.CRYO_CONFIG?.assets || "assets/") +
    'mark.svg"  alt=""><div><strong>Cryo<span>Matrix</span></strong><small>Biobank workspace</small></div></a><nav aria-label="Workspace"><div class="group-label">WORKSPACE</div>' +
    navLinks([
      "overview",
      "specimens",
      "storage",
      "custody",
      "telemetry",
      "consent",
      "protocols",
    ]) +
    '<div class="group-label">DEVELOPER</div>' +
    navLinks(["sql"]) +
    '</nav><div class="rail-foot">' +
    icon("db", 18) +
    "<div><b>" +
    (LIVE ? "MySQL workspace" : "Local demo") +
    "</b><small>" +
    (LIVE
      ? window.CRYO_CONFIG?.engineLabel || "XAMPP connection"
      : "Saved in this browser") +
    "</small></div></div>";
  $("#topbar").innerHTML =
    '<div class="crumb">' +
    button("", "menu", "menu", "iconbtn menu-toggle") +
    "<span>Workspace</span>" +
    icon("arrow", 13) +
    "<b>" +
    pages[page][0] +
    '</b></div><div class="top-tools">' +
    button("Find a vial <kbd>/</kbd>", "search", "search", "searchbtn") +
    '<span class="divider"></span><span class="team-mini"><span class="avatar">T2</span><b>Team 02</b></span></div>';
  $(".menu-toggle").setAttribute("aria-label", "Open navigation");
}
const pageIntro = (title, sub, action = "") =>
  '<div class="page-intro"><div><h1>' +
  title +
  "</h1><p>" +
  sub +
  "</p></div>" +
  action +
  "</div>";
function overview() {
  const held = data.specimens.filter((v) => v.slot_id).length,
    quarantine = data.specimens.filter(
      (v) => v.quality_status === "QUARANTINED",
    ).length;
  const metrics = [
    [
      "vial",
      "Total specimens",
      data.specimens.length,
      "3 specimen types",
      "specimens",
    ],
    [
      "storage",
      "Storage occupancy",
      Math.round((100 * held) / data.slots.length) + "<small>%</small>",
      held + " of " + data.slots.length + " slots occupied",
      "storage",
    ],
    [
      "temp",
      "Monitored dewars",
      data.dewars.length,
      new Set(data.dewars.map((r) => r.lab_zone)).size + " laboratory zones",
      "telemetry",
    ],
    [
      "shield",
      "Quarantined vials",
      quarantine,
      "Flagged for quality review",
      "specimens",
    ],
  ];
  return (
    '<section class="hero"><div class="hero-content"><div class="eyebrow"><i></i> BIOBANK OPERATIONS</div><h1>Repository overview</h1><p>Genomic specimens, cryogenic storage, and cold-chain telemetry.</p><a href="#specimens" class="btn primary">' +
    icon("vial", 16) +
    'Browse specimens</a></div><div class="hero-art"><div class="orbit"></div><img src="' +
    (window.CRYO_CONFIG?.assets || "assets/") +
    'dewar.webp"  alt="Cryogenic storage dewar and a rack of capped specimen vials"></div></section><div class="metrics">' +
    metrics
      .map(
        ([i, t, n, s, k], j) =>
          '<a href="#' +
          k +
          '" ' +
          (j === 3 ? 'data-quality="QUARANTINED"' : "") +
          ' class="metric tint' +
          j +
          '"><div><span class="metric-icon">' +
          icon(i, 19) +
          "</span><span>" +
          t +
          "</span></div><b>" +
          n +
          "</b><small>" +
          s +
          "</small></a>",
      )
      .join("") +
    '</div><div class="dashboard-grid"><section class="panel" id="chart">' +
    chart() +
    '</section><section class="panel capacity">' +
    sectionHead(
      "Storage capacity",
      "Occupied slots by dewar",
      '<a class="text-link" href="#storage">View map</a>',
    ) +
    capacity() +
    '</section></div><section class="panel">' +
    sectionHead(
      "Recent custody activity",
      "Latest entries in the specimen ledger",
      '<a class="text-link" href="#custody">View ledger</a>',
    ) +
    custodyTable(data.custody, 5) +
    "</section>" +
    (!LIVE
      ? '<div class="reset-bar">Restore the original operational demo records.' +
        button("Reset demo", "reset", "reset") +
        "</div>"
      : "")
  );
}
function capacity() {
  return (
    '<div class="capacity-list">' +
    data.dewars
      .map((dw) => {
        const used = byDewar(data.specimens, dw.dewar_id).length,
          all = byDewar(data.slots, dw.dewar_id).length;
        return (
          '<button data-storage="' +
          dw.dewar_id +
          '"><div><b>' +
          dq(dw.dewar_id) +
          "</b><small>" +
          esc(dw.lab_zone) +
          "</small><span>" +
          used +
          " / " +
          all +
          '</span></div><div class="track"><i style="width:' +
          (100 * used) / all +
          '%"></i></div></button>'
        );
      })
      .join("") +
    "</div>"
  );
}
function chart() {
  const dw = dewar(chartDewar) || data.dewars[0],
    readings = byDewar(data.temperatures, dw.dewar_id);
  const dates = [...new Set(readings.map((r) => r.recorded_at.slice(0, 10)))]
    .sort()
    .reverse();
  if (!dates.includes(chartDay)) chartDay = dates[0] || "";
  const day = readings
    .filter((r) => r.recorded_at.startsWith(chartDay))
    .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
  const select = sel(
    "chart-dewar",
    "Chart dewar",
    data.dewars
      .map((d) => opt(d.dewar_id, dq(d.dewar_id), dw.dewar_id === d.dewar_id))
      .join(""),
  );
  if (!day.length)
    return sectionHead(
      "Thermal telemetry",
      "No readings recorded for this dewar.",
      select,
    );
  const low =
      Math.floor(
        Math.min(dw.min_safe_temp_c, ...day.map((r) => r.recorded_temp_c)) / 10,
      ) * 10,
    high =
      Math.ceil(
        Math.max(dw.max_safe_temp_c + 5, ...day.map((r) => r.recorded_temp_c)) /
          10,
      ) * 10;
  const x = (r) =>
    47 +
    ((Number(r.recorded_at.slice(11, 13)) +
      Number(r.recorded_at.slice(14, 16)) / 60 +
      Number(r.recorded_at.slice(17, 19)) / 3600) /
      24) *
      524;
  const y = (v) => 14 + ((high - v) / (high - low)) * 130;
  const points = day.map((r) => x(r) + "," + y(r.recorded_temp_c)).join(" ");
  const lines = Array.from({ length: 4 }, (_, i) => {
    const val = high - ((high - low) * i) / 3;
    return (
      '<text x="36" y="' +
      (y(val) + 4) +
      '" text-anchor="end">' +
      Math.round(val) +
      '</text><line class="gridline" x1="47" x2="572" y1="' +
      y(val) +
      '" y2="' +
      y(val) +
      '"/>'
    );
  }).join("");
  const dots = day
    .map(
      (r) =>
        '<circle cx="' +
        x(r) +
        '" cy="' +
        y(r.recorded_temp_c) +
        '" r="' +
        (isOutside(r, dw) ? 4.5 : 3.2) +
        '" fill="' +
        (isOutside(r, dw) ? "#ce7d45" : "#188e90") +
        '" stroke="white" stroke-width="1.5"><title>' +
        r.recorded_at.slice(11, 16) +
        " · " +
        r.recorded_temp_c +
        " °C</title></circle>",
    )
    .join("");
  return (
    sectionHead(
      "Thermal telemetry",
      "Dewar temperature over time (°C)",
      select,
    ) +
    '<div class="chart-legend"><span><i></i>Temperature</span><span><i></i>Upper limit</span></div><svg class="plot" viewBox="0 0 590 174" role="img" aria-label="Temperature readings for ' +
    dq(dw.dewar_id) +
    " on " +
    chartDay +
    '"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#5acac1" stop-opacity=".42"/><stop offset="1" stop-color="#5acac1" stop-opacity=".06"/></linearGradient></defs>' +
    lines +
    '<line x1="47" x2="572" y1="' +
    y(dw.max_safe_temp_c) +
    '" y2="' +
    y(dw.max_safe_temp_c) +
    '" stroke="#c28b65" stroke-dasharray="5 4"/><polygon points="' +
    x(day[0]) +
    ",144 " +
    points +
    " " +
    x(day.at(-1)) +
    ',144" fill="url(#area)"/><polyline points="' +
    points +
    '" fill="none" stroke="#188e90" stroke-width="2.8" stroke-linejoin="round"/>' +
    dots +
    [0, 6, 12, 18, 24]
      .map(
        (n, i) =>
          '<text x="' +
          (47 + 131 * i) +
          '" y="165" text-anchor="middle">' +
          String(n).padStart(2, "0") +
          ":00</text>",
      )
      .join("") +
    '</svg><div class="chart-bottom">' +
    icon("calendar", 14) +
    sel(
      "chart-day",
      "Reading date",
      dates.map((d) => opt(d, fmtDate(d), d === chartDay)).join(""),
    ) +
    "<span>" +
    day.length +
    " readings</span></div>"
  );
}
function custodyTable(events, limit = Infinity) {
  const sorted = events
    .slice()
    .sort(
      (a, b) =>
        b.logged_at.localeCompare(a.logged_at) || b.custody_id - a.custody_id,
    )
    .slice(0, limit);
  return table(
    ["Vial barcode", "Action", "Researcher", "Protocol", "Recorded"],
    sorted.map((c) =>
      row([
        vialLink(specimen(c.specimen_id)),
        badge(names[c.action_type]),
        esc(researcher(c.researcher_id).full_name),
        '<span class="mono">' +
          esc(protocol(c.protocol_id).protocol_code) +
          "</span>",
        fmtDate(c.logged_at) +
          " <small>" +
          esc(c.logged_at.slice(11, 16)) +
          "</small>",
      ]),
    ),
  );
}
function toolsBar(controls) {
  return (
    '<div class="filters"><label class="filter-search">' +
    icon("search", 16) +
    '<input id="filter-q" type="search" aria-label="Search records" placeholder="Search by vial barcode…" value="' +
    esc(filterText) +
    '"></label>' +
    controls +
    "</div>"
  );
}
function filtered() {
  const q = filterText.toLowerCase().trim();
  return data.specimens.filter(
    (v) =>
      v.vial_barcode.toLowerCase().includes(q) &&
      (!filterType || v.specimen_type === filterType) &&
      (!filterStatus || v.quality_status === filterStatus),
  );
}
function registry() {
  const controls =
    sel(
      "type-filter",
      "Specimen type",
      opt("", "All types") + opts(types, filterType),
    ) +
    sel(
      "status-filter",
      "Quality status",
      opt("", "All statuses") +
        ["VIABLE", "QUARANTINED", "COMPROMISED", "DISCARDED"]
          .map((s) => opt(s, nice(s), s === filterStatus))
          .join(""),
    );
  return (
    pageIntro(
      "Specimen registry",
      "Search vials, inspect subtype details, and record a custody action.",
      button("Register vial", "register", "plus", "btn primary"),
    ) +
    '<section class="panel">' +
    toolsBar(controls) +
    '<div id="results">' +
    registryRows() +
    "</div></section>"
  );
}
function registryRows() {
  const list = filtered();
  return (
    table(
      [
        "Vial barcode",
        "Specimen type",
        "Storage coordinate",
        "Freeze-thaws",
        "Quality",
      ],
      list.map((v) =>
        row([
          vialLink(v),
          types[v.specimen_type],
          v.slot_id
            ? '<span class="mono">' + esc(slotLabel(loc(v.slot_id))) + "</span>"
            : v.quality_status === "DISCARDED"
              ? "—"
              : "Checked out",
          v.freeze_thaw_count,
          badge(v.quality_status),
        ]),
      ),
    ) +
    '<div class="count-foot">' +
    list.length +
    " of " +
    data.specimens.length +
    " specimens</div>"
  );
}
function storage() {
  const dw = dewar(storageDewar) || data.dewars[0],
    slots = byDewar(data.slots, dw.dewar_id),
    groups = Map.groupBy
      ? Map.groupBy(slots, (s) => s.rack_code + " / " + s.cryobox_code)
      : slots.reduce((m, s) => {
          const k = s.rack_code + " / " + s.cryobox_code;
          m.set(k, [...(m.get(k) || []), s]);
          return m;
        }, new Map());
  return (
    pageIntro(
      "Storage map",
      "Follow a vial from laboratory zone to dewar, rack, cryobox, and slot.",
    ) +
    '<div class="dewar-tabs">' +
    data.dewars
      .map(
        (d) =>
          '<button data-storage="' +
          d.dewar_id +
          '" class="' +
          (d === dw ? "sel" : "") +
          '">' +
          icon("storage") +
          "<span><b>" +
          dq(d.dewar_id) +
          "</b><small>" +
          esc(d.lab_zone) +
          "</small></span></button>",
      )
      .join("") +
    '</div><section class="panel">' +
    sectionHead(
      dq(dw.dewar_id) + " slot map",
      esc(dw.lab_zone) + " · " + slots.length + " mapped slots",
      '<span class="badge granted">' +
        byDewar(freeSlots(data), dw.dewar_id).length +
        " available</span>",
    ) +
    [...groups.entries()]
      .map(
        ([g, ss]) =>
          '<div class="rack"><h3>' +
          icon("box", 16) +
          'Rack / cryobox <span class="mono">' +
          esc(g) +
          '</span></h3><div class="slot-grid">' +
          ss
            .map((s) => {
              const v = data.specimens.find((v) => v.slot_id === s.slot_id);
              return v
                ? '<button class="slot used" data-vial="' +
                    v.specimen_id +
                    '"><b>' +
                    esc(s.slot_code) +
                    "</b><span>" +
                    esc(v.vial_barcode) +
                    "</span></button>"
                : '<div class="slot"><b>' +
                    esc(s.slot_code) +
                    "</b><span>Available</span></div>";
            })
            .join("") +
          "</div></div>",
      )
      .join("") +
    "</section>"
  );
}
function consentRows() {
  const list = data.specimens.filter(
    (v) =>
      v.vial_barcode.toLowerCase().includes(filterText.trim().toLowerCase()) &&
      (!filterStatus || v.donor_consent_status === filterStatus),
  );
  return (
    table(
      ["Vial barcode", "Type", "Birth year", "Biological sex", "Consent"],
      list.map((v) =>
        row([
          vialLink(v),
          types[v.specimen_type],
          v.donor_birth_year,
          nice(v.donor_biological_sex),
          badge(v.donor_consent_status),
        ]),
      ),
    ) +
    '<div class="count-foot">' +
    list.length +
    " de-identified specimen records</div>"
  );
}
function consent() {
  return (
    pageIntro(
      "Consent view",
      "Review de-identified demographics and donor consent by vial barcode.",
    ) +
    '<section class="panel">' +
    toolsBar(
      sel(
        "status-filter",
        "Consent status",
        opt("", "All consent statuses") +
          ["GRANTED", "WITHDRAWN", "PENDING"]
            .map((s) => opt(s, nice(s), s === filterStatus))
            .join(""),
      ),
    ) +
    '<div id="results">' +
    consentRows() +
    "</div></section>"
  );
}
function ledgerRows() {
  return custodyTable(
    data.custody.filter(
      (c) =>
        specimen(c.specimen_id)
          .vial_barcode.toLowerCase()
          .includes(filterText.trim().toLowerCase()) &&
        (!filterStatus || c.action_type === filterStatus),
    ),
  );
}
function ledger() {
  return (
    pageIntro(
      "Chain of custody",
      "Trace each recorded movement to its researcher, protocol, and vial.",
      button("Record action", "choose-vial", "plus", "btn primary"),
    ) +
    '<section class="panel">' +
    toolsBar(
      sel(
        "status-filter",
        "Action type",
        opt("", "All actions") + opts(names, filterStatus),
      ),
    ) +
    '<div id="results">' +
    ledgerRows() +
    "</div></section>"
  );
}
function telemetry() {
  const ds = byDewar(data.temperatures, chartDewar)
    .slice()
    .sort(
      (a, b) =>
        b.recorded_at.localeCompare(a.recorded_at) ||
        b.temp_log_id - a.temp_log_id,
    );
  return (
    pageIntro(
      "Thermal telemetry",
      "Review recorded temperatures and flag affected inventory when a dewar exceeds its limits.",
      button("Record reading", "temperature", "plus", "btn primary"),
    ) +
    '<section class="panel full-chart" id="chart">' +
    chart() +
    '</section><section class="panel">' +
    sectionHead(
      "Reading history",
      dq(chartDewar) +
        " · accepted range " +
        dewar(chartDewar).min_safe_temp_c +
        " to " +
        dewar(chartDewar).max_safe_temp_c +
        " °C",
    ) +
    table(
      ["Recorded", "Dewar", "Temperature", "Assessment"],
      ds.map((r) =>
        row([
          fmtDate(r.recorded_at) + " · " + r.recorded_at.slice(11, 16),
          dq(r.dewar_id),
          Number(r.recorded_temp_c).toFixed(2) + " °C",
          badge(isOutside(r, dewar(r.dewar_id)) ? "EXCURSION" : "IN RANGE"),
        ]),
      ),
    ) +
    "</section>"
  );
}
function protocolsPage() {
  return (
    pageIntro(
      "Clinical protocols",
      "Create, edit, and delete the protocols that authorise custody actions.",
      button("New protocol", "protocol-new", "plus", "btn primary"),
    ) +
    '<section class="panel">' +
    sectionHead(
      "CLINICAL_PROTOCOL",
      data.protocols.length +
        " protocols · only approved protocols can be used for custody actions",
    ) +
    table(
      ["ID", "Protocol code", "Approval status", "Custody records", "Actions"],
      data.protocols.map((p) => {
        const uses = protocolUses(data, p.protocol_id);
        return row([
          p.protocol_id,
          '<span class="mono">' + esc(p.protocol_code) + "</span>",
          badge(p.approval_status),
          uses,
          '<div class="row-actions"><button type="button" class="btn" data-protocol-edit="' +
            p.protocol_id +
            '">Edit</button><button type="button" class="btn danger" data-protocol-delete="' +
            p.protocol_id +
            '" ' +
            (uses
              ? 'disabled title="Referenced by custody records; change its status instead"'
              : "") +
            ">Delete</button></div>",
        ]);
      }),
    ) +
    "</section>"
  );
}
function protocolForm(id) {
  const p = id && protocol(id);
  modal(
    p ? "Edit protocol" : "New protocol",
    p
      ? "Update the code or approval status of protocol #" + p.protocol_id + "."
      : "Add a protocol to CLINICAL_PROTOCOL.",
    form(
      hidden("op", p ? "protocol_update" : "protocol_create") +
        (p ? hidden("protocol_id", p.protocol_id) : "") +
        field(
          "Protocol code",
          input(
            "protocol_code",
            'maxlength="30" placeholder="IRB-2026-XXX-000" value="' +
              esc(p ? p.protocol_code : "") +
              '"',
          ),
        ) +
        field(
          "Approval status",
          selectField(
            "approval_status",
            opts(approvals, p ? p.approval_status : "UNDER_REVIEW"),
          ),
        ),
      p ? "Save changes" : "Create protocol",
    ),
  );
}
function protocolDelete(id) {
  const p = protocol(id);
  modal(
    "Delete " + p.protocol_code + "?",
    "This permanently removes the protocol from the database.",
    form(
      hidden("op", "protocol_delete") +
        hidden("protocol_id", p.protocol_id) +
        '<div class="notice">Protocols referenced by custody records cannot be deleted; the database keeps the audit trail intact.</div>',
      "Delete protocol",
    ),
  );
  $("#action-form [type=submit]").classList.add("danger", "solid");
}
const screens = {
  overview,
  specimens: registry,
  storage,
  custody: ledger,
  telemetry,
  consent,
  protocols: protocolsPage,
  sql: sqlLab.html,
};
function render() {
  shell();
  $("#main").innerHTML = screens[page]();
  if (page === "sql") sqlLab.mount();
  document.title = pages[page][0] + " · CryoMatrix";
}
function route() {
  const next = location.hash === "#team" ? "sql" : location.hash.slice(1);
  page = Object.hasOwn(pages, next) ? next : "overview";
  filterText = "";
  filterType = "";
  filterStatus = page === "specimens" ? qualityJump : "";
  qualityJump = "";
  document.body.classList.remove("nav-open");
  if ($("#dialog").open) $("#dialog").close();
  render();
  window.scrollTo(0, 0);
}
let qualityJump = "";
function modal(title, sub, body) {
  const dialog = $("#dialog");
  dialog.innerHTML =
    '<div class="modal-head"><div><h2 id="dialog-title">' +
    esc(title) +
    "</h2><p>" +
    esc(sub) +
    '</p></div><button class="iconbtn" aria-label="Close dialog" data-act="close">' +
    icon("close") +
    "</button></div>" +
    body;
  if (!dialog.open) dialog.showModal();
  else dialog.scrollTop = 0;
}
const detail = (label, value) =>
  "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>";
function showVial(id) {
  const v = specimen(id),
    events = data.custody
      .filter((c) => c.specimen_id === v.specimen_id)
      .sort(
        (a, b) =>
          b.logged_at.localeCompare(a.logged_at) || b.custody_id - a.custody_id,
      );
  const subtype =
    v.specimen_type === "GENOMIC_DNA"
      ? ["Concentration", v.concentration_ng_ul + " ng/µL"]
      : v.specimen_type === "CRYO_PLASMA"
        ? ["Anticoagulant", v.anticoagulant_type]
        : ["Passage number", v.passage_number];
  modal(
    v.vial_barcode,
    types[v.specimen_type],
    '<div class="modal-body"><dl class="details">' +
      [
        detail("Quality", badge(v.quality_status)),
        detail("Consent", badge(v.donor_consent_status)),
        detail(
          "Storage",
          v.slot_id
            ? esc(slotLabel(loc(v.slot_id)))
            : v.quality_status === "DISCARDED"
              ? "Discarded"
              : "Checked out",
        ),
        detail("Freeze-thaw cycles", v.freeze_thaw_count),
        detail("Expiration", fmtDate(v.expiration_date)),
        detail(subtype[0], esc(subtype[1])),
      ].join("") +
      "</dl>" +
      (actions(v).length
        ? '<button class="btn primary" data-custody="' +
          v.specimen_id +
          '">' +
          icon("trail", 16) +
          "Record custody action</button>"
        : "") +
      '<h3 class="history-heading">Custody history</h3><ol class="history">' +
      events
        .map(
          (c) =>
            "<li><div>" +
            badge(names[c.action_type]) +
            "<time>" +
            fmtDate(c.logged_at) +
            " · " +
            esc(c.logged_at.slice(11, 16)) +
            "</time></div><b>" +
            esc(researcher(c.researcher_id).full_name) +
            "</b><small>" +
            esc(protocol(c.protocol_id).protocol_code) +
            " · " +
            esc(slotLabel(loc(c.slot_id))) +
            "</small></li>",
        )
        .join("") +
      "</ol></div>",
  );
}
function searchVials(mode = "search") {
  modal(
    mode === "search" ? "Find a vial" : "Select a vial",
    mode === "search"
      ? "Search the repository by barcode or specimen type."
      : "Choose a vial to record a check-out, transfer, or return.",
    '<div class="modal-body"><label class="filter-search">' +
      icon("search", 16) +
      '<input autofocus id="quick-q" placeholder="Enter a barcode or type" aria-label="Find vial"></label><div id="quick-results" data-mode="' +
      mode +
      '"></div></div>',
  );
  quickList("");
  $("#quick-q").focus();
}
function quickList(q) {
  const target = $("#quick-results"),
    choose = target.dataset.mode !== "search";
  const matches = data.specimens.filter(
    (v) =>
      (!choose || actions(v).length) &&
      (v.vial_barcode + " " + types[v.specimen_type])
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  target.innerHTML =
    matches
      .map(
        (v) =>
          "<button data-" +
          (choose ? "custody" : "vial") +
          '="' +
          v.specimen_id +
          '"><b class="mono">' +
          esc(v.vial_barcode) +
          "</b><small>" +
          esc(types[v.specimen_type]) +
          "</small>" +
          icon("arrow", 14) +
          "</button>",
      )
      .join("") || '<p class="empty">No vials match this search.</p>';
}
const input = (name, attrs = "") =>
  '<input name="' + name + '" required ' + attrs + ">";
const field = (label, html) =>
  '<label class="field"><span>' + label + "</span>" + html + "</label>";
const selectField = (name, entries, attrs = "") =>
  '<select required name="' + name + '" ' + attrs + ">" + entries + "</select>";
const hidden = (name, val) =>
  '<input type="hidden" name="' + name + '" value="' + esc(val) + '">';
const availableOpts = () =>
  freeSlots(data)
    .map((s) => opt(s.slot_id, slotLabel(s)))
    .join("");
function authFields() {
  const people = LIVE
    ? data.researchers.filter((r) => r.researcher_id === data.actor)
    : data.researchers;
  return (
    field(
      LIVE ? "Authenticated researcher" : "Acting researcher (demo)",
      selectField(
        "researcher_id",
        people
          .map(
            (r) =>
              '<option value="' +
              r.researcher_id +
              '" ' +
              (r.clearance_status !== "CLEARED" ? "disabled" : "") +
              ">" +
              esc(r.full_name) +
              " · " +
              nice(r.clearance_status) +
              "</option>",
          )
          .join(""),
        LIVE ? "disabled" : "",
      ),
    ) +
    field(
      "Clinical protocol",
      selectField(
        "protocol_id",
        data.protocols
          .map(
            (p) =>
              '<option value="' +
              p.protocol_id +
              '" ' +
              (p.approval_status !== "APPROVED" ? "disabled" : "") +
              ">" +
              esc(p.protocol_code) +
              " · " +
              nice(p.approval_status) +
              "</option>",
          )
          .join(""),
      ),
    )
  );
}
function form(body, label) {
  return (
    '<form id="action-form" class="modal-body"><div class="form-fields">' +
    body +
    '</div><p class="form-error" role="alert"></p><div class="form-actions">' +
    button("Cancel", "close") +
    '<button class="btn primary" type="submit">' +
    label +
    "</button></div></form>"
  );
}
function custodyForm(id) {
  const v = specimen(id),
    choices = actions(v);
  if (!choices.length) return showVial(id);
  modal(
    "Record custody action",
    v.vial_barcode +
      " · " +
      (v.slot_id ? slotLabel(loc(v.slot_id)) : "Checked out"),
    form(
      hidden("op", "custody") +
        hidden("specimen_id", id) +
        hidden("source", v.slot_id || 0) +
        field(
          "Action",
          selectField("action", choices.map((s) => opt(s, names[s])).join("")),
        ) +
        '<div id="destination"></div>' +
        authFields(),
      "Save custody event",
    ),
  );
  updateDestination();
}
function updateDestination() {
  const value = $("[name=action]").value;
  $("#destination").innerHTML =
    value === "RETRIEVE"
      ? '<div class="notice">Check-out frees the current slot and adds one freeze-thaw cycle.</div>'
      : value === "DISPOSE"
        ? '<div class="notice">Disposal marks the vial DISCARDED and frees its slot. This cannot be undone; the vial stays in the custody history.</div>'
        : field("Available destination", selectField("slot_id", availableOpts()));
}
function subtypeField() {
  const type = $("[name=type]").value;
  $("#subtype").innerHTML =
    type === "GENOMIC_DNA"
      ? field(
          "Concentration (ng/µL)",
          input(
            "subtype",
            'type="number" min="0.01" max="999999.99" step=".01"',
          ),
        )
      : type === "CRYO_PLASMA"
        ? field(
            "Anticoagulant",
            selectField(
              "subtype",
              ["EDTA", "HEPARIN", "CITRATE", "ACD"]
                .map((t) => opt(t, t))
                .join(""),
            ),
          )
        : field(
            "Passage number",
            input("subtype", 'type="number" min="1" max="200" step="1"'),
          );
}
function register() {
  const refs = data.specimens
    .map(
      (v) =>
        '<option value="' +
        v.specimen_id +
        '" ' +
        (v.donor_consent_status !== "GRANTED" ? "disabled" : "") +
        ">" +
        esc(v.vial_barcode) +
        " · " +
        nice(v.donor_consent_status) +
        "</option>",
    )
    .join("");
  modal(
    "Register a vial",
    "Use an existing vial to identify the same consenting donor.",
    form(
      hidden("op", "register") +
        field(
          "New vial barcode",
          input("barcode", 'maxlength="30" placeholder="VB-DNA-0009"'),
        ) +
        field("Donor reference vial", selectField("reference", refs)) +
        field("Specimen type", selectField("type", opts(types))) +
        '<div id="subtype"></div>' +
        field("Expiration date", input("expiration", 'type="date"')) +
        field("Storage slot", selectField("slot_id", availableOpts())) +
        authFields(),
      "Register and deposit",
    ),
  );
  subtypeField();
}
function temperatureForm() {
  modal(
    "Record temperature",
    "Save a reading to the selected dewar’s thermal ledger.",
    form(
      hidden("op", "temperature") +
        field(
          "Dewar",
          selectField(
            "dewar_id",
            data.dewars
              .map((d) =>
                opt(
                  d.dewar_id,
                  dq(d.dewar_id) + " · " + d.lab_zone,
                  d.dewar_id === chartDewar,
                ),
              )
              .join(""),
          ),
        ) +
        field(
          "Temperature (°C)",
          input(
            "temperature",
            'type="number" step="0.01" min="-273.15" max="9999.99" placeholder="−190.00"',
          ),
        ) +
        '<div class="notice" id="reading-note"></div>',
      "Record reading",
    ),
  );
  updateReading();
}
function updateReading() {
  const d = dewar(Number($("[name=dewar_id]").value));
  $("#reading-note").textContent =
    "Accepted range: " +
    d.min_safe_temp_c +
    " to " +
    d.max_safe_temp_c +
    " °C. An out-of-range reading quarantines all viable vials currently stored here.";
}
function updateRows() {
  const fn = {
    specimens: registryRows,
    custody: ledgerRows,
    consent: consentRows,
  }[page];
  if (fn) $("#results").innerHTML = fn();
}
document.addEventListener("click", (e) => {
  const item = e.target.closest("button,a,[data-quality]");
  if (!item) {
    if (e.target === $("#scrim")) document.body.classList.remove("nav-open");
    return;
  }
  if (item.classList.contains("skip")) {
    e.preventDefault();
    $("#main").focus();
    return;
  }
  if (item.closest("nav")) document.body.classList.remove("nav-open");
  if (item.dataset.quality) qualityJump = item.dataset.quality;
  if (item.dataset.vial) return showVial(Number(item.dataset.vial));
  if (item.dataset.custody) return custodyForm(Number(item.dataset.custody));
  if (item.dataset.protocolEdit)
    return protocolForm(Number(item.dataset.protocolEdit));
  if (item.dataset.protocolDelete)
    return protocolDelete(Number(item.dataset.protocolDelete));
  if (item.dataset.storage) {
    storageDewar = Number(item.dataset.storage);
    if (page === "storage") render();
    else location.hash = "storage";
    return;
  }
  const a = item.dataset.act;
  if (a === "menu") document.body.classList.toggle("nav-open");
  if (a === "close") $("#dialog").close();
  if (a === "search" || a === "choose-vial") searchVials(a);
  if (a === "register") register();
  if (a === "temperature") temperatureForm();
  if (a === "protocol-new") protocolForm();
  if (a === "reset")
    modal(
      "Reset demo workspace?",
      "This removes your demo actions and restores the team’s original SQL sample.",
      '<div class="modal-body form-actions">' +
        button("Cancel", "close") +
        button("Reset demo", "confirm-reset", "reset", "btn primary") +
        "</div>",
    );
  if (a === "confirm-reset" && !LIVE) {
    localStorage.removeItem(DEMO_KEY);
    data = readDemo();
    $("#dialog").close();
    render();
    toast("Demo sample restored.");
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "filter-q") {
    filterText = e.target.value;
    updateRows();
  }
  if (e.target.id === "quick-q") quickList(e.target.value);
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "type-filter") {
    filterType = t.value;
    updateRows();
  }
  if (t.id === "status-filter") {
    filterStatus = t.value;
    updateRows();
  }
  if (t.id === "chart-day") {
    chartDay = t.value;
    $("#chart").innerHTML = chart();
  }
  if (t.id === "chart-dewar") {
    chartDewar = Number(t.value);
    chartDay = "";
    render();
  }
  if (t.name === "action") updateDestination();
  if (t.name === "type") subtypeField();
  if (t.name === "dewar_id") updateReading();
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "action-form") return;
  e.preventDefault();
  if (pending) return;
  const f = e.target,
    p = Object.fromEntries(new FormData(f));
  pending = true;
  f.querySelector("[type=submit]").disabled = true;
  try {
    const res = await saveChange(p);
    data = res.state;
    if (p.op === "temperature") {
      chartDewar = Number(p.dewar_id);
      chartDay = "";
    }
    $("#dialog").close();
    render();
    toast(res.message);
  } catch (error) {
    f.querySelector(".form-error").textContent = error.message;
  } finally {
    pending = false;
    f.querySelector("[type=submit]").disabled = false;
  }
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !$("#dialog").open &&
    !e.ctrlKey &&
    !e.metaKey &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)
  ) {
    e.preventDefault();
    searchVials();
  }
  if (e.key === "Escape") document.body.classList.remove("nav-open");
});
window.addEventListener("hashchange", () => {
  if (data) route();
});
window.addEventListener("storage", (e) => {
  if (!LIVE && e.key === DEMO_KEY) {
    data = readDemo();
    render();
  }
});
(async () => {
  try {
    data = LIVE ? (await api()).state : readDemo();
    route();
  } catch (error) {
    shell();
    $("#main").innerHTML =
      '<section class="panel error-panel"><h1>Workspace unavailable</h1><p>' +
      esc(error.message) +
      '</p><button class="btn" onclick="location.reload()">Try again</button></section>';
  }
})();
