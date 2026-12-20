# Nat's Projects wiki
Static site, no build step. Open `index.html` or host the folder as-is (GitHub Pages works).
## Run it locally
Some features use `fetch`, so serve the folder instead of double-clicking the files.
```
python -m http.server 8000
```
Then open `http://localhost:8000`.
## Folder layout
- `index.html`: home page with three categories: Datapacks / Mods, Plugins and In development
- `changelog.html`: combined changelog
- `datapacks/`: one page per datapack
- `plugins/template.html`: starting point for every plugin page
- `styles/`: `base` (tokens, type, buttons), `theme` (panels), `navbar`, `cards`, `wiki`, `changelog`, `plugins`, `home`, `responsive`, `animations`, plus `smelting`, `crafting`, `brewing` for recipe grids
- `js/`: `home.js` (project search on the home page), `wiki.js` (copy-to-clipboard, "On this page" menu), `plugins.js` + `plugins-data.js` (plugin cards), `changelog*.js` (changelog), `select.js` (custom dropdown of the changelog filter), `smelting.js`, `crafting.js`, `brewing.js` (expand and collapse buttons)
- `images/`: project images, `images/item/` holds the item icons used in recipes
## House rules
- All text is in English.
- No comments and no blank lines in any delivered file (HTML, CSS, JS, JSON, Markdown).
- Indent with tabs.
- All text uses Rubik, with IBM Plex Mono for code. Fonts are loaded from Google Fonts in each page head. Without internet the pages fall back to system fonts.
- The navigation bar holds Datapacks / Mods, Plugins, In development and Changelog. Server and Report issues are in the footer.
## Dialog menus
The Menu section of Speed Paths, Better Crafts and Villagers Tasks is an interactive copy of the in-game dialog.
- `js/dialogs-data.js` holds the buttons, labels, default states and messages of each dialog, taken from the `ui/show.mcfunction` of the pack.
- `js/dialog.js` draws the dialog and handles the clicks, `styles/dialog.css` styles it.
- A page needs `<div class="mc-dialog" data-dialog="<key>"></div>`, the two scripts and `styles/dialog.css`. The dialog uses the font of the site (`--mc-font` in `styles/dialog.css`).
- Each action is `{"l": label parts, "s": state changes, "m": message}`. A label part is `{"t": text, "c": color}`, `{"v": state key}` for a value or `{"t": text, "st": state key}` for a green or red dot.
- A dialog with an add-on part has `"toggle"` (the checkbox label) and, for Speed Paths, `"note"` (text added to the body). Actions of the add-on part have `"g": 1` and only show when the box is ticked.
- When a pack changes its dialog, update the matching block in `js/dialogs-data.js`.
## Related projects and comparison
Every datapack page ends with a Related projects section. The lists are written by hand in the `<section id="related">` of each page. The four Heal packs also share a "Which one should I use?" table: update it on all four pages when one of them changes.
## Add a new datapack
1. Copy the closest existing page in `datapacks/` and rename it. Use `coals-to-gunpowder.html` or `better-furnaces.html` for smelting recipes, `better-crafts.html` for crafting and `better-brewings.html` for brewing. Use `speed-paths.html` for a page without recipes.
2. Replace the title, favicon, description, info box, sections and images.
3. Add a card in the Datapacks / Mods section of `index.html`. The project count updates by itself.
4. Add the project to `js/changelog-sources.js` with its Modrinth slug, otherwise its changelog and live info stay empty, and to `js/changelog-big.js` (see Changelog).
## Recipe markup
- Smelting: `<bf-recipe><bf-smelt><img src="input.png"><img></bf-smelt><bf-result><img src="output.png"></bf-result></bf-recipe>`
- Crafting: `<bc-recipe><bc-craft>` with 9 `<img>` cells, then `<bc-result>`
- Brewing: `<bb-recipe label="..." time="...">` with one `<bb-brew>` holding the ingredient `<img>` and three `<bb-cycle>` bottles, see `better-brewings.html`
- Add a `count="2"` attribute on `<bf-result>` or `<bc-result>` to show a stack size.
- Wrap each group in `<details class="recipe-group">` with a `<summary>`.
## Add a plugin
1. Copy `plugins/template.html` to `plugins/<id>.html`, for example `plugins/my-plugin.html`. Replace `data-project="my-plugin"` with the plugin id. Edit every section. Delete the sections you do not need. Remove the `noindex` meta tag.
2. Optional: put an image in `images/plugins/<id>.png`.
3. Register the plugin in `js/plugins-data.js`:
```
window.PLUGINS = [
	{ id: "my-plugin", name: "My Plugin", description: "One sentence.", platform: "Paper", version: "1.21.x", status: "Release", image: "images/plugins/my-plugin.png" }
];
```
4. The card appears in the Plugins section of `index.html`. The empty message hides itself as soon as the list has one entry.
5. `id` must match the page file name. `image`, `platform`, `version` (text shown on the card, for example the Minecraft versions) and `status` are optional. A status other than `Release` shows an orange badge. Without `image`, a command block icon is used. An `image` inside `images/item/` is drawn as a pixel icon.
6. Optional: the "New" tag next to Plugins in the navigation bar is in every page header. Remove it from all pages once the category is established.
## Automatic info
Versions and status update by themselves from Modrinth, no edit needed when you publish a new version.
- `js/live-info.js` runs on the home page, the Plugins page and every project page. It reads the latest version of each project from the Modrinth API and rewrites the matching text. The values written in the HTML stay as the fallback if Modrinth cannot be reached.
- A project is found through its `id` in `js/changelog-sources.js`, so adding a project there also enables live info for it.
- The result is cached in the visitor's browser for 6 hours (`CACHE_HOURS` at the top of `js/live-info.js`).
- Elements are marked with `data-project="<id>"` (a card or the `<main>` of a page) and children carry `data-live`:
- `data-live="mc-range"`: supported Minecraft versions as `1.21.9 - 26.3` (info box of datapack pages)
- `data-live="mc-min"`: first supported Minecraft version as `1.21.9+` (home page cards)
- `data-live="version"`: latest version number, for example `1.3.2` (info box of plugin pages)
- `data-live="status"`: `Release`, `Beta` or `Alpha` from the latest version type
- A card also gets or loses its orange status badge by itself when the latest version type changes.
- The number next to "Datapacks" on the home page is counted from the cards (`data-count-of`).
- Plugin cards from `js/plugins-data.js` are marked automatically for the project and status. Their `version` field is plain text shown on the card, for example `1.21.x+`. For a plugin page copy the markup of `plugins/nyxglow.html`: `data-project` on `<main>` and `data-live` on the Version and Status values.
- To keep a value fixed, remove its `data-live` attribute.
- Add `<script src="../js/changelog-sources.js"></script>` then `<script src="../js/live-info.js"></script>` at the end of every new page that uses it. `plugins/template.html` and the datapack pages already include the right attributes and scripts.
## Changelog
- `js/changelog-sources.js` lists the Modrinth projects to read. Each entry needs `slug` (Modrinth slug), `id` (filter value, same as the page name) and `badge` (display name).
- Datapacks only read versions that use the `datapack` loader.
- For a plugin add `group: "Plugins"` and the loaders to read, for example:
```
{ slug: "my-plugin", id: "my-plugin", badge: "My Plugin", group: "Plugins", loaders: ["paper", "spigot", "bukkit"] }
```
- The filter menu creates the Plugins group by itself the first time a plugin version is found.
- `js/changelog-big.js` lists the version numbers shown with the "Big update" tag, per project id.
## Status values
- Info box and compatibility tables use plain text.
- In compatibility tables set the cell class to `ok` (green square), `warn` (orange) or `no` (red) to get the status marker, for example `<td class="ok">Supported</td>`.
- Cards use `<span class="badge soon">Beta</span>` for pre-release projects.
## Adding commands
Wrap the command in `<code class="copy-command">`. Visitors click it to copy.
## Images
- Project images are shown at 200 px high on a dark background, use PNG or SVG with a transparent or dark background. The NyxGlow icon is `images/plugins/nyxglow.svg`.
- Item icons are 32 px PNG files in `images/item/<letters>/`. They are rendered with `image-rendering: pixelated`.
## Legal
The footer states that the site is not an official Minecraft website and not approved by or associated with Mojang or Microsoft. Keep it.
