/** Step by step: notes first, countdowns that move on, waits that start only when pressed. */
const { open, runner } = require("./helper");
const t = runner("step by step");
const { $, $$, click, w, d } = open();
const ev = src => w.eval(src);
const show = title => { if (ev("!!current")) click($("#back")); click($$(".card").find(c => c.querySelector("h3").textContent.includes(title))); };
const at = () => ev('fwNow().k + (fwNow().n || "") + (fwNow().of > 1 ? "b" + fwNow().batch : "")');
const pass = secs => ev(`fw.at -= ${secs * 1000}; fwTick()`);                        // let a countdown run
const ring = () => ev("store.timers.forEach(x => { x.endsAt = nowSec(); }); renderTimers(); fwTick()");
const key = k => d.body.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true }));

t.section("every recipe makes sensible screens");
const bad = ev(`RECIPES.flatMap(r => { const L = followScreens(r), out = [];
  const steps = compsOf(r).filter(c => !c.instead).flatMap(c => stepsIn(r, c.id));
  if (new Set(L.filter(x => x.k === "step").map(x => x.i)).size !== steps.length) out.push(r.id + ": steps missing");
  L.forEach((x, i) => {
    if (x.k === "step" && !(x.secs >= 30)) out.push(r.id + " step " + x.n + ": " + x.secs + " s");
    if (x.k === "wait" && !(x.mins > 0 && L[i - 1].key === x.key)) out.push(r.id + " wait " + x.n);
  });
  if (L[L.length - 1].k !== "end") out.push(r.id + ": no end");
  return out; })`);
t.eq(bad.join("; "), "", "all steps present, all timed, each wait after its own step");
t.eq(ev('followParts({ text: "Bake 25–30 min.", mins: 28 }).wait'), 28, "a bake's timer is the whole bake");
t.eq(ev('followParts({ text: "Knead 6–7 min until smooth.", mins: 7 }).wait'), 0, "kneading isn't a wait");
t.eq(ev("followSecs(5, 1) > 300"), true, "a step gets longer than its estimate");

t.section("the notes come first");
show("Imagawayaki");
ev('store.mynotes[current.id] = "Less oil"');
click($("#d-follow"));
t.eq($("#follow").classList.contains("hidden"), false, "opens");
t.eq(at(), "notes", "on the notes");
t.eq($(".fw-notes li").textContent, "Your notesLess oil", "yours at the top");
t.eq($$(".fw-notes li").length, ev("current.notes.length") + 1, "with all of the source's");
pass(600);
t.eq(at(), "notes", "which don't time out");

t.section("a countdown, a pause, and moving on");
click($('[data-fw="next"]'));
t.eq(at(), "step1", "first step");
t.eq($$(".fw-text").length, 1, "one step on the screen");
const left = ev("fw.left"); pass(10);
t.eq(Math.round(left - ev("fw.left")), 10, "counts down");
click($(".fw-text")); pass(9999);
t.eq(at() + " " + $("#fw-pause").textContent, "step1 ▶ Resume", "a tap pauses it");
click($(".fw-text")); pass(9999);
t.eq(at(), "step2", "and it moves on by itself when it runs out");
key("ArrowDown");
t.eq(at(), "step3", "done early: down moves on");

t.section("a wait is its own screen");
pass(9999);
t.eq(at(), "wait3", "after the step");
t.eq(ev("store.timers.length"), 0, "nothing running yet");
pass(9999);
t.eq(at(), "wait3", "and it doesn't move on unstarted");
click($('[data-fw="start"]'));
t.eq(ev("remainingOf(store.timers[0])"), 900, "pressing start runs the real 15 minutes");
key("ArrowDown");
t.eq(at() + " " + ev("!!fw.hold"), "step4 false", "carry on with a step that doesn't need it");
t.eq($$(".fw-pill").length, 1, "the timer stays in sight");
ev("fwGo(fw.list.findIndex(x => x.k === 'step' && x.n === 6))");
t.eq(ev("!!fw.hold"), true, "but a step that does need it waits");
pass(9999);
t.eq(at(), "step6", "without counting down");
ring(); ring();
t.eq(ev("fw.run && !fw.hold && !store.timers.length"), true, "until the timer ends");

t.section("batches go round together");
pass(9999); const seen = [];
for (let i = 0; i < 8; i++) { seen.push(at()); key("ArrowDown"); }
t.eq(seen.join(" "), "step7b1 wait7b1 step8b1 wait8b1 step9b1 wait9b1 step7b2 wait7b2", "fill, fill, flip, then the next batch");
ev("fwGo(fw.list.findIndex(x => x.k === 'wait' && x.n === 7))");
click($('[data-fw="start"]')); ring();
t.eq(at() + " " + ev("fw.run"), "step8b1 true", "a short wait goes straight into the next step");
ev("fwGo(fw.list.findIndex(x => x.k === 'wait' && x.n === 3))");
click($('[data-fw="start"]')); ring();
t.eq(at() + " " + ev("fw.run"), "step4 false", "after a long one the next step waits for you");

t.section("scrolling");
const wheel = (y, time) => { const e = new w.WheelEvent("wheel", { deltaY: y, bubbles: true }); Object.defineProperty(e, "timeStamp", { value: time }); $("#fw-main").dispatchEvent(e); };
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

t.section("leaving and coming back");
click($("#fw-exit"));
t.eq($("#follow").classList.contains("hidden") + " " + d.documentElement.classList.contains("following"), "true false", "exit closes it");
click($("#d-follow"));
t.eq($('[data-fw="resume"]').textContent, "Carry on from step 5", "offers your place");
click($('[data-fw="resume"]'));
t.eq(at(), "step5", "and goes there");
ev("fwGo(fw.list.length - 1)");
click($('[data-fw="exit"]')); click($("#d-follow"));
t.eq($$('[data-fw="resume"]').length, 0, "finished: starts from the top next time");
key("Escape");
t.eq(ev("fw === null"), true, "Escape closes it");

t.section("the either/or version");
show("Thai Iced Tea"); click($("#d-follow"));
t.eq($(".fw-notes").textContent.includes("American style (instead)"), true, "is left out, and says so");
click($("#fw-exit"));

t.section("compact header");
t.eq($(".backbar #d-menu + #d-star") !== null, true, "the menu button is beside the star");
click($("#d-menu"));
t.eq($("#d-menu").textContent, "✓ On the menu", "and still works");

t.done();
