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
    ${prot ? `<p class="t-cap" style="padding:0 4px">Shakes so far: ${prot} g protein. Aim for ${proteinText()} today, mostly from food.</p>` : ""}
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
        <div class="stack" style="margin-top:12px">${ul(it.how.map((h) => h.replace("{protein}", proteinText())))}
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
      ${notice("brand", "info", fuelFoodNote())}
      <button class="btn btn-text btn-sm" data-a="sheet" data-v="abs">Your ${dietPhase() === "bulk" ? "bulk" : "cut"} targets and weight trend ${I("chev-right", "sm")}</button>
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
  "set-diet": (el) => {
    if (dietPhase() === el.dataset.v) return;
    S.settings.diet = el.dataset.v === "cut" ? "cut" : "bulk"; save();
    rerenderFuelSheet(); if (!UI.session) render();
    showToast(dietPhase() === "bulk" ? "Bulking: targets updated" : "Cutting: targets updated");
  },
  "weight-log": (el) => { UI.weightBack = el.dataset.v || null; openSheet("weight"); },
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

/* ---------- The abs maths: bulk now, cut later ---------- */
function trendRow(kg) {
  const tr = weightTrend(), v = trendVerdict(tr, kg);
  if (!tr || !v) return `<div class="list-row" data-tone="brand"><span class="tile">${I("progress")}</span><div class="col grow"><span class="t-strong">Your trend</span>
      <span class="t-small">Weigh in most mornings. After ${DIET_TREND_MIN} weigh-ins across ${DIET_TREND_SPAN} days, FORGE shows your weekly trend here and whether to eat more or less.</span></div>
      <button class="btn btn-tinted btn-sm" data-tone="brand" data-a="weight-log" data-v="abs">Log</button></div>`;
  return `<div class="list-row" data-tone="${v.tone}"><span class="tile">${I("progress")}</span><div class="col grow"><span class="t-strong">Your trend: ${fmtKg(tr.perWeek)} kg a week</span>
      <span class="t-small">${v.say}</span></div>
      <button class="btn btn-tinted btn-sm" data-tone="brand" data-a="weight-log" data-v="abs">Log</button></div>`;
}
function absSheet() {
  const kg = latestKg(), ph = dietPhase(), bulk = ph === "bulk", d = DIET[ph], t = dietTargets(kg);
  const protein = t ? `${t.protein[0]}–${t.protein[1]}` : `${d.protein[0]}–${d.protein[1]}`;
  const rate = t ? `${bulk ? "+" : "−"}${t.rate[0].toFixed(1)}–${t.rate[1].toFixed(1)}` : `${d.rate[0]}–${d.rate[1]}`;
  const seg = `<div class="seg" role="group" aria-label="Diet phase">${[["bulk", "Bulking"], ["cut", "Cutting"]].map(([k, l]) =>
    `<button data-a="set-diet" data-v="${k}" class="${ph === k ? "on" : ""}" aria-pressed="${ph === k}">${l}</button>`).join("")}</div>`;
  const plan = bulk ? [
    "Start at about 3,200 kcal a day. For your size that may be only just above maintenance, so the trend above decides, not the number.",
    "Aim for the lower half of the range: slower gains are mostly muscle, faster ones mostly fat.",
    "Weigh most mornings, after the toilet and before food. One day means little; the trend is what counts.",
    "Every week or two, measure your waist at the belly button, first thing. If it grows about 1 cm or more for each kg you gain, eat a little less.",
    "Spread the protein over 3–5 meals of 30–45 g. Your whey and casein cover two of them.",
    "Pull-ups and dips may drop about a rep over a few months as you gain: you're lifting more of you. That's expected, not a sign to eat more.",
    "Bulk for months, not weeks. Switch to Cutting above when your waist is about 4–5 cm bigger than when you started, or you can't see any outline of your abs; at the latest when your waist nears half your height (about 92 cm at 185 cm).",
  ] : [
    `Eat about ${d.deficit} kcal a day under maintenance. Coming off the bulk, that's 600–900 kcal less than you were eating; the trend then steers it.`,
    "Lose at the slower end as you get leaner: faster costs muscle and strength.",
    "Weigh most mornings and judge by the trend, not one day.",
    "Keep the protein high and the training hard. That's what tells your body to keep the muscle you built.",
    "A week at maintenance every 6–8 weeks makes a long cut easier on hunger. It's optional.",
    "If pull-up numbers drop two weeks running, eat a bit more.",
  ];
  return `${sheetTop("The abs maths", bulk ? "Bulking: build them now, show them later" : "Cutting: time to show them")}
    ${seg}
    <p class="t-body">${bulk
      ? "Abs are a muscle like any other: hard sets and enough food make them thicker, and thicker abs show sooner later. While you bulk they sit under a little extra fat. A cut then strips it: most men see a clear six-pack at about 10–12% body fat."
      : "The muscle is built; the cut strips the fat over it. Most men see a clear six-pack at about 10–12% body fat, and every bit of core work you did on the bulk shows now."}</p>
    <div class="grid-2"><div class="stat"><span class="t-num">${protein}</span><span class="t-cap">${t ? "g" : "g per kg"} protein a day</span></div>
      <div class="stat"><span class="t-num">${rate}</span><span class="t-cap">${t ? "kg" : "% bodyweight"} ${bulk ? "gained" : "lost"} a week</span></div></div>
    <div class="list">${trendRow(kg)}</div>
    <h3 class="t-head">${bulk ? "How to run the bulk" : "How to run the cut"}</h3>
    ${ul(plan)}
    <h3 class="t-head">Why no crunches</h3>
    ${notice("st:floor", "spine", "Crunches and sit-ups bend your spine under load, which your L5 disc doesn't like. FORGE trains your abs by resisting movement instead: dead bugs, planks, side planks, anti-rotation presses and carries, then knee raises and hollow holds. They work the same muscles, and that strength carries into your pull-ups and dips.")}
    <p class="t-cap">Based on ${DIET_SOURCES} Not medical advice.</p>`;
}
function absRowSub() { return dietPhase() === "bulk" ? "Bulk targets, your weight trend, and why no crunches" : "Cut targets, your weight trend, and why no crunches"; }
/* Progress → Bodyweight & abs */
function dietCardLines(kg) {
  const ph = dietPhase(), t = dietTargets(kg), tr = weightTrend(), v = trendVerdict(tr, kg);
  const target = t ? `Protein ${t.protein[0]}–${t.protein[1]} g a day · ${ph === "bulk" ? "gain" : "lose"} ${t.rate[0].toFixed(1)}–${t.rate[1].toFixed(1)} kg a week`
    : `Log it to get your protein and ${ph === "bulk" ? "bulk" : "cut"} targets`;
  const trend = tr && v ? `Trend ${fmtKg(tr.perWeek)} kg a week · ${({ on: "on plan", slow: "slower than planned", fast: "faster than planned", wrong: v.ph === "bulk" ? "not gaining yet" : "not losing yet" })[v.state]}` : "";
  const note = ph === "bulk" ? "Bulking: building muscle, abs included, so a cut later shows them. Core work, no crunches." :
    `Cutting: about ${DIET.cut.deficit} kcal a day under maintenance shows the abs you built. Core work, no crunches.`;
  return { target, trend, tone: v?.tone, note };
}
function fuelFoodNote() {
  const p = proteinText();
  return dietPhase() === "bulk"
    ? `<b>Food still does the work.</b> About 3,200 kcal and ${p} protein a day is what builds size; the shakes just make the protein easy.`
    : `<b>Food still does the work.</b> On a cut, ${p} protein a day keeps the muscle; the shakes make that easy on fewer calories.`;
}
