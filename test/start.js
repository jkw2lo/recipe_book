/** A new visitor's first choice, the add-a-recipe walkthrough, the AI key, and `npm run fresh`. */
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { execFileSync } = require("node:child_process");
const { JSDOM } = require("jsdom");
const { open, runner, ROOT } = require("./helper");
const t = runner("getting started");
const LS = "recipebook.v2";
const tick = () => new Promise(r => setTimeout(r, 20));
const recipe = (title, id) => ({ id, title, cuisine: "Korean", source: { site: "Example", url: "https://example.com/x" },
  servings: { base: 2 }, time: { active: 5, passive: 0, cook: 5 }, ingredients: [{ key: "egg", name: "Eggs", us: { qty: 2, unit: "" } }],
  steps: [{ text: "Cook the eggs.", uses: ["egg"], mins: 5 }] });
const fresh = opts => open({ newcomer: true, ...opts });
const with_ = saved => ({ beforeParse(w) { w.localStorage.setItem(LS, JSON.stringify(saved)); } });
const shown = a => !a.$("#start").classList.contains("hidden");
const go = (a, k) => a.click(a.$(`#start [data-go="${k}"]`));
const act = (a, k) => a.click(a.$(`#start [data-do="${k}"]`));
const key = (a, k) => a.d.body.dispatchEvent(new a.w.KeyboardEvent("keydown", { key: k, bubbles: true }));

(async () => {
  t.section("who is asked");
  const a = fresh(), ALL = a.w.eval("STARTERS.length");
  t.eq(shown(a), true, "someone new is");
  t.eq(a.$$("#start .gs-pick").length, 2, "two choices");
  key(a, "Escape");
  t.eq(shown(a), true, "Escape doesn't skip the choice");
  t.eq(shown(fresh(with_({ favs: [] }))), false, "someone who already uses the book isn't");
  const maker = open();
  maker.click(maker.$(".card .addm"));
  const linked = fresh({ url: "https://local/recipe-book#" + maker.w.eval("menuLink(theMenu())").split("#")[1] });
  t.eq(linked.$("#guest").classList.contains("hidden") + " " + shown(linked), "false false", "a shared menu link shows the menu first");
  linked.w.eval("closeGuest()");
  t.eq(shown(linked), true, "and asks once it's closed");

  t.section("starting with the selection");
  go(a, "starter");
  t.eq(shown(a), false, "goes straight to the book");
  t.eq(a.$$(".card").length, ALL, "every starter recipe is there");
  t.eq(shown(fresh(with_(JSON.parse(a.w.localStorage.getItem(LS))))), false, "not asked again");

  t.section("starting fresh");
  const b = fresh();
  go(b, "fresh");
  t.eq(b.$$(".card").length, 0, "the book is empty");
  t.eq(b.$("#start h2").textContent, "How do you want to add recipes?", "and the ways to add recipes come next");
  act(b, "close");
  t.eq(b.$("#ideas").classList.contains("hidden"), true, "no empty ideas on the welcome pane");
  b.click(b.$("#empty [data-guide]"));
  t.eq(shown(b), true, "the empty book leads back to the walkthrough");

  t.section("copy and paste");
  for (const at of ["paste", "key", "agent"]) {
    b.w.eval(`openStart("${at}")`);
    const ids = b.$$("[id]").map(x => x.id);
    t.eq(ids.filter((x, i) => ids.indexOf(x) !== i).join(), "", at + ": no id is used twice on the page");
  }
  go(b, "how"); go(b, "paste");
  act(b, "prompt");
  t.eq(b.$("#start #gs-msg").textContent, "Paste a link or name a dish first.", "copying needs a recipe, and says so here");
  act(b, "import");
  t.eq(b.$("#gs-msg").className.includes("err"), true, "nothing pasted is an error");
  b.$("#gs-json").value = JSON.stringify(recipe("Egg Soup", "tonkatsu-justonecookbook"));
  act(b, "import");
  t.eq(b.$("#start h2").textContent, "Egg Soup is in your book", "a pasted recipe is added");
  t.eq(b.w.eval("RECIPES[0].id"), "tonkatsu-justonecookbook-2", "without taking a hidden starter recipe's id");
  act(b, "open");
  t.eq(b.$("#d-title").textContent, "Egg Soup", "and opens");
  b.click(b.$("#back"));
  const again = fresh(with_(JSON.parse(b.w.localStorage.getItem(LS))));
  t.eq(again.$$(".card").length, 1, "after a reload: still only your own");

  t.section("changing your mind");
  again.click(again.$("#book-toggle"));
  t.eq(again.$$(".card").length, ALL + 1, "brings the selection in beside yours");
  again.click(again.$("#book-toggle"));
  t.eq(again.$$(".card").length, 1, "and hides it again, keeping yours");
  again.click(again.$("#toast-undo"));
  t.eq(again.$$(".card").length, ALL + 1, "with an undo");

  t.section("a backup carries the choice");
  const c = open();
  c.w.__b = JSON.stringify(b.w.eval("backupPayload()"));
  t.eq(c.w.eval("restoreFrom(__b).ok"), true, "restores");
  t.eq(c.$$(".card").length, 1, "into a fresh book");

  t.section("an AI key");
  const calls = [];
  let reply;
  const d = fresh({ beforeParse(w) { w.fetch = async (url, o) => { calls.push({ url, h: o.headers, b: JSON.parse(o.body) }); return reply(calls.length); }; } });
  const ok = body => ({ ok: true, status: 200, json: async () => body });
  go(d, "fresh"); go(d, "key");
  d.$("#gs-key").value = "sk-openai-example"; act(d, "savekey");
  t.eq(d.$("#gs-msg").textContent.includes("choose ChatGPT"), true, "the wrong company's key is caught");
  d.$("#gs-key").value = "sk-ant-example"; act(d, "savekey");
  t.eq(!!d.$('[data-do="ask"]'), true, "then asks for a recipe");
  t.eq(d.w.localStorage.getItem(LS).includes("sk-ant-example") || JSON.stringify(d.w.eval("backupPayload()")).includes("sk-ant"), false, "the key is in neither the saved book nor a backup");
  reply = n => n === 1 ? ok({ stop_reason: "pause_turn", content: [{ type: "server_tool_use", id: "s1" }] })
    : ok({ stop_reason: "end_turn", content: [{ type: "text", text: "Let me read {that}." }, { type: "web_fetch_tool_result", content: {} }, { type: "text", text: JSON.stringify(recipe("Rolled Omelette")) }] });
  d.$("#gs-src").value = "https://example.com/omelette"; act(d, "ask");
  await tick();
  t.eq(d.$("#start h2").textContent, "Rolled Omelette is in your book", "Claude's answer is added, after a pause");
  t.eq(calls[0].url + " " + calls[0].h["x-api-key"], "https://api.anthropic.com/v1/messages sk-ant-example", "sent to Anthropic, with the key");
  t.eq(calls[1].b.messages.length, 2, "the paused turn is continued");
  t.eq(calls[0].b.messages[0].content.includes("https://example.com/omelette"), true, "with the link");
  const tryIt = async (r, src) => { go(d, "key") ; reply = () => r; d.$("#gs-src").value = src; act(d, "ask"); await tick(); return d.$("#gs-msg").textContent; };
  let said = await tryIt(ok({ stop_reason: "end_turn", content: [{ type: "text", text: '{"error": "That page needs a login."}' }] }), "x");
  t.eq(said, "That page needs a login.", "a page it can't read is explained");
  reply = () => ({ ok: false, status: 401, json: async () => ({ error: { message: "invalid x-api-key" } }) });
  act(d, "ask"); await tick();
  t.eq(d.$("#gs-msg").textContent.startsWith("That API key wasn’t accepted."), true, "so is a bad key");
  t.eq(d.w.eval("RECIPES.length"), 1, "and neither adds anything");
  act(d, "forget");
  t.eq(d.w.localStorage.getItem("recipebook.ai"), null, "the key can be removed");
  t.eq(d.$("#add-ask").classList.contains("hidden"), true, "which hides “Add it for me”");
  d.click(d.$('#start [data-who="openai"]'));
  d.$("#gs-key").value = "sk-example"; act(d, "savekey");
  reply = () => ok({ status: "completed", output: [{ type: "web_search_call" }, { type: "message", content: [{ type: "output_text", text: JSON.stringify(recipe("Egg Fried Rice")) }] }] });
  act(d, "close");
  d.$("#add-src").value = "egg fried rice"; d.click(d.$("#add-ask"));
  await tick();
  t.eq(d.$("#add-msg").textContent.startsWith("Added Egg Fried Rice"), true, "ChatGPT works too, from the everyday Add panel");
  t.eq(calls.at(-1).url + " " + calls.at(-1).h.authorization, "https://api.openai.com/v1/responses Bearer sk-example", "sent to OpenAI");

  t.section("npm run fresh, in a copy");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "recipe-book-"));
  fs.cpSync(path.join(ROOT, "src"), path.join(dir, "src"), { recursive: true });
  const run = f => execFileSync(process.execPath, [path.join(ROOT, f)], { cwd: dir, stdio: "pipe" }).toString();
  const load = () => { const w = new JSDOM(fs.readFileSync(path.join(dir, "index.html"), "utf8"), { runScripts: "dangerously", url: "https://local/", pretendToBeVisual: true }).window; return w; };
  run("fresh.mjs"); run("build.mjs");
  let e = load();
  t.eq(e.eval("RECIPES.length"), 0, "the book is empty");
  t.eq(e.document.querySelector("#start h2").textContent, "How do you want to add recipes?", "it goes straight to adding recipes");
  const data = path.join(dir, "src/recipe-data.js");
  const put = r => fs.writeFileSync(data, fs.readFileSync(data, "utf8").replace(/const RECIPES = \[[\s\S]*/, "const RECIPES = " + JSON.stringify([r]) + ";\n"));
  put({ ...recipe("Mine", "mine"), tags: [] }); run("build.mjs");
  e = load();
  t.eq(e.document.querySelectorAll(".card").length + " " + e.document.querySelector("#start").classList.contains("hidden"), "1 true", "once it has recipes, visitors just see them");
  t.eq(e.document.querySelector("#book-toggle").classList.contains("hidden"), true, "with no selection to bring in");
  put({ ...recipe("Mine", "mine"), steps: [{ text: "x", uses: ["nope"] }] });
  let why = ""; try { run("build.mjs"); } catch (x) { why = String(x.stderr); }
  t.eq(why.includes('unknown ingredient "nope"'), true, "the build stops on a broken recipe");
  let twice = ""; try { run("fresh.mjs"); } catch (x) { twice = String(x.stderr); }
  t.eq(twice.includes("Nothing was changed"), true, "running it twice can't wipe your recipes");
  fs.rmSync(dir, { recursive: true });

  t.done();
})();
