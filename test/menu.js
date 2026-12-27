/** The menu planner: the combined cooking order, and the card.
 *  The plan has rules that must hold for ANY set of recipes, so besides a few
 *  known menus it's run on a few hundred random ones (seeded, so repeatable). */
const { open, runner } = require("./helper");
const t = runner("menu planner");

const a = open();
const ev = src => a.w.eval(src);
const R = ev("RECIPES");
const rec = id => R.find(r => r.id === id);
const plan = dishes => { a.w.__d = dishes; return ev("planCooking(__d)"); };
const dish = (id, due = 1140) => ({ r: rec(id), course: ev("guessCourse")(rec(id)), due });

t.section("hands-on or not");
const parts = s => { const p = ev("stepParts")(s); return p.hands + "+" + p.free; };
t.eq(parts({ text: "Bake 25–30 min.", mins: 28 }), "2+26", "baking leaves your hands free");
t.eq(parts({ text: "Chill 2 hr.", mins: 120, passive: true }), "0+120", "so does waiting");
t.eq(parts({ text: "Fry in batches to golden brown.", mins: 12 }), "12+0", "frying doesn't");
t.eq(parts({ text: "Heat 5 cm of oil to 340°F / 170°C.", mins: 8 }), "2+6", "oil heats while you bread the next thing");
t.eq(parts({ text: "Cut each log into 12; bake 20 min.", mins: 30 }), "10+20", "a step can be some of each");
t.eq(parts({ text: "Fry gently.", mins: 30, free: 25 }), "5+25", "and a recipe can say so itself");

t.section("cooking in batches");
const batch = { text: "Fry in batches.", mins: 3, rounds: 4 };
a.w.__b = batch; a.w.__r = { id: "x", servings: { base: 6 } };
t.eq(ev("stepMins(__b, 4)"), 14, "four batches of 3 min, and a moment between each");
t.eq(ev("stepParts(__b, 4).hands"), 14, "all of it needs you");
ev("store.servings.x = 12"); t.eq(ev("roundsOf(__r, __b)"), 8, "twice the servings is twice the batches");
ev("store.servings.x = 1"); t.eq(ev("roundsOf(__r, __b)"), 1, "never less than one");
ev("delete store.servings.x");
const paratha = plan([dish("paratha-thekitchn")]).items.filter(x => /ghee, coat|Dry pan/.test(x.s.text)).reduce((n, x) => n + x.hands, 0);
t.eq(paratha >= 80, true, "eight parathas take as long as eight parathas");

t.section("what waits for what");
const waits = r => { a.w.__r = r; return ev("stepGraph(__r).map(k => k.preds.map(p => (p.soft ? '~' : '') + (p.k.i + 1)).join('+')).join(' ')"); };
const st = (text, x) => Object.assign({ text, mins: 5 }, x);
t.eq(waits({ steps: [st("Chop."), st("Mix."), st("Rest.")] }), " 1 2", "a step follows the one before");
t.eq(waits({ steps: [st("Boil potatoes."), st("Chop onions.", { after: [] }), st("Combine.", { after: [1, 2] })] }), "  1+2", "unless the recipe says otherwise");
t.eq(waits({ steps: [st("Mix."), st("Heat oven to 350°F / 175°C."), st("Shape."), st("Bake 20 min.")] }), "  1+~2 2+3", "an oven heats alongside, and is hot in time");
t.eq(waits({ steps: [st("Mix.", { after: [3, 9, "x"] }), st("Rest.")] }), " 1", "nonsense is ignored");
R.forEach(r => (r.steps || []).forEach((s, i) => (s.after || []).forEach(n => { if (!(n >= 1 && n <= i)) t.eq(r.id + " " + n, "", "`after` points at an earlier step"); })));
const kor = plan(["korokke-justonecookbook", "oimuchim-pupswithchopsticks", "sigeumchinamul-mykoreankitchen", "matchacookies-justonecookbook"].map(id => dish(id)));
const find = re => kor.items.find(x => re.test(x.s.text));
const boil = find(/^Boil the potatoes/), chop = find(/chop onion/), fry = find(/^Fry in batches/);
t.eq(chop.start >= boil.handsEnd && chop.start < boil.end, true, "onions are chopped while the potatoes boil");
t.eq(1140 - fry.end <= 5, true, "korokke go from the oil to the table");
const again = plan(["korokke-justonecookbook", "matchacookies-justonecookbook"].map(id => dish(id))), more = plan(["korokke-justonecookbook", "matchacookies-justonecookbook"].map(id => dish(id)));
t.eq(JSON.stringify(again.items.map(x => x.start)), JSON.stringify(more.items.map(x => x.start)), "the same menu always gets the same plan");

t.section("similar prep goes together");
const kind = text => { a.w.__s = { text, mins: 5 }; return ev("(() => { const k = Object.assign({ s: __s, preds: [] }, stepParts(__s, 1)); markPrep(k, { steps: [__s] }); return k.kind + (k.raw && k.ahead ? ' raw' : ''); })()"); };
t.eq(kind("Finely chop the onion."), "board", "chopping is board work");
t.eq(kind("Whisk soy, sugar and vinegar."), "bowl", "a sauce is mixing");
t.eq(kind("Cut the chicken into pieces."), "board raw", "so is cutting meat, which mustn't stand out");
t.eq(kind("Fry the onions 5 min."), "null", "cooking isn't prep");
t.eq(kind("Slice the dough into rounds."), "null", "nor is shaping dough");
const pot = plan(["gamjajorim-koreanbapsang", "potatochickenwings-goldendennis", "oimuchim-pupswithchopsticks", "macaronisalad-mykoreankitchen"].map(id => dish(id)));
const run = pot.items.find(x => x.run && /^Peel the potatoes/.test(x.s.text)).run;
t.eq(run.items.filter(x => /^Peel the potatoes/.test(x.s.text)).length, 2, "two dishes' potatoes are peeled in one go");
t.eq(new Set(run.items.map(x => x.d)).size >= 3, true, "along with the other chopping");
t.eq(pot.start >= 1140 - 100, true, "without starting any earlier");
const tea = plan([dish("thaiicedtea-hotthaikitchen")]);
t.eq(tea.items.length + " " + tea.items.some(x => x.s.comp === "american"), "6 false", "an \"instead\" version isn't made as well");

t.section("one list of ingredients");
const list = (ids, units = "us") => { a.w.__d = ids.map(id => ({ r: rec(id) })); a.w.__u = units; return Object.fromEntries(ev("gather(menuIngredients(__d), __u)").map(x => [x.id, x])); };
const spoons = q => { a.w.__q = q; return ev("fmtSpoons(__q)"); };
t.eq([1.5, 3, 4, 7.5, 12, 16, 48, 150, 80].map(spoons).join(" | "), "1 1/2 tsp | 1 Tbsp | 1 Tbsp + 1 tsp | 2 1/2 Tbsp | 1/4 cup | 1/3 cup | 1 cup | 3 cups + 2 Tbsp | 1 2/3 cups", "spoons add up to cups the way you'd measure them");
const four = ["gamjajorim-koreanbapsang", "potatochickenwings-goldendennis", "oimuchim-pupswithchopsticks", "macaronisalad-mykoreankitchen"], all4 = list(four);
t.eq(all4.garlic.total + " / " + all4.garlic.from.map(x => x.amt).join(", "), "about 4 cloves / 1 tsp minced, 2 cloves, 1 clove", "garlic is added up, with each dish's share");
t.eq(all4.soy_sauce.from.length > 1 && !Object.keys(all4).some(k => /water|^ice$/.test(k)), true, "shared bottles are listed once, and water isn't");
const pasta = list(["macaronisalad-mykoreankitchen", "fettuccinealfredo-allrecipes"].filter(rec));
t.eq(Object.keys(pasta).filter(k => /macaroni|fettuccine|pasta/.test(k)).includes("dried_pasta"), false, "different pastas stay apart");
t.eq(!!list(["thaiicedtea-hotthaikitchen"]).half_and_half, false, "nothing for an \"instead\" version");
// Whatever is added up in metric must equal the recipes' own numbers, and nothing may go missing.
let lost = 0, wrong = 0;
R.forEach(r => { const rows = Object.values(list([r.id], "metric")), want = r.ingredients.filter(i => { a.w.__n = i.name; return ev("groceryOf(__n)") && !((r.components || []).find(c => c.id === i.comp) || {}).instead; });
  a.w.__r = r; const got = new Set(want.map(i => { a.w.__n = i.name; return ev("groceryOf(__n)").id; }));
  if (got.size !== rows.length) lost++; if (rows.some(x => /NaN|undefined|Infinity/.test(x.total + x.name))) wrong++; });
t.eq(lost + " " + wrong, "0 0", "every ingredient of every recipe is on its list");
const grams = list(R.map(r => r.id), "metric").butter.total;
t.eq(grams, ev("fmtMetric(RECIPES.flatMap(r => r.ingredients).filter(i => (groceryOf(i.name) || {}).id === 'butter').reduce((n, i) => n + i.metric.qty * scaleOf(RECIPES.find(r => r.ingredients.includes(i))), 0))") + " g", "and the sums are right");

t.section("a known dinner");
const p = plan(["karaage-justonecookbook", "matchacookies-justonecookbook", "sigeumchinamul-mykoreankitchen"].map(id => dish(id)));
t.eq(p.items.length, 9 + 12 + 6, "every step of every dish is there");
t.eq(1140 - p.ready[0] <= 5, true, "the fried chicken is ready as you sit down");
t.eq(p.items.some(x => x.d === 0 && x.start < p.items.find(y => y.d === 1 && /chill/i.test(y.s.text)).until), true, "chicken is started while the cookies chill");

t.section("nights");
const n = plan([dish("shokupan-chopstickchronicles", 600)]);
const awake = x => { const m = ((x % 1440) + 1440) % 1440; return m >= 390 && m <= 1350; };
t.eq(n.items.find(x => /yudane|boiling water/i.test(x.s.text)).start < 0, true, "an overnight rest starts the day before");
t.eq(awake(n.items[0].start), true, "at an hour you'd be up");

t.section("rules that hold for any menu");
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const broken = { missing: 0, "two things at once": 0, late: 0, "out of order": 0, "oven not hot": 0, "oven at two heats": 0, "hot oil left waiting": 0, "raw meat then vegetables": 0 };
const TRIES = 400;
for (let k = 0; k < TRIES; k++) {
  const picks = [...R].map(r => [rnd(), r]).sort((x, y) => x[0] - y[0]).slice(0, 2 + Math.floor(rnd() * 5)).map(x => x[1]);
  const at = [600, 780, 1140, 1200][k % 4];
  const ds = picks.map(r => { const course = ev("guessCourse")(r); return { r, course, due: at + (k % 2 ? ev("courseById")(course).gap : 0) }; });
  const q = plan(ds), oven = [];
  if (q.items.length !== picks.reduce((x, r) => x + ev("stepGraph")(r).length, 0)) broken.missing++;
  q.runs.forEach(x => x.items.forEach((y, i) => { if (i && x.items[i - 1].raw && !y.raw) broken["raw meat then vegetables"]++; }));
  const hands = q.items.filter(x => x.hands).sort((x, y) => x.start - y.start);
  hands.forEach((x, i) => { if (i && x.start < hands[i - 1].handsEnd) broken["two things at once"]++; });
  ds.forEach((d, i) => {
    const mine = []; q.items.forEach(x => { if (x.d === i) mine[x.i] = x; });
    if (mine.some(x => !(x.end <= d.due))) broken.late++;
    ev("stepGraph")(d.r).forEach(k => k.preds.forEach(p => { if (mine[k.i].start < (p.soft ? mine[p.k.i].handsEnd : mine[p.k.i].end)) broken["out of order"]++; }));
    mine.filter(x => x.pre === "oil").forEach(x => { if (x.until - x.end > 10) broken["hot oil left waiting"]++; });
    const hot = mine.filter(x => ev("ovenUse")(x.s));
    mine.filter(x => x.pre === "oven").forEach(x => { const bake = hot.find(y => y.i > x.i && !y.pre); if (bake && bake.start < x.end) broken["oven not hot"]++; });
    const temps = hot.flatMap(x => ev("ovenUse")(x.s).temps);
    if (hot.length) oven.push({ from: Math.min(...hot.map(x => x.start)), to: Math.max(...hot.map(x => x.end)), lo: Math.min(...temps), hi: Math.max(...temps) });
  });
  oven.forEach((x, i) => oven.slice(i + 1).forEach(y => {
    if (Math.max(x.hi, y.hi) - Math.min(x.lo, y.lo) > 10 && x.from < y.to && y.from < x.to) broken["oven at two heats"]++; }));
}
Object.entries(broken).forEach(([k, v]) => t.eq(v, 0, TRIES + " random menus, " + k));

t.section("picking dishes");
const add = id => a.click(a.$(`[data-menu="${id}"]`));
add("tonkatsu-justonecookbook");
t.eq(a.$('[data-menu="tonkatsu-justonecookbook"]').getAttribute("aria-pressed"), "true", "the card shows it's on the menu");
t.eq(a.$("#detail").classList.contains("hidden"), true, "without opening the recipe");
add("oimuchim-pupswithchopsticks"); add("matchacookies-justonecookbook"); add("thaiicedtea-hotthaikitchen");
t.eq(a.$("#menu-btn b").textContent, 4, "the Menu button counts them");
a.click(a.$("#menu-btn"));
t.eq(a.$$(".mdish").length, 4, "the planner lists them");
t.eq(a.$$("#m-body [data-course]").map(x => x.value).join(), "main,side,dessert,drink", "each in a sensible course");
a.click(a.$('[data-m="open"]'));
t.eq(a.$("#d-title").textContent, "Tonkatsu (Pork Katsu)", "a dish opens its recipe");
a.click(a.$("#back"));
t.eq(a.$("#menu").classList.contains("hidden"), false, "and closing that comes back to the menu");

t.section("getting everything out");
a.click(a.$('#m-tabs [data-tab="ings"]'));
const rowsN = a.$$("[data-have]").length;
t.eq(rowsN > 20 && a.$(".in-top").textContent.includes(rowsN + " of " + rowsN), true, "the Ingredients tab lists the lot");
const eggs = () => a.$('[data-have="eggs"]');
a.click(eggs());
t.eq(eggs().getAttribute("aria-pressed") + " " + a.$(".in-top").textContent.includes(rowsN - 1 + " of " + rowsN), "true true", "tapping one ticks it off");
t.eq(ev("listText(theMenu())").includes("Eggs"), false, "and leaves it out of what's copied");
t.eq(ev("cleanMenu(JSON.parse(JSON.stringify(theMenu()))).have.eggs") === ev("theMenu().have.eggs"), true, "ticks are kept in a backup");
a.click(a.$('[data-munits="metric"]'));
t.eq(eggs().getAttribute("aria-pressed"), "true", "changing units keeps the tick");
a.click(a.$('[data-munits="us"]'));
ev("bumpServings(RECIPES.find(r => r.id === 'tonkatsu-justonecookbook'), 1); bumpServings(RECIPES.find(r => r.id === 'tonkatsu-justonecookbook'), 1); renderMenu()");
t.eq(a.$('[data-have="panko"]') && eggs().getAttribute("aria-pressed"), "false", "needing more unticks it");
ev("delete store.servings['tonkatsu-justonecookbook']; theMenu().have = {}; save(); renderMenu()");

t.section("cooking through it");
a.click(a.$('#m-tabs [data-tab="cook"]'));
const steps = ev("menuDishes(theMenu()).reduce((n, x) => n + stepGraph(x.r).length, 0)");
const keysOf = sel => new Set(a.$$(sel).map(x => x.dataset.tl)).size;
t.eq(a.$$(".g-name").map(x => x.textContent).join(), "Tonkatsu,Oi Muchim,Matcha Cookies,Thai Iced Tea", "a column per recipe");
t.eq(keysOf(".gantt [data-tl]"), steps, "with every step in it");
t.eq(a.$$(".gantt .tl-ck").length, steps, "each to be crossed off once");
const span = x => { const m = /grid-area:\s*\S+?\/(\d+)\/\S+?\/(\d+)/.exec(x.getAttribute("style")); return [Number(m[1]), Number(m[2])]; };
const heads = a.$$(".g-name").map(span);
const ids = ev("menuDishes(theMenu()).map(x => x.r.id)");
t.eq(a.$$(".gantt [data-tl]").every(x => { const h = heads[ids.indexOf(x.dataset.tl.split(":")[0])], c = span(x); return c[0] >= h[0] && c[1] <= h[1]; }), true, "and always under its own recipe's name");
a.click(a.$(".gantt .gb"));
t.eq(keysOf(".gb.done"), 1, "tapping a block crosses it off");
a.click(a.$('[data-m="undo"]'));
t.eq(a.$(".gantt").textContent.includes("Serve Tonkatsu"), true, "serving is marked");
a.click(a.$('[data-view="list"]'));
t.eq(a.$$(".gantt").length + " " + ev("store.menuView"), "0 list", "or as a list, which is remembered");
const total = a.$$(".tl").length;
t.eq(total, steps, "every step is in the order");
const first = a.$(".tl .tl-x").textContent;
a.click(a.$('[data-m="done"]'));
t.eq(a.$$(".tl.done").length + " " + a.$(".now-top").textContent.includes(total - 1 + " to go"), "1 true", "Done crosses it off and moves on");
t.eq([".now-body .now-x", ".now-side > .now-next", ".now > .now-acts [data-m=done]"].map(q => a.$$(q).length).join(), "1,1,1", "the step scrolls on its own; what's next and the buttons stay put beside it");
t.eq(a.$(".tl.cur .tl-x").textContent !== first, true, "to the next step");
a.click(a.$('[data-m="undo"]'));
t.eq(a.$$(".tl.done").length, 0, "Back undoes it");
a.click(a.$(".tl .tbtn"));
t.eq(ev("store.timers.length") + " " + a.$$(".tl.done").length, "1 0", "a timer starts without crossing the step off");
t.eq(ev("store.done['tonkatsu-justonecookbook']"), undefined, "the recipe's own crossed-off steps are left alone");
a.click(a.$('[data-m="retime"]'));
// At every hour, not just the one the tests happen to run at.
const off = ev(`(() => {
  const Real = Date, m = theMenu(), was = [m.time, m.late], out = [];
  for (let h = 0; h < 24; h++) {
    const now = h * 60 + 11;
    Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(2026, 5, 10, h, 11); } static now() { return new Real(2026, 5, 10, h, 11).getTime(); } };
    document.querySelector('[data-m="retime"]').click();
    const start = menuPlan(m).plan.start;
    if ((((start - now) % 1440) + 1440) % 1440 >= 5) out.push(h);
  }
  Date = Real; [m.time, m.late] = was; save(); renderMenu();
  return out.join();
})()`);
t.eq(off, "", "re-timing puts the next step at now, to the nearest 5 minutes, at any hour");

t.section("held upright");
const turn = (w, h) => { a.w.innerWidth = w; a.w.innerHeight = h; a.w.dispatchEvent(new a.w.Event("resize")); return a.$$(".gantt").length ? "columns" : "list"; };
ev("store.menuView = undefined; renderMenu()");
t.eq([turn(1180, 820), turn(600, 960), turn(820, 1180), turn(375, 812)].join(), "columns,list,columns,list", "columns when four dishes fit across, otherwise the list");
ev("store.menuView = 'list'; renderMenu()");
for (let i = 0; i < 4; i++) a.click(a.$('[data-m="done"]'));
t.eq(a.$(".tl-past summary").textContent + " / " + a.$$(".tl-past .tl.done").length, "✓ 4 steps done / 4", "finished steps fold away");
t.eq(a.$("#m-body > .tline > .tl").classList.contains("cur"), true, "so the step you're on comes first");
ev("theMenu().done = []; save(); renderMenu()"); turn(1024, 768);

t.section("the card");
a.click(a.$('#m-tabs [data-tab="card"]'));
t.eq(a.$$(".card-paper .c-course").map(x => x.textContent).join(), "Mains,Sides,Desserts,Drinks", "courses in menu order");
t.eq(a.$(".c-desc").textContent.startsWith("pork loin chops"), true, "a dish is described by what it's made of");
a.type(a.$('[data-word="title"]'), "Kim & <Lo>");
t.eq(a.$(".c-title").textContent, "Kim & <Lo>", "the title is yours, shown as typed");
t.eq(a.$$("#m-look button").length, 8, "eight styles to choose from");
a.click(a.$('[data-look="slip"]'));
t.eq(a.$(".card-paper").classList.contains("look-slip") + " " + ev("theMenu().look"), "true slip", "picking one changes the card, and is kept");
a.click(a.$('[data-form="phone"]'));
t.eq(a.$$(".card-phone nav button").length, 4, "the phone menu has a tab per course");

t.section("sharing by link");
const link = ev("menuLink(theMenu())");
t.eq(/^https:\/\/local\/recipe-book#menu=[\w-]+$/.test(link), true, "everything is after the #, so it isn't sent to the server");
const g = open({ url: link });
t.eq(g.$("#guest").classList.contains("hidden"), false, "a guest opening it sees the menu");
t.eq(g.$("#guest .c-title").textContent + " / " + g.$$("#guest .c-dish").length, "Kim & <Lo> / 4", "as you wrote it");
t.eq(g.$("#guest").textContent.includes("ชาเย็น"), true, "in any script");
t.eq(g.w.eval("store.menus.length"), 0, "and nothing is saved in their browser");
const evil = ev(`packCard({ t: "<img src=x onerror=alert(1)>", l: '"><b>', c: [["<i>", [["<script>", "", "", ["<u>"]]]]] })`);
const h = open({ url: "https://local/recipe-book#menu=" + evil });
t.eq(h.$$("#guest img, #guest script, #guest i, #guest b, #guest u").length, 0, "a doctored link can't add its own code");
const bad = open({ url: "https://local/recipe-book#menu=abc" });
t.eq(bad.$("#guest").classList.contains("hidden") + " " + bad.$$(".card").length, "true " + R.length, "a broken link just opens the book");

t.section("more than one menu, and backups");
const pick = a.$("#m-pick");
pick.value = "+"; pick.dispatchEvent(new a.w.Event("change", { bubbles: true }));
t.eq(a.$$(".mdish").length + " " + ev("store.menus.length"), "0 2", "a new menu starts empty");
a.click(a.$("#m-del"));
t.eq(ev("menuName(theMenu())"), "Kim & <Lo>", "deleting it goes back to the other");
a.click(a.$("#toast-undo"));
t.eq(ev("store.menus.length"), 2, "and can be undone");
const backup = ev("JSON.stringify(backupPayload())");
const b = open();
b.w.__b = backup;
t.eq(b.w.eval("restoreFrom(__b).msg").includes("1 menu"), true, "a backup carries your menus (not empty ones)");
t.eq(b.w.eval("menuName(store.menus[0]) + ' ' + store.menus[0].items.length"), "Kim & <Lo> 4", "with their dishes");
t.eq(b.w.eval("restoreFrom(__b).msg").includes("menu"), false, "restoring twice adds nothing");
t.done();
