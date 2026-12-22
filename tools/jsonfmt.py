import json, sys
def serialize(d):
    out = ["{", '\t"site": %s,' % json.dumps(d["site"], ensure_ascii=False), '\t"versions": [', ",\n".join("\t\t" + json.dumps(v, ensure_ascii=False) for v in d["versions"]), "\t],", '\t"projects": [']
    projects = []
    for p in d["projects"]:
        keys = list(p.keys())
        lines = ["\t\t{"] + ['\t\t\t"%s": %s%s' % (k, json.dumps(p[k], ensure_ascii=False), "," if i < len(keys) - 1 else "") for i, k in enumerate(keys)] + ["\t\t}"]
        projects.append("\n".join(lines))
    out += [",\n".join(projects), "\t]", "}"]
    return "\n".join(out) + "\n"
if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "data/projects.json"
    data = json.load(open(path))
    open(path, "w").write(serialize(data))
