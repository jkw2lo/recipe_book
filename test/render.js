/** Cards render intact, and the meal-picker export conforms to the vocabulary. */
const fs = require("node:fs"), path = require("node:path");
const { open, runner, VOCAB, ROOT } = require("./helper");
const t = runner("render + export");
const { $, $$, click, type, w } = open();

t.section("library");
const cards = $$(".card");
t.eq(cards.length > 0, true, `cards rendered (${cards.length})`);
t.eq(cards.every(c => c.querySelector(".meta") && c.querySelector(".src")), true,
     "every card keeps its meta and source inside");
t.eq($$("button button, button a, [role=button] [role=button]").length, 0,
     "no interactive element nested in another");

t.section("search");
const titles = () => $$(".card").map(c => c.textContent);
type($("#q"), "crepes");
t.eq(titles().some(x => x.includes("Basic Crêpes")), true, "unaccented query finds Crêpes");
type($("#q"), "CRÊPES");
t.eq(titles().some(x => x.includes("Basic Crêpes")), true, "accented, upper-case query too");
type($("#q"), "");
t.eq($$(".card").length, cards.length, "clearing the search shows everything again");

t.section("search by ingredient, ranked");
const found = () => $$(".card").map(c => c.querySelector("h3").textContent);
const why = title => { const c = $$(".card").find(x => x.querySelector("h3").textContent.includes(title));
                       return c && c.querySelector(".why") ? c.querySelector(".why").textContent : ""; };
type($("#q"), "pork");
t.eq(found()[0], "Tonkatsu (Pork Katsu)", "pork in the title comes first");
type($("#q"), "rice");
const rice = found();
t.eq(rice.indexOf("Steamed Sticky Rice") < rice.indexOf("Turnip Cake (Lo Bak Go)"), true,
     "a title match outranks an ingredient match");
t.eq(why("Turnip Cake"), "Uses rice flour", "an ingredient match says which ingredient");
type($("#q"), "porkchop");
t.eq(found().join(), "Tonkatsu (Pork Katsu)", "porkchop finds 'pork loin chops'");
type($("#q"), "pork chop");
t.eq(found().join(), "Tonkatsu (Pork Katsu)", "and so does 'pork chop'");
type($("#q"), "eggs");
t.eq(found().includes("Basic Crêpes"), true, "plural query finds the ingredient");
type($("#q"), "gochugaru tteokbokki");
t.eq(found().join(), "Tteokbokki (Spicy Rice Cakes)", "every word must match somewhere");
type($("#q"), "drinks");
t.eq(found().includes("Thai Iced Tea (ชาเย็น)"), true, "type names are searchable");
type($("#q"), "");
// The word-start rule, on made-up ingredients the real book doesn't have.
const fake = (name) => JSON.stringify({ title: "Test", cuisine: "Test", tags: [], source: { site: "x" }, time: { active: 1, passive: 0, cook: 0 },
  ingredients: [{ name }] });
const hit = (name, q) => w.eval(`matchRecipe(${fake(name)}, words(${JSON.stringify(q)})) !== null`);
t.eq(hit("Pork shoulder", "pork"), true, "whole word");
t.eq(hit("Porkchops", "pork"), true, "start of a run-together word");
t.eq(hit("Somerandomporkword", "pork"), false, "NOT the middle of a word");
t.eq(hit("Eggplant", "eggs"), false, "eggs doesn't find eggplant");
t.eq(hit("Prawns", "shrimp"), true, "synonyms: shrimp finds prawns");
t.eq(hit("Pork loin chops", "porkchop"), true, "run-together query, split");
t.eq(hit("Porkchop", "pork chop"), true, "split query, run together");

t.section("meal-picker export");
click($("#dl-picker"));
const p = JSON.parse($("#export-text").value);
fs.writeFileSync(path.join(ROOT, "whats-cooking.json"), JSON.stringify(p, null, 2));
const NF = new Set(p.newIngredients.filter(n => n.list === "fresh").map(n => n.id));
const NP = new Set(p.newIngredients.filter(n => n.list === "pantry").map(n => n.id));
const bad = [];
p.recipes.forEach(r => {
  r.perishables.forEach(e => {
    if (!VOCAB.fresh.has(e.id) && !NF.has(e.id)) bad.push(`${r.name} fresh:${e.id}`);
    (e.substitutes || []).forEach(s => {
      if (!VOCAB.fresh.has(s) && !NF.has(s)) bad.push(`substitute crosses line ${e.id}->${s}`);
    });
  });
  r.pantry.forEach(e => {
    if (!VOCAB.pantry.has(e.id) && !NP.has(e.id)) bad.push(`${r.name} pantry:${e.id}`);
    (e.substitutes || []).forEach(s => {
      if (!VOCAB.pantry.has(s) && !NP.has(s)) bad.push(`substitute crosses line ${e.id}->${s}`);
    });
  });
});
t.eq(p.recipes.length, cards.length, "export covers every recipe");
t.eq(bad.length ? bad.join(" | ") : "PASS", "PASS", "every id known, fresh/pantry line intact");
t.eq(p.recipes.every(r => ["meal", "side", "dessert"].includes(r.mealType)), true, "mealType within enum");
t.eq($("#export-count").textContent.includes("UNCLASSIFIED"), false, "nothing unclassified");
t.note(`${p.newIngredients.length} ingredients proposed for the picker's vocabulary`);

t.section("shared catalogue");
const cat = JSON.parse(w.localStorage.getItem("recipebook.catalog.v1"));
t.eq(cat.count, p.recipes.length, "catalogue published for sibling apps");
t.eq(cat.recipes.every(r => typeof r.minutes.active === "number"), true, "hands-on time on every entry");

t.done();
