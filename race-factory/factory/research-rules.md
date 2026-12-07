# Race research rules (for people and agents filling `batches/*.json`)

Period: races held 2026-12-01 .. 2027-12-31 (road + trail, 5K .. ultra).
Today's check date: write the real date you opened the page, `YYYY-MM-DD`.

## Source rules
- OFFICIAL = organizer's own site, the official registration page the organizer
  links to (even if run by a registration agency), or the hosting
  city/county/province/sports council/athletics association's own notice
  (e.g. `*.go.kr`, `*.or.kr` of the 체육회).
- NOT official: 마라톤온라인, 마라톤GO, 러너블, 러닝코리아/마라톤천국 style
  calendars, ahotu, runningwikii, blogs, cafes, news articles, Instagram reposts.
  You may use them ONLY to learn a race name / find the official link.
- Every published field must be read on an official page. Record that URL in
  `sources` with the check date. If not confirmed there -> `null` + note in
  `verify`. Never guess, never carry over last year's value.
- A page about the 2026 edition does NOT confirm 2027 facts. You may record it
  in `prev_edition` (date + url) only.
- 403 / 429 / captcha / login wall -> do not retry or work around; add the
  host to `blocked` in the batch file.
- Facts only, your own short words. No copied descriptions.
- Polite: one page at a time, no hammering one host.

## Record shape (one object per race)
```
{
  "id": "seoul-marathon",          // stable slug, lowercase a-z0-9-, no year
  "name": "2027 서울마라톤 겸 제97회 동아마라톤",  // official name as shown
  "year": 2027,                    // year of the edition (2026 only for Dec 2026)
  "date": "2027-03-21",            // null if not announced
  "start_time": "08:00",           // first start, HH:MM, or null
  "sido": "서울",                  // one of the 17 below
  "city": "종로구",                // 시/군/구 or null
  "venue": "광화문광장",           // start/assembly place or null
  "type": "로드",                  // "로드" | "트레일"
  "distances": ["풀", "10K"],      // labels below, longest first
  "registration": {"open": "2026-06-01T19:00:00+09:00", "close": null},
  "fee": {"풀": 50000, "10K": 40000},   // KRW per distance, or null
  "capacity": 38000,               // int total, or {"풀": 20000}, or null
  "organizer": "동아일보, 서울특별시, 대한육상연맹",  // 주최/주관 or null
  "official_url": "https://seoul-marathon.com/96",
  "registration_url": null,
  "sources": [{"url": "https://seoul-marathon.com/96", "checked": "2026-12-05",
               "fields": ["date", "venue", "distances", "organizer"]}],
  "status": "확정",                // see below
  "verify": "출발 시각·참가비 공식 페이지에 없음",  // or null
  "prev_edition": {"date": "2026-03-15", "url": "..."}  // optional
}
```
- sido: 서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주
- distances: "울트라100K" style for ultra (e.g. "100K", "50K"), "풀", "하프",
  "30K", "20K", "10K", "5K", "3K"; trail use e.g. "트레일50K". Fun-run/걷기
  courses may be "건강달리기" (but do not include events that are only walks).
- datetimes: ISO 8601 with `+09:00`. If only a date is given for open, use
  `T00:00:00+09:00`; for close, `T23:59:00+09:00`, and say so in `verify`
  (e.g. "접수 시각 미표기").

## status
- 확정: an official page states the 2027 (or Dec 2026) date plainly.
- 예정: an official page states the date but calls it tentative (예정/잠정/변동 가능).
- 미정: the race is real and recurring, official page found, but no date for
  this edition yet -> `date: null`, put last edition in `prev_edition`.
  Do not include races where you cannot find any official page at all; list
  them in `unconfirmed_names` instead.

## Batch file
`batches/<name>.json` = `{"batch": "...", "races": [...], "blocked": [{"host": "...", "why": "403"}], "unconfirmed_names": ["..."]}`
