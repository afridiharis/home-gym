/* ============================================================
   FUEL (UI) — the supplement rows on Today, the refuel card after a
   workout, and the Fuel sheet (how to take each one, times, tubs).
   Logic lives in src/fuel.js.
   ============================================================ */

const takenAt = (k) => { const ts = fuelTimes(k); return ts.length ? new Date(ts[ts.length - 1]).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : ""; };
const trainedToday = () => sessionsOn(todayKey()).some((l) => l.type === "strength" || l.type === "quick");

function fuelSub(k) {
  const it = FUEL[k], n = fuelTaken(k), streak = fuelStreak(k);
  if (k === "creatine") {
    const full = streak >= FUEL_SATURATE_DAYS ? "muscles topped up" : `full in about ${Math.ceil((FUEL_SATURATE_DAYS - streak) / 7)} wk`;
    return n ? `Taken ${takenAt(k)} · day ${streak} · ${full}` : `With lunch · ${streak ? `day ${streak + 1} today` : "every day, rest days too"}`;
  }
  if (k === "whey") {
    if (n) return `${n} today · ${n * it.protein} g protein`;
    if (trainedToday()) return `Now's the time · ${it.protein} g protein`;
    return S.profile.trainDays.includes(new Date().getDay()) ? `2 scoops after your workout · ${it.protein} g protein` : "Rest day: only if food leaves you short";
  }
  if (k === "casein") return n ? `Taken ${takenAt(k)}` : `2 scoops at ${fmtHm(S.fuel.nightTime)}, before bed · slow protein`;
  if (k === "d3") return n ? `Taken ${takenAt(k)}` : d3Season() ? `1 tablet ${it.when}` : "Optional now: the NHS advises it October to March";
  return "";
}
function fuelRow(k) {
  const it = FUEL[k], n = fuelTaken(k), done = n > 0;
  const undo = `<button class="btn-icon sm" data-a="fuel-undo" data-v="${k}" aria-label="Undo ${it.name}">${I("undo", "sm")}</button>`;
  const take = (label) => `<button class="btn btn-tinted btn-sm" data-tone="brand" data-a="fuel-take" data-v="${k}" aria-label="${label === "+1" ? `Log another ${it.name.toLowerCase()}` : `Took my ${it.name.toLowerCase()}`}">${label}</button>`;
  const btn = !done ? take("Took it") : n < it.max && k === "whey" ? `${undo}${take("+1")}` : undo;
  return `<div class="list-row fuel-row" ${it.attr}><span class="tile ${done ? "done" : ""}">${I(done ? "check" : it.icon)}</span>
    <div class="col grow"><span class="t-strong">${it.name}${k === "creatine" ? ` · ${it.dose}` : ""}</span><span class="t-small">${fuelSub(k)}</span></div>${btn}</div>`;
}
function lowStock() {
  return fuelItems().map((k) => ({ k, t: tubInfo(k) })).filter((x) => x.t.low).map(({ k, t }) => notice("warn", "alert",
    `<b>${FUEL[k].name}: about ${plural(t.left, FUEL[k].unit === "tablet" ? "tablet" : "serving")} left</b>, so it runs out around ${fmtDate(t.runsOut)}.
     <a href="${FUEL[k].url}" target="_blank" rel="noopener">Reorder</a>${k === "creatine" ? " (the 1 kg tub lasts 200 days)" : ""}, then tap New tub in Fuel.`)).join("");
}

/* Today: one row per supplement, in the order you take them */
function fuelSection() {
  if (!S.profile || !S.fuel.on) return "";
  const ks = fuelItems();
  if (!ks.length) return "";
  const intro = S.fuel.seen ? "" : `<section class="card" data-tone="brand"><div class="stack">
    <div class="row">${I("shaker")}<h2 class="t-head">Your Applied order is in FORGE</h2></div>
    <p class="t-body">Creatine with lunch, whey after training, casein before bed. Tick each one off here; the reminders stop once you do.</p>
    <div class="grid-2"><button class="btn btn-tinted" data-tone="brand" data-a="fuel-intro">See the plan</button><button class="btn btn-secondary" data-a="fuel-seen">Got it</button></div>
  </div></section>`;
  const prot = proteinFromFuel();
  return `<div class="row between" style="margin:8px 2px -4px"><h2 class="section-title" style="margin:0">Fuel</h2>
      <button class="btn btn-text btn-sm" data-a="sheet" data-v="fuel">How to take it ${I("chev-right", "sm")}</button></div>
    ${intro}
    <div class="list">${ks.map(fuelRow).join("")}</div>
    ${prot ? `<p class="t-cap" style="padding:0 4px">Shakes so far: ${prot} g protein. Aim for 150–170 g today, mostly from food.</p>` : ""}
    ${lowStock()}`;
}

/* After a workout: the shake, with today's creatine in it if it's still to take */
function refuelCard() {
  if (!S.fuel.on || !fuelOn("whey")) return "";
  const it = FUEL.whey, n = fuelTaken("whey");
  const plusC = fuelDue("creatine") && !fuelTaken("creatine");
  if (n) return `<div class="card" data-st="push"><div class="row"><span class="tile done">${I("check")}</span><div class="col grow">
    <span class="t-strong">Shake logged</span><span class="t-small">${n * it.protein} g protein from shakes today${fuelTaken("creatine") ? " · creatine done" : ""}</span></div></div></div>`;
  return `<div class="card" data-st="push"><div class="stack">
    <div class="row"><span class="tile">${I("shaker")}</span><div class="col grow"><span class="t-strong">Refuel</span>
      <span class="t-small">2 scoops of whey in 300 ml cold milk or water: ${it.protein} g protein from the powder.${plusC ? " Stir in your 5 g creatine too." : ""}</span></div></div>
    ${plusC ? `<div class="grid-2"><button class="btn btn-tinted" data-tone="brand" data-a="fuel-shake" data-v="both">Shake + creatine</button>
      <button class="btn btn-secondary" data-a="fuel-shake" data-v="whey">Just the shake</button></div>`
      : `<button class="btn btn-tinted block" data-tone="brand" data-a="fuel-shake" data-v="whey">${I("check")}Had my shake</button>`}
    <p class="t-cap">${lateForShake() ? `Late session? You can skip this and let your ${fmtHm(S.fuel.nightTime)} casein cover it.` : "No rush: any time in the next couple of hours is fine."}</p>
  </div></div>`;
}

const toggle = (id, on, label) => `<label class="toggle"><input type="checkbox" id="${id}" ${on ? "checked" : ""} aria-label="${label}"><span class="tr"></span><span class="th"></span></label>`;
function fuelSettingsSummary() {
  if (!S.fuel.on) return "Off · turn it on to track creatine, whey and casein";
  const ks = fuelItems();
  return ks.length ? ks.map((k) => FUEL[k].name.replace(" shake", "")).join(", ") + " · how and when" : "Nothing ticked yet";
}

Object.assign(SHEETS, {
  fuel() {
    const F = S.fuel, p = S.profile;
    const day = (fuelOn("creatine") || fuelOn("d3")) ? `<div class="list-row" data-st="bar"><span class="tile">${I("scoop")}</span>
        <div class="col grow"><span class="t-strong">${[fuelOn("creatine") && "Creatine 5 g", fuelOn("d3") && "vitamin D"].filter(Boolean).join(" + ")}</span>
        <span class="t-small">With lunch, every day, rest days too</span></div>
        <input type="time" class="rem-time" id="fuel-day-time" value="${F.dayTime}" aria-label="Creatine time"></div>` : "";
    const shake = fuelOn("whey") ? `<div class="list-row" data-st="push"><span class="tile">${I("shaker")}</span>
        <div class="col grow"><span class="t-strong">Whey shake after training</span>
        <span class="t-small">Training days, within a couple of hours of your ${fmtHm(p.time)} session. Rest days only if you're short of protein.</span></div></div>` : "";
    const night = fuelOn("casein") ? `<div class="list-row" data-st="dips"><span class="tile">${I("pm")}</span>
        <div class="col grow"><span class="t-strong">Casein before bed</span><span class="t-small">About 30 min before you sleep</span></div>
        <input type="time" class="rem-time" id="fuel-night-time" value="${F.nightTime}" min="${FUEL_NIGHT_MIN}" aria-label="Casein time"></div>` : "";
    const details = FUEL_ORDER.filter(fuelOn).map((k) => {
      const it = FUEL[k], t = tubInfo(k);
      return `<details class="card fuel-card" data-k="${k}" ${it.attr}><summary class="row"><span class="tile">${I(it.icon)}</span>
          <span class="col grow"><span class="t-strong">${it.name}</span><span class="t-small">${it.serving} ${it.when}</span></span>${I("chev-down", "chev")}</summary>
        <div class="stack" style="margin-top:12px">${ul(it.how)}
          <div class="row between" style="gap:10px"><span class="t-small"><b>${it.tubLabel}:</b> about ${t.left} of ${t.total} ${it.unit === "tablet" ? "tablets" : "servings"} left${t.runsOut ? `, until around ${fmtDate(t.runsOut)}` : ""}</span>
            <button class="btn btn-secondary btn-sm" data-a="fuel-tub" data-v="${k}">New tub</button></div>
          <span class="t-cap">${esc(it.product)}</span></div></details>`;
    }).join("");
    const icsAny = fuelOn("creatine") || fuelOn("d3") || fuelOn("casein");
    const remind = alertsAvailable()
      ? `<div class="list-row" data-tone="brand"><span class="tile">${I("bell")}</span><div class="col grow"><span class="t-strong">Reminders</span>
          <span class="t-small">${S.reminders.on ? "At these times, plus a shake nudge after training. Each stops once ticked." : "Turn on alerts first, then these come with them."}</span></div>
          ${S.reminders.on ? toggle("fuel-remind", F.remind, "Supplement reminders") : `<button class="btn btn-tinted btn-sm" data-tone="brand" data-a="sheet" data-v="reminders">Alerts</button>`}</div>`
      : !icsAny ? "" : `<button class="list-row" data-a="ics-fuel" data-tone="brand"><span class="tile">${I("calendar")}</span><div class="col grow"><span class="t-strong">Add to Calendar</span>
          <span class="t-small">Daily alerts at these times, for 4 months</span></div>${I("chev-right", "chev")}</button>`;
    const items = FUEL_ORDER.map((k) => `<div class="list-row" ${FUEL[k].attr}><span class="tile">${I(FUEL[k].icon)}</span><div class="col grow"><span class="t-strong">${FUEL[k].name}</span>
        <span class="t-small">${k === "d3" ? "Turn on if you bought the Healthspan D3" : FUEL[k].tubLabel}</span></div>${toggle("fuel-item-" + k, F.items[k], FUEL[k].name)}</div>`).join("");
    return `${sheetTop("Fuel", "How to take what you bought")}
      ${F.on ? `<h3 class="t-head">Your day</h3>
      <div class="list">${day}${shake}${night}${remind}</div>
      <h3 class="t-head">How to take each one</h3>
      <div class="stack">${details}</div>
      ${notice("brand", "info", "<b>Food still does the work.</b> About 3,200 kcal and 150–170 g protein a day is what builds size; the shakes just make the protein easy.")}
      ${notice("st:push", "shaker", "<b>The steel shaker:</b> 750 ml, cold drinks only, and dishwasher safe. Rinse it straight after each shake: milk left inside goes sour within hours.")}` : ""}
      <h3 class="t-head">What you take</h3>
      <div class="list">
        <div class="list-row"><span class="tile">${I("today")}</span><div class="col grow"><span class="t-strong">Show Fuel on Today</span><span class="t-small">The tick list and tub countdowns</span></div>${toggle("fuel-on", F.on, "Show Fuel on Today")}</div>
        ${F.on ? items : ""}
      </div>
      <p class="t-cap">Based on ${FUEL_SOURCES} Not medical advice: check with your GP if you take medication or have kidney problems.</p>
      <button class="btn btn-primary block" data-a="sheet-close">Done</button>`;
  },
});

const FUEL_ACTIONS = {
  "fuel-take": (el) => {
    const k = el.dataset.v;
    if (!fuelTake(k)) return;
    render();
    const n = fuelTaken(k);
    showToast(k === "creatine" ? `Creatine in · day ${fuelStreak(k)}` : k === "whey" ? `Shake logged · ${n * FUEL.whey.protein} g protein today` : `${FUEL[k].name} ticked off`);
  },
  "fuel-undo": (el) => { fuelUndo(el.dataset.v); render(); showToast("Undone"); },
  "fuel-shake": (el) => {
    fuelTake("whey");
    if (el.dataset.v === "both") fuelTake("creatine");
    renderDone();
  },
  "fuel-intro": () => { S.fuel.seen = true; save(); render(); openSheet("fuel"); },
  "fuel-seen": () => { S.fuel.seen = true; save(); render(); },
  "fuel-tub": (el) => {
    const k = el.dataset.v;
    const it = FUEL[k];
    askConfirm({ title: k === "d3" ? "Started a new pack?" : `Opened a new ${it.tubLabel}?`, body: `The countdown starts again from ${Math.floor(it.tub / it.per)} ${it.unit === "tablet" ? "tablets" : "servings"}.`, yes: "New tub",
      onYes: () => { newTub(k); render(); openSheet("fuel"); showToast("Countdown reset"); } });
  },
  "ics-fuel": async () => {
    const r = await deliverFile("forge-fuel.ics", buildFuelICS(), "text/calendar;charset=utf-8", "Supplement calendar");
    if (r === "downloaded") showToast("Downloaded — open the file, then Add All");
    else if (r === "shared") showToast("Open it in Calendar → Add All");
  },
};
/* inputs in the Fuel sheet: times save as they change (no re-render, so the time wheel stays open) */
function fuelInput(e) {
  const id = e.target.id, v = e.target.value;
  if (!/^\d{2}:\d{2}$/.test(v)) return;
  if (id === "fuel-day-time") { S.fuel.dayTime = v; delete reminderDay().at.fuelDay; save(); }
  else if (id === "fuel-night-time") {
    if (v < FUEL_NIGHT_MIN) { showToast("Pick an evening time, before midnight"); return; }
    S.fuel.nightTime = v; delete reminderDay().at.fuelNight; save();
  } else return;
  if (!UI.session && !UI.done) render(); // Today shows the new time (the sheet itself is left alone)
}
/* rebuild the Fuel sheet in place: same scroll, same open cards, no slide-up */
function rerenderFuelSheet() {
  const sh = document.querySelector(".sheet"), top = sh?.scrollTop || 0;
  const open = [...document.querySelectorAll(".fuel-card[open]")].map((d) => d.dataset.k);
  rerenderSheet();
  const n = document.querySelector(".sheet");
  if (!n) return;
  n.classList.add("still"); n.parentElement?.classList.add("still");
  document.querySelectorAll(".fuel-card").forEach((d) => { if (open.includes(d.dataset.k)) d.open = true; });
  n.scrollTop = top;
}
function fuelChange(e) {
  const id = e.target.id;
  if (id === "fuel-on") S.fuel.on = e.target.checked;
  else if (id === "fuel-remind") S.fuel.remind = e.target.checked;
  else if (id.startsWith("fuel-item-") && FUEL[id.slice(10)]) S.fuel.items[id.slice(10)] = e.target.checked;
  else return false;
  save();
  if (UI.sheet === "fuel") rerenderFuelSheet(); else rerenderSheet();
  if (!UI.session) render();
  return true;
}
