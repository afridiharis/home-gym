/* ============================================================
   FORGE — Fuel: the supplement plan
   Creatine every day, whey after training, casein before bed, vitamin D in winter.
   A daily tick list, tub countdowns and reminders that stop once ticked.
   The amounts come from the Applied Nutrition labels; the timing advice from the
   research listed in FUEL_SOURCES (checked 19 Dec 2026).
   ============================================================ */

const FUEL = {
  creatine: { name: "Creatine", icon: "scoop", attr: 'data-st="bar"', dose: "5 g", per: 5, unit: "g", protein: 0, tub: 250, tubLabel: "250 g tub",
    serving: "1 scoop (5 g)", when: "with lunch", product: "Applied Nutrition Creatine Monohydrate",
    url: "https://appliednutrition.uk/products/creatine-monohydrate", max: 1,
    how: [
      "<b>5 g every day</b>, rest days included. No loading phase needed.",
      "Timing barely matters. The same time each day is what makes it stick, and with a meal is easiest on the stomach.",
      "It never fully dissolves: stir it into 250 ml water or juice, or into your shake, and drink it straight away. Hot tea or coffee is fine too (not in the steel shaker).",
      "Missed a day? Just carry on. Don't double up, and there's no need to cycle off.",
      "The scale may go up a little in the first month (often around 0.5–1 kg). That's water inside the muscle, not fat.",
      "You won't feel it. It shows up as a rep or two more once the muscles are full, after about 3–4 weeks.",
      "Before a blood test, tell the doctor you take it. It raises creatinine, which can make a kidney test look worse than it is, without harming healthy kidneys. Stopping for a few days beforehand doesn't undo that.",
      "The hair-loss worry comes from one 2009 study that never measured hair. A 2025 trial found no effect on DHT or hair.",
    ] },
  whey: { name: "Whey shake", icon: "shaker", attr: 'data-st="push"', dose: "2 scoops", per: 33, unit: "g", protein: 24, kcal: 122, tub: 2000, tubLabel: "2 kg bag",
    serving: "2 scoops (33 g)", when: "after training", product: "Applied Nutrition Critical Whey, Vanilla Ice Cream",
    url: "https://appliednutrition.uk/products/critical-whey", max: 3,
    how: [
      "<b>One shake = 2 scoops (33 g)</b> in 250–300 ml cold milk or water: about 24 g protein. The scoops are small, so it's always two.",
      "Your day's total protein matters most ({protein}). Have it within a couple of hours of training; there's no 30-minute window.",
      "On rest days, have a shake only when food leaves you short. Two or three shakes a day is the most worth having.",
      "Shaken with 300 ml whole milk it's about 320 kcal and 34 g protein, handy on a bulk. With water it's about 120 kcal, better on a cut or when you're full.",
      "Lots of dairy can mean gas. Fewer shakes or lactose-free milk sorts it.",
    ] },
  casein: { name: "Casein", icon: "pm", attr: 'data-st="dips"', dose: "2 scoops", per: 30, unit: "g", protein: 24, kcal: 103, tub: 1800, tubLabel: "1.8 kg bag",
    serving: "2 scoops (30 g)", when: "before bed", product: "Applied Nutrition Micellar Casein, Chocolate Cream",
    url: "https://appliednutrition.uk/products/micellar-casein-protein", max: 2,
    how: [
      "<b>2 scoops (30 g) about 30 minutes before bed</b>, shaken with 300 ml milk: about 34 g protein.",
      "It digests slowly, so your muscles get protein through the night. The studies used 30–40 g protein before sleep, which the milk gets you to. With water it's 24 g, still fine if the day's total is met.",
      "It's thick. The label says up to 500 ml liquid, but 300 ml means less to drink before bed; less still makes a pudding.",
      "Forgot it at night? Have it in the day instead. It counts toward your protein like any other, and it won't make you fat: its calories just count toward the day's total.",
    ] },
  d3: { name: "Vitamin D3", icon: "pill", attr: 'data-tone="warn"', dose: "1 tablet", per: 1, unit: "tablet", protein: 0, tub: 120, tubLabel: "120 tablets",
    serving: "1 tablet (25 µg)", when: "with lunch", product: "Healthspan Elite Vitamin D3",
    url: "https://www.healthspan.co.uk/elite-vitamin-d3", max: 1,
    how: [
      "<b>1 tablet (10–25 µg)</b> with a meal that has some fat in it.",
      "NHS advice: every day from October to March, when UK sun is too weak, so FORGE only reminds you then. (The NHS says all year if you're rarely outdoors.)",
      "Never more than 100 µg a day, and don't add other vitamin D products.",
      "Check with a pharmacist if you take regular medicine, for example digoxin, water tablets, steroids or epilepsy medicine.",
    ] },
};
const FUEL_ORDER = ["d3", "creatine", "whey", "casein"]; // by time of day
const FUEL_SOURCES = "Kreider 2017 (ISSN creatine position stand), Hultman 1996 (no-load saturation), Antonio 2021 and 2025 (creatine myths, timing), Schoenfeld 2013 and Morton 2018 (protein timing and dose), Schoenfeld & Aragon 2018 (per-meal protein), Res 2012, Snijders 2015 and Joy 2018 (pre-sleep casein), NHS vitamin D guidance, Applied Nutrition labels.";
const FUEL_SATURATE_DAYS = 28; // 5 g a day fills the muscles in about 3–4 weeks (Hultman 1996)
const FUEL_SHAKE_DELAY_MIN = 15; // the post-workout shake nudge, after a session is logged
const FUEL_NIGHT_MIN = "17:00"; // casein is an evening thing; later than midnight isn't supported
const FUEL_PLAN_DAYS = 7; // a week ahead is plenty for daily supplements, and keeps the iPhone's 64-alert limit for training

function defaultFuel() { return {
  on: true, remind: true, seen: false,
  items: { creatine: true, whey: true, casein: true, d3: false },
  dayTime: "13:00", nightTime: "22:30",
  log: {},   // date -> { item: [timestamps] }
  tubs: {},  // item -> { since: date, skip: doses already taken that day from the old tub }
}; }
function sanitizeFuel(f) {
  const out = defaultFuel();
  if (!f || typeof f !== "object") return out;
  const isHm = (x) => typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
  out.on = f.on !== false; out.remind = f.remind !== false; out.seen = !!f.seen;
  for (const k of Object.keys(FUEL)) if (f.items && typeof f.items[k] === "boolean") out.items[k] = f.items[k];
  if (isHm(f.dayTime)) out.dayTime = f.dayTime;
  if (isHm(f.nightTime) && f.nightTime >= FUEL_NIGHT_MIN) out.nightTime = f.nightTime;
  const cutoff = dayShift(todayKey(), -400);
  if (f.log && typeof f.log === "object") {
    for (const [d, v] of Object.entries(f.log)) {
      if (!isDateKey(d) || d < cutoff || !v || typeof v !== "object") continue;
      const day = {};
      for (const k of Object.keys(FUEL)) {
        if (Array.isArray(v[k])) { const ts = v[k].filter((t) => typeof t === "number" && isFinite(t)).slice(0, FUEL[k].max); if (ts.length) day[k] = ts; }
      }
      if (Object.keys(day).length) out.log[d] = day;
    }
  }
  if (f.tubs && typeof f.tubs === "object") {
    for (const k of Object.keys(FUEL)) {
      const t = f.tubs[k];
      if (t && isDateKey(t.since)) out.tubs[k] = { since: t.since, skip: Math.round(numOr(t.skip, 0, 0, 10)) };
    }
  }
  return out;
}

/* ---------- today's ticks ---------- */
const fuelOn = (k) => !!(S.fuel.on && S.fuel.items[k]);
const fuelItems = () => FUEL_ORDER.filter(fuelOn);
const fuelTaken = (k, date = todayKey()) => (S.fuel.log[date]?.[k] || []).length;
const fuelTimes = (k, date = todayKey()) => S.fuel.log[date]?.[k] || [];
function fuelTake(k) {
  if (!FUEL[k]) return false;
  const t = todayKey();
  const day = S.fuel.log[t] || (S.fuel.log[t] = {});
  const list = day[k] || (day[k] = []);
  if (list.length >= FUEL[k].max) return false;
  list.push(Date.now());
  save();
  return true;
}
function fuelUndo(k) {
  const t = todayKey(), day = S.fuel.log[t];
  if (!day?.[k]?.length) return;
  day[k].pop();
  if (!day[k].length) delete day[k];
  if (!Object.keys(day).length) delete S.fuel.log[t];
  const tub = S.fuel.tubs[k];
  if (tub && tub.since === t) tub.skip = Math.min(tub.skip, fuelTaken(k)); // an undone dose from the old tub
  save();
}
// vitamin D is winter-only by NHS advice (October to March)
const d3Season = (date = new Date()) => [9, 10, 11, 0, 1, 2].includes(date.getMonth());
const fuelDue = (k, date = new Date()) => fuelOn(k) && (k !== "d3" || d3Season(date));
const proteinFromFuel = (date = todayKey()) => FUEL_ORDER.reduce((n, k) => n + fuelTaken(k, date) * FUEL[k].protein, 0);

/* consecutive days with a dose, ending today (or yesterday while today's is still to come) */
function fuelStreak(k) {
  let d = fuelTaken(k) ? todayKey() : dayShift(todayKey(), -1), n = 0;
  while (fuelTaken(k, d) && n < 1000) { n++; d = dayShift(d, -1); }
  return n;
}

/* ---------- tubs: what's left and when it runs out ---------- */
function tubInfo(k) {
  const it = FUEL[k];
  const tub = S.fuel.tubs[k] || (S.fuel.tubs[k] = { since: todayKey(), skip: 0 });
  let used = -tub.skip;
  for (const [d, v] of Object.entries(S.fuel.log)) if (d >= tub.since) used += (v[k] || []).length;
  used = Math.max(0, used);
  const total = Math.floor(it.tub / it.per);
  const left = Math.max(0, total - used);
  // daily use: the last two weeks' average once there is any, otherwise the plan (whey: one on each training day)
  let recent = 0, days = 0;
  for (let i = 1; i <= 14; i++) { const d = dayShift(todayKey(), -i); if (d < tub.since) break; days++; recent += fuelTaken(k, d); }
  const planned = k === "whey" ? (S.profile?.trainDays?.length || 4) / 7 : 1;
  const perDay = days >= 5 && recent ? recent / days : planned;
  const daysLeft = perDay ? Math.floor(left / perDay) : Infinity;
  return { total, used, left, daysLeft, runsOut: isFinite(daysLeft) ? dayShift(todayKey(), daysLeft) : null, low: daysLeft <= 7 };
}
function newTub(k) {
  S.fuel.tubs[k] = { since: todayKey(), skip: fuelTaken(k) }; // doses already taken today came out of the old tub
  save();
}

/* ---------- reminders (planned by notify.js alongside the workout ones) ----------
   Two daily slots plus a one-off after training. Each stops once everything in it is ticked. */
const FUEL_SLOTS = {
  fuelDay: { items: ["creatine", "d3"] },
  fuelNight: { items: ["casein"] },
  shake: { items: ["whey"] },
};
const slotDueItems = (slot, date) => FUEL_SLOTS[slot].items.filter((k) => fuelDue(k, date));
const slotDone = (slot, dateKey = todayKey()) => FUEL_SLOTS[slot].items.filter((k) => fuelDue(k, atOn(dateKey, "12:00"))).every((k) => fuelTaken(k, dateKey) > 0);
function fuelSlotCopy(slot, dateKey) {
  const ks = slotDueItems(slot, atOn(dateKey, "12:00"));
  if (slot === "fuelDay") {
    const both = ks.includes("creatine") && ks.includes("d3");
    return both ? ["Creatine + vitamin D", "1 scoop (5 g) creatine and one D3 tablet, with lunch. Every day, rest days too."]
      : ks.includes("creatine") ? ["Creatine time", "1 scoop (5 g) with lunch, in water, juice or a shake. Every day, rest days too."]
      : ["Vitamin D", "One tablet with lunch. The fat in the meal helps it absorb."];
  }
  if (slot === "fuelNight") return ["Casein before bed", "2 scoops in 300 ml milk: about 34 g of slow protein for the night. Rinse the shaker after."];
  const plusC = fuelDue("creatine") && !fuelTaken("creatine");
  return ["Shake time", `2 scoops of whey${plusC ? " + your 5 g creatine" : ""}: ${FUEL.whey.protein} g protein toward today's ${proteinText()}.`];
}
const fuelRemindOn = () => !!(S.fuel.on && S.fuel.remind);
const fuelSlotTime = (slot) => (slot === "fuelNight" ? S.fuel.nightTime : S.fuel.dayTime);
// the shake nudge: a little after today's last strength session, if no whey yet
function shakeTime(logs = sessionsOn(todayKey())) {
  const last = logs.filter((l) => l.type === "strength" || l.type === "quick").sort((a, b) => b.ts - a.ts)[0];
  return last ? new Date(last.ts + FUEL_SHAKE_DELAY_MIN * 60000) : null;
}

// within an hour of the casein slot, one protein shake is enough: skip the whey nudge
const lateForShake = (at = new Date()) => fuelDue("casein") && !fuelTaken("casein") && at.getTime() >= atOn(todayKey(), S.fuel.nightTime).getTime() - 60 * 60000;

/* called from planReminders for each planned day */
function planFuelDay(d, key, isToday, day, add) {
  if (!fuelRemindOn() || d >= FUEL_PLAN_DAYS) return;
  const date = atOn(key, "12:00");
  ["fuelDay", "fuelNight"].forEach((slot, i) => {
    if (!slotDueItems(slot, date).length) return;
    if (isToday && (day.off[slot] || slotDone(slot, key))) return;
    const [title, body] = fuelSlotCopy(slot, key);
    add(NOTIFY.ID.day + d * 100 + 60 + i, atOn(key, (isToday && day.at[slot]) || fuelSlotTime(slot)), slot, title, body, { date: key });
  });
}
function planFuelToday(today, day, logs, add) {
  if (!fuelRemindOn() || !fuelDue("whey") || fuelTaken("whey") || day.off.shake) return;
  const at = day.at.shake ? atOn(today, day.at.shake) : shakeTime(logs);
  if (!at) return;
  if (!day.at.shake && lateForShake(at)) return; // a late session: the bedtime casein covers it
  const [title, body] = fuelSlotCopy("shake", today);
  add(NOTIFY.ID.shake, at, "shake", title, body, { date: today });
}
/* rows for the Alerts sheet's "Today" list */
function fuelReminderRows(now, day, row) {
  if (!fuelRemindOn()) return;
  const today = todayKey();
  for (const slot of ["fuelDay", "fuelNight"]) {
    if (!slotDueItems(slot, now).length) continue;
    row(slot, day.at[slot] || fuelSlotTime(slot), fuelSlotCopy(slot, today)[0], slotDone(slot, today));
  }
  const at = shakeTime();
  if (fuelDue("whey") && (day.at.shake || (at && (!lateForShake(at) || fuelTaken("whey"))))) row("shake", day.at.shake || minToHm(at.getHours() * 60 + at.getMinutes()), "Shake", fuelTaken("whey") > 0);
}
/* the "Taken" button on a native notification: logged on the day the alert was for */
function fuelTakeSlot(slot, date) {
  const t = isDateKey(date) && date <= todayKey() ? date : todayKey(), noon = atOn(t, "12:00");
  const ks = FUEL_SLOTS[slot]?.items.filter((k) => fuelDue(k, noon) && !fuelTaken(k, t)) || [];
  ks.forEach((k) => { const day = S.fuel.log[t] || (S.fuel.log[t] = {}); (day[k] || (day[k] = [])).push(t === todayKey() ? Date.now() : noon.getTime() + 10 * 3600e3); });
  if (ks.length) save();
}
// nothing more to remind about today for this slot (ticked, or switched off for today)
const fuelSlotSettled = (slot) => !!reminderDay().off[slot] || (slot === "shake" ? fuelTaken("whey") > 0 : slotDone(slot));

/* ---------- calendar fallback (Safari, before FORGE is on the Home Screen) ---------- */
function buildFuelICS() {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "METHOD:PUBLISH", "PRODID:-//FORGE//Fuel//EN", "CALSCALE:GREGORIAN"];
  const start = (hm) => (atOn(todayKey(), hm) <= new Date() ? dayShift(todayKey(), 1) : todayKey());
  if (fuelOn("creatine")) {
    lines.push(...makeEvent({ title: "💊 FORGE — Creatine", desc: "1 scoop (5 g) with lunch, in water, juice or a shake. Every day, rest days too.",
      dateKey: start(S.fuel.dayTime), timeHHMM: S.fuel.dayTime, durMin: 5, rrule: "FREQ=DAILY;COUNT=120", alertMin: 0 }));
  }
  if (fuelOn("d3")) { // October to March only (NHS)
    const first = d3Season() ? start(S.fuel.dayTime) : `${new Date().getFullYear()}-10-01`;
    const [y] = first.split("-").map(Number), endYear = Number(first.slice(5, 7)) >= 10 ? y + 1 : y;
    lines.push(...makeEvent({ title: "☀️ FORGE — Vitamin D", desc: "One tablet with lunch. NHS advice: every day from October to March.",
      dateKey: first, timeHHMM: S.fuel.dayTime, durMin: 5, rrule: `FREQ=DAILY;UNTIL=${endYear}0331T235959`, alertMin: 0 }));
  }
  if (fuelOn("casein")) {
    const [title, desc] = fuelSlotCopy("fuelNight", todayKey());
    lines.push(...makeEvent({ title: `🌙 FORGE — ${title}`, desc, dateKey: start(S.fuel.nightTime), timeHHMM: S.fuel.nightTime, durMin: 5, rrule: "FREQ=DAILY;COUNT=120", alertMin: 0 }));
  }
  lines.push("END:VCALENDAR");
  return lines.map(icsFold).join("\r\n") + "\r\n";
}

/* ---------- diet phase: bulk (build the muscle, abs included) or cut (reveal it) ----------
   Rates are % of bodyweight a week (Iraki 2019; Helms 2014). Protein is g per kg bodyweight a day:
   on a bulk the gain levels off around 1.6 (Morton 2018), so 1.8–2.0 leaves a margin;
   a cut needs more to keep the muscle (Helms 2014: about 1.8–2.7). */
const DIET = {
  bulk: { protein: [1.8, 2.0], rate: [0.25, 0.5], step: "150–200" },
  cut: { protein: [2.0, 2.4], rate: [0.5, 1], deficit: "500–750", step: "150–200" },
};
const DIET_SOURCES = "Iraki 2019 and Helms 2023 (rate of gain, surplus size), Garthe 2013 (big surpluses add mostly fat), Morton 2018 (protein), Helms 2014 (cutting), Kreider 2017 and Hultman 1996 (creatine water), Dorado 2012 (ab muscle growth), NICE NG246 (waist under half your height). No study pins the body fat at which abs show; 10–12% is the coaches' figure.";
const DIET_TREND_DAYS = 21, DIET_TREND_MIN = 7, DIET_TREND_SPAN = 14;
function dietPhase() { return S.settings?.diet === "cut" ? "cut" : "bulk"; }
function latestKg() { return S.weights.length ? S.weights[S.weights.length - 1].kg : null; }
function dietTargets(kg = latestKg()) {
  const d = DIET[dietPhase()];
  if (!kg) return null;
  return { protein: d.protein.map((g) => Math.round(kg * g)), rate: d.rate.map((r) => kg * r / 100) };
}
/* the day's protein goal as text: from the latest weight, else the 84 kg figures */
function proteinText() {
  const t = dietTargets();
  return t ? `${t.protein[0]}–${t.protein[1]} g` : dietPhase() === "bulk" ? "150–170 g" : "170–200 g";
}
/* kg a week from a least-squares line through the last 3 weeks of weigh-ins
   (smooths out day-to-day water swings); null until there are enough of them */
function weightTrend(today = todayKey()) {
  const day = (k) => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const t0 = day(today);
  const pts = S.weights.map((w) => ({ x: day(w.date) - t0, y: w.kg })).filter((p) => p.x <= 0 && p.x > -DIET_TREND_DAYS);
  if (pts.length < DIET_TREND_MIN) return null;
  const span = pts[pts.length - 1].x - pts[0].x;
  if (span < DIET_TREND_SPAN) return null;
  const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length, my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  const sxx = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0), sxy = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0);
  return { perWeek: sxy / sxx * 7, n: pts.length, span };
}
/* creatine pulls water into the muscles while they fill (about 4 weeks at 5 g a day), so the
   weight trend runs high until its whole 3-week window is past that: returns the date it's clean */
function creatineFilling(today = todayKey()) {
  if (!S.fuel?.items?.creatine) return null;
  const first = Object.keys(S.fuel.log || {}).filter((k) => S.fuel.log[k]?.creatine?.length).sort()[0];
  if (!first) return null;
  const clean = dayShift(first, FUEL_SATURATE_DAYS + DIET_TREND_DAYS);
  return clean > today ? clean : null;
}
/* how the trend compares with the phase's target rate. Compared at the 0.1 kg the app shows,
   so a trend never looks inside the range while being called fast or slow */
function trendVerdict(tr = weightTrend(), kg = latestKg()) {
  const t = dietTargets(kg);
  if (!tr || !t) return null;
  const r1 = (x) => Math.round(x * 10) / 10;
  const ph = dietPhase(), bulk = ph === "bulk", lo = r1(t.rate[0]), hi = r1(t.rate[1]);
  const v = r1(bulk ? tr.perWeek : -tr.perWeek), mid = r1((t.rate[0] + t.rate[1]) / 2);
  const step = DIET[ph].step, hold = "Hold any change for two weeks before judging it.";
  const fill = bulk && creatineFilling(), water = fill ? ` Part of this is creatine water until about ${fmtDate(fill)}.` : "";
  if (v <= 0) return { tone: "warn", ph, state: "wrong", say: bulk
    ? `You're not gaining yet. If that holds for two more weeks, eat about 300 kcal more a day (a bigger step, since nothing is moving): make your whey shake with whole milk and add a small snack. Just switched to bulking? The trend covers the last 3 weeks, so it lags.`
    : `You're not losing yet. If that holds for two more weeks, eat about 300 kcal less a day. Just switched to cutting? The trend covers the last 3 weeks, so it lags.` };
  if (v < lo) return { tone: "warn", ph, state: "slow", say: bulk
    ? `Slower than the plan.${fill ? " Some of it is creatine water too, so the real gain is slower still." : ""} If it stays like this for two more weeks, eat about ${step} kcal more a day (make your whey shake with whole milk instead of water). ${hold}`
    : `Slower than the plan. If it stays like this for two more weeks, eat about ${step} kcal less a day. ${hold}` };
  if (v > hi) return { tone: "warn", ph, state: "fast", say: bulk
    ? fill ? `Faster than the plan, but it's early: creatine fills your muscles with water over the first 4 weeks, and the trend needs 3 more after that. Leave your food alone until ${fmtDate(fill)}, then judge it.`
      : `Faster than the plan, so more of it is fat. If it stays like this for two more weeks, eat about ${step} kcal less a day. ${hold}`
    : `Faster than the plan. The first couple of weeks of a cut drop water, so if it stays like this for two more weeks, eat about ${step} kcal more a day: faster costs muscle and strength. ${hold}` };
  if (bulk && v > mid) return { tone: "good", ph, state: "on", say: `On plan, at the faster end. That's fine; or trim about 100–150 kcal a day to stay in the lower half, where more of the gain is muscle.${water}` };
  return { tone: "good", ph, state: "on", say: `Right on plan. Keep eating the way you are.${water}` };
}
const fmtKg = (v) => { const r = Math.round(v * 10) / 10; return `${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r).toFixed(1)}`; };
