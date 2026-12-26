import json, os, re, glob, html, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
DATA = json.load(open("data/projects.json"))
SITE = DATA["site"]
PROJECTS = DATA["projects"]
BY_ID = {p["id"]: p for p in PROJECTS}
T = "\t"
SERVER = "https://realisticnode.com/nat68"
ISSUES = "https://github.com/Nat688/Nat-Projects/issues"
FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Rubik:wght@400;500;600;700&display=swap">'
CORE = ["base", "theme", "navbar", "cards", "animations", "responsive"]
def rd(path):
    return open(path, encoding="utf-8").read()
def wr(path, text):
    open(path, "w", encoding="utf-8").write(text)
def esc(text):
    return html.escape(text, quote=False)
def attr(text):
    return html.escape(text, quote=False).replace('"', "&quot;")
def tup(version):
    return tuple(int(x) for x in version.split(".") if x.isdigit())
def prefix_of(path):
    return "../" * path.count("/")
def badge_label(minimum):
    parts = minimum.split(".")
    if parts[0] == "1" and len(parts) == 2:
        return minimum + ".x+"
    return minimum + "+"
def card(project, indent=5):
    pid = project["id"]
    dev = project["kind"] == "dev"
    lines = ['<article class="card%s" data-project="%s" data-kind="%s" data-min="%s">' % (" disabled" if dev else "", pid, project["kind"], project["min"])]
    lines.append(T + '<img src="%s" loading="lazy" decoding="async" alt="%s">' % (project["image"], esc(project["name"])))
    lines.append(T + '<div class="card-content">')
    status = ' <span class="badge soon">%s</span>' % project["status"] if dev and project.get("status") else ""
    lines.append(T * 2 + "<h3>%s%s</h3>" % (esc(project["name"]), status))
    lines.append(T * 2 + "<p>%s</p>" % project["description"])
    live = ' data-live="mc-min"' if project.get("slug") else ""
    lines.append(T * 2 + '<div class="badges"><span class="badge">Datapack</span><span class="badge">Mod</span><span class="badge"%s>%s</span></div>' % (live, badge_label(project["min"])))
    if dev or not project.get("page"):
        lines.append(T * 2 + '<span class="card-button disabled" aria-disabled="true">Page not ready</span>')
    else:
        lines.append(T * 2 + '<a class="card-button" href="%s">View project</a>' % project["page"])
    lines.append(T + "</div>")
    lines.append("</article>")
    return "\n".join(T * indent + l for l in lines)
def regen_index():
    text = rd("index.html")
    for section, kind in (("datapacks", "datapack"), ("in-development", "dev")):
        cards = "\n".join(card(p) for p in PROJECTS if p["kind"] == kind)
        if not cards:
            cards = T * 5 + '<div class="plugin-empty panel"><h3>Nothing in development right now</h3></div>'
        pattern = r'(<section id="%s" class="section">.*?<div class="cards">\n)(.*?)(\n\t\t\t\t</div>\n\t\t\t</section>)' % section
        text, n = re.subn(pattern, lambda m: m.group(1) + cards + m.group(3), text, count=1, flags=re.S)
        assert n == 1, section
    count = sum(1 for p in PROJECTS if p["kind"] == "datapack")
    text = re.sub(r'(data-count-of="#datapacks \.card">)[^<]*', lambda m: m.group(1) + "%d projects" % count, text)
    options = T * 8 + '<option value="">Any Minecraft version</option>\n' + "\n".join(T * 8 + '<option value="%s">%s</option>' % (v["value"], v["label"]) for v in DATA["versions"])
    text, n = re.subn(r'(<select id="version-filter"[^>]*>\n)(.*?)(\n\t\t\t\t\t\t\t</select>)', lambda m: m.group(1) + options + m.group(3), text, count=1, flags=re.S)
    assert n == 1, "version select"
    wr("index.html", text)
def regen_related(project):
    path = project["page"]
    if not path or not os.path.exists(path) or not project.get("related"):
        return
    text = rd(path)
    items = "".join(T * 6 + '<li><a href="%s.html">%s</a>: %s</li>\n' % (r, esc(BY_ID[r]["name"]), BY_ID[r]["description"]) for r in project["related"])
    section = T * 4 + '<section id="related" class="wiki-section">\n' + T * 5 + "<h2>Related projects</h2>\n" + T * 5 + '<ul class="wiki-list">\n' + items + T * 5 + "</ul>\n" + T * 4 + "</section>\n"
    text, n = re.subn(r'\t\t\t\t<section id="related" class="wiki-section">.*?</section>\n', lambda m: section, text, count=1, flags=re.S)
    if n == 0:
        end = "\t\t\t</div>\n\t\t</main>"
        assert text.count(end) == 1, path
        text = text.replace(end, section + end)
    wr(path, text)
def regen_compare():
    heal = [p for p in PROJECTS if p.get("compare")]
    table = T * 5 + '<table class="wiki-table">\n' + T * 6 + "<tr>\n" + "".join(T * 7 + "<th>%s</th>\n" % h for h in ["Pack", "Heals", "Who heals", "Health per 3 seconds"]) + T * 6 + "</tr>\n"
    for p in heal:
        c = p["compare"]
        table += T * 6 + "<tr>\n" + T * 7 + '<td><a href="%s.html">%s</a></td>\n' % (p["id"], esc(p["name"])) + "".join(T * 7 + "<td>%s</td>\n" % c[k] for k in ("heals", "who", "health")) + T * 6 + "</tr>\n"
    table += T * 5 + "</table>\n"
    section = T * 4 + '<section id="compare" class="wiki-section">\n' + T * 5 + "<h2>Which one should I use?</h2>\n" + T * 5 + "<p>All four packs check every 3 seconds and look for a helper within 5 blocks. Each pack works on its own.</p>\n" + table + T * 4 + "</section>\n"
    for p in heal:
        text = rd(p["page"])
        text, n = re.subn(r'\t\t\t\t<section id="compare" class="wiki-section">.*?</section>\n', lambda m: section, text, count=1, flags=re.S)
        assert n == 1, p["page"]
        wr(p["page"], text)
def head_block(prefix, title, desc, css, favicon):
    lines = ['<meta charset="UTF-8">', '<meta name="viewport" content="width=device-width, initial-scale=1.0">']
    if desc:
        lines.append('<meta name="description" content="%s">' % attr(desc))
    lines += ["<title>%s</title>" % esc(title), favicon, '<link rel="preconnect" href="https://fonts.googleapis.com">', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', FONTS]
    lines += ['<link rel="stylesheet" href="%sstyles/%s.css">' % (prefix, c) for c in CORE + css]
    return "<head>\n" + "\n".join(T * 2 + l for l in lines) + "\n\t</head>"
def nav_block(path):
    prefix = prefix_of(path)
    items = [("Home", "index.html", path == "index.html"), ("Changelog", "changelog.html", path == "changelog.html")]
    lines = [T * 3 + '<nav aria-label="Main">']
    for label, href, cur in items:
        lines.append(T * 4 + '<a href="%s%s"%s>%s</a>' % (prefix, href, ' aria-current="page"' if cur else "", label))
    lines.append(T * 3 + "</nav>")
    return "\n".join(lines)
def footer_links_block(path):
    prefix = prefix_of(path)
    links = [("Getting started", prefix + "getting-started.html", ""), ("Compatibility", prefix + "compatibility.html", ""), ("Server", SERVER, ' target="_blank" rel="noopener"'), ("Report issues", ISSUES, ' target="_blank" rel="noopener"')]
    lines = [T * 4 + '<nav class="footer-links" aria-label="Footer">']
    for label, href, extra in links:
        lines.append(T * 5 + '<a href="%s"%s>%s</a>' % (href, extra, label))
    lines.append(T * 4 + "</nav>")
    return "\n".join(lines)
def header_footer(path):
    prefix = prefix_of(path)
    header = "\n".join(T * 2 + l for l in ['<header class="navbar">', T + '<a class="logo" href="%sindex.html"><img src="%simages/nat.jpg" alt="">Nat\'s Projects</a>' % (prefix, prefix), T + '<nav aria-label="Main">', T + "</nav>", "</header>"])
    return header
def sync_shell(path):
    text = rd(path)
    text, n = re.subn(r'\t\t\t<nav aria-label="Main">.*?</nav>', lambda m: nav_block(path), text, count=1, flags=re.S)
    assert n == 1, path
    text, n = re.subn(r'\t\t\t\t<nav class="footer-links" aria-label="Footer">.*?</nav>', lambda m: footer_links_block(path), text, count=1, flags=re.S)
    assert n == 1, path
    wr(path, text)
def absolute(rel):
    return SITE["base"] + rel
def project_of(path):
    for p in PROJECTS:
        if p.get("page") == path:
            return p
    return None
def ensure_header_buttons(project):
    path = project.get("page")
    if not path or project["kind"] != "datapack" or not os.path.exists(path):
        return
    text = rd(path)
    if "data-modrinth" in text:
        return
    block = T * 4 + '<div class="header-buttons">\n' + T * 5 + '<a class="button" data-modrinth href="#" target="_blank" rel="noopener" hidden>Download on Modrinth</a>\n' + T * 5 + '<span class="stats" data-stats></span>\n' + T * 4 + "</div>\n"
    text, n = re.subn(r'(\t\t\t<section class="wiki-header">\n.*?</p>\n)', lambda m: m.group(1) + block, text, count=1, flags=re.S)
    assert n == 1, path
    wr(path, text)
def sync_head(path):
    text = rd(path)
    if 'name="robots" content="noindex"' in text:
        return
    title = re.search(r"<title>(.*?)</title>", text).group(1)
    d = re.search(r'<meta name="description" content="([^"]*)">', text)
    project = project_of(path)
    image = SITE["defaultImage"]
    if project:
        image = project.get("ogImage") or (project["image"] if not project["image"].endswith(".svg") else SITE["defaultImage"])
    url = absolute("" if path == "index.html" else path)
    lines = ['<meta name="theme-color" content="#1a1b1e">', '<meta property="og:site_name" content="%s">' % attr(SITE["name"]), '<meta property="og:type" content="website">', '<meta property="og:title" content="%s">' % attr(html.unescape(title))]
    if d:
        lines.append('<meta property="og:description" content="%s">' % d.group(1))
    lines += ['<meta property="og:url" content="%s">' % url, '<meta property="og:image" content="%s">' % absolute(image), '<meta name="twitter:card" content="summary">', '<link rel="canonical" href="%s">' % url]
    text = re.sub(r'\t\t<meta (?:property="og:[a-z_:]+"|name="theme-color"|name="twitter:[a-z]+")[^>]*>\n', "", text)
    text = re.sub(r'\t\t<link rel="canonical"[^>]*>\n', "", text)
    block = "".join(T * 2 + l + "\n" for l in lines)
    text, n = re.subn(r"(<title>.*?</title>\n)", lambda m: m.group(1) + block, text, count=1)
    assert n == 1, path
    wr(path, text)
def page(path, title, desc, css, scripts, main):
    prefix = prefix_of(path)
    favicon = '<link rel="icon" type="image/jpg" href="%simages/nat.jpg">' % prefix
    header = "\n".join(T * 2 + l for l in ['<header class="navbar">', T + '<a class="logo" href="%sindex.html"><img src="%simages/nat.jpg" alt="">Nat\'s Projects</a>' % (prefix, prefix), T + '<nav aria-label="Main">', T + "</nav>", "</header>"])
    footer = "\n".join(T * 2 + l for l in ["<footer>", T + '<div class="footer-inner">', T * 2 + '<nav class="footer-links" aria-label="Footer">', T * 2 + "</nav>", T * 2 + "<p>\u00a9 2026 Nat's Projects</p>", T * 2 + "<p>Not an official Minecraft website. Not approved by or associated with Mojang or Microsoft.</p>", T + "</div>", "</footer>"])
    scripts_html = "\n".join(T * 2 + '<script src="%s%s"></script>' % (prefix, s) for s in scripts)
    text = "<!DOCTYPE html>\n<html lang=\"en\">\n\t" + head_block(prefix, title, desc, css, favicon) + "\n\t<body>\n" + header + "\n" + main + "\n" + footer + "\n" + scripts_html + "\n\t</body>\n</html>\n"
    wr(path, text)
def compat_page():
    versions = DATA["versions"]
    head = "".join(T * 7 + "<th>%s</th>\n" % v["label"] for v in versions)
    rows = ""
    for p in PROJECTS:
        if p["kind"] == "plugin":
            kind = "Plugin"
        elif p["kind"] == "dev":
            kind = "In development"
        else:
            kind = "Datapack / Mod"
        name = '<a href="%s">%s</a>' % (p["page"], esc(p["name"])) if p.get("page") else esc(p["name"])
        cells = ""
        for v in versions:
            ok = tup(v["value"]) >= tup(p["min"]) and (not p.get("max") or tup(v["value"]) <= tup(p["max"]))
            cells += T * 7 + '<td class="%s"><span class="sr-only">%s</span></td>\n' % ("ok" if ok else "no", "Supported" if ok else "Not supported")
        rows += T * 6 + "<tr>\n" + T * 7 + "<td>%s<br><small>%s</small></td>\n" % (name, kind) + cells + T * 6 + "</tr>\n"
    table = T * 5 + '<table class="wiki-table compat-table">\n' + T * 6 + "<tr>\n" + T * 7 + "<th>Project</th>\n" + head + T * 6 + "</tr>\n" + rows + T * 5 + "</table>\n"
    main = "\n".join([T * 2 + '<main class="wiki-page">', T * 3 + '<section class="wiki-header">', T * 4 + "<h1>Compatibility</h1>", T * 4 + "<p>Which Minecraft versions each project supports. Pick your version and see what you can install.</p>", T * 3 + "</section>", T * 3 + '<div class="wiki-content">', T * 4 + '<section id="matrix" class="wiki-section">', T * 5 + "<h2>Supported versions</h2>", T * 5 + '<div class="compat-wrap">', table.rstrip("\n"), T * 5 + "</div>", T * 5 + "<p>Green means supported, red means not supported. A column covers the whole version range written in its title. The ranges come from the pack files of each release.</p>", T * 4 + "</section>", T * 3 + "</div>", T * 2 + "</main>"])
    page("compatibility.html", "Compatibility | Nat's Projects", "Which Minecraft versions each datapack, mod and plugin supports.", ["wiki"], ["js/wiki.js"], main)
def getting_started_page():
    def sec(id, title, body):
        return T * 4 + '<section id="%s" class="wiki-section">\n' % id + T * 5 + "<h2>%s</h2>\n" % title + body + T * 4 + "</section>\n"
    def ol(items):
        return T * 5 + "<ol class=\"wiki-list\">\n" + "".join(T * 6 + "<li>%s</li>\n" % i for i in items) + T * 5 + "</ol>\n"
    def p(t):
        return T * 5 + "<p>%s</p>\n" % t
    body = ""
    body += sec("datapacks", "Install a datapack", p("A datapack is a .zip file. Do not unzip it.") + ol(["Download the datapack.", "Singleplayer: when you create a world, open <b>More</b>, then <b>Data Packs</b> and <b>Open Pack Folder</b>, and drop the zip in it. For an existing world, select it, choose <b>Edit</b> then <b>Open World Folder</b> and use its <b>datapacks</b> folder.", "Server: put the zip in the <b>datapacks</b> folder of your world folder.", "Run <code class=\"copy-command\">/reload</code> or restart the world.", "Check it with <code class=\"copy-command\">/datapack list</code>. The datapack must appear as enabled."]))
    body += sec("mods", "Install a mod", p("Some projects also exist as a mod. The mod does the same thing as the datapack.") + ol(["Download the mod.", "Place it inside the <b>mods</b> folder of your instance.", "Restart your game.", "Use a version of the mod made for your Minecraft version, see the <a href=\"compatibility.html\">compatibility</a> table."]))
    body += sec("plugins", "Install a plugin", ol(["Download the plugin.", "Place the <b>.jar</b> file inside the <b>plugins</b> folder of your server.", "Restart the server. Avoid <b>/reload</b> for plugins.", "Edit the files of the plugin in <b>plugins</b> and reload its config with its own command when it has one."]))
    body += sec("troubleshooting", "Troubleshooting", "".join(T * 5 + '<details class="faq">\n' + T * 6 + "<summary>%s</summary>\n" % q + T * 6 + "<p>%s</p>\n" % a + T * 5 + "</details>\n" for q, a in [("The datapack does not show in the list.", "Open the zip and check that <b>pack.mcmeta</b> is at the root, not inside another folder. A zip inside a zip does not work."), ("It is listed but not enabled.", "Run <b>/datapack list available</b>, then <b>/datapack enable \"file/NameOfTheFile.zip\"</b> with the exact file name."), ("Minecraft says the datapack is for another version.", "Use the release made for your Minecraft version. The <a href=\"compatibility.html\">compatibility</a> page lists the versions of every project."), ("A command does not work.", "Datapack commands are functions, written like <b>/function namespace:name</b>. They need operator permissions, the project page lists every command.")]))
    main = "\n".join([T * 2 + '<main class="wiki-page">', T * 3 + '<section class="wiki-header">', T * 4 + "<h1>Getting started</h1>", T * 4 + "<p>How to install a datapack, a mod or a plugin, and what to do when something does not work.</p>", T * 3 + "</section>", T * 3 + '<div class="wiki-content">', body.rstrip("\n"), T * 3 + "</div>", T * 2 + "</main>"])
    page("getting-started.html", "Getting started | Nat's Projects", "How to install a datapack, a mod or a plugin from Nat's Projects.", ["wiki"], ["js/wiki.js"], main)
def plugins_data():
    items = []
    for p in PROJECTS:
        if p["kind"] != "plugin":
            continue
        fields = [("id", p["id"]), ("name", p["name"]), ("description", p["description"]), ("platform", p.get("platform", "")), ("version", badge_label(p["min"])), ("status", p.get("status", "Release")), ("image", p["image"])]
        items.append("\t{ " + ", ".join('%s: %s' % (k, json.dumps(v, ensure_ascii=False)) for k, v in fields if v) + " }")
    wr("js/plugins-data.js", "window.PLUGINS = [\n" + ",\n".join(items) + "\n];\n")
def sitemap():
    pages = ["index.html", "changelog.html", "compatibility.html", "getting-started.html"] + sorted(glob.glob("datapacks/*.html")) + sorted(p for p in glob.glob("plugins/*.html") if "template" not in p)
    today = datetime.date.today().isoformat()
    urls = "".join("\t<url>\n\t\t<loc>%s</loc>\n\t\t<lastmod>%s</lastmod>\n\t</url>\n" % (absolute("" if p == "index.html" else p), today) for p in pages)
    wr("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "</urlset>\n")
    wr("robots.txt", "User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % SITE["base"])
    return pages
def main():
    compat_page()
    getting_started_page()
    regen_index()
    for p in PROJECTS:
        regen_related(p)
        ensure_header_buttons(p)
    regen_compare()
    plugins_data()
    pages = sitemap()
    for path in glob.glob("*.html") + glob.glob("datapacks/*.html") + glob.glob("plugins/*.html"):
        sync_shell(path)
        sync_head(path)
    print("built %d pages" % len(pages))
if __name__ == "__main__":
    main()
