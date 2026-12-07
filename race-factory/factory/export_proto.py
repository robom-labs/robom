"""export_proto.py - write races-proto.js for the prototype site.

Usage:  python3 -I factory/export_proto.py [--all]

Makes `const REAL_RACES = [...]` in the prototype's shape
(id, name, sido, place, dists, open, close, race, fee ...).
open / close / race are ISO strings with +09:00, so the site can
do `new Date(r.race)`. Without --all only races that have a date
(확정, 예정) are written; --all also writes 미정 races with
race: null. The verify note itself stays in races-2027.json;
the site only gets needsCheck: true/false.
"""
import json
import os
import sys

HERE = (os.path.dirname(os.path.abspath(__file__))
        if "__file__" in globals()
        else os.path.join(os.getcwd(), "factory"))
ROOT = os.path.dirname(HERE)
exec(compile(open(os.path.join(HERE, "common.py"),
                  encoding="utf-8").read(), "common.py", "exec"))


def won(n):
    return "{:,}원".format(n)


def proto(r):
    d = r.get("date")
    t = r.get("start_time")
    race = None
    if d:
        race = "%sT%s:00+09:00" % (d, t or "09:00")
    reg = r.get("registration") or {}
    fee = r.get("fee")
    fee_txt = None
    if fee:
        fee_txt = " · ".join("%s %s" % (k, won(v))
                             for k, v in fee.items())
    place = r.get("venue") or r.get("city") or ""
    return {
        "id": r["id"],
        "name": r["name"],
        "sido": r["sido"],
        "city": r.get("city"),
        "place": place,
        "dists": "·".join(r.get("distances") or []),
        "open": reg.get("open"),
        "close": reg.get("close"),
        "race": race,
        "raceTimeKnown": bool(t),
        "fee": fee_txt,
        "type": r.get("type"),
        "status": r.get("status"),
        "needsCheck": bool(r.get("verify")),
        "url": r.get("official_url"),
        "regUrl": r.get("registration_url"),
        "checked": last_checked(r),
        "hot": False,
        "ad": False,
    }


def main(argv):
    races = load_json(os.path.join(ROOT, "races-2027.json"))
    if "--all" not in argv:
        races = [r for r in races if r.get("date")]
    rows = [proto(r) for r in races]
    lines = [
        "/* Made by race-factory/factory/export_proto.py.",
        "   Do not edit by hand; edit races-2027.json instead.",
        "   Dates are ISO strings (+09:00): new Date(r.race). */",
        "const REAL_RACES = [",
    ]
    for p in rows:
        lines.append("  " + json.dumps(p, ensure_ascii=False) + ",")
    lines.append("];")
    out = os.path.join(ROOT, "races-proto.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("wrote", len(rows), "races to", out)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
