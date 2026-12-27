import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { BAD_WORD_PATTERNS, BAD_WORD_TEXT, hasBadWord } = await import("../lib/live/bad-words.ts");
const { sendChat, createMeetup, createCrewRoom, updateRoomSettings } = await import("../lib/live/api.ts");
const { createMeetupAt } = await import("../lib/live/meet-v2.ts");
const { addBoardComment, createBoardPost } = await import("../lib/live/board-v2.ts");
const { toLiveError } = await import("../lib/live/errors.ts");

const BLOCK = ["씨발", "아 씨발 힘들어", "씨발놈아", "씨.발", "씨1발", "씨\u200b발", "시발", "아시발 비 온다", "개시발", "진짜 시발", "씨팔", "시팔", "ㅅㅂ", "ㅆㅂ 뭐야", "ㅄ", "병신", "이 병신아", "개병신", "븅신",
  "좆같네", "썅", "지랄하네", "니미럴", "엠창", "느금마", "창녀", "미친놈", "미친 년", "존나 빨라", "개존나", "염병하네", "개새끼", "개 새끼야", "이 새끼 봐라", "저새끼", "애새끼", "섹스", "FUCK you", "fuuuck", "bullshit", "Shit", "bitch", "porn", "sex"];
const PASS = [
  // 몸과 달리기
  "다시 발목이 아파요", "다시발목", "새끼발가락에 물집", "이 새끼발가락이 아파요", "새끼 발톱이 빠졌어요", "해 보지 마세요", "뛰어 보지 않을래요", "아직 자지 마요", "씨 발 냄새 말고 날씨 발표", "날씨, 발목 다 좋아요",
  "민수씨발목 괜찮아요?", "김 대리님 씨 발 사이즈", "아저씨발이 아파요", "솜씨발휘", "3시 발산역 앞", "3시발산역", "7시 발대식", "오전 일곱시·발산역", "출시발표", "개시발표", "다시 발바닥 스트레칭", "시발점은 여의도", "시발역에서 만나요", "시발 열차 타요",
  "1시 팔당대교", "시 팔당", "팔꿈치", "번개 새벽 러닝", "번개새벽런", "무지개 새 신발", "전염병 조심", "질병신고", "발병 신경 쓰여요", "병신년 대회", "이쪽 존 나눠서 뛰어요", "존2로 나가요", "에섹스", "서섹스 마라톤", "섹스폰 공연", "shiitake", "shitake", "unisex 티", "Essex 10K",
  "느금 말고 지금", "새끼 고양이 봤어요", "저 새끼 강아지 귀여워", "새끼줄", "미친년도 기록", "아미친구들", "인터벌 400m 8개", "빌드업 10km 5:30", "카본화 신어요", "젖산 역치", "VO2max 훈련", "파틀렉",
  // 땅과 역
  "신시도", "시흥시 발안", "안양시 팔달", "수원시 팔달구", "하남시 팔당", "창녕군", "보지도 못한 길", "발산역", "병점역", "신도림", "좌천역", "개봉역", "시청역", "씨사이드파크", "씨티병원 앞", "소요산", "염창역", "염전 해안길",
  // 사람
  "이병신", "김시발우", "박새끼리", "조나단", "전나영", "지란", "나미", "이미친", "강아지", "병선", "창녕 조씨", "김씨 발 치수",
];

test("막는 말은 막힘", () => { for (const t of BLOCK) assert.equal(hasBadWord(t), true, t); });
test("멀쩡한 말은 안 막힘", () => { for (const t of PASS) assert.equal(hasBadWord(t), false, t); assert.equal(hasBadWord("", null, undefined), false); });

test("로봄의 장소, 대회, 동네, 훈련 이름은 하나도 안 막힘", () => {
  const root = new URL("../data/", import.meta.url);
  const hit = [];
  for (const f of ["places.json", "races.json", "places-courses.json", "race-courses.json", "race-venues.json", "races-search.json", "place-easy.json", "place-info.json", "regions.ts", "workouts.ts", "train-library.ts", "dict/terms.ts", "osm-places/seoul.json", "osm-places/gyeonggi.json", "osm-places/jeonnam-gwangju.json", "osm-places/gyeongbuk.json", "osm-places/gyeongnam.json", "osm-places/busan.json"]) {
    const u = new URL(f, root);
    if (!existsSync(u)) continue;
    for (const m of readFileSync(u, "utf8").matchAll(/"((?:[^"\\\n]|\\.){2,})"/g)) if (/[가-힣a-z]/i.test(m[1]) && hasBadWord(m[1])) hit.push(`${f}: ${m[1].slice(0, 60)}`);
  }
  assert.deepEqual(hit, []);
});

test("서버의 목록과 똑같음", (t) => {
  const u = new URL("../../supabase/migrations/20261228093000_v2s_bad_words.sql", import.meta.url);
  if (!existsSync(u)) return t.skip("서버 목록은 아직 없음");
  const sql = readFileSync(u, "utf8").split("-- 목록 시작")[1].split("-- 목록 끝")[0];
  assert.deepEqual([...sql.matchAll(/^\s*'(.*)',?$/gm)].map((m) => m[1]), [...BAD_WORD_PATTERNS]);
});

test("톡, 정모, 게시판: 막는 말이면 서버를 부르지 않고 같은 말로 알림, 멀쩡하면 보냄", async () => {
  let calls = 0;
  const db = { rpc: async () => { calls += 1; return { data: { id: "00000000-0000-4000-8000-000000000001", body: "다시 발목이 아파요", meetup_id: "00000000-0000-4000-8000-000000000001" }, error: null }; } };
  const day = new Date(Date.now() + 57 * 3600_000).toISOString().slice(0, 10), place = "00000000-0000-4000-8000-000000000002";
  const meet = { placeId: place, startsAt: `${day}T19:00:00+09:00`, title: "저녁 러닝", capacity: 8, minMembers: 3 };
  for (const r of [await sendChat(db, "c-x", "씨발"), await createMeetup(db, { ...meet, title: "개새끼 러닝" }), await createMeetupAt(db, { ...meet, title: "개새끼 러닝" }), await createMeetupAt(db, { ...meet, description: "씨발 뛰자" }), await createMeetupAt(db, { ...meet, hint: "씨발 앞" })]) {
    assert.equal(r.ok, false); assert.equal(r.error.code, "BANNED_WORD"); assert.equal(r.error.text, BAD_WORD_TEXT);
  }
  for (const r of [await createBoardPost(db, { cat: "잡담", title: "병신", body: "글" }), await addBoardComment(db, place, "씨발")]) { assert.equal(r.ok, false); assert.equal(r.error.code, "BANNED_WORD"); }
  assert.equal(calls, 0);
  assert.equal((await sendChat(db, "c-x", "다시 발목이 아파요")).ok, true);
  assert.equal((await createMeetupAt(db, meet)).ok, true);
  assert.equal(calls, 2);
  // 서버가 막았을 때도 같은 말(서버 hint)
  assert.equal(toLiveError({ message: "BANNED_WORD", hint: BAD_WORD_TEXT }).text, BAD_WORD_TEXT);
});

test("톡방 이름, 소개, 규칙도 봄", async () => {
  let calls = 0;
  const db = { rpc: async () => { calls += 1; return { data: { room_id: "c-x", changed: [] }, error: null }; } };
  const room = { title: "새벽 러닝", description: "", regionCode: null, paceLabel: null, rules: [] };
  for (const r of [await createCrewRoom(db, { title: "병신 모임", rulesAgreed: true }), await updateRoomSettings(db, "c-x", { ...room, description: "씨발" }), await updateRoomSettings(db, "c-x", { ...room, rules: ["지랄 금지"] })]) assert.equal(r.error?.code, "BANNED_WORD");
  assert.equal(calls, 0);
  assert.equal((await updateRoomSettings(db, "c-x", { ...room, title: "번개 새벽 러닝" })).ok, true);
});
