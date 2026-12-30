#!/usr/bin/env node
/**
 * Empties the book, for a copy of this project that should hold only your own recipes.
 * The recipes that came with it move to src/starter-recipes.js, which nothing loads.
 */
import { existsSync, renameSync, writeFileSync } from "node:fs";

const DATA = "src/recipe-data.js", KEPT = "src/starter-recipes.js";
if (existsSync(KEPT)) {
  console.error(`Already done: the starter recipes are in ${KEPT}. Nothing was changed.`);
  process.exit(1);
}
renameSync(DATA, KEPT);
writeFileSync(DATA, `/* Your recipes. See "Schema" in README.md; run \`npm run build\` after a change. */
const OWNER = "";       // your name, shown when a friend opens your book from its web address
const STARTER = null;   // these recipes are the book itself, not a selection to start from

const RECIPES = [
];
`);
console.log(`Your book is empty. The recipes it came with are kept in ${KEPT}.`);
