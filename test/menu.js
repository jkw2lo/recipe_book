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
t.eq(parts({ text: "Heat 5 cm of oil to 340°F / 170°C.", mins: 8 }), "8+0", "hot oil is never left alone");
t.eq(parts({ text: "Cut each log into 12; bake 20 min.", mins: 30 }), "10+20", "a step can be some of each");
t.eq(parts({ text: "Fry gently.", mins: 30, free: 25 }), "5+25", "and a recipe can say so itself");

t.section("a known dinner");
const p = plan(["karaage-justonecookbook", "matchacookies-justonecookbook", "sigeumchinamul-mykoreankitchen"].map(id => dish(id)));
t.eq(p.items.length, 9 + 12 + 6, "every step of every dish is there");
t.eq(p.ready[0], 1140, "the fried chicken is ready exactly when you sit down");
t.eq(p.items.some(x => x.d === 0 && x.start < p.items.find(y => y.d === 1 && /chill/i.test(y.s.text)).until), true, "chicken is started while the cookies chill");

t.section("nights");
const n = plan([dish("shokupan-chopstickchronicles", 600)]);
const awake = x => { const m = ((x % 1440) + 1440) % 1440; return m >= 390 && m <= 1350; };
t.eq(n.items.find(x => /yudane|boiling water/i.test(x.s.text)).start < 0, true, "an overnight rest starts the day before");
t.eq(awake(n.items[0].start), true, "at an hour you'd be up");

t.section("rules that hold for any menu");
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const broken = { missing: 0, "two things at once": 0, late: 0, "out of order": 0, "oven not hot": 0, "oven at two heats": 0 };
const TRIES = 400;
for (let k = 0; k < TRIES; k++) {
  const picks = [...R].map(r => [rnd(), r]).sort((x, y) => x[0] - y[0]).slice(0, 2 + Math.floor(rnd() * 5)).map(x => x[1]);
  const at = [600, 780, 1140, 1200][k % 4];
  const ds = picks.map(r => { const course = ev("guessCourse")(r); return { r, course, due: at + (k % 2 ? ev("courseById")(course).gap : 0) }; });
  const q = plan(ds), oven = [];
  if (q.items.length !== picks.reduce((x, r) => x + r.steps.length, 0)) broken.missing++;
  const hands = q.items.filter(x => x.hands).sort((x, y) => x.start - y.start);
  hands.forEach((x, i) => { if (i && x.start < hands[i - 1].handsEnd) broken["two things at once"]++; });
  ds.forEach((d, i) => {
    const mine = q.items.filter(x => x.d === i).sort((x, y) => x.i - y.i), real = mine.filter(x => !x.pre);
    if (mine.some(x => !(x.end <= d.due))) broken.late++;
    real.forEach((x, j) => { if (j && x.start < real[j - 1].end) broken["out of order"]++; });
    const hot = mine.filter(x => ev("ovenUse")(x.s));
    mine.filter(x => x.pre).forEach(x => { const bake = hot.find(y => y.i > x.i && !y.pre); if (bake && bake.start < x.end) broken["oven not hot"]++; });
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

t.section("cooking through it");
a.click(a.$('#m-tabs [data-tab="cook"]'));
const steps = ev("menuDishes(theMenu()).reduce((n, x) => n + x.r.steps.length, 0)");
const keysOf = sel => new Set(a.$$(sel).map(x => x.dataset.tl)).size;
t.eq(a.$$(".g-name").map(x => x.textContent).join(), "Tonkatsu,Oi Muchim,Matcha Cookies,Thai Iced Tea", "a column per recipe");
t.eq(keysOf(".gantt [data-tl]"), steps, "with every step in it");
t.eq(a.$$(".gantt .tl-ck").length, steps, "each to be crossed off once");
const cols = a.$$(".gantt [data-tl]").map(x => x.dataset.tl.split(":")[0] + /\/(\d+)\//.exec(x.getAttribute("style"))[1]);
t.eq(new Set(cols).size, 4, "and always in its own recipe's column");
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
t.eq(a.$(".tl.cur .tl-x").textContent !== first, true, "to the next step");
a.click(a.$('[data-m="undo"]'));
t.eq(a.$$(".tl.done").length, 0, "Back undoes it");
a.click(a.$(".tl .tbtn"));
t.eq(ev("store.timers.length") + " " + a.$$(".tl.done").length, "1 0", "a timer starts without crossing the step off");
t.eq(ev("store.done['tonkatsu-justonecookbook']"), undefined, "the recipe's own crossed-off steps are left alone");
a.click(a.$('[data-m="retime"]'));
const mins = ev("(() => { const { at, plan } = menuPlan(theMenu()), d = new Date(), now = d.getHours() * 60 + d.getMinutes(); return (((plan.start - now) % 1440) + 1440) % 1440; })()");
t.eq(mins <= 5 || mins >= 1439, true, "re-timing puts the next step at now, to the nearest 5 minutes");

t.section("the card");
a.click(a.$('#m-tabs [data-tab="card"]'));
t.eq(a.$$(".card-paper .c-course").map(x => x.textContent).join(), "Mains,Sides,Desserts,Drinks", "courses in menu order");
t.eq(a.$(".c-desc").textContent.startsWith("pork loin chops"), true, "a dish is described by what it's made of");
a.type(a.$('[data-word="title"]'), "Kim & <Lo>");
t.eq(a.$(".c-title").textContent, "Kim & <Lo>", "the title is yours, shown as typed");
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
