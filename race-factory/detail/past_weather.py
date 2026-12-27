#!/usr/bin/env python3
"""지난 5년 같은 날 대회 시간 날씨 (기상청 ASOS 시간자료) -> race-weather.json

쓰는 법 (열쇠는 파일에서 환경 변수로만 읽는다. 화면·기록에 값을 찍지 않는다):
  set -a; . /Volumes/러닝봄작업/robom-site-work/kma.env; set +a
  python3 -I past_weather.py [--races <races.json>] [--out race-weather.json] [--today YYYY-MM-DD] [--offline]

- 대회마다 날짜(date) 또는 작년 날짜(prevDate)의 월·일로, 어제까지 지난 해 5개를 본다.
- 출발 시각(startTime, 없으면 08:00·야간 대회 19:00으로 두고 startAssumed=true) -1시간 ~ +4시간, 6칸.
- startAssumed 인 대회는 해마다 day {min, max, rain, sky}(그날 하루 전체)도 둔다. 못 만들면 null.
- 관측소: asos-stations-kma.csv(기상자료개방포털 지점정보, 공공누리 제1유형)에서 지금 운영 중인 ASOS,
  레이더·산·섬·공항·감시 지점은 뺀다. 대회 시·군·구청 근처 좌표(site/data/regions.ts)에서 가까운 순으로,
  5년 중 4년 이상 자료가 있는 첫 관측소를 쓴다.
- 받은 원본은 KMA_CACHE(기본 /Volumes/러닝봄작업/임시/kma-cache)/asos-hr/<지점>/<YYYYMMDD>.json 에 저장 -> 다시 돌리면 이어서 한다.
- 하루 호출 한도(개발 계정 10,000번) 아래로 --budget(기본 8,000)에서 멈춘다. 오늘 쓴 수는 cache/calls-<날짜>.txt.
- 출처 표시: "기상청 자료" (공공누리 제1유형).
"""
import argparse, csv, datetime as dt, json, math, os, re, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
# 저장소 안(race-factory/detail)에서 돈다: 사이트는 ../../site. 받은 원본 저장 자리는 KMA_CACHE 로 바꿀 수 있다.
SITE = os.path.join(os.path.dirname(os.path.dirname(HERE)), "site")
CACHE = os.environ.get("KMA_CACHE") or ("/Volumes/러닝봄작업/임시/kma-cache" if os.path.isdir("/Volumes/러닝봄작업/임시")
                                        else os.path.join(os.path.expanduser("~"), ".cache", "kma-cache"))
API = "https://apis.data.go.kr/1360000/AsosHourlyInfoService/getWthrDataList"
KST = dt.timezone(dt.timedelta(hours=9))

# 대회 날씨에 맞지 않는 지점: 레이더·산·먼 섬·감시·공항(같은 도시의 일반 지점을 쓴다)
EXCLUDE = {94, 96, 102, 115, 116, 132, 160, 169, 175, 229, 230, 269,  # 산·섬·레이더·감시
           92, 110, 113, 151, 163, 167, 182}                          # 공항
CITY_ALIAS = {("인천", "서구"): "서해구", ("인천", "중구"): "제물포구", ("인천", "동구"): "제물포구"}


def load_stations():
    rows = list(csv.reader(open(os.path.join(HERE, "asos-stations-kma.csv"), encoding="utf-8")))
    best = {}
    for r in rows[1:]:
        if not r or not r[0].strip().isdigit() or r[2].strip():
            continue  # 머리줄·끝난 기록 제외
        sid = int(r[0])
        if sid in EXCLUDE or not (90 <= sid <= 299):
            continue
        if sid not in best or r[1] > best[sid]["since"]:
            name = re.sub(r"\((감|레|예|농)\)$", "", r[3].strip())
            best[sid] = {"id": sid, "name": name, "since": r[1], "lat": float(r[6]), "lng": float(r[7]), "addr": r[4].strip()}
    return sorted(best.values(), key=lambda s: s["id"])


def load_regions():
    src = open(os.path.join(SITE, "data/regions.ts"), encoding="utf-8").read()
    raw = dict(re.findall(r'\n  (\S+?): "([^"]+)"', src))
    sido = {m[0]: (float(m[1]), float(m[2])) for m in re.findall(r'name: "(\S+?)", slug: "[^"]+", fullName: "[^"]+", lat: ([\d.]+), lng: ([\d.]+)', src)}
    reg = {}
    for s, items in raw.items():
        for part in items.split("|"):
            n, la, lo = part.rsplit(" ", 2)
            reg[(s, n)] = (float(la), float(lo))
    return reg, sido


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


class Budget:
    def __init__(self, limit, today):
        self.path = os.path.join(CACHE, f"calls-{today}.txt")
        self.used = int(open(self.path).read().strip() or 0) if os.path.exists(self.path) else 0
        self.limit = limit

    def take(self):
        if self.used >= self.limit:
            raise SystemExit(f"오늘 호출 한도({self.limit})에 닿아 멈춤. 내일 다시 돌리면 캐시에서 이어 감.")
        self.used += 1
        with open(self.path, "w") as f:
            f.write(str(self.used))


def fetch_day(stn, day, budget, offline):
    """지점 하루(00~23시) 원본. 캐시 우선. 자료 없음은 [] 로 저장한다."""
    path = os.path.join(CACHE, "asos-hr", str(stn), day.strftime("%Y%m%d") + ".json")
    if os.path.exists(path):
        return json.load(open(path, encoding="utf-8"))
    if offline:
        return None
    key = os.environ.get("DATA_GO_KR_SERVICE_KEY")
    if not key:
        raise SystemExit("DATA_GO_KR_SERVICE_KEY 가 없음: set -a; . /Volumes/러닝봄작업/robom-site-work/kma.env; set +a")
    ymd = day.strftime("%Y%m%d")
    q = urllib.parse.urlencode({"serviceKey": key, "pageNo": 1, "numOfRows": 24, "dataType": "JSON", "dataCd": "ASOS",
                                "dateCd": "HR", "startDt": ymd, "startHh": "00", "endDt": ymd, "endHh": "23", "stnIds": stn})
    for attempt in range(4):
        budget.take()
        try:
            with urllib.request.urlopen(API + "?" + q, timeout=40) as r:
                body = r.read().decode("utf-8")
            d = json.loads(body)
            code = d["response"]["header"]["resultCode"]
            if code == "03":  # NO_DATA
                items = []
            elif code != "00":
                raise RuntimeError(f"KMA resultCode {code} {d['response']['header'].get('resultMsg')}")
            else:
                items = d["response"]["body"]["items"]["item"]
            keep = [{k: it.get(k, "") for k in ("tm", "ta", "rn", "ws", "hm", "dc10Tca")} for it in items]
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                json.dump(keep, f, ensure_ascii=False)
            time.sleep(0.15)
            return keep
        except (ValueError, KeyError) as e:  # XML 오류 응답(열쇠·한도 문제)은 값 없이 짧게만 알린다
            msg = re.sub(r"serviceKey=[^&\s]+", "serviceKey=***", str(e))[:120]
            print(f"  응답 해석 실패 stn={stn} {ymd}: {msg}", file=sys.stderr)
        except Exception as e:
            msg = re.sub(r"serviceKey=[^&\s]+", "serviceKey=***", str(e))[:120]
            print(f"  재시도 {attempt + 1} stn={stn} {ymd}: {msg}", file=sys.stderr)
        time.sleep(2 * (attempt + 1))
    raise SystemExit(f"stn={stn} {ymd} 를 받지 못해 멈춤(캐시는 그대로, 다시 돌리면 이어 감)")


def num(v):
    v = (v or "").strip()
    try:
        return float(v)
    except ValueError:
        return None


def window(stn, base_day, start_h, budget, offline):
    """출발 -1h ~ +4h (6칸). 자정을 넘으면 다음 날도 본다. 없으면 None."""
    first = dt.datetime.combine(base_day, dt.time(0)) + dt.timedelta(hours=start_h - 1)
    hours, days = [], {}
    for i in range(6):
        t = first + dt.timedelta(hours=i)
        d = t.date()
        if d not in days:
            days[d] = fetch_day(stn, d, budget, offline)
            if days[d] is None:
                return None
        rec = next((x for x in days[d] if x["tm"] == t.strftime("%Y-%m-%d %H:%M")), None)
        ta = num(rec["ta"]) if rec else None
        hours.append({"h": t.hour, "t": ta, "rn": (num(rec["rn"]) or 0.0) if rec else None,
                      "ws": num(rec["ws"]) if rec else None, "hm": num(rec["hm"]) if rec else None,
                      "cl": num(rec.get("dc10Tca")) if rec else None})
    if sum(1 for h in hours if h["t"] is not None) < 4:
        return None
    return hours


def sky(hours):
    rain = sum(h["rn"] or 0 for h in hours)
    if rain > 0:
        temps = [h["t"] for h in hours if h["t"] is not None]
        return "눈" if temps and sum(temps) / len(temps) <= 0.5 else "비"
    cl = [h["cl"] for h in hours if h["cl"] is not None]
    if not cl:
        return None  # 무인 지점은 구름 양이 없다
    c = sum(cl) / len(cl)
    return "맑음" if c <= 5 else "구름" if c <= 8 else "흐림"


def whole_day(stn, day, budget, offline):
    """하루(00~23시) 전체의 값. 출발 시각을 모르는 대회는 이것을 보여 준다. 기온이 스무 시간 넘게 있을 때만."""
    recs = fetch_day(stn, day, budget, offline) or []
    hours = [{"h": int(x["tm"][11:13]), "t": num(x["ta"]), "rn": num(x["rn"]), "cl": num(x.get("dc10Tca"))} for x in recs]
    temps = [h["t"] for h in hours if h["t"] is not None]
    if len(temps) < 20:
        return None
    rain = sum(h["rn"] or 0 for h in hours)
    # 하늘: 비나 눈이 왔으면 그것(그때 기온으로 가름), 아니면 낮(6~18시)의 구름
    wet = [h for h in hours if h["rn"]]
    look = sky(wet) if wet else sky([h for h in hours if 6 <= h["h"] <= 18])
    return {"min": r1(min(temps)), "max": r1(max(temps)), "rain": r1(rain), "sky": look}


def years_for(md, yesterday, n=5):
    m, d = md
    out, y = [], yesterday.year
    while len(out) < n and y > yesterday.year - 15:
        dd = 28 if (m, d) == (2, 29) and not (y % 4 == 0 and (y % 100 or y % 400 == 0)) else d
        day = dt.date(y, m, dd)
        if day <= yesterday:
            out.append(day)
        y -= 1
    return out


def r1(x):
    return None if x is None else round(x, 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--races", default=os.path.join(SITE, "data/races.json"))
    ap.add_argument("--out", default=os.path.join(HERE, "race-weather.json"))
    ap.add_argument("--today", default=dt.datetime.now(KST).date().isoformat())
    ap.add_argument("--budget", type=int, default=8000)
    ap.add_argument("--offline", action="store_true", help="캐시만 쓴다(호출 없음)")
    a = ap.parse_args()
    today = dt.date.fromisoformat(a.today)
    yesterday = today - dt.timedelta(days=1)
    budget = Budget(a.budget, today.isoformat())
    stations = load_stations()
    reg, sido_c = load_regions()
    races = json.load(open(a.races, encoding="utf-8"))["races"]

    out, skipped, used = {}, [], {}
    for i, r in enumerate(races):
        basis = "date" if r.get("date") else "prevDate" if r.get("prevDate") else None
        if not basis:
            skipped.append((r["id"], "날짜 없음"))
            continue
        y, m, d = map(int, r[basis][:10].split("-"))
        city = CITY_ALIAS.get((r["sido"], r.get("city")), r.get("city"))
        if (r["sido"], city) in reg:
            place, place_kind = reg[(r["sido"], city)], "city"
        else:
            place, place_kind = sido_c[r["sido"]], "sido"
        st = r.get("startTime")
        night = bool(re.search(r"나이트|야간|night|밤", (r.get("name") or "") + r["id"], re.I))
        start_h = int(st[:2]) if st else (19 if night else 8)
        days = years_for((m, d), yesterday)
        cands = sorted(stations, key=lambda s: km(place, (s["lat"], s["lng"])))[:4]
        chosen = None
        for s in cands:
            dist = km(place, (s["lat"], s["lng"]))
            if chosen and dist > 60:
                break
            ys = []
            for day in days:
                w = window(s["id"], day, start_h, budget, a.offline)
                if w is not None:
                    ys.append((day, w))
            if len(ys) >= 4:
                chosen = (s, dist, ys)
                break
        if not chosen:
            skipped.append((r["id"], "관측 자료 부족"))
            continue
        s, dist, ys = chosen
        used[s["id"]] = s["name"]
        yrs, starts, temps, winds, hums, rainy = [], [], [], [], [], 0
        for day, w in ys:
            rain = sum(h["rn"] or 0 for h in w)
            rainy += rain > 0
            st_t = next((h["t"] for h in w if h["h"] == start_h % 24), None)
            if st_t is not None:
                starts.append(st_t)
            temps += [h["t"] for h in w if h["t"] is not None]
            winds += [h["ws"] for h in w if h["ws"] is not None]
            hums += [h["hm"] for h in w if h["hm"] is not None]
            yrs.append({"y": day.year, "d": day.isoformat(), "sky": sky(w), "rain": r1(rain),
                        "h": [[h["h"], r1(h["t"]), r1(h["rn"]), r1(h["ws"]), None if h["hm"] is None else round(h["hm"])] for h in w]})
            if not st:
                yrs[-1]["day"] = whole_day(s["id"], day, budget, a.offline)
        avg = lambda xs: r1(sum(xs) / len(xs)) if xs else None
        out[r["id"]] = {
            "stn": s["id"], "stnName": s["name"], "km": round(dist, 1), "far": dist > 30, "place": place_kind,
            "basis": basis, "md": f"{m:02d}-{d:02d}", "start": f"{start_h:02d}:00" if not st else st, "startAssumed": not st,
            "years": yrs,
            "sum": {"n": len(yrs), "tAvg": avg(temps), "tStart": avg(starts), "tMin": r1(min(temps)) if temps else None,
                    "tMax": r1(max(temps)) if temps else None, "rainYears": rainy, "windAvg": avg(winds), "hmAvg": None if not hums else round(sum(hums) / len(hums))},
        }
        if (i + 1) % 20 == 0:
            print(f"{i + 1}/{len(races)} 대회 · 오늘 호출 {budget.used}", file=sys.stderr)

    doc = {"v": 1, "generated": today.isoformat(), "credit": "기상청 자료", "licence": "공공누리 제1유형",
           "source": "기상청 지상(종관, ASOS) 시간자료 조회서비스 (data.go.kr 15057210)",
           "fields": {"h": ["시", "기온°C", "강수mm", "풍속m/s", "습도%"]},
           "stations": {str(k): v for k, v in sorted(used.items())},
           "races": out}
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(HERE, "race-weather-skipped.json"), "w", encoding="utf-8") as f:
        json.dump(skipped, f, ensure_ascii=False, indent=1)
    with open(os.path.join(HERE, "asos-stations.json"), "w", encoding="utf-8") as f:
        json.dump({"credit": "기상청 자료 (기상자료개방포털 지점정보)", "excluded": sorted(EXCLUDE), "stations": stations}, f, ensure_ascii=False, indent=1)
    print(f"끝: 날씨 {len(out)}개, 뺀 것 {len(skipped)}개, 관측소 {len(used)}곳, 오늘 호출 {budget.used}", file=sys.stderr)


if __name__ == "__main__":
    main()
