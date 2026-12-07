"""validate.py - check races-2027.json.

Usage:  python3 -I factory/validate.py [path/to/races.json]
Exit code 0 = no errors (warnings are allowed), 1 = errors.

Errors: missing fields, wrong types, bad dates, status that does
not match the date, aggregator used as source, duplicate ids.
Warnings: possible duplicate races, registration closing after
race day, fields that are still empty.
"""
import datetime as dt
import difflib
import os
import re
import sys

HERE = (os.path.dirname(os.path.abspath(__file__))
        if "__file__" in globals()
        else os.path.join(os.getcwd(), "factory"))
ROOT = os.path.dirname(HERE)
exec(compile(open(os.path.join(HERE, "common.py"),
                  encoding="utf-8").read(), "common.py", "exec"))

ID_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
TIME_RE = re.compile(r"^\d{2}:\d{2}$")
TS_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00$")


def day(s):
    return dt.date.fromisoformat(s)


def check(races):
    errs, warns = [], []

    def e(r, msg):
        errs.append("%s: %s" % (r.get("id"), msg))

    def w(r, msg):
        warns.append("%s: %s" % (r.get("id"), msg))

    if not isinstance(races, list):
        return ["top level must be a list"], []
    seen = set()
    for r in races:
        for k in REQUIRED:
            if k not in r:
                e(r, "missing field " + k)
        rid = r.get("id") or ""
        if not ID_RE.match(rid):
            e(r, "bad id")
        if rid in seen:
            e(r, "duplicate id")
        seen.add(rid)
        if not r.get("name"):
            e(r, "empty name")
        if r.get("sido") not in SIDO:
            e(r, "bad sido %r" % r.get("sido"))
        if r.get("status") not in STATUS:
            e(r, "bad status %r" % r.get("status"))
        if r.get("type") not in TYPES:
            e(r, "bad type %r" % r.get("type"))
        d = r.get("date")
        if d:
            try:
                dd = day(d)
                if not PERIOD[0] <= d <= PERIOD[1]:
                    e(r, "date outside period " + d)
                if r.get("year") != dd.year:
                    e(r, "year does not match date")
            except ValueError:
                e(r, "bad date " + str(d))
            if r.get("status") == "미정":
                e(r, "status 미정 but date set")
        elif r.get("status") in ("확정", "예정"):
            e(r, "status %s needs a date" % r.get("status"))
        st = r.get("start_time")
        if st is not None and not TIME_RE.match(str(st)):
            e(r, "bad start_time %r" % st)
        ds = r.get("distances")
        if ds is not None and (not isinstance(ds, list) or not ds):
            e(r, "distances must be a non-empty list or null")
        reg = r.get("registration")
        if not isinstance(reg, dict):
            e(r, "registration must be {open, close}")
            reg = {}
        for k in ("open", "close"):
            v = reg.get(k)
            if v is not None and not TS_RE.match(v):
                e(r, "bad registration.%s %r" % (k, v))
        o, c = reg.get("open"), reg.get("close")
        if o and c and o > c:
            e(r, "registration opens after it closes")
        if c and d and c[:10] > d:
            w(r, "registration closes after race day")
        fee = r.get("fee")
        if fee is not None:
            if not isinstance(fee, dict) or not all(
                    isinstance(v, int) for v in fee.values()):
                e(r, "fee must be {distance: won} or null")
        cap = r.get("capacity")
        if cap is not None and not isinstance(cap, (int, dict)):
            e(r, "capacity must be int, dict or null")
        srcs = r.get("sources") or []
        if not srcs:
            e(r, "no sources")
        for s in srcs:
            if not s.get("url") or not s.get("checked"):
                e(r, "source needs url and checked")
            elif is_aggregator(s["url"]):
                e(r, "aggregator used as source " + s["url"])
            else:
                try:
                    day(s["checked"])
                except ValueError:
                    e(r, "bad checked date " + s["checked"])
        for k in ("official_url", "registration_url"):
            if r.get(k) and is_aggregator(r[k]):
                e(r, k + " is an aggregator")
        if not r.get("official_url"):
            e(r, "no official_url")
        if r.get("status") != "미정":
            empty = [k for k in ("start_time", "venue", "distances",
                                 "fee") if r.get(k) in (None, [])]
            if empty and not r.get("verify"):
                w(r, "empty %s but no verify note" % ",".join(empty))
    dated = [r for r in races if r.get("date")]
    for i, a in enumerate(dated):
        for b in dated[i + 1:]:
            if a["date"] != b["date"] or a["sido"] != b["sido"]:
                continue
            sim = difflib.SequenceMatcher(
                None, a["name"], b["name"]).ratio()
            if sim > 0.6:
                warns.append("maybe same race: %s / %s"
                             % (a["id"], b["id"]))
    return errs, warns


def main(argv):
    path = argv[1] if len(argv) > 1 else os.path.join(
        ROOT, "races-2027.json")
    races = load_json(path)
    errs, warns = check(races)
    for x in warns:
        print("WARN ", x)
    for x in errs:
        print("ERROR", x)
    print("%d races, %d errors, %d warnings"
          % (len(races), len(errs), len(warns)))
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
