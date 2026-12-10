// 러닝 사전 자료(data/dict/*) 단위 시험. `node --experimental-strip-types --test` 로 돈다(빌드 없이).
import assert from "node:assert/strict";
import test from "node:test";
import { BEGINNER_TERMS, TERMS, getTerm, termsByTopic } from "../data/dict/terms.ts";
import { DICT_TOPICS } from "../data/dict/types.ts";
import { canAutoLink, createTermFinder } from "../data/dict/find.ts";
import { kstDayNumber, pickTermOfDay } from "../data/dict/today.ts";

const ids = TERMS.map((term) => term.id);
const finder = createTermFinder(TERMS);
const linked = (text, options) => finder.find(text, options).map((match) => `${match.text}:${match.id}`);

// ───────── 자료 모양 ─────────

test("낱말은 183개, 주제 5개 개수가 기획(훈련 42·기록 36·장비 35·대회 34·몸 36)과 같다", () => {
  assert.equal(TERMS.length, 183);
  const counts = Object.fromEntries(DICT_TOPICS.map((topic) => [topic.id, termsByTopic(topic.id).length]));
  assert.deepEqual(counts, { training: 42, record: 36, gear: 35, race: 34, body: 36 });
  assert.equal(BEGINNER_TERMS.length, 83, "초보 먼저 83개");
});

test("id 는 겹치지 않고 영문 소문자 슬러그다", () => {
  assert.equal(new Set(ids).size, ids.length, "id 중복");
  for (const id of ids) assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, id);
});

test("낱말·별칭·검색 말이 두 낱말에 겹치지 않는다", () => {
  const owner = new Map();
  for (const term of TERMS) {
    for (const word of [term.word, ...term.aliases, ...(term.searchOnly ?? [])]) {
      const key = word.replace(/\s+/g, "");
      assert.ok(!owner.has(key) || owner.get(key) === term.id, `"${word}" 가 ${owner.get(key)} 와 ${term.id} 에 같이 있음`);
      owner.set(key, term.id);
    }
  }
});

test("related 는 모두 있는 id 이고, 자기 자신·중복이 없고, 1~4개다", () => {
  const known = new Set(ids);
  for (const term of TERMS) {
    assert.ok(term.related.length >= 1 && term.related.length <= 4, `${term.id} related ${term.related.length}개`);
    assert.equal(new Set(term.related).size, term.related.length, `${term.id} related 중복`);
    for (const id of term.related) {
      assert.ok(known.has(id), `${term.id} → 없는 id ${id}`);
      assert.notEqual(id, term.id, `${term.id} 가 자기 자신을 가리킴`);
    }
  }
});

test("0-A Term 부품과 약속한 칸 {id, word, short, long?, topic} 이 모두 있다", () => {
  const topics = new Set(DICT_TOPICS.map((topic) => topic.id));
  for (const term of TERMS) {
    for (const key of ["id", "word", "short", "long", "topic", "level"]) {
      assert.equal(typeof term[key], "string", `${term.id}.${key}`);
      assert.ok(term[key].trim().length > 0, `${term.id}.${key} 비어 있음`);
    }
    assert.ok(topics.has(term.topic), `${term.id} topic ${term.topic}`);
    assert.ok(term.level === "beginner" || term.level === "intermediate", `${term.id} level`);
    assert.ok(Array.isArray(term.aliases), `${term.id} aliases`);
    assert.equal(getTerm(term.id), term);
  }
});

// ───────── 글 규칙 ─────────

test("short 는 한 줄 28자 안(25자 안팎), 해요체로 끝나고 마침표가 없다", () => {
  for (const term of TERMS) {
    assert.ok(term.short.length >= 8 && term.short.length <= 28, `${term.id} short ${term.short.length}자: ${term.short}`);
    assert.ok(term.short.endsWith("요"), `${term.id} short 끝: ${term.short}`);
    assert.ok(!/\n/.test(term.short), `${term.id} short 줄바꿈`);
  }
});

test("long 은 해요체 3~6문장이고 '~다.' 로 끝나는 문장이 없다", () => {
  for (const term of TERMS) {
    const sentences = term.long.match(/요[.!?](?=\s|$)/g) ?? [];
    assert.ok(sentences.length >= 3 && sentences.length <= 6, `${term.id} long ${sentences.length}문장`);
    assert.ok(/요[.!?]$/.test(term.long), `${term.id} long 끝`);
    assert.ok(!/[다니]\.(\s|$)/.test(term.long), `${term.id} long 에 '~다.' 문장`);
    assert.ok(term.long.length <= 330, `${term.id} long ${term.long.length}자`);
  }
});

const FORBIDDEN = [
  "치료법", "처방", "완치", "특효", "진단", "약을 먹", "보장", "무조건", "절대", "100%",
  "최고의 러닝화", "반드시 낫", "바보", "멍청", "뚱뚱", "늙은",
];

test("금지어가 없다(치료·처방·단정·깎아내리는 말)", () => {
  for (const term of TERMS) {
    const text = [term.word, term.short, term.long, ...term.aliases].join(" ");
    for (const bad of FORBIDDEN) assert.ok(!text.includes(bad), `${term.id} 에 금지어 "${bad}"`);
  }
});

test("source 는 이름만 짧게 적는다(주소·문장 옮기기 없음)", () => {
  for (const term of TERMS) {
    if (term.source === undefined) continue;
    assert.ok(term.source.length <= 40, `${term.id} source 길이`);
    assert.ok(!/https?:|www\.|\.com|\.kr/.test(term.source), `${term.id} source 에 주소`);
  }
});

// ───────── 몸이 아픈 낱말 ─────────

const MUST_CLINIC = [
  "runners-knee", "itbs", "shin-splints", "plantar-fasciitis", "achilles-pain", "stress-fracture",
  "red-s", "persistent-fatigue", "overtraining", "doms", "cramp", "blister", "black-toenail",
];
const MUST_EMERGENCY = ["heat-stroke", "hyponatremia", "hypothermia", "dehydration", "side-stitch"];

test("통증·부상 낱말은 '아프면 쉬고 병원' 한 줄, 응급 낱말은 '바로 119' 가 들어 있다", () => {
  for (const id of MUST_CLINIC) {
    const term = getTerm(id);
    assert.equal(term?.care, "clinic", `${id} care`);
    assert.ok(term.long.includes("병원"), `${id} 에 병원 문장 없음`);
  }
  for (const id of MUST_EMERGENCY) {
    const term = getTerm(id);
    assert.equal(term?.care, "emergency", `${id} care`);
    assert.ok(term.long.includes("바로 119"), `${id} 에 119 문장 없음`);
  }
  for (const term of TERMS) {
    if (term.care === "clinic") assert.ok(term.long.includes("병원"), `${term.id} clinic 인데 병원 문장 없음`);
    if (term.care === "emergency") assert.ok(term.long.includes("119"), `${term.id} emergency 인데 119 없음`);
  }
});

// ───────── 본문 밑줄(낱말 찾기) ─────────

test("긴 낱말 먼저: '레이스 페이스' 는 '페이스' 로, '오토랩' 은 '랩' 으로 쪼개지지 않는다", () => {
  assert.deepEqual(linked("레이스 페이스를 지켜요"), ["레이스 페이스:race-pace"]);
  assert.deepEqual(linked("오토랩을 켜요"), ["오토랩:auto-lap"]);
  assert.deepEqual(linked("젖산 역치를 올려요"), ["젖산 역치:lactate-threshold"]);
  assert.deepEqual(linked("기록칩을 달아요"), ["기록칩:timing-chip"]);
});

test("한 쪽에 같은 낱말은 처음 한 번만(같은 seen 을 넘긴 여러 칸 포함, 별칭도 같은 낱말로 셈)", () => {
  assert.deepEqual(linked("템포런 뒤에 또 템포런"), ["템포런:tempo-run"]);
  const seen = new Set();
  assert.deepEqual(linked("템포런 20분", { seen }), ["템포런:tempo-run"]);
  assert.deepEqual(linked("템포주와 인터벌", { seen }), ["인터벌:interval"]);
  assert.ok(seen.has("tempo-run") && seen.has("interval"));
  // 이미 친 '오토랩'이 다시 나와도 그 안의 글자가 다른 낱말로 걸리지 않는다.
  const seen2 = new Set(["auto-lap"]);
  assert.deepEqual(linked("오토랩 켜고 오토랩", { seen: seen2 }), []);
});

test("max 로 칸당 개수를 자른다", () => {
  assert.equal(finder.find("이지런, 템포런, 인터벌, 롱런, 쿨다운", { max: 2 }).length, 2);
});

test("한국어 경계: 다른 낱말 속이나 앞에 한글이 붙은 곳은 잡지 않고, 조사는 붙어도 잡는다", () => {
  assert.deepEqual(linked("하프는 처음이에요"), ["하프:half-marathon"]);
  assert.deepEqual(linked("롱런이에요"), ["롱런:long-run"]);
  assert.deepEqual(linked("인터벌로 마무리"), ["인터벌:interval"]);
  assert.deepEqual(linked("하프코스"), ["하프코스:half-marathon"]);
  assert.deepEqual(linked("하프물범"), [], "하프 + 다른 낱말");
  assert.deepEqual(linked("슈퍼하프"), [], "앞에 한글");
  assert.deepEqual(linked("근력운동 20분"), ["근력운동:strength-training"], "띄어쓰기 없는 꼴");
});

test("영문 낱말은 영문·숫자 경계를 지킨다", () => {
  assert.deepEqual(linked("하프 PB를 깼어요"), ["하프:half-marathon", "PB:pb"]);
  assert.deepEqual(linked("PBS 방송"), []);
  assert.deepEqual(linked("10km 달려요"), [], "10km 는 10K 가 아님");
  assert.deepEqual(linked("15K 대회"), [], "15K 안의 5K");
  assert.deepEqual(linked("10K 신청"), ["10K:ten-k"]);
});

test("한글 두 글자 이하 낱말은 따로 허락한 대표 낱말만 자동 밑줄(랩·벽·기록은 사전·검색에서만)", () => {
  assert.deepEqual(linked("랩탑으로 벽돌 기록을 봐요"), []);
  assert.deepEqual(linked("랩 기록과 벽"), []);
  assert.equal(canAutoLink(getTerm("lap"), "랩"), false);
  assert.equal(canAutoLink(getTerm("the-wall"), "벽"), false);
  assert.equal(canAutoLink(getTerm("half-marathon"), "하프"), true);
  for (const { text, id } of finder.patterns) {
    const hangul = [...text].filter((ch) => /[가-힣]/.test(ch)).length;
    if (hangul > 0 && hangul <= 2 && !/[A-Za-z0-9]/.test(text)) {
      const term = getTerm(id);
      assert.equal(term.autoLink, true, `${text}(${id}) 는 autoLink:true 없이 짧은 한글`);
      assert.equal(text, term.word, `${text}(${id}) 는 대표 낱말만`);
    }
  }
});

test("searchOnly 말은 본문 밑줄에 쓰지 않는다", () => {
  const patternTexts = new Set(finder.patterns.map((pattern) => pattern.text));
  for (const term of TERMS) {
    for (const word of term.searchOnly ?? []) assert.ok(!patternTexts.has(word), `${term.id} searchOnly "${word}" 가 밑줄 목록에 있음`);
  }
  assert.deepEqual(linked("일사병 조심, 오르막 많아요"), []);
});

test("segments 는 원문을 빠짐없이 이어 붙이고 낱말 칸에 id 를 단다", () => {
  const text = "주말엔 LSD 2시간, 끝나고 정적 스트레칭.";
  const parts = finder.segments(text);
  assert.equal(parts.map((part) => part.text).join(""), text);
  assert.deepEqual(parts.filter((part) => part.termId).map((part) => part.termId), ["lsd", "static-stretching"]);
  assert.deepEqual(finder.segments(""), [{ text: "" }]);
});

test("긴 본문도 금방 끝난다(1만 자 20번 < 1초)", () => {
  const sample = "이번 주는 이지런 40분과 템포런 20분, 주말엔 롱런 15km를 달려요. 하프 PB를 노려요. ".repeat(200);
  const started = performance.now();
  for (let i = 0; i < 20; i += 1) finder.find(sample);
  assert.ok(performance.now() - started < 1000);
});

// ───────── 오늘의 러닝 용어 ─────────

test("한국 날짜 기준: 같은 날이면 몇 시든 같은 낱말, 자정(한국)에 바뀐다", () => {
  const morning = pickTermOfDay(TERMS, new Date("2026-12-10T00:00:00+09:00"));
  const night = pickTermOfDay(TERMS, new Date("2026-12-10T23:59:59+09:00"));
  const nextDay = pickTermOfDay(TERMS, new Date("2026-12-11T00:00:00+09:00"));
  assert.equal(morning.id, night.id);
  assert.equal(pickTermOfDay(TERMS, "2026-12-10").id, morning.id, "글자 날짜도 같은 결과");
  assert.notEqual(nextDay.id, morning.id);
  assert.equal(kstDayNumber(new Date("2026-12-09T15:00:00Z")), kstDayNumber("2026-12-10"), "UTC 15시 = 한국 다음 날 0시");
});

test("목록 순서가 바뀌어도 같은 날은 같은 낱말", () => {
  const reversed = [...TERMS].reverse();
  for (const day of ["2026-12-10", "2027-03-01", "2030-07-15"]) {
    assert.equal(pickTermOfDay(reversed, day).id, pickTermOfDay(TERMS, day).id);
  }
});

test("183일 한 바퀴 동안 낱말이 겹치지 않고, 어제와 오늘이 같은 날이 없다(5년)", () => {
  const start = kstDayNumber("2026-01-01");
  const n = TERMS.length;
  const cycleStart = Math.ceil(start / n) * n;
  const oneCycle = new Set();
  for (let day = cycleStart; day < cycleStart + n; day += 1) {
    oneCycle.add(pickTermOfDay(TERMS, new Date(day * 86_400_000)).id);
  }
  assert.equal(oneCycle.size, n);
  let previous = "";
  for (let day = start; day < start + 365 * 5; day += 1) {
    const id = pickTermOfDay(TERMS, new Date(day * 86_400_000)).id;
    assert.notEqual(id, previous, `day ${day}`);
    previous = id;
  }
});

test("filter 로 초보 먼저만 고를 수 있고, 빈 목록이면 undefined", () => {
  for (const day of ["2026-12-10", "2026-12-11", "2026-12-12"]) {
    assert.equal(pickTermOfDay(TERMS, day, { filter: (term) => term.level === "beginner" }).level, "beginner");
  }
  assert.equal(pickTermOfDay([], "2026-12-10"), undefined);
});
