# Nat's Projects wiki
Static site with one optional Python step. Open `index.html` or host the folder as is (GitHub Pages works).
## Run it locally
Some features use `fetch`, so serve the folder instead of double-clicking the files.
```
python -m http.server 8000
```
Then open `http://localhost:8000`.
## Folder layout
- `index.html`: home page with three categories (Datapacks / Mods, Plugins, In development), a search box, category buttons and a Minecraft version filter
- `changelog.html`, `compatibility.html`, `getting-started.html`: the other pages of the top level
- `datapacks/`: one page per datapack
- `plugins/`: one page per plugin, `template.html` is the starting point
- `data/projects.json`: every project in one file, see Build and check
- `tools/`: `build.py`, `check_site.py` and `jsonfmt.py`
- `styles/`: `base`, `theme`, `navbar`, `cards`, `wiki`, `changelog`, `plugins`, `home`, `select`, `dialog`, `nyxglow-demo`, `responsive`, `animations`, plus `smelting`, `crafting` and `brewing` for recipe grids
- `js/`: `home.js` (home filters), `wiki.js` (copy-to-clipboard and the "On this page" menu), `recipe-search.js`, `live-info.js` and `live-overrides.js`, `plugins.js` and `plugins-data.js`, `changelog*.js`, `select.js`, `dialog.js` and `dialogs-data.js`, `nyxglow-demo.js` and `nyxglow-demo-data.js`, and the recipe scripts
- `images/`: project images, `images/item/` holds the item icons used in recipes
- `sitemap.xml` and `robots.txt`: written by the build
## Build and check
- `python tools/build.py` reads `data/projects.json` and rewrites what depends on it: the project cards and the version filter of the home page, the Related projects sections, the Heal comparison table, `compatibility.html`, `getting-started.html`, `js/plugins-data.js`, `sitemap.xml`, `robots.txt`, the navigation and footer links of every page, the share tags (Open Graph and canonical) and the Modrinth button of project pages. It is safe to run as many times as you want.
- `python tools/check_site.py` looks for broken links and anchors, missing files, duplicate ids, ids that look like a typo, project names copied from another page, and the house rules below. It exits with code 1 when it finds an error.
- `python tools/jsonfmt.py` rewrites `data/projects.json` in its standard format.
- The address of the site is `site.base` in `data/projects.json`. It is used for the share tags and the sitemap.
## data/projects.json
- `site`: name, base address and default share image
- `versions`: the columns of the compatibility page and the options of the home filter. `value` is the version used for the comparison, `label` is what people read.
- `projects`: one object per project
- `id`: same as the page file name and the id in `js/changelog-sources.js`
- `name`, `description`, `image` (card image), `ogImage` (optional PNG used when `image` is an SVG)
- `kind`: `datapack`, `plugin` or `dev` (In development)
- `page`: path of the page, empty when there is none yet
- `min` and `max`: first and last supported Minecraft version, for example `1.21.9` and `26.4.1`. An empty `max` means no upper limit.
- `related`: ids shown in the Related projects section
- `slug`: Modrinth slug, kept in sync with `js/changelog-sources.js`
- `status` (cards of projects in development) and `platform` (plugins)
- `compare`: only for the Heal packs, the three values of the comparison table
## House rules
- All text is in English.
- No comments and no blank lines in any delivered file (HTML, CSS, JS, JSON, Markdown).
- Indent with tabs.
- All text uses Rubik, with IBM Plex Mono for code. Fonts are loaded from Google Fonts in each page head. Without internet the pages fall back to system fonts.
- The navigation bar holds Home and Changelog. Getting started, Compatibility, Server and Report issues are in the footer.
## Add a new datapack
1. Copy the closest existing page in `datapacks/` and rename it. Use `coals-to-gunpowder.html` or `better-furnaces.html` for smelting recipes, `better-crafts.html` for crafting and `better-brewings.html` for brewing. Use `speed-paths.html` for a page without recipes.
2. Replace the title, description, info box, sections and images. Check the page for text left over from the page you copied, `tools/check_site.py` warns about project names.
3. Add the project to `data/projects.json` and run `python tools/build.py`. The card, related lists, compatibility table and sitemap are updated.
4. Add the project to `js/changelog-sources.js` with its Modrinth slug, otherwise its changelog, live info and download button stay empty, and to `js/changelog-big.js` (see Changelog).
## Recipe markup
- Smelting: `<bf-recipe><bf-smelt><img src="input.png"><img></bf-smelt><bf-result><img src="output.png"></bf-result></bf-recipe>`
- Crafting: `<bc-recipe><bc-craft>` with 9 `<img>` cells, then `<bc-result>`
- Brewing: `<bb-recipe label="..." time="...">` with one `<bb-brew>` holding the ingredient `<img>` and three `<bb-cycle>` bottles, see `better-brewings.html`
- Add a `count="2"` attribute on `<bf-result>` or `<bc-result>` to show a stack size.
- Wrap each group in `<details class="recipe-group">` with a `<summary>`.
- Animated item groups are GIF files in `images/item/tags/`, 128 px, 400 ms per frame.
## Recipe search
`js/recipe-search.js` adds a search box to the Recipes section of every page with 6 recipes or more. It searches the file names of the item icons (`iron_ingot.png` is found with `iron`). Add the script after `wiki.js`.
## Add a plugin
1. Copy `plugins/template.html` to `plugins/<id>.html`. Replace `data-project="my-plugin"` with the plugin id. Edit every section and remove the sections you do not need. Remove the `noindex` meta tag.
2. Add the plugin to `data/projects.json` with `"kind": "plugin"`, a `platform` and an `image` (an SVG also needs a PNG in `ogImage`), then run `python tools/build.py`. It writes `js/plugins-data.js`, so do not edit that file by hand.
3. Add it to `js/changelog-sources.js` with `group: "Plugins"` and the loaders to read, for example:
```
{ slug: "my-plugin", id: "my-plugin", badge: "My Plugin", group: "Plugins", loaders: ["paper", "spigot", "bukkit"] }
```
4. The card shows in the Plugins section of the home page and the empty message hides itself.
## NyxGlow menu demo
The Try the menu section of `plugins/nyxglow.html` is an interactive copy of the plugin menu. `js/nyxglow-demo-data.js` holds the layout (`gui.yml`), the default glows, the texts and the messages. `js/nyxglow-demo.js` draws it, `styles/nyxglow-demo.css` styles it. When the plugin changes its default menu or glows, update the data file.
## Dialog menus
The Menu section of Speed Paths, Better Crafts and Villagers Tasks is an interactive copy of the in-game dialog.
- `js/dialogs-data.js` holds the buttons, labels, default states and messages of each dialog, taken from the `ui/show.mcfunction` of the pack.
- `js/dialog.js` draws the dialog and handles the clicks, `styles/dialog.css` styles it.
- A page needs `<div class="mc-dialog" data-dialog="<key>"></div>`, the two scripts and `styles/dialog.css`. The dialog uses the font of the site (`--mc-font` in `styles/dialog.css`).
- Each action is `{"l": label parts, "s": state changes, "m": message}`. A label part is `{"t": text, "c": color}`, `{"v": state key}` for a value or `{"t": text, "st": state key}` for a green or red dot.
- A dialog with an add-on part has `"toggle"` (the checkbox label) and, for Speed Paths, `"note"` (text added to the body). Actions of the add-on part have `"g": 1` and only show when the box is ticked.
- When a pack changes its dialog, update the matching block in `js/dialogs-data.js`.
## Automatic info
Versions, status and Modrinth numbers update by themselves, no edit needed when you publish a new version.
- `js/live-info.js` runs on the home page and every project page. It reads the latest version of each project from the Modrinth API and rewrites the matching text. The values written in the HTML stay as the fallback if Modrinth cannot be reached.
- A project is found through its `id` in `js/changelog-sources.js`, so adding a project there also enables live info for it.
- The result is cached in the visitor's browser for 6 hours (`CACHE_HOURS` at the top of `js/live-info.js`).
- Elements are marked with `data-project="<id>"` (a card or the `<main>` of a page) and children carry `data-live`:
- `data-live="mc-range"`: supported Minecraft versions as `1.21.9 - 26.3` (info box of datapack pages)
- `data-live="mc-min"`: first supported Minecraft version as `1.21.9+` (home page cards)
- `data-live="version"`: latest version number, for example `1.3.2` (info box of plugin pages)
- `data-live="status"`: `Release`, `Beta` or `Alpha` from the latest version type
- A card also gets or loses its status badge by itself when the latest version type changes.
- Project pages show a Download on Modrinth button and a line with the downloads and the last update, from `data-modrinth` and `data-stats` in the page header. The build adds them.
- To force a value for one project, add it to `js/live-overrides.js`, for example `"better-crafts": { "status": "Release" }`. The keys are `status`, `version`, `mcMin` and `mcMax`. Without an override the value comes from the latest version on Modrinth, so a version still marked Beta there shows as Beta on the site.
## Changelog
- `js/changelog-sources.js` lists the Modrinth projects to read. Each entry needs `slug` (Modrinth slug), `id` (filter value, same as the page name) and `badge` (display name).
- Datapacks only read versions that use the `datapack` loader.
- The filter menu creates the Plugins group by itself the first time a plugin version is found.
- The updates are cached for 6 hours in the visitor's browser. When Modrinth cannot be reached the last known updates are shown, or an error message when there are none.
- `js/changelog-big.js` lists the version numbers shown with the "Big update" tag, per project id.
- `select.js` is the custom dropdown of the filter.
## Status values
- Info box and compatibility tables use plain text.
- In compatibility tables set the cell class to `ok` (green square), `warn` (orange) or `no` (red) to get the status marker, for example `<td class="ok">Supported</td>`.
- Cards use `<span class="badge soon">Beta</span>` for pre-release projects.
## Adding commands
Wrap the command in `<code class="copy-command">`. Visitors click it to copy.
## Images
- Project images are shown at 200 px high on a dark background, use PNG or SVG with a transparent or dark background.
- Item icons are 32 px PNG files in `images/item/<letters>/`. They are rendered with `image-rendering: pixelated`.
- Do not delete images before checking where they are used: some, like `realisticnode.png`, are used by the Modrinth pages of the mods.
## Legal
The footer states that the site is not an official Minecraft website and not approved by or associated with Mojang or Microsoft. Keep it.
