// 인증 카드 자료(판 1) 검사(lib/runcard/check.ts) 시험 — 서버(20-S1)가 지킬 것과 같은 규칙(REVISION_v24 §63-4 마 · §63-A ③).
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const RC = await import("../lib/runcard/index.ts");

const pts = (n) => Array.from({ length: n }, (_, i) => [Math.round((i * 1000) / Math.max(1, n - 1)), (i * 37) % 1001]);
const GOOD = {
  v: 1,
  theme: "robom",
  items: [
    { kind: "run", label: "템포런", km: 5.21, sec: 1720, pace: 330 },
    { kind: "strength", label: "근력", sec: 1800 },
  ],
  total: { km: 5.21, sec: 3520 },
  date: "2026-12-12",
  fields: { cadence: 172, laps: [335, 331, 328, 330, 326], bestKm: 326, feel: "good", monthKm: 88.4, streak: 3 },
  route: { pts: pts(40), ar: 1.25, trim: 200 },
  side: "right",
};
const clone = (v) => JSON.parse(JSON.stringify(v));
// GOOD 에는 faces 가 없어요(옛 카드) — 검사가 길이 있으니 ["route","stats"] 로 채워 돌려줘요.
const CHECKED = { ...GOOD, faces: ["route", "stats"] };
const bad = (card, reason, opts) => {
  const out = RC.checkCard(card, opts);
  assert.equal(out.ok, false, `거절해야 해요: ${reason}`);
  if (reason) assert.match(out.reason, reason instanceof RegExp ? reason : new RegExp(`^${reason}`));
};

test("좋은 카드는 받아요(게시판 · 저장 둘 다) · 결과는 그대로", () => {
  for (const board of [true, false]) {
    const out = RC.checkCard(clone(GOOD), { board });
    assert.equal(out.ok, true, out.reason);
    assert.deepEqual(out.card, CHECKED);
  }
  // 길 · 고른 칸 · km 가 없는 카드(실내 · 근력) — 옛 카드라 faces = ["stats"]
  const indoor = { v: 1, theme: "midnight", items: [{ kind: "strength", label: "근력", sec: 1800 }], total: { sec: 1800 }, date: "2026-12-12", fields: {}, side: "left" };
  assert.deepEqual(RC.checkCard(clone(indoor), { board: true }), { ok: true, card: { ...indoor, faces: ["stats"] } });
});

test("모르는 이름은 버려요(맨 위 · items · total · fields · route)", () => {
  const card = clone(GOOD);
  card.extra = "x";
  card.items[0].note = "hi";
  card.total.avg = 1;
  card.fields.level = 3;
  card.route.color = "#fff";
  const out = RC.checkCard(card, { board: true });
  assert.equal(out.ok, true, out.reason);
  assert.deepEqual(out.card, CHECKED);
});

test("몸 자료 · 좌표 이름은 어디에 있든 거절(lat · lon · lng · gpx · hr · kcal · weight 와 비슷한 이름)", () => {
  const names = ["lat", "lon", "lng", "gpx", "hr", "kcal", "weight", "latitude", "longitude", "Lat", "LNG", "startLat", "start_lon", "avgHr", "hr_max", "maxHR", "heartRate", "heart_rate", "heartbeat", "calories", "calorie", "Kcal", "bodyWeight", "weightKg", "body-weight", "bpm", "age", "birthYear", "심박", "평균심박수", "맥박", "칼로리", "소모열량", "몸무게", "체중", "체지방률", "신장", "나이", "생일", "위도", "경도", "시작좌표", "주소", "위치"];
  for (const name of names) {
    const top = clone(GOOD);
    top[name] = 1;
    bad(top, "forbidden");
    const inItem = clone(GOOD);
    inItem.items[0][name] = 1;
    bad(inItem, "forbidden");
    const inFields = clone(GOOD);
    inFields.fields[name] = 1;
    bad(inFields, "forbidden");
    const inRoute = clone(GOOD);
    inRoute.route[name] = [37.5, 127];
    bad(inRoute, "forbidden");
    const deep = clone(GOOD);
    deep.extra = { more: [{ [name]: 1 }] };
    bad(deep, "forbidden");
    assert.equal(RC.forbiddenKey(name), true, name);
  }
  for (const ok of ["laps", "label", "pace", "total", "date", "theme", "items", "kind", "km", "sec", "fields", "cadence", "bestKm", "feel", "monthKm", "streak", "region", "stamp", "nick", "route", "pts", "ar", "trim", "side", "v", "page", "note", "shrink"]) assert.equal(RC.forbiddenKey(ok), false, ok);
  // 몸 자료 칸은 고르는 칸 목록에 아예 없어요
  for (const key of RC.FIELD_KEYS) assert.equal(RC.forbiddenKey(key), false, key);
  assert.ok(!RC.FIELD_KEYS.some((k) => /hr|heart|kcal|calor|weight/i.test(k)));
});

test("길: 점 121개 · 0~1000 밖 · 소수 점 거절 · 게시판은 trim 200 아래 거절(저장 · 공유는 끔 허용)", () => {
  const many = clone(GOOD);
  many.route.pts = pts(121);
  bad(many, "route");
  const ok120 = clone(GOOD);
  ok120.route.pts = pts(120);
  assert.equal(RC.checkCard(ok120, { board: true }).ok, true);
  for (const p of [[-1, 5], [1001, 5], [5, 1200], [5.5, 3], ["1", 2], [1], [1, 2, 3]]) {
    const out = clone(GOOD);
    out.route.pts[3] = p;
    bad(out, "route");
  }
  for (const trim of [0, 100, 199]) {
    const off = clone(GOOD);
    off.route.trim = trim;
    bad(off, "route", { board: true });
    if (trim === 0) assert.equal(RC.checkCard(off, { board: false }).ok, true, "끔은 저장 · 공유에만");
  }
  const odd = clone(GOOD);
  odd.route.trim = 300;
  bad(odd, "route");
  const one = clone(GOOD);
  one.route.pts = [[1, 1]];
  bad(one, "route");
  const arBad = clone(GOOD);
  arBad.route.ar = 0;
  bad(arBad, "route");
});

test("크기 4KB 이하", () => {
  const big = clone(GOOD);
  big.junk = "가".repeat(1400); // 모르는 이름이어도 먼저 크기를 봐요(4,200바이트 넘음)
  bad(big, "too_big");
  const justUnder = clone(GOOD);
  justUnder.junk = "a".repeat(4096 - RC.utf8Bytes(JSON.stringify(justUnder)) - 10);
  assert.equal(RC.utf8Bytes(JSON.stringify(justUnder)), 4096, "딱 4KB 는 받아요");
  assert.equal(RC.checkCard(justUnder).ok, true);
  justUnder.junk += "a";
  bad(justUnder, "too_big");
  justUnder.junk = justUnder.junk.slice(1);
  assert.equal(RC.checkCard(justUnder).ok, true);
  // 가장 큰 진짜 카드(점 120 · 칸 6 · 묶음 6줄 · 20자 이름)도 4KB 안
  const max = clone(GOOD);
  max.route.pts = Array.from({ length: 120 }, () => [1000, 1000]);
  max.items = Array.from({ length: 6 }, () => ({ kind: "run", label: "가".repeat(20), km: 50, sec: 28800, pace: 576 }));
  max.total = { km: 300, sec: 172800 };
  max.fields = { laps: [600, 600, 600, 600, 600], region: "가".repeat(19) + "구", stamp: "가".repeat(20), nick: "가".repeat(20), cadence: 180, monthKm: 300 };
  const out = RC.checkCard(max, { board: true });
  assert.equal(out.ok, true, out.reason);
  assert.ok(RC.utf8Bytes(JSON.stringify(out.card)) <= 4096);
  assert.equal(RC.utf8Bytes("가a"), 4);
  assert.equal(RC.utf8Bytes("🏃"), 4);
});

test("숫자 범위: 거리 0~300km · 시간 · 페이스가 ±5% 안에서 맞아요 · 합계도", () => {
  const far = clone(GOOD);
  far.items[0].km = 301;
  far.total.km = 301;
  bad(far, "items");
  const neg = clone(GOOD);
  neg.items[0].km = -1;
  bad(neg, "items");
  const fastPace = clone(GOOD);
  fastPace.items[0].pace = 300; // 1720 / 5.21 = 330 → 300 은 9% 빠름
  bad(fastPace, "items");
  const near = clone(GOOD);
  near.items[0].pace = 340; // 3% 차이
  assert.equal(RC.checkCard(near).ok, true);
  const paceNoKm = clone(GOOD);
  delete paceNoKm.items[0].km;
  delete paceNoKm.total.km;
  bad(paceNoKm, "items");
  const totalOff = clone(GOOD);
  totalOff.total.sec = 4000; // 합 3520 과 13% 차이
  bad(totalOff, "total");
  const kmOff = clone(GOOD);
  kmOff.total.km = 6;
  bad(kmOff, "total");
  for (const sec of [0, -1, 1.5, Number.NaN, "100", 200000]) {
    const t = clone(GOOD);
    t.items[1].sec = sec;
    bad(t, "items");
  }
  const noItems = clone(GOOD);
  noItems.items = [];
  bad(noItems, "items");
  const sevenItems = clone(GOOD);
  sevenItems.items = Array.from({ length: 7 }, () => ({ kind: "strength", label: "근력", sec: 60 }));
  sevenItems.total = { sec: 420 };
  bad(sevenItems, "items");
});

test("이름 20자 · 종류 · 날짜 · 판 · 테마 · 숫자 자리", () => {
  const long = clone(GOOD);
  long.items[0].label = "가".repeat(21);
  bad(long, "items");
  const exact = clone(GOOD);
  exact.items[0].label = "가".repeat(20);
  assert.equal(RC.checkCard(exact).ok, true);
  const coordy = clone(GOOD);
  coordy.items[0].label = "37.55123 126.98";
  bad(coordy, "items");
  for (const [key, value] of [["v", 2], ["theme", "Robom!"], ["theme", ""], ["date", "2026-02-30"], ["date", "12/12"], ["side", "up"]]) {
    const c = clone(GOOD);
    c[key] = value;
    bad(c, key);
  }
  const kind = clone(GOOD);
  kind.items[0].kind = "bike";
  bad(kind, "items");
  for (const notObj of [null, 5, "card", [], undefined]) bad(notObj, "");
});

test("동네는 시 · 군 · 구로 끝나는 이름만(서버와 같음 — 동 단위 거절)", () => {
  for (const region of ["마포구", "서울특별시 마포구", "수원시", "양평군"]) {
    const c = clone(GOOD);
    c.fields = { region };
    const r = RC.checkCard(c);
    assert.equal(r.ok, true, region);
    assert.equal(r.card.fields.region, region);
  }
});

test("날짜: 2000-01-01 부터 한국 날짜 오늘 +1일까지(서버와 같음 · 시차 · 자정 여유)", () => {
  const at = (date, today) => {
    const c = clone(GOOD);
    c.date = date;
    return RC.checkCard(c, today === undefined ? {} : { today });
  };
  assert.equal(at("1999-12-31").ok, false);
  assert.equal(at("1999-12-31").reason, "date");
  assert.equal(at("2000-01-01").ok, true);
  assert.equal(at("2026-12-12", "2026-12-12").ok, true, "오늘");
  assert.equal(at("2026-12-13", "2026-12-12").ok, true, "내일까지 여유");
  assert.equal(at("2026-12-14", "2026-12-12").reason, "date", "모레는 거절");
  assert.equal(at("2027-01-01", "2026-12-31").ok, true, "해 넘김");
  assert.equal(at("2027-01-02", "2026-12-31").reason, "date");
  assert.equal(at("2026-12-12", "12/12").reason, "date", "오늘 값이 이상하면 거절");
  // 한국 날짜: UTC 12/12 15:00 = 한국 12/13 00:00
  assert.equal(RC.koreaDay(Date.UTC(2026, 11, 12, 14, 59)), "2026-12-12");
  assert.equal(RC.koreaDay(Date.UTC(2026, 11, 12, 15, 0)), "2026-12-13");
  assert.equal(RC.DATE_MIN, "2000-01-01");
});

test("고르는 칸: 6칸까지 · 값 범위", () => {
  const seven = clone(GOOD);
  seven.fields = { cadence: 170, laps: [300], bestKm: 300, feel: "easy", monthKm: 10, streak: 1, nick: "봄" };
  bad(seven, "fields");
  for (const [key, value] of [["cadence", 20], ["cadence", 400], ["laps", [300, 300, 300, 300, 300, 300]], ["laps", [10]], ["bestKm", 5], ["feel", "great"], ["monthKm", -1], ["streak", 1.5], ["region", "가".repeat(21)], ["region", "마포구 망원동"], ["region", "망원동"], ["region", "양평읍"], ["nick", 3]]) {
    const c = clone(GOOD);
    c.fields = { [key]: value };
    bad(c, "fields");
  }
  // 칸 고르기 도우미: 6칸이 차면 더 안 켜지고, 누른 칸은 꺼져요
  let picked = [];
  for (const key of RC.FIELD_KEYS) picked = RC.toggleField(picked, key);
  assert.equal(picked.length, RC.MAX_FIELDS);
  assert.deepEqual(RC.toggleField(picked, picked[0]), picked.slice(1));
  assert.deepEqual(RC.toggleField(["cadence"], "nope"), ["cadence"]);
});

// ── 면(faces) · §63: 길 면을 ✕ 로 빼면 길 자료가 서버로 아예 안 가요. 서버 #240 과 같은 판정 표(거절 이유 이름도 같음). ──
const INDOOR = { v: 1, theme: "midnight", items: [{ kind: "strength", label: "근력", sec: 1800 }], total: { sec: 1800 }, date: "2026-12-12", fields: { region: "서울 마포구" }, side: "left" };
const withFaces = (base, faces) => { const card = clone(base); if (faces !== undefined) card.faces = faces; return card; };
const noRoute = (base) => { const card = clone(base); delete card.route; return card; };
/** [이름, 카드, 기대(받음이면 돌려줄 faces · 아니면 거절 이유)] — 서버 시험과 대조하는 표 */
const FACE_TABLE = [
  ["옛 카드 · 길 있음", withFaces(GOOD, undefined), ["route", "stats"]],
  ["옛 카드 · 길 없음", withFaces(INDOOR, undefined), ["stats"]],
  ["둘 다 · 길 있음", withFaces(GOOD, ["route", "stats"]), ["route", "stats"]],
  ["둘 다 · 순서 바꿈", withFaces(GOOD, ["stats", "route"]), ["route", "stats"]],
  ["길만 · 길 있음", withFaces(GOOD, ["route"]), ["route"]],
  ["숫자만 · 길 없음", withFaces(noRoute(GOOD), ["stats"]), ["stats"]],
  ["둘 다 · 길 자료 없음(실내)", withFaces(INDOOR, ["route", "stats"]), ["route", "stats"]],
  ["숫자만 · 길 있음", withFaces(GOOD, ["stats"]), "route.face"],
  ["숫자만 · 길 모양도 틀림(면 검사가 먼저)", (() => { const card = withFaces(GOOD, ["stats"]); card.route.trim = 300; return card; })(), "route.face"],
  ["빈 배열", withFaces(GOOD, []), "faces"],
  ["빈 배열 · 길 없음", withFaces(INDOOR, []), "faces"],
  ["겹침", withFaces(GOOD, ["route", "route"]), "faces"],
  ["겹침 · 숫자", withFaces(INDOOR, ["stats", "stats"]), "faces"],
  ["모르는 이름", withFaces(GOOD, ["route", "map"]), "faces"],
  ["모르는 이름만", withFaces(INDOOR, ["photo"]), "faces"],
  ["대문자", withFaces(GOOD, ["Route", "stats"]), "faces"],
  ["셋(겹침 포함)", withFaces(GOOD, ["route", "stats", "stats"]), "faces"],
  ["배열 아님(글)", withFaces(GOOD, "route,stats"), "faces"],
  ["배열 아님(객체)", withFaces(GOOD, { route: true }), "faces"],
  ["null", withFaces(GOOD, null), "faces"],
  ["글이 아닌 값", withFaces(GOOD, [1, 2]), "faces"],
];

test("면(faces) 판정 표: 받음 = 다듬은 faces · 거절 = \"faces\" / \"route.face\" (서버 #240 과 같음)", () => {
  for (const [name, card, want] of FACE_TABLE) {
    for (const board of [true, false]) {
      const out = RC.checkCard(clone(card), { board });
      if (Array.isArray(want)) {
        assert.equal(out.ok, true, `${name}: ${out.reason}`);
        assert.deepEqual(out.card.faces, want, name);
        assert.equal(out.card.route !== undefined, card.route !== undefined, `${name}: 길 자료는 들어온 그대로만`);
      } else {
        assert.deepEqual(out, { ok: false, reason: want }, name);
      }
    }
  }
});

test("길 면을 빼면: 길 자료(점 · ar · trim)가 없는 카드만 받아요 · 동네(fields.region)는 그대로", () => {
  const off = noRoute(GOOD);
  off.faces = ["stats"];
  delete off.fields.streak; // 고른 칸은 6칸까지라 하나 빼고 동네를 넣어요.
  off.fields.region = "서울 마포구";
  const out = RC.checkCard(off, { board: true });
  assert.equal(out.ok, true, out.reason);
  assert.equal(out.card.route, undefined);
  assert.deepEqual(out.card.faces, ["stats"]);
  assert.equal(out.card.fields.region, "서울 마포구");
  assert.doesNotMatch(JSON.stringify(out.card), /"pts"|"ar"|"trim"/, "길 값이 남지 않음");
  // route 안의 값 하나라도 남기면 거절(빈 route 객체도).
  for (const route of [{}, { ar: 1.25 }, { trim: 200 }, { pts: [] }]) {
    const left = clone(off);
    left.route = route;
    bad(left, "route.face");
  }
  // faces 는 금지 이름이 아님.
  assert.equal(RC.forbiddenKey("faces"), false);
  assert.deepEqual(RC.CARD_FACES, ["route", "stats"]);
});
