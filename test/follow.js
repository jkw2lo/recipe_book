/** Step by step: notes first, countdowns that move on, waits that start only when pressed. */
const { open, runner } = require("./helper");
const t = runner("step by step");
const { $, $$, click, w, d } = open();
const ev = src => w.eval(src);
const show = title => { if (ev("!!current")) click($("#back")); click($$(".card").find(c => c.querySelector("h3").textContent.includes(title))); };
const at = () => ev('fwNow().k + (fwNow().n || "") + (fwNow().of > 1 ? "b" + fwNow().batch : "")');
const pass = secs => ev(`fw.at -= ${secs * 1000}; fwTick()`);                        // let a countdown run
const ring = () => ev("store.timers.forEach(x => { x.endsAt = nowSec(); }); renderTimers(); fwTick()");
const fwCount = () => ev("fwNow().count");
const key = k => d.body.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true }));

t.section("every recipe makes sensible screens");
const bad = ev(`RECIPES.flatMap(r => { const L = followScreens(r), out = [], ovens = stepGraph(r).filter(k => k.pre === "oven").map(k => k.i);
  const steps = compsOf(r).filter(c => !c.instead).flatMap(c => stepsIn(r, c.id)).filter(x => !ovens.includes(x.i));
  if (new Set(L.filter(x => x.k === "step").map(x => x.i)).size !== steps.length) out.push(r.id + ": steps missing");
  if (L.reduce((n, x) => n + (x.heat || []).length, 0) !== ovens.length) out.push(r.id + ": oven not mentioned");
  L.forEach(x => { if (x.k === "step" && !(x.secs >= 30)) out.push(r.id + " step " + x.n + ": " + x.secs + " s"); });
  if (L[L.length - 1].k !== "end") out.push(r.id + ": no end");
  return out; })`);
t.eq(bad.join("; "), "", "all steps present and timed, every oven turned on once");
t.eq(ev('followParts({ text: "Bake 25–30 min.", mins: 28 }).wait'), 28, "a bake's timer is the whole bake");
t.eq(ev('followParts({ text: "Knead 6–7 min until smooth.", mins: 7 }).wait'), 0, "kneading isn't a wait");
t.eq(ev("followSecs(5, 1) > 300"), true, "a step gets longer than its estimate");

t.section("the notes come first");
show("Imagawayaki");
ev('store.mynotes[current.id] = "Less oil"');
click($("#d-follow"));
t.eq($("#follow").classList.contains("hidden"), false, "opens");
t.eq(at(), "notes", "on the notes");
t.eq($(".fw-notes li span").textContent, "Your notesLess oil", "yours at the top");
t.eq($$(".fw-notes li").length, ev("current.notes.length") + 1, "with all of the source's");
pass(600);
t.eq(at(), "notes", "which don't time out");

t.section("a countdown, a pause, and moving on");
click($$("[data-quiet]")[2]);
t.eq($$(".fw-notes li").length, ev("current.notes.length"), "× takes one off");
t.eq($("#fw-next").textContent, "Got it, start", "one button at the bottom starts it");
click($("#fw-next"));
t.eq(at(), "step1", "first step");
t.eq($("#fw-tip").classList.contains("hidden"), false, "how it works, the first time");
click($("#fw-tip-ok"));
t.eq($("#fw-tip").classList.contains("hidden"), true, "until you say OK");
t.eq($$(".fw-text").length, 1, "one step on the screen");
const left = ev("fw.left"); pass(10);
t.eq(Math.round(left - ev("fw.left")), 10, "counts down");
click($(".fw-text")); pass(9999);
t.eq(at() + " " + $("#fw-pause").textContent, "step1 ▶ Resume", "a tap pauses it");
click($(".fw-text")); pass(9999);
t.eq(at(), "step2", "and it moves on by itself when it runs out");
key("ArrowDown");
t.eq(at(), "step3", "done early: down moves on");

t.section("a step with a timer");
pass(9999);
t.eq(at() + " " + ev("store.timers.length"), "step3 0", "stays put, with nothing running until you start it");
t.eq($("#fw-pause").style.visibility, "hidden", "nothing to pause yet");
click($('[data-fw="start"]'));
t.eq(ev("remainingOf(store.timers[0])") + " " + at(), "900 step3", "start runs the real 15 minutes, on the same screen");
click($(".fw-text"));
t.eq(ev("store.timers[0].paused"), true, "a tap pauses it");
click($(".fw-text"));
key("ArrowDown");
t.eq(at() + " " + ev("!!fw.hold"), "step4 false", "carry on with a step that doesn't need it");
t.eq($$(".fw-pill").length, 1, "the timer stays in sight");
ev("fwGo(fw.list.findIndex(x => x.n === 6))");
t.eq(ev("!!fw.hold"), true, "but a step that does need it waits");
pass(9999);
t.eq(at(), "step6", "without counting down");
ring(); ring();
t.eq(ev("fw.run && !fw.hold && !store.timers.length"), true, "until the timer ends");

t.section("skipping a timer");
const to = n => ev(`fwGo(fw.list.findIndex(x => x.n === ${n}))`), start = () => click($('[data-fw="start"]'));
const left3 = () => at() + " " + ev("store.timers.length") + " " + $$(".fw-pill").length + " " + ev("!!fw.hold");
to(7); start(); key("ArrowDown");
t.eq(left3(), "step8b1 0 0 false", "moving on from one the next step needs drops it: no reminder, no wait");
click($("#toast-undo"));
t.eq(left3(), "step7b1 1 0 false", "undo brings it and its step back");
ev("store.timers = []");
to(3); start(); click($(".fw-text")); key("ArrowDown");
t.eq(left3(), "step4 0 0 false", "so does moving on from a paused one");
to(3); start(); key("ArrowDown"); to(6);
t.eq(left3(), "step6 1 1 true", "one left running while you got ahead still counts");
click($(".fw-text"));
t.eq(left3() + " " + ev("fw.run"), "step6 0 0 false true", "until you start anyway");
to(3); start(); ev("toggleTimer(store.timers[0].id)"); to(6);
t.eq($$(".fw-pill").length + " " + ev("!!fw.hold"), "0 false", "one left paused earlier isn't brought up");
ev("store.timers = []");

t.section("batches go round together");
to(6);
pass(9999); const seen = [];
for (let i = 0; i < 4; i++) { seen.push(at()); key("ArrowDown"); }
t.eq(seen.join(" "), "step7b1 step8b1 step9b1 step7b2", "fill, fill, flip, then the next batch");
ev("fwGo(fw.list.findIndex(x => x.n === 2))"); pass(9999);
click($('[data-fw="start"]')); ring();
t.eq(at() + " " + ev("fw.run"), "step4 false", "after a long timer the next step waits for you");
t.eq($("#fw-say").textContent, "Time’s up.", "saying only why");
pass(9999); ev("fwPause()"); pass(9999);

t.section("scrolling");
const wheel = (y, time) => { const e = new w.WheelEvent("wheel", { deltaY: y, bubbles: true }); Object.defineProperty(e, "timeStamp", { value: time }); $("#fw-main").dispatchEvent(e); };
ev("fwGo(fw.list.findIndex(x => x.n === 4))");
wheel(60, 1e6); wheel(60, 1e6 + 50); wheel(60, 1e6 + 100);
t.eq(at(), "step5", "one flick down is one step");
wheel(-60, 2e6);
t.eq(at() + " " + ev("fw.run"), "step4 false", "up goes back, paused");
const swipe = (from, to) => [["touchstart", from], ["touchend", to]].forEach(([type, y]) => {
  const e = new w.Event(type, { bubbles: true }), p = [{ clientX: 100, clientY: y }];
  e.touches = type === "touchstart" ? p : []; e.changedTouches = p; $("#fw-main").dispatchEvent(e); });
swipe(500, 300);
t.eq(at(), "step5", "a swipe does the same");
swipe(500, 480);
t.eq(at(), "step5", "a wobble doesn't");

t.section("the finish");
ev("fwGo(fw.list.length - 1)");
t.eq($(".fw-done").textContent.includes("Imagawayaki") && $$(".fw-party i").length > 0, true, "a proper finish, naming the dish");
t.eq(ev('CHEERS.every(c => c.length === 3 && c[2].includes("{dish}"))'), true, "whichever message comes up");

t.section("leaving and coming back");
click($("#fw-exit"));
t.eq($("#follow").classList.contains("hidden") + " " + d.documentElement.classList.contains("following"), "true false", "exit closes it");
click($("#d-follow"));
t.eq(at() + " " + $$(".fw-notes li").length, "notes " + ev("current.notes.length"), "starts from the top, minus the note you closed");
key("Escape");
t.eq(ev("fw === null"), true, "Escape closes it");

t.eq($$("[data-unquiet]").length, 1, "the recipe still has the note, marked");
click($("[data-unquiet]"));
t.eq(ev("followNotes(current).length"), ev("current.notes.length") + 1, "and can bring it back");

t.section("the oven");
show("Banana Bread");
t.eq($$("#d-steps h5").map(h => h.textContent).join(), "Get ready,Batter,Bake & cool", "its own heading, no dry and wet");
t.eq($("#d-steps li").querySelector(".tbtn"), null, "no timer on turning it on");
ev("store.quiet[current.id] = current.notes.slice()");
click($("#d-follow"));
t.eq(at() + " " + fwCount(), "step1 9", "no notes left to show, and preheating isn't a step");
t.eq($(".fw-heat").textContent.includes("heat oven to 350"), true, "it's a line on the first one");
click($("#fw-exit"));
t.eq(ev(`(() => { const x = followScreens(RECIPES.find(r => r.id === "shokupan-justonecookbook")).find(x => x.heat); return x.s.mins + " " + x.heat[0].left; })()`),
  "60 15", "during an hour's rise: when 15 min are left");
t.eq(ev(`RECIPES.filter(r => followScreens(r).some(x => (x.heat || []).some(h => h.hot))).map(r => r.id).join()`), "oxtailstew-jamieoliver", "only one starts with the hot oven");
ev(`openFollow(RECIPES.find(r => r.id === "oxtailstew-jamieoliver")); fwGo(fw.list.findIndex(x => x.heat))`);
t.eq($(".fw-heat").textContent.includes("this step needs it hot"), true, "and doesn't say to carry on meanwhile");
click($("#fw-exit"));

t.section("text size");
const sizes = []; for (let i = 0; i < 4; i++) { click($("#detail .asize")); sizes.push(ev("store.textSize")); }
t.eq(sizes.join(), "1.15,1.3,1.5,1", "one button, round again to the smallest");

t.section("the either/or version");
show("Thai Iced Tea"); click($("#d-follow"));
t.eq($(".fw-notes").textContent.includes("American style (instead)"), true, "is left out, and says so");
click($("#fw-exit"));

t.section("compact header");
t.eq($(".backbar #d-menu + #d-star") !== null, true, "the menu button is beside the star");
click($("#d-menu"));
t.eq($("#d-menu").textContent, "✓ On the menu", "and still works");

t.section("every recipe");
const eachStep = test => ev(`RECIPES.flatMap(r => { const L = followScreens(r).filter(x => x.k === "step"); return L.filter((x, n) => (${test})(x, n, L, r)).map(x => r.id + ": " + x.s.text); }).join("\\n")`);
t.eq(eachStep(`(x, n, L) => x.needs.some(i => L.some(y => y.i === i) && !L.slice(0, n).some(y => y.i === i))`), "", "nothing comes before a step it needs");
t.eq(eachStep(`(x, n, L) => /\\bbake\\b.*\\d+ ?min/i.test(x.s.text) && !L.slice(0, n + 1).some(y => y.heat)`), "", "the oven is on before anything bakes");
t.eq(eachStep(`(x, n, L, r) => {
  if (!x.wait || x.batch > 1) return false;
  const said = [...x.s.text.replace(/½/g, ".5").matchAll(/(\\d+(?:\\.\\d+)?)(?:\\s*[–-]\\s*(\\d+))?\\s*(hr|hours?|min|sec)/gi)].map(m => { const k = /^h/i.test(m[3]) ? 60 : /^s/i.test(m[3]) ? 1 / 60 : 1; return [m[1] * k, (m[2] || m[1]) * k]; });
  return said.length > 0 && !said.some(([a, b]) => x.wait >= a - 1 && x.wait <= b * 2 + 1);
}`), ["vanillabeanscones-pioneerwoman: Cool 15 min on the sheet, then completely on a rack.",   // the whole cooling
  "macaronisalad-mykoreankitchen: Boil the macaroni per the package, salting the water. Drain, cool 2 min."].join("\n"),   // the boiling
  "a timer is for a time the step mentions, bar two that cover more");
t.eq(ev("fmtMins(.75)"), "45 sec", "under a minute, in seconds");

t.done();
