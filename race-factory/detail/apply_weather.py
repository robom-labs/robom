"""apply_weather.py - 지킴이가 받아 둔 새 날짜 후보의 지난 날씨를 사이트 자료에 옮긴다.

Usage:  python3 -I race-factory/detail/apply_weather.py <weather-candidates.json>

후보의 이름은 "<대회 id>@<날짜>". 사이트 대회의 날짜와 똑같은 후보만 옮긴다.
날짜를 아는데 날씨가 없거나 다른 날의 날씨인 대회가 남으면 이름을 적고 종료 값 1.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "..", "..", "site", "data")


def read(path, fallback=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        if fallback is None:
            raise
        return fallback


def main():
    found = read(sys.argv[1], {"races": {}, "stations": {}})
    weather = read(os.path.join(SITE, "race-weather.json"))
    races = read(os.path.join(SITE, "races.json"))["races"]
    done, left = [], []
    for race in races:
        date = race.get("date")
        have = weather["races"].get(race["id"])
        if not date or (have and have["basis"] == "date" and have["md"] == date[5:]):
            continue
        new = found["races"].get(f"{race['id']}@{date}")
        if not new:
            left.append(f"{race['id']} {date}")
            continue
        weather["races"][race["id"]] = new
        weather["stations"][str(new["stn"])] = new["stnName"]
        done.append(race["id"])
    weather["stations"] = dict(sorted(weather["stations"].items(), key=lambda kv: int(kv[0])))
    if done:
        for path in (os.path.join(SITE, "race-weather.json"), os.path.join(HERE, "race-weather.json")):
            with open(path, "w", encoding="utf-8") as f:
                json.dump(weather, f, ensure_ascii=False, separators=(",", ":"))
    print(f"옮김 {len(done)}개 {done}")
    if left:
        print(f"날씨 없음 {len(left)}개 {left}")
        sys.exit(1)


main()
