"""merge.py - join batches/*.json into races-2027.json.

Usage (from the race-factory folder):
    python3 -I factory/merge.py

- Every batches/<name>.json (not starting with "_") is read.
- Same id in two batches -> keep the better record
  (확정 > 예정 > 미정, then more filled fields) and join sources.
- batches/_fixes.json holds hand-checked corrections:
  [{"id": ..., "set": {field: value}, "why": ..., "source": {...}}]
  or {"id": ..., "same_as": other_id, "why": ...} to fold a
  duplicate record into another one.
- Also writes reports/blocked.json and reports/unconfirmed.json.
"""
import glob
import os
import sys

HERE = (os.path.dirname(os.path.abspath(__file__))
        if "__file__" in globals()
        else os.path.join(os.getcwd(), "factory"))
ROOT = os.path.dirname(HERE)
exec(compile(open(os.path.join(HERE, "common.py"),
                  encoding="utf-8").read(), "common.py", "exec"))


def filled(r):
    return sum(1 for k in REQUIRED if r.get(k) not in (None, [], {}))


def better(a, b):
    ka = (STATUS_RANK.get(a.get("status"), 9), -filled(a))
    kb = (STATUS_RANK.get(b.get("status"), 9), -filled(b))
    return a if ka <= kb else b


def join_sources(*lists):
    out = {}
    for lst in lists:
        for s in lst or []:
            u = s.get("url")
            if not u:
                continue
            old = out.get(u)
            if old is None or (s.get("checked") or "") > (
                    old.get("checked") or ""):
                out[u] = dict(s)
    return list(out.values())


def main():
    races, origin, conflicts = {}, {}, []
    blocked, unconf = [], []
    files = sorted(glob.glob(os.path.join(ROOT, "batches", "*.json")))
    for f in files:
        name = os.path.basename(f)
        if name.startswith("_"):
            continue
        d = load_json(f)
        for b in d.get("blocked", []):
            b = dict(b) if isinstance(b, dict) else {"host": str(b)}
            b["batch"] = name
            blocked.append(b)
        for u in d.get("unconfirmed_names", []):
            unconf.append({"batch": name, "note": u})
        for r in d.get("races", []):
            rid = r["id"]
            if rid not in races:
                races[rid], origin[rid] = r, [name]
                continue
            old = races[rid]
            if old.get("date") and r.get("date") and \
                    old["date"] != r["date"]:
                conflicts.append((rid, old["date"], r["date"]))
            keep = dict(better(old, r))
            keep["sources"] = join_sources(old.get("sources"),
                                           r.get("sources"))
            races[rid] = keep
            origin[rid].append(name)
    fx = os.path.join(ROOT, "batches", "_fixes.json")
    fixes = load_json(fx) if os.path.exists(fx) else []
    fixed = {f["id"] for f in fixes}
    conflicts = [c for c in conflicts if c[0] not in fixed]
    if fixes:
        for fix in fixes:
            if fix.get("same_as"):
                dup = races.pop(fix["id"], None)
                keep = races.get(fix["same_as"])
                if dup and keep:
                    keep["sources"] = join_sources(
                        keep.get("sources"), dup.get("sources"))
                continue
            r = races.get(fix["id"])
            if r is None:
                if "race" in fix:
                    races[fix["id"]] = fix["race"]
                    continue
                print("fix for unknown id:", fix["id"])
                continue
            r.update(fix.get("set", {}))
            if fix.get("source"):
                r["sources"] = join_sources(r.get("sources"),
                                            [fix["source"]])
    out = []
    for r in races.values():
        for k in REQUIRED:
            r.setdefault(k, None)
        out.append(r)
    out.sort(key=lambda r: (r.get("date") or "9999", r["name"]))
    save_json(os.path.join(ROOT, "races-2027.json"), out)
    rep = os.path.join(ROOT, "reports")
    os.makedirs(rep, exist_ok=True)
    save_json(os.path.join(rep, "blocked.json"), blocked)
    save_json(os.path.join(rep, "unconfirmed.json"), unconf)
    print("races:", len(out))
    for c in conflicts:
        print("DATE CONFLICT (fix in _fixes.json):", *c)
    return 0


if __name__ == "__main__":
    sys.exit(main())
