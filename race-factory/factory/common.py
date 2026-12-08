"""Shared constants. Scripts load this file by path (python3 -I
does not add the script folder to sys.path)."""

SIDO = [
    "서울", "부산", "대구", "인천", "광주", "대전", "울산",
    "세종", "경기", "강원", "충북", "충남", "전북", "전남",
    "경북", "경남", "제주",
]
STATUS = ["확정", "예정", "미정"]
TYPES = ["로드", "트레일"]
REQUIRED = [
    "id", "name", "year", "date", "start_time", "sido", "city",
    "venue", "type", "distances", "registration", "fee",
    "capacity", "organizer", "official_url", "registration_url",
    "sources", "status", "verify",
]
# 받는 대회 기간: 처음 판은 2026-12-01 부터. 끝은 "내년 12월 31일"로 해마다 저절로 늘어난다
# (2027 대회가 끝나면 같은 id 에 2028 대회를 적을 수 있게).
def _period():
    import datetime as _dt
    today = _dt.date.today()
    return ("2026-12-01", "%d-12-31" % (today.year + 1))


PERIOD = _period()
# Sites that may be used to find names, never as a source.
AGGREGATORS = [
    "marathon.pe.kr", "marathongo.co.kr", "runable", "runnable",
    "runningwikii.com", "ahotu.com", "blog.naver.com",
    "tistory.com", "cafe.naver.com", "cafe.daum.net",
    "jab-guyver.co.kr", "roadrun.co.kr", "runningkorea",
    "instagram.com", "facebook.com", "youtube.com",
]
STATUS_RANK = {"확정": 0, "예정": 1, "미정": 2}


def load_json(path):
    import json
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save_json(path, data):
    import json
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def is_aggregator(url):
    u = (url or "").lower()
    return any(a in u for a in AGGREGATORS)


def last_checked(race):
    days = [s.get("checked") for s in race.get("sources") or []]
    days = [d for d in days if d]
    return max(days) if days else None
