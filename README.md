# Recipe Book

A single-file recipe book that normalises recipes from any site: ads and life stories stripped,
ingredients bound to the step that actually uses them, and **honest timing**.

No framework, no build dependencies at runtime — `index.html` is completely self-contained and
works offline by double-clicking it.

## Why the timings differ from the source

Most recipe sites report a total that quietly omits waiting time. Every recipe here splits it three ways:

| field | meaning |
|---|---|
| `active` | hands-on minutes |
| `passive` | waiting you can't do anything during — marinating, rising, chilling, resting |
| `cook` | oven, stove or fryer time |

`claimed` records what the source says. When reality exceeds the claim by more than 20%, the recipe
page shows a note explaining the gap. Some real examples from the current book:

| recipe | source claims | actually |
|---|---|---|
| Tonkatsu | 30 min | 1 hr 8 min (15-min panko soak + breading rest) |
| Zaru soba | 15 min | 55 min (dipping sauce must cool) |
| Matcha cookies | 35 min | 2 hr 50 min (2-hour chill, listed on the same card) |
| Shokupan (yudane) | 2 hr 30 min | ~11 hr (8-hour overnight yudane, excluded by the source's own footnote) |

Sites that break waiting out as its own field — Jamie Oliver, My Korean Kitchen, Sally's Baking —
turn out to be accurate. The ones reporting a single "Total" are where the time disappears.

## Features

- **Search by ingredient.** Type `pork` and anything that uses pork shows up. Recipes with it in
  the title come first, then ingredient matches, each card saying what matched ("Uses pork loin
  chops"). A query word matches a word that *is* it or *starts* with it: `pork` finds "pork chop" and
  "porkchop", not a word with "pork" buried in the middle. Plurals fold (`eggs` finds "egg"), a few
  synonyms are built in (shrimp/prawn, cilantro/coriander…), and run-together words work both ways
  (`porkchop` finds "pork loin chops"). Press `/` to search, `Enter` to open the top result, `Esc` to clear.
- **Quick filters.** One cuisine and one type at a time (Drinks, Soups & stews, Baked, Desserts,
  30 min or less…), combinable with each other and the search. Types come from the tags, so imported
  recipes fall into them too. The counts follow the search, and greyed-out pills would find nothing.
- **Menu planner.** Press *＋ Menu* on several recipes and the *Menu* button turns them into one meal:
  - *Ingredients* is one list of everything to get out, by where it's kept, at the servings you've set.
    The same thing under different names is added up ("Garlic clove" and "Minced garlic"), with each
    dish's share beside it. Tick things off as you find them; needing more of something unticks it.
  - *Cook* merges every step into one order, planned backwards from when you want to eat. Each step is
    split into the minutes that need your hands and the minutes it runs by itself, so one dish's rising
    or baking is filled with another's chopping. It tries about a hundred orders and keeps the one
    that starts latest with the least hot food standing around, then moves prep that keeps into any
    gaps. Similar prep is put together across dishes where nothing suffers for it: all the chopping
    while the board is out, vegetables before raw meat, then the sauces and dry mixes, each with one list of what it takes. It assumes one cook and one oven: dishes needing
    different heats take turns. The next step is shown large, with its amounts, a timer, what's going
    on meanwhile, and a button to re-time everything if you're running late. On a tablet or computer that card
    keeps the same height on every step, so its buttons don't move; a long step scrolls inside it. Below it is the whole
    order, as columns (one per recipe, time running down, like a Gantt chart) or as a list.
  - *Menu card* sets the dishes like a restaurant's, in eight styles (Bistro, Tasting menu, Garden, Modern, Izakaya,
    Chalkboard, Diner, Dim sum slip), as a page to print or a phone menu
    to share by link. The menu is carried in the link itself; nothing is uploaded.
- **Tablet mode.** One full-width screen at a time with the filters first: every button is at least
  44px, the search field folds behind a button, and a bar with the count and the filters that are on
  sticks to the top as you scroll. Going back from a recipe returns you to your place in the list. It
  turns itself on for touch screens of tablet size; the *Tablet* button overrides that either way.
- **Hide the greeting.** On a desktop, *Hide »* gives the list the whole window. Recipes still open
  beside it, and the *Ideas* tab on the right edge brings the greeting back.
- **Your activity.** Every recipe you open, search you settle on, and feature you use (timers,
  efficient view, scaling, printing…) is logged in this browser. *📊 My activity* turns it into a
  month, year or all-time review: recipes opened, cooking days, most opened, cuisines, types, time of
  day, first-timers and never-opened. Below that, for deciding what to build next: searches that found
  nothing, top searches, how recipes get opened, and which features get used. In December (and early
  January) the welcome pane offers the year in review. Nothing is sent anywhere; the log is in the
  backup, can be exported as JSON, and can be cleared.
- **Two views.** *Full* gives the source's complete instructions; *Efficient* gives one concise line
  per step with its ingredients attached — for when you know the recipe and need reminders, not prose.
- **Components.** Recipes split into the parts you actually make (Dough / Filling / Frying), with
  ingredients and steps grouped under each.
- **Scaling.** Change the servings and every quantity recalculates, formatted as real fractions.
- **Pan size.** Recipes that depend on the pan (shokupan) offer a pan picker that rescales on top of servings.
- **US / metric**, one system at a time.
- **Start cooking.** One step at a time, filling the window. The notes come first, as a reminder; × stops one
  coming up again (it stays in the recipe, where you can turn it back on). Then each step shows its amounts and a bar
  counting down its estimate plus some time to read and fetch things, and moves on by itself when the bar runs out.
  Scroll down (or swipe up) to move on early, up to go back, tap to pause. A step with waiting, baking or pan time has a timer
  instead, which starts only when you press it, and beeps when it's done. You can scroll on while it runs: a step
  that needs it holds until it's done. Move on to a step that needs it straight away and the timer is skipped, with an Undo. After a wait of more than 5 minutes the next step stays paused until
  you're back. Turning the oven on isn't a step: it's a line on whichever step leaves it time to heat. Steps done in batches
  go round together, batch by batch. It keeps the screen awake.
- **Step timers.** The time badge on any step starts a countdown in a floating dock. Several run at
  once, they survive a reload, and they chime when done.
- **Cook mode.** A *Keep screen awake* toggle (☼) on each recipe holds the screen on while your hands are
  covered in flour. It re-acquires the lock when you come back from another app (browsers drop it when
  the tab is hidden), releases when you leave the recipe, and hides itself where the API doesn't exist.
- **Your recipes or a head start.** A new visitor chooses between Jen's selection and an empty book, and can switch
  later with the button at the bottom of the list; their own recipes stay either way. Starting fresh leads into a
  walkthrough of the ways to add recipes, which is also behind *Show me how to add recipes*.
- **Friends' books.** Open a friend's book from a file or from the web address of a copy they've published, search and
  read it apart from your own, and add the recipes you like. They keep the credit to the original site and say whose
  book they came from. *Share my recipes* saves yours as a file: recipes only, never notes, favourites or activity.
  Published books are checked for changes each time you open them. Books on the shelf aren't in the backup; recipes
  you added from them are.
- **Add recipes with any AI.** Generate a prompt, paste the JSON back, import. Or save an Anthropic or OpenAI API key
  and *Add it for me* looks the recipe up and adds it in one go.
- **Exports.** PDF (per recipe or whole book), a full JSON catalogue, and a fridge-oriented
  meal-picker format with canonical ingredient ids.
- **Backup and restore.** Favourites, your notes, servings, crossed-off steps, removals, imported
  recipes and your activity exist only in your browser's `localStorage`. *Back up my data* writes all of it to a JSON
  file; restoring **merges** rather than overwrites, and is safe to run twice.

## Structure

```
src/shell.html       markup, styles and all behaviour; contains the /*__RECIPE_DATA__*/ marker
src/recipe-data.js   the recipes — the only file you edit to add one by hand
build.mjs            checks the recipes and inlines them into the shell
recipes.json         built output: the same recipes as data, read when someone opens this book by its address
fresh.mjs            empties the book, for a copy that holds only your own recipes
AGENTS.md            how an AI agent (Claude Code, Codex) should add a recipe; CLAUDE.md points to it
index.html           built output, committed so GitHub Pages can serve it directly
test/                jsdom tests: render + search + export, timers, import, backup + wake lock, activity, menu, step by step, getting started, friends' books
```

## Build and test

```bash
npm install     # jsdom, for tests only
npm run build   # src/ -> index.html
npm test        # nine suites
npm run check   # build then test
```

`index.html` is committed deliberately: GitHub Pages needs it, and it means anyone can open the file
without Node installed. CI rebuilds and fails if the committed copy is stale.

## Publishing on GitHub Pages

Push, then **Settings → Pages → Source: Deploy from a branch → `main` / root**. Because `index.html`
sits at the repository root, the site is live with no workflow required.

## Adding a recipe

**In the app** — click *＋ Add a recipe* at the bottom. Paste a link, copy the generated prompt into
any AI tool, paste the JSON back. Imported recipes are stored in your browser, not in this repo.

**In the repo** — append an object to `src/recipe-data.js` and run `npm run build`. This is the route
to take if you want the recipe committed and shared.

**With an API key** — the walkthrough's *Add an API key* stores a key in this browser (`recipebook.ai` in
`localStorage`, never in backups or exports) and calls Anthropic or OpenAI straight from the page, which looks the
recipe up with its own web tools. The default models are in `AI` in `src/shell.html`.

**With an AI agent** — open the project in Claude Code or Codex and ask, e.g. *add pork katsu from justonecookbook*.
`AGENTS.md` tells it how.

### Making your own copy

Fork or download the project and run `npm run fresh`. That empties `src/recipe-data.js`, sets `STARTER = null` so
visitors aren't offered a selection to start from, and keeps the original recipes in `src/starter-recipes.js`.
Put your name in `OWNER` there: friends who open your book by its address see it. Commit `recipes.json` along with
`index.html`, or they'll get the previous version.

### Schema

```js
{
  id: "kebab-case-unique",
  title: "Recipe Name",
  source: { site: "Site", url: "https://…", author: "" },
  cuisine: "Japanese",
  tags: ["dessert", "baking"],
  servings: { base: 4, unit: "servings", min: 2, max: 12 },
  sizes: [ { id: "std", label: "1.5-kin", factor: 0.91, note: "…" } ],  // optional pan picker; omit if none
  time:     { active: 25, passive: 30, cook: 20 },   // minutes, split honestly
  claimed:  45,                                      // what the source says; omit if none
  components: [ { id: "dough", label: "Dough" } ],   // omit if the recipe has no parts; a part can be
                                                     // `optional: true`, or `instead: true` for an either/or version
  ingredients: [
    { key: "flour", comp: "dough", name: "All-purpose flour",
      us: { qty: 2, unit: "cups" }, metric: { qty: 240, unit: "g" },
      note: "weigh it", optional: false, scalable: true }
  ],
  steps: [
    { comp: "dough", text: "Short imperative line.",       // shown in Efficient view
      detail: "The full instruction.",                     // shown in Full view
      tip: "a warning or failure mode",
      uses: ["flour"],                                     // ingredient keys added AT this step
      mins: 5, passive: false,
      free: 0,                                             // optional: minutes of `mins` it runs unattended
      rounds: 4,                                           // optional: batches at base servings; `mins` is then ONE batch
      after: [1, 3],                                       // optional: steps it really waits for, counting from 1
      ahead: true }                                        // optional: is this prep that keeps until it's needed?
  ],
  notes: ["Longer observations."]
}
```

`uses` is the field that earns its keep: it's what lets a step display `240 g flour` beside itself
instead of making you scroll back to a list. List a key only at the step where it first goes in.

`free` is only for the menu planner, which otherwise works it out from the text ("Bake 40 min" leaves
your hands free, "Fry in batches" doesn't). Set it when that guess is wrong.

`rounds` is for anything cooked a batch at a time. The step then reads "3 min × 4", its timer times one
batch, and the number of batches follows the servings.

`after` is what lets the planner overlap work inside one recipe. A step is assumed to need the one
before it; give `after` when that isn't so, such as `[]` for a sauce you can mix at any time. Steps are
numbered in the order they're written here, starting from 1.

`ahead` settles whether a step is prep the planner may do early and put beside other dishes' prep. It
normally tells from the words (chopping an onion is, slicing a baked loaf isn't). Set `false` for
something that shouldn't stand, like a batter with its baking powder in. Keep knife work, mixing and
cooking in separate steps, so that the chopping for several dishes can be done together.

**Component order is execution order.** If one part must exist before another uses it, put it first —
otherwise the grouped view will tell you to dredge a cutlet you haven't seasoned yet.

## Testing

`test/render.js` also validates the meal-picker export against a fixed ingredient vocabulary: every id
must be known, and nothing may cross the fresh/pantry line. That check has caught real bugs — an
ingredient silently renamed by a normaliser, and a substitute pointing at the wrong side.

`test/activity.js` covers what gets logged (and what's deduplicated: reopening a recipe within 30
minutes is one cook, tapping + five times is one change of servings), the quick filters, and the
review's numbers against a fixed history.

## Activity log

`store.log` is an array of `{ t, e, … }` events, oldest first, capped at 20 000:

| `e` | fields | logged when |
|---|---|---|
| `open` | `id`, `via` (list, search, idea, surprise, stats, menu, book), `q` if found by search | a recipe opens; not again for the same recipe within 30 min |
| `search` | `q`, `n` (results) | you pause on a search for 1.5 s, or open a result |
| `filter` | `k` (cuisine, cat, tab, sort), `v` | a quick filter, tab or sort is chosen |
| `use` | `f`, `id`, sometimes `mins` / `n` / `v` | a feature is used: `timer`, `step`, `scale`, `pan`, `units-metric`, `view-eff`, `note`, `fav`, `wake`, `pdf-recipe`, `pdf-book`, `export-json`, `export-picker`, `backup`, `import`, `remove`, `restore`, `shuffle`, `textsize`, `tablet`, `follow`, `menu-add`, `menu-cook`, `menu-card`, `menu-print`, `menu-share`, `stats`, `book`, `guide`, `ask-ai`, `book-open`, `book-add`, `book-share` |

*Export activity (JSON)* writes the log with a title for every recipe id, ready to analyse elsewhere.

`test/backup.js` runs the wake lock twice: once under plain jsdom, which has no `navigator.wakeLock`
and so stands in for a browser without the API, and once with a stub injected, to prove the lock is
requested on press and released on leaving the recipe.

## Licence

[MIT](LICENSE) © 2026 Jennifer Lo.
