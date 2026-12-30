#!/usr/bin/env node
/**
 * Inlines src/recipe-data.js into src/shell.html to produce index.html.
 * Also writes recipes.json, which other people's books read to open this one.
 * index.html is committed so GitHub Pages can serve it directly with no build step.
 */
import { readFileSync, writeFileSync } from "node:fs";

const MARKER = "/*__RECIPE_DATA__*/";
const shell = readFileSync("src/shell.html", "utf8");
const data  = readFileSync("src/recipe-data.js", "utf8");

if (!shell.includes(MARKER)) {
  console.error(`build failed: ${MARKER} not found in src/shell.html`);
  process.exit(1);
}

// A mistake in the data would leave a blank page, so catch it here.
const problems = [];
let recipes = [], owner = "";
try { [recipes, owner] = new Function(`${data}\nreturn [RECIPES, OWNER];`)(); } catch (e) { problems.push(`recipe-data.js: ${e.message}`); }
recipes.forEach((r, i) => {
  const name = r.id || `recipe ${i + 1}`;
  ["id", "title", "source", "cuisine", "servings", "time", "ingredients", "steps"].forEach(k => { if (!r[k]) problems.push(`${name}: no ${k}`); });
  if (recipes.findIndex(x => x.id === r.id) !== i) problems.push(`${name}: id used twice`);
  const keys = new Set((r.ingredients || []).map(x => x.key));
  (r.steps || []).forEach((s, n) => (s.uses || []).forEach(k => { if (!keys.has(k)) problems.push(`${name} step ${n + 1}: unknown ingredient "${k}"`); }));
});
if (problems.length) { console.error("build failed:\n  " + problems.join("\n  ")); process.exit(1); }

const out = shell.replace(MARKER, () => data);
writeFileSync("index.html", out);
// The same recipes as data, so a friend can open this book from its web address. One per line, for readable diffs.
writeFileSync("recipes.json", `{"kind":"recipebook-book","version":1,"by":${JSON.stringify(owner)},"recipes":[\n${recipes.map(r => JSON.stringify(r)).join(",\n")}\n]}\n`);

console.log(`built index.html and recipes.json — ${(out.length / 1024).toFixed(0)} KB, ${recipes.length} recipes`);
