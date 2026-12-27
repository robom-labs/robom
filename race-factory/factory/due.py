"""due.py - 오늘 다시 볼 대회를 급한 차례로 뽑는다. 정리(ROUTINE.md)가 이 목록 위에서부터 본다.

Usage:  python3 -I factory/due.py [--today YYYY-MM-DD] [--limit N] [--json]
        python3 -I factory/due.py --health [--today YYYY-MM-DD]

가까운 일(접수 시작, 접수 마감, 대회 날)이 있는 대회는 날마다,
먼 대회는 주마다 본다. 날짜가 없는 대회는 지난 대회가 열린 때가
다가오면 3주마다, 멀면 45일마다 본다(그 쪽의 새 날짜는 watch.mjs 가
날마다 찾아 이슈에 올리므로 여기서는 놓친 것만 줍는다). 끝난 대회는 하루 뒤 다음 대회로 넘긴다.
--health: 자료를 마지막으로 확인한 날부터 며칠 지났는지 본다.
3일 넘게 지났으면 종료 값 1 (race-watch.yml 이 알린다).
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

QUIET_DAYS = 3  # 이만큼 넘게 아무 대회도 확인하지 않았으면 멈춘 것으로 본다


def day(text):
    return dt.date.fromisoformat(text[:10]) if text else None


def every(race, today):
    """며칠마다 볼지와 까닭. (간격, 까닭)"""
    date = day(race.get("date"))
    reg = race.get("registration") or {}
    if date and date < today:
        return 1, "끝난 대회"
    if not date:
        prev = day((race.get("prev_edition") or {}).get("date"))
        if not prev:
            return 45, "날짜 없음"
        # 지난 대회의 달과 날이 다음에 돌아올 때까지 남은 날
        left = (dt.date(2000, prev.month, min(prev.day, 28))
                - dt.date(2000, today.month, min(today.day, 28))).days % 366
        return (21, "날짜 나올 때") if left <= 150 else (45, "날짜 없음")
    near = [d for d in (day(reg.get("open")), day(reg.get("close")), date)
            if d and d >= today]
    left = min((d - today).days for d in near)
    if left <= 7:
        return 1, "7일 안에 접수나 대회"
    if left <= 30:
        return 3, "30일 안에 접수나 대회"
    return 7, "먼 대회"


def due(races, today):
    rows = []
    for r in races:
        gap, why = every(r, today)
        last = day(last_checked(r))
        age = (today - last).days if last else 9999
        if age >= gap:
            rows.append({"id": r["id"], "name": r["name"],
                         "status": r["status"], "date": r["date"],
                         "checked": last.isoformat() if last else None,
                         "every_days": gap, "late_days": age - gap,
                         "why": why, "url": r.get("official_url")})
    rows.sort(key=lambda x: (x["every_days"] > 7, x["every_days"] > 3,
                             -x["late_days"], x["id"]))
    return rows


def arg(argv, name, default):
    return argv[argv.index(name) + 1] if name in argv else default


def main(argv):
    today = dt.date.fromisoformat(
        arg(argv, "--today", dt.date.today().isoformat()))
    races = load_json(os.path.join(ROOT, "races-2027.json"))
    if "--health" in argv:
        newest = max(d for d in map(last_checked, races) if d)
        quiet = (today - day(newest)).days
        print("마지막으로 대회를 확인한 날 %s, %d일 지남" % (newest, quiet))
        return 1 if quiet > QUIET_DAYS else 0
    rows = due(races, today)
    limit = int(arg(argv, "--limit", "0"))
    shown = rows[:limit] if limit else rows
    if "--json" in argv:
        print(json.dumps(shown, ensure_ascii=False, indent=2))
    else:
        for x in shown:
            print("%-3s일마다 %-10s %s  %s  %s" % (
                x["every_days"], x["date"] or "-", x["why"],
                x["name"], x["url"]))
        print("오늘 볼 대회 %d개 / 전체 %d개" % (len(rows), len(races)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
