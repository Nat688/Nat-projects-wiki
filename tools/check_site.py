import json, os, re, glob, sys, difflib
from html.parser import HTMLParser
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
DATA = json.load(open("data/projects.json"))
PROJECTS = DATA["projects"]
ids = {p["id"] for p in PROJECTS}
BYID = {p["id"]: p for p in PROJECTS}
errors = []
warnings = []
KNOWN = ["about", "features", "installation", "commands", "compatibility", "faq", "related", "compare", "menu", "addon", "advancements", "glows", "shop", "permissions", "placeholders", "configuration", "restrictions", "events", "developers", "demo", "blocks", "recipes", "showcase", "released", "format", "follow", "matrix", "datapacks", "mods", "plugins", "troubleshooting", "in-development", "settings"]
class Page(HTMLParser):
    void = {"meta", "link", "img", "br", "input", "hr"}
    def __init__(self):
        super().__init__()
        self.stack = []
        self.errors = []
        self.ids = []
        self.links = []
        self.assets = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if tag in ("img", "script") and a.get("src"):
            self.assets.append(a["src"])
        if tag == "link" and a.get("href") and a.get("rel") in ("stylesheet", "icon"):
            self.assets.append(a["href"])
        if tag not in self.void:
            self.stack.append(tag)
    def handle_endtag(self, tag):
        if tag in self.void:
            return
        if self.stack and self.stack[-1] == tag:
            self.stack.pop()
        else:
            self.errors.append("unexpected </%s> at line %d" % (tag, self.getpos()[0]))
def is_external(url):
    return re.match(r"^(https?:|mailto:|data:|#$)", url) is not None
pages = sorted(glob.glob("*.html") + glob.glob("datapacks/*.html") + glob.glob("plugins/*.html"))
parsed = {}
for path in pages:
    text = open(path, encoding="utf-8").read()
    page = Page()
    page.feed(text)
    parsed[path] = (text, page)
for path, (text, page) in parsed.items():
    for e in page.errors:
        errors.append("%s: %s" % (path, e))
    if page.stack:
        errors.append("%s: unclosed tags %s" % (path, page.stack[:3]))
    seen = set()
    for i in page.ids:
        if i in seen:
            errors.append("%s: duplicate id '%s'" % (path, i))
        seen.add(i)
        if i not in KNOWN and not re.match(r"^(cs-|plugin-|project-|changelog-|search-|version-|bf-|bc-|bb-|recipe-|toast|filters)", i):
            close = difflib.get_close_matches(i, KNOWN, n=1, cutoff=0.8)
            if close:
                errors.append("%s: id '%s' looks like a typo of '%s'" % (path, i, close[0]))
    base = os.path.dirname(path)
    for url in page.assets:
        if is_external(url):
            continue
        target = os.path.normpath(os.path.join(base, url.split("?")[0]))
        if not os.path.exists(target):
            errors.append("%s: missing file %s" % (path, url))
    for url in page.links:
        if is_external(url):
            continue
        file_part, _, anchor = url.partition("#")
        target = os.path.normpath(os.path.join(base, file_part)) if file_part else path
        if not os.path.exists(target):
            errors.append("%s: broken link %s" % (path, url))
            continue
        if anchor and target in parsed and anchor not in parsed[target][1].ids:
            errors.append("%s: link %s points to a missing anchor" % (path, url))
    for m in re.finditer(r'data-project="([^"]+)"', text):
        if m.group(1) not in ids and m.group(1) != "my-plugin":
            errors.append("%s: data-project '%s' is not in data/projects.json" % (path, m.group(1)))
for p in PROJECTS:
    if p.get("page") and not os.path.exists(p["page"]):
        errors.append("projects.json: page %s of %s does not exist" % (p["page"], p["id"]))
    if p.get("ogImage") and not os.path.exists(p["ogImage"]):
        errors.append("projects.json: ogImage %s of %s does not exist" % (p["ogImage"], p["id"]))
    if not os.path.exists(p["image"]):
        errors.append("projects.json: image %s of %s does not exist" % (p["image"], p["id"]))
    for r in p.get("related", []):
        if r not in ids:
            errors.append("projects.json: %s lists unknown related project %s" % (p["id"], r))
    if p["kind"] == "datapack" and not p.get("slug"):
        warnings.append("%s has no Modrinth slug in js/changelog-sources.js, so its changelog and live info are empty" % p["id"])
for path in glob.glob("datapacks/*.html"):
    pid = os.path.basename(path)[:-5]
    if pid not in ids:
        errors.append("%s has no entry in data/projects.json" % path)
    text = parsed[path][0]
    body = re.sub(r"<script.*?</script>", "", text, flags=re.S)
    body = re.sub(r'<section id="(related|compare)".*?</section>', "", body, flags=re.S)
    main = re.search(r"<main.*?</main>", body, re.S)
    plain = re.sub(r"<[^>]+>", " ", main.group(0) if main else body).lower()
    for p in PROJECTS:
        own = BYID[pid].get("related", []) if pid in BYID else []
        if p["id"] != pid and p["id"] not in own and p["name"].lower() in plain:
            warnings.append("%s mentions the name of another project: %s" % (path, p["name"]))
big = open("js/changelog-big.js").read()
for m in re.finditer(r'^\t"([a-z0-9-]+)":', big, re.M):
    if m.group(1) not in ids and not m.group(1).endswith("-old-versions"):
        warnings.append("js/changelog-big.js lists %s which is not in data/projects.json" % m.group(1))
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF]")
for path in glob.glob("**/*", recursive=True):
    if os.path.isdir(path) or path.startswith("images/") or not path.endswith((".html", ".css", ".js", ".json", ".md", ".svg", ".xml", ".txt")):
        continue
    text = open(path, encoding="utf-8").read()
    if re.search(r"\n[ \t]*\n", text) or text.startswith("\n"):
        errors.append("%s: blank line" % path)
    if re.search(r"[ \t]+\n", text):
        errors.append("%s: trailing spaces" % path)
    if path.endswith((".html", ".svg", ".xml")) and "<!--" in text:
        errors.append("%s: comment" % path)
    if path.endswith(".css") and "/*" in text:
        errors.append("%s: comment" % path)
    if path.endswith(".js") and re.search(r"^\s*//|/\*", text, re.M):
        errors.append("%s: comment" % path)
    if path.endswith(".html") and EMOJI.search(text):
        warnings.append("%s: contains an emoji" % path)
for w in warnings:
    print("warning:", w)
for e in errors:
    print("error:", e)
print("%d pages checked, %d errors, %d warnings" % (len(pages), len(errors), len(warnings)))
sys.exit(1 if errors else 0)
