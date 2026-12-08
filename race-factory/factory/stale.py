"""stale.py - list races to check again.

Usage:  python3 -I factory/stale.py [--days N] [--today YYYY-MM-DD]
                                     [--json]

A race is listed when its newest source check is more than N days
old (default 14). 미정 races come first because their dates are
the most likely to appear soon.
"""
import datetime as dt
import json
import os
import sys

HERE = (os.path.dirname(os.path.abspath(__file__))
        if "__file__" in globals()
        else os.path.join(os.getcwd(), "factory"))
ROOT = os.path.dirname(HERE)
exec(compile(open(os.path.join(HERE, "common.py"),
                  encoding="utf-8").read(), "common.py", "exec"))


def arg(argv, name, default):
    if name in argv:
        return argv[argv.index(name) + 1]
    return default


def main(argv):
    days = int(arg(argv, "--days", "14"))
    today = dt.date.fromisoformat(
        arg(argv, "--today", dt.date.today().isoformat()))
    races = load_json(os.path.join(ROOT, "races-2027.json"))
    rows = []
    for r in races:
        lc = last_checked(r)
        age = (today - dt.date.fromisoformat(lc)).days if lc else 9999
        if age > days:
            rows.append({"id": r["id"], "name": r["name"],
                         "status": r["status"], "date": r["date"],
                         "checked": lc, "age_days": age,
                         "url": r.get("official_url")})
    rows.sort(key=lambda x: (STATUS_RANK.get(x["status"], 9) * -1,
                             -x["age_days"]))
    if "--json" in argv:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
    else:
        for x in rows:
            print("%-4s %-10s %4sd  %s  %s" % (
                x["status"], x["date"] or "-", x["age_days"],
                x["name"], x["url"]))
        print("%d of %d races checked more than %d days ago"
              % (len(rows), len(races), days))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
