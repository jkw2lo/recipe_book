/** Activity tracking, quick filters, and the month / year in review.
 *  store, RECIPES and the app's functions are top-level bindings in a classic
 *  script: reach them with eval, not as properties of window. */
const { open, runner } = require("./helper");
const t = runner("activity");

const a = open();
const ev = src => a.w.eval(src);
const cards = () => a.$$(".card");
const titles = () => cards().map(c => c.querySelector("h3").textContent);
const cardFor = title => cards().find(c => c.querySelector("h3").textContent.includes(title));
const log = () => ev("store.log");
const key = (el, k) => el.dispatchEvent(new a.w.KeyboardEvent("keydown", { key: k, bubbles: true }));

/* ------------------------------------------------------------- tracking --- */
t.section("opening recipes is logged");
t.eq(log().length, 0, "a fresh book has no activity");
a.click(cardFor("Tonkatsu"));
t.eq(log().filter(x => x.e === "open").length, 1, "one open");
t.eq(log()[0].id + " via " + log()[0].via, "tonkatsu-justonecookbook via list", "which recipe, and how");
a.click(a.$("#back"));
a.click(cardFor("Tonkatsu"));
t.eq(log().filter(x => x.e === "open").length, 1, "reopening within 30 min is the same cook");
a.click(a.$("#back"));
a.click(cardFor("Karaage"));
t.eq(log().filter(x => x.e === "open").length, 2, "a different recipe counts");

t.section("features are logged, without double counting");
a.click(a.$("#plus"));
a.click(a.$("#plus"));
t.eq(log().filter(x => x.e === "use" && x.f === "scale").length, 1, "tapping + twice is one change of servings");
t.eq(ev('store.servings["karaage-justonecookbook"]') > ev('RECIPES.find(r => r.id === "karaage-justonecookbook").servings.base'),
     true, "and the servings still changed (saved even when the event is deduplicated)");
a.click(a.$("#d-steps .tbtn"));
t.eq(log().filter(x => x.e === "use" && x.f === "timer").length, 1, "starting a timer");
a.click(a.$('#mode [data-m="eff"]'));
t.eq(log().some(x => x.f === "view-eff" && x.id === "karaage-justonecookbook"), true, "switching to the efficient view, per recipe");
a.click(a.$("#back"));

t.section("searches are logged once settled, and misses are kept");
a.type(a.$("#q"), "miso soup");
ev("flushSearchLog()");                       // what the 1.5 s pause would do
const miss = log().filter(x => x.e === "search").pop();
t.eq(miss.q + " -> " + miss.n, "miso soup -> 0", "a search that found nothing");
ev("flushSearchLog()");
t.eq(log().filter(x => x.e === "search").length, 1, "the same search isn't logged twice in a row");
a.type(a.$("#q"), "gochugaru");
key(a.$("#q"), "Enter");
const viaSearch = log().filter(x => x.e === "open").pop();
t.eq(viaSearch.via + ": " + viaSearch.q, "search: gochugaru", "Enter opens the top result, logged as found by search");
t.eq(log().filter(x => x.e === "search").pop().q, "gochugaru", "and the search that found it is logged first");
a.click(a.$("#back"));
key(a.$("#q"), "Escape");
t.eq(a.$("#q").value, "", "Esc clears the search");

/* -------------------------------------------------------- quick filters --- */
t.section("quick filters");
const all = cards().length;
const pill = (k, v) => a.$(`.pill[data-qk="${k}"][data-qv="${v}"]`);
a.click(pill("cuisine", "Korean"));
const korean = ev('RECIPES.filter(r => r.cuisine === "Korean").length');
t.eq(cards().length, korean, "Korean only");
t.eq(pill("cuisine", "Korean").getAttribute("aria-pressed"), "true", "the pill shows it's on");
a.click(pill("cat", "drinks"));
t.eq(titles().join(), "Green Grape Cheong (포도청)", "Korean + Drinks combine: just the cheong");
a.click(pill("cuisine", "Japanese"));
t.eq(cards().length, 0, "Japanese + Drinks: nothing is both");
t.eq(a.$("#empty").textContent.includes("these filters"), true, "the empty state blames the filters");
a.click(a.$("#empty [data-qclear]"));
t.eq(cards().length, all, "and clears them in one click");
a.click(pill("cat", "drinks"));
t.eq(titles().some(x => x.includes("Thai Iced Tea")), true, "Drinks finds the Thai iced tea");
t.eq(pill("cuisine", "Japanese").disabled, true, "a cuisine with no drinks is greyed out, not hidden");
a.click(pill("cat", "drinks"));
t.eq(cards().length, all, "clicking an active pill turns it off");
t.eq(log().filter(x => x.e === "filter" && x.k === "cat").length, 2, "turning a filter on is logged (off isn't)");
a.click(pill("cat", "quick"));
t.eq(ev('lastResults.every(r => totalOf(r) <= 30)'), true, "30 min or less means start to finish");
a.click(pill("cat", "quick"));
a.type(a.$("#q"), "rice");
t.eq(pill("cuisine", "Korean").querySelector("small").textContent,
     String(ev('lastResults.filter(r => r.cuisine === "Korean").length')), "pill counts follow the search");
t.eq(pill("cat", "drinks").disabled, true, "and grey out what the search rules out");
a.type(a.$("#q"), "");

/* --------------------------------------------------------- tablet mode --- */
t.section("tablet mode");
const root = a.d.documentElement;
t.eq(root.classList.contains("tablet"), false, "off unless it's a tablet");
a.click(a.$("#tablet"));
t.eq(root.classList.contains("tablet") + " " + ev("store.tablet"), "true true", "the button turns it on, and it's remembered");
t.eq(a.$("#fbar b").textContent, all + " recipes", "the filter bar counts recipes");
a.click(pill("cuisine", "Korean"));
a.click(pill("cat", "drinks"));
t.eq(a.$("#fbar b").textContent, "1 recipe", "and follows the filters");
t.eq(a.$$("#fbar [data-qk]").map(b => b.textContent).join(), "Korean ✕,Drinks ✕", "naming the ones that are on");
a.click(a.$('#fbar [data-qk="cat"]'));
t.eq(cards().length, korean, "tapping one drops just that filter");
a.click(a.$("#fbar .up"));
t.eq(cards().length, korean, "the way back up to the filters changes nothing");
a.click(pill("cat", "drinks"));
a.click(a.$("#fbar [data-qclear]"));
t.eq(cards().length, all, "Clear all drops both");
a.click(a.$("#search-btn"));
t.eq(root.classList.contains("searching"), true, "the search button unfolds the field");
a.type(a.$("#q"), "gochugaru");
a.click(a.$("#search-btn"));
t.eq(a.$("#q").value + cards().length, all, "closing it drops the search, so nothing hidden narrows the list");
a.click(a.$("#tablet"));
t.eq(root.classList.contains("tablet") + " " + ev("store.tablet"), "false false", "and off again, also remembered");

// jsdom has no matchMedia and a 0x0 screen: stand in for a few devices.
const device = (touch, sw, sh) => {
  const b = open({ beforeParse(w) {
    w.matchMedia = q => ({ matches: q.includes("coarse") ? touch : Number(q.match(/min-width: (\d+)/)[1]) <= sw });
    Object.defineProperty(w, "screen", { value: { width: sw, height: sh } });
  } });
  const c = b.d.documentElement.classList;
  return { b, mode: c.contains("tablet") ? "tablet" : c.contains("split") ? "split" : "single" };
};
t.eq(device(true, 820, 1180).mode, "tablet", "an iPad starts in tablet mode");
t.eq(device(true, 1180, 820).mode, "tablet", "either way up");
t.eq(device(true, 390, 844).mode, "single", "a phone doesn't");
t.eq(device(true, 844, 390).mode, "single", "even sideways");
const desk = device(false, 1440, 900);
t.eq(desk.mode, "split", "nor does a desktop");

t.section("hiding the greeting");
t.eq(desk.b.$("#add-panel").parentNode.id, "byo", "the import steps live beside the greeting");
desk.b.click(desk.b.$("#hide-hello"));
t.eq(desk.b.d.documentElement.classList.contains("solo") + " " + desk.b.w.eval("store.hideHello"), "true true", "hidden, and remembered");
t.eq(desk.b.$("#add-panel").parentNode.id, "library", "the import steps move under the list, so they're still reachable");
desk.b.click(desk.b.$("#add-toggle"));
t.eq(desk.b.$("#add-panel").classList.contains("hidden"), false, "and Add a recipe opens them there");
desk.b.click(desk.b.$(".card"));
t.eq(desk.b.d.documentElement.classList.contains("solo"), false, "a recipe still opens beside the list");
desk.b.click(desk.b.$("#back"));
t.eq(desk.b.d.documentElement.classList.contains("solo"), true, "and closing it gives the list the window again");
desk.b.click(desk.b.$("#show-hello"));
t.eq(desk.b.d.documentElement.classList.contains("solo") + " " + desk.b.$("#add-panel").parentNode.id, "false byo", "the edge tab brings it all back");

/* -------------------------------------------------------------- review --- */
t.section("month / year in review");
// A known history: March 2025 and two days in 2026.
ev(`store.log = [
  { t: new Date(2025, 2, 3, 18).getTime(),  e: "open", id: "tonkatsu-justonecookbook", via: "list" },
  { t: new Date(2025, 2, 3, 18, 5).getTime(), e: "use", f: "timer", id: "tonkatsu-justonecookbook", mins: 15 },
  { t: new Date(2025, 2, 10, 8).getTime(), e: "open", id: "tonkatsu-justonecookbook", via: "search", q: "pork" },
  { t: new Date(2025, 2, 17, 19).getTime(), e: "open", id: "tonkatsu-justonecookbook", via: "list" },
  { t: new Date(2025, 2, 17, 20).getTime(), e: "open", id: "crepes-allrecipes", via: "idea" },
  { t: new Date(2025, 2, 18, 9).getTime(),  e: "search", q: "Miso soup", n: 0 },
  { t: new Date(2025, 2, 19, 9).getTime(),  e: "search", q: "miso soup", n: 0 },
  { t: new Date(2026, 0, 5, 12).getTime(),  e: "open", id: "crepes-allrecipes", via: "list" },
  { t: new Date(2026, 1, 9, 12).getTime(),  e: "open", id: "karaage-justonecookbook", via: "surprise" }
]; save();`);
const mar = ev("activitySummary('month', 2025, 2)");
t.eq(mar.opens, 4, "March 2025: opens");
t.eq(mar.recipes, 2, "different recipes");
t.eq(mar.days, 3, "days cooking (two opens on the 17th are one day)");
t.eq(mar.timers, 1, "timers");
t.eq(mar.top[0].join(" x"), "tonkatsu-justonecookbook x3", "most opened");
t.eq(mar.misses[0].join(" x"), "miso soup x2", "searches that found nothing, folded together");
t.eq(mar.firstTimers.length, 2, "both were opened for the first time that month");
t.eq(mar.prevOpens, null, "nothing before it, so nothing to compare with");
const y26 = ev("activitySummary('year', 2026)");
t.eq(y26.opens + " opens, " + y26.prevOpens + " the year before", "2 opens, 4 the year before", "2026 against 2025");
t.eq(y26.firstTimers.join(","), "karaage-justonecookbook", "crêpes aren't new in 2026; karaage is");
t.eq(ev("activitySummary('all').opens"), 6, "all time");
const series = ev("activitySeries('month', 2025, 2)");
t.eq(series.length + " days, peak " + Math.max(...series.map(b => b.n)), "31 days, peak 2", "per-day series for March");
t.eq(ev("activitySeries('year', 2025)").map(b => b.n).join(""), "004000000000", "per-month series for 2025");

t.section("the review page");
ev("openStats({ span: 'month', y: 2025, m: 2 })");
t.eq(a.$("#stats").classList.contains("hidden"), false, "opens");
t.eq(a.$("#st-label").textContent, "March 2025", "labelled with the period");
t.eq(a.$$(".kpi b").map(b => b.textContent).join(" "), "4 2 3 1", "headline numbers");
t.eq(a.$(".st-lead").textContent.includes("Tonkatsu (Pork Katsu) — 3 times"), true, "names the favourite");
t.eq(a.$$(".col").length, 31, "a column per day");
t.eq(a.$("#st-prev").disabled, true, "can't go back before the first event");
a.click(a.$("#st-next"));
t.eq(a.$("#st-label").textContent, "April 2025", "steps forward a month");
t.eq(a.$("#st-body .empty") !== null, true, "an empty month says so");
a.click(a.$('#st-span [data-span="year"]'));
t.eq(a.$("#st-label").textContent, "2025", "year view");
t.eq(a.$$(".col").length, 12, "a column per month");
a.click(a.$('#st-span [data-span="month"]'));
a.click(a.$("#st-prev"));
a.click(a.$('#st-body [data-open="tonkatsu-justonecookbook"]'));
t.eq(a.$("#d-title").textContent, "Tonkatsu (Pork Katsu)", "a recipe in the review opens it");
t.eq(log().filter(x => x.e === "open").pop().via, "stats", "logged as opened from the review");
t.eq(ev("activitySummary('all').features.some(([k]) => /this page/i.test(k))"), false,
     "visits to the review page aren't counted in it");

t.section("export, back up, clear");
const exp = ev("activityPayload()");
t.eq(exp.kind + " " + (exp.count === exp.events.length), "recipebook-activity true", "export is labelled and complete");
t.eq(exp.titles["tonkatsu-justonecookbook"], "Tonkatsu (Pork Katsu)", "with titles, so it reads on its own");
a.click(a.$("#backup-toggle"));
const backup = JSON.parse(a.$("#backup-text").value);
t.eq(backup.store.log.length, log().length, "backup carries the activity");
const b = open();
b.$("#restore-text").value = JSON.stringify(backup);
b.click(b.$("#restore-go"));
t.eq(b.w.eval("store.log.length"), backup.store.log.length, "restore brings it back");
b.$("#restore-text").value = JSON.stringify(backup);
b.click(b.$("#restore-go"));
t.eq(b.w.eval("store.log.length"), backup.store.log.length, "restoring twice adds nothing");
ev("openStats({ span: 'all' })");
a.w.confirm = () => false;
a.click(a.$("#st-clear"));
t.eq(log().length > 0, true, "cancelling the confirm keeps everything");
a.w.confirm = () => true;
a.click(a.$("#st-clear"));
t.eq(log().length, 0, "confirming clears it");

t.done();
