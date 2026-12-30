/** Friends' books: opening a file or a web address, reading, adding, and sharing your own. */
const fs = require("node:fs"), path = require("node:path");
const { open, runner, ROOT } = require("./helper");
const t = runner("friends' books");
const tick = () => new Promise(r => setTimeout(r, 20));
const LS = "recipebook.v2", SHELF = "recipebook.shelf";
const recipe = (title, extra) => ({ title, cuisine: "Thai", tags: [], source: { site: "Mina's kitchen", url: "https://example.com/" + title.replace(/\W/g, "") },
  servings: { base: 2, unit: "bowls" }, time: { active: 5, passive: 0, cook: 5 }, ingredients: [{ key: "a", name: "Coconut milk", us: { qty: 1, unit: "cup" } }],
  steps: [{ text: "Simmer it.", uses: ["a"], mins: 5 }], ...extra });
const book = (recipes, extra) => JSON.stringify({ kind: "recipebook-book", version: 1, id: "mina1", by: "Mina", recipes, ...extra });
const put = (a, text) => { a.w.__t = text; try { return a.w.eval("opened(shelve(readBook(__t))); ''"); } catch (e) { return e.message; } };
const rows = a => a.$$("#bk-list .bk-t b").map(x => x.textContent);
const err = (a, text) => { a.w.__t = text; return a.w.eval("(() => { try { readBook(__t); return ''; } catch (e) { return e.message; } })()"); };

(async () => {
  t.section("recipes travel whole");
  const a = open();
  const lost = a.w.eval(`(() => { const bad = [];
    const cmp = (x, y, at) => Object.keys(x).forEach(k => { if (k === "id" && !at.includes(".")) return;
      if (x[k] && typeof x[k] === "object") return y && y[k] ? cmp(x[k], y[k], at + "." + k) : bad.push(at + "." + k);
      if (x[k] !== (y && y[k]) && !(x[k] === false && !y[k])) bad.push(at + "." + k); });
    JSON.parse(JSON.stringify(RECIPES)).forEach(r => cmp(r, normaliseImported(r).recipe, r.id)); return bad.join(); })()`);
  t.eq(lost, "", "nothing in any recipe is dropped on the way to someone else's book");

  t.section("opening a file");
  const mine = a.$$(".card").length;
  a.click(a.$("#shelf-toggle"));
  put(a, book([recipe("Tom Kha"), recipe("Mango Rice")]));
  t.eq(a.$("#shelf h2").textContent, "Mina’s recipes", "opens under its owner's name");
  t.eq(rows(a).join(), "Mango Rice,Tom Kha", "lists the recipes");
  t.eq(a.$$(".card").length, mine, "and keeps them out of yours");
  a.type(a.$("#bk-q"), "kha");
  t.eq(rows(a).join(), "Tom Kha", "search works inside it");
  a.click(a.$("#bk-list .bk-t"));
  t.eq(a.$(".bk-read").textContent.includes("Simmer it."), true, "a recipe can be read before adding");

  t.section("adding a recipe");
  a.click(a.$("[data-take]"));
  t.eq(a.$$(".card").length, mine + 1, "it's in your book");
  t.eq(a.$("#bk-list .addm").textContent, "✓ In my book", "and marked as such");
  a.click(a.$("#toast-undo"));
  t.eq(a.$$(".card").length + " " + a.w.eval("store.custom.length"), mine + " 0", "undo takes it out again");
  a.click(a.$("[data-take]")); a.click(a.$("[data-mine]"));
  t.eq(a.$("#d-title").textContent, "Tom Kha", "opens as yours");
  t.eq(a.$("#d-by").textContent.endsWith("from Mina"), true, "saying whose book it came from");
  a.click(a.$("#d-remove"));
  a.click(a.$("#shelf-toggle")); a.click(a.$("[data-bk]")); a.click(a.$('[data-take][aria-label$="Tom Kha"]'));
  t.eq(a.w.eval("store.custom.length + ' ' + store.hidden.length"), "1 0", "adding one you removed restores it instead of doubling it");

  t.section("a newer copy, a reload, and taking it off the shelf");
  put(a, book([recipe("Tom Kha"), recipe("Mango Rice"), recipe("Larb")]));
  t.eq(a.w.eval("shelf.length") + " " + rows(a).length, "1 3", "a newer file replaces the older one");
  const again = open({ beforeParse(w) { [LS, SHELF].forEach(k => w.localStorage.setItem(k, a.w.localStorage.getItem(k))); } });
  t.eq(again.w.eval("shelf[0].recipes.length"), 3, "the shelf survives a reload");
  t.eq(a.w.eval("JSON.stringify(backupPayload())").includes("Mango Rice"), false, "it isn't in the backup");
  a.click(a.$('[data-bkdo="drop"]'));
  t.eq(a.w.eval("shelf.length") + " " + a.$$(".card").length, "0 " + (mine + 1), "closing the book leaves what you added");
  a.click(a.$("#toast-undo"));
  t.eq(a.w.eval("shelf.length"), 1, "with an undo");

  t.section("files that aren't books");
  t.eq(err(a, "<html>").includes("isn’t a shared recipe book"), true, "not JSON");
  t.eq(err(a, "null").includes("isn’t a shared recipe book"), true, "nothing in it");
  t.eq(err(a, a.w.eval("JSON.stringify(backupPayload())")).includes("backup"), true, "a backup");
  t.eq(err(a, a.w.eval("JSON.stringify({ recipes: exportPayload() })")).includes("no steps"), true, "the short export");
  const x = '"><img src=x onerror=1>';
  put(a, book([recipe("Evil" + x, { id: x, cuisine: x, tags: [x], source: { site: x, url: "javascript:alert(1)", author: x }, servings: { base: 2, unit: x }, components: [{ id: x, label: x }],
    sizes: [{ id: x, label: x, factor: 1, note: x }], notes: [x], ingredients: [{ key: x, comp: x, name: x, note: x, us: { qty: 1, unit: x } }], steps: [{ comp: x, text: x, tip: x, uses: [x], mins: 3 }] })], { by: x, id: "evil" }));
  a.click(a.$("#bk-list .bk-t")); a.click(a.$("[data-take]"));
  const bad = () => a.$$("img").length + a.$$('[href^="javascript"]').length;
  t.eq(bad(), 0, "markup in a stranger's file is shown as text");
  a.click(a.$("[data-mine]"));
  t.eq(bad(), 0, "also once it's in your book");
  a.click(a.$("#d-menu")); a.w.eval("['dishes','ings','cook','card'].forEach(x => { openMenu(x); if (document.querySelectorAll('img').length) throw new Error(x); })");
  t.eq(bad(), 0, "and on a menu");

  t.section("web addresses");
  const at = s => a.w.eval(`bookAddress(${JSON.stringify(s)})`);
  const want = "https://mina.github.io/recipe_book/recipes.json";
  ["mina.github.io/recipe_book", "https://mina.github.io/recipe_book/", "https://mina.github.io/recipe_book/index.html#menu=x", "https://github.com/Mina/recipe_book", want]
    .forEach(s => t.eq(at(s), want, s));
  t.eq(at("http://mina.example/book") + " " + at("javascript:alert(1)") + " " + at("not an address"), "null null null", "anything else is refused");
  let serve = () => ({ ok: true, text: async () => book([recipe("Pad Thai")]) }), asked = [];
  const b = open({ beforeParse(w) { w.fetch = async (u, o) => { asked.push([u, o.credentials]); return serve(); }; } });
  const go = async s => { b.click(b.$("#shelf-toggle")); b.$("#bk-url").value = s; b.click(b.$('[data-bkdo="url"]')); await tick(); };
  await go("mina.github.io/recipe_book");
  t.eq(rows(b).join() + " " + asked[0].join(), "Pad Thai " + want + ",omit", "a published book opens");
  serve = () => ({ ok: true, text: async () => book([recipe("Pad Thai"), recipe("Satay")]) });
  b.click(b.$('[data-bkdo="up"]')); b.click(b.$("[data-bk]")); await tick();
  t.eq(rows(b).join(), "Pad Thai,Satay", "and is brought up to date when you come back to it");
  serve = () => { throw new TypeError("offline"); };
  b.click(b.$('[data-bkdo="up"]')); b.click(b.$("[data-bk]")); await tick();
  t.eq(rows(b).length + " " + b.$("#bk-msg").textContent.startsWith("Couldn’t check for changes"), "2 true", "offline, the last copy still opens");
  serve = () => ({ ok: false, status: 404 });
  await go("nobody.github.io/x");
  t.eq(b.$("#bk-msg").textContent.startsWith("There’s no recipe book to open"), true, "an address with no book says so");

  t.section("this book, published");
  const c = open();
  put(c, fs.readFileSync(path.join(ROOT, "recipes.json"), "utf8"));
  t.eq(c.$("#shelf h2").textContent + " " + rows(c).length, "Jen’s recipes " + c.w.eval("RECIPES.length"), "recipes.json opens as Jen's, with every recipe");
  t.eq(c.$$("[data-take]").length, 0, "all already in the book of someone who has the selection");

  t.section("picking from the selection after starting fresh");
  const f = open({ newcomer: true });
  f.click(f.$('[data-go="fresh"]')); f.click(f.$('[data-go="shelf"]')); f.click(f.$('[data-bk="starter"]'));
  const all = rows(f).length;
  f.click(f.$("[data-take]"));
  t.eq(f.$$(".card").length, 1, "one recipe, not all of them");
  f.click(f.$("#book-toggle"));
  t.eq(f.$$(".card").length, all, "bringing in the rest later doesn't double it");

  t.section("sharing yours");
  const s = open();
  s.w.__r = JSON.stringify(recipe("My Curry")); s.w.eval("importRecipes(__r); store.mynotes[store.custom[0].id] = 'secret'; save()");
  s.click(s.$("#shelf-toggle"));
  t.eq(s.$("#bk-share").textContent, "Save 1 recipe to a file", "only your own by default");
  s.$("#bk-with").checked = true; s.$("#bk-with").dispatchEvent(new s.w.Event("change", { bubbles: true }));
  t.eq(s.$("#bk-share").textContent, `Save ${s.w.eval("RECIPES.length")} recipes to a file`, "or with the selection");
  const file = s.w.eval("JSON.stringify(sharePayload(shareable().own, 'Mina'))");
  t.eq(/secret|"via"|"imported"/.test(file), false, "no private notes in it");
  put(c, file);
  t.eq(c.$("#shelf h2").textContent + ": " + rows(c).join(), "Mina’s recipes: My Curry", "and a friend can open it");

  t.done();
})();
