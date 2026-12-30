# Working on this recipe book

One self-contained page, `index.html`, built from `src/`. Never edit `index.html` or
`recipes.json` by hand: `npm run build` writes both, and both get committed.

## "Add pork katsu from justonecookbook"

1. Find and read the actual recipe page. If you can't read it, say so; don't write a recipe from memory.
2. Append it to `RECIPES` in `src/recipe-data.js`, following **Schema** in `README.md`. Read one or two
   recipes already there (or in `src/starter-recipes.js`) for the style.
   - Split the time honestly: `active`, `passive` (waiting) and `cook`. Their own total goes in `claimed`.
   - `uses` lists an ingredient only at the step where it first goes in.
   - Give both US and metric amounts, and a unique `id` like `tonkatsu-justonecookbook`.
3. Run `npm run build`. It stops and says what's wrong if a recipe is broken.
4. Tell the user where the real time differs from what the site claims.

## "Start fresh" / "only my own recipes"

`npm run fresh` empties the book and keeps the recipes it came with in `src/starter-recipes.js`.
It needs Node, but no `npm install`. Then ask for their name and put it in `OWNER` in `src/recipe-data.js`:
friends see it when they open the book from its web address.

## Changing the app itself

Edit `src/shell.html`, then `npm install` once and `npm run check`. The tests use the starter
recipes, so they fail in a book that has been emptied; that isn't a bug in the recipes.
