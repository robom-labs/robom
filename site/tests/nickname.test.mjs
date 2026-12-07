// 닉네임 중복 확인(MASTER_PLAN §15-24) 단위 시험: 정규화 · 규칙 · 금지어 · 미리 보기 흉내 · 서버 함수 이름·인자·결과 바꾸기 · 가입 저장 오류.
// 서버 규칙과 같은지는 test:live-sql(진짜 SQL)이 본다. 빌드 없이 .ts 를 바로 불러온다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const nick = await import("../lib/live/nickname.ts");
const live = await import("../lib/live/api.ts");
const { toLiveError } = await import("../lib/live/errors.ts");
const data = await import("../lib/auth/data.ts");

/** RPC 하나만 있는 가짜 창구. 부른 것을 calls 에 남긴다. */
function fakeRpc(answers = {}) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args) { calls.push({ fn, args }); const answer = answers[fn]; return typeof answer === "function" ? answer(args) : answer ?? { data: null, error: null }; },
  };
}

test("같은 닉네임: 앞뒤 빈칸 없앰 · NFC · 영문 소문자", () => {
  assert.equal(nick.normalizeNickname("  PiRi\t"), "piri");
  assert.equal(nick.normalizeNickname("피리 "), "피리");
  const nfd = "피리".normalize("NFD");
  assert.notEqual(nfd, "피리");
  assert.equal(nick.normalizeNickname(nfd), "피리");
  assert.ok(nick.sameNickname("PIRI", "piri"));
  assert.ok(nick.sameNickname("피리", ` ${nfd} `));
  assert.ok(!nick.sameNickname("피리", "피리런"));
  // 저장 모양은 대소문자 그대로 + NFC
  assert.equal(nick.cleanNickname(`  Piri${nfd}  `), "Piri피리");
});

test("규칙: 2~10자 · 한글·영문·숫자만 · 가운데 빈칸 없음", () => {
  for (const ok of ["피리", "RunnerQA", "새벽러너23", "가나다라마바사아자차"]) assert.equal(nick.nicknameRuleProblem(ok), null, ok);
  for (const bad of ["", " ", "피", "가나다라마바사아자차카", "피리 런", "피리_런", "피리.런", "ㅍㄹ", "피리!", "ＰＩＲＩ"]) assert.equal(nick.nicknameRuleProblem(bad), "invalid", JSON.stringify(bad));
  assert.equal(nick.nicknameRuleProblem("  피리  "), null, "앞뒤 빈칸은 세지 않음");
});

test("금지어: 사칭 낱말 + 욕설, 부분·대소문자 상관없이", () => {
  for (const bad of ["로봄", "로봄공식", "러닝봄짱", "운영자", "관리자1", "Admin7", "xROBOMx", "공식러너", "씨발러너", "fuckrun"]) assert.equal(nick.nicknameRuleProblem(bad), "banned", bad);
  assert.equal(nick.nicknameRuleProblem("관리러너"), null, "관리자 가 아닌 관리 는 괜찮음");
  assert.equal(new Set(nick.NICKNAME_BANNED).size, nick.NICKNAME_BANNED.length, "목록에 같은 말 두 번 없음");
  assert.ok(nick.NICKNAME_BANNED.every((word) => word === word.toLowerCase() && word === word.normalize("NFC")), "목록은 정규화된 모양");
});

test("결과 한 줄과 색(보드 PcWelcome 2)", () => {
  assert.equal(nick.NICKNAME_TEXT.ok, "쓸 수 있는 닉네임");
  assert.equal(nick.NICKNAME_TEXT.taken, "이미 쓰는 닉네임");
  assert.equal(nick.NICKNAME_TEXT.invalid, "2~10자, 한글·영문·숫자만");
  assert.equal(nick.NICKNAME_TEXT.banned, "쓸 수 없는 말");
  assert.equal(nick.NICKNAME_TEXT.idle, "중복 확인을 눌러 주세요");
  assert.equal(nick.NICKNAME_TEXT.race, "방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로");
  assert.equal(nick.nicknameTone("ok"), "ok");
  for (const bad of ["taken", "invalid", "banned", "race"]) assert.equal(nick.nicknameTone(bad), "bad");
  for (const plain of ["idle", "checking", "limited", "error"]) assert.equal(nick.nicknameTone(plain), "plain");
});

test("미리 보기 흉내: 피리 · 시험러너비 는 이미 쓰는 닉네임, 내 이름은 ok", () => {
  assert.equal(nick.previewNicknameVerdict("피리"), "taken");
  assert.equal(nick.previewNicknameVerdict(" 시험러너비 "), "taken");
  assert.equal(nick.previewNicknameVerdict("RUNNER"), "taken");
  assert.equal(nick.previewNicknameVerdict("새벽피리"), "ok");
  assert.equal(nick.previewNicknameVerdict("피리", "피리"), "ok");
  assert.equal(nick.previewNicknameVerdict("피"), "invalid");
  assert.equal(nick.previewNicknameVerdict("로봄피리"), "banned");
});

test("다음 바꿀 날 글자(서울 날짜)", () => {
  assert.equal(nick.nicknameDateText("2027-01-06"), "2027. 1. 6");
  assert.equal(nick.nicknameDateText("2027-01-05T16:00:00Z"), "2027. 1. 6", "UTC 오후 4시 = 서울 다음 날");
});

test("nicknameCheck: 화면 규칙에 걸리면 서버에 안 묻고, 통과하면 nickname_check({p}) 의 status 만 쓴다", async () => {
  const db = fakeRpc({ nickname_check: ({ p }) => ({ data: { status: p === "피리" ? "taken" : "ok" }, error: null }) });
  assert.equal(await live.nicknameCheck(db, "피"), "invalid");
  assert.equal(await live.nicknameCheck(db, "로봄짱"), "banned");
  assert.equal(db.calls.length, 0, "규칙·금지어는 서버에 안 물음");
  assert.equal(await live.nicknameCheck(db, " 피리 "), "taken");
  assert.equal(await live.nicknameCheck(db, "새벽피리"), "ok");
  assert.deepEqual(db.calls, [{ fn: "nickname_check", args: { p: "피리" } }, { fn: "nickname_check", args: { p: "새벽피리" } }]);
  assert.equal(live.LIVE_RPC.nicknameCheck, "nickname_check");
  // 서버가 모르는 값·오류·속도 제한
  assert.equal(await live.nicknameCheck(fakeRpc({ nickname_check: { data: { status: "weird" }, error: null } }), "새벽피리"), "error");
  assert.equal(await live.nicknameCheck(fakeRpc({ nickname_check: { data: null, error: { message: "RATE_LIMITED", code: "P0001", hint: "잠깐 뒤 다시" } } }), "새벽피리"), "limited");
  assert.equal(await live.nicknameCheck(fakeRpc({ nickname_check: { data: null, error: { message: "Failed to fetch", code: "NETWORK" } } }), "새벽피리"), "error");
  // 서버에 새 함수가 아직 없으면(PGRST202) 옛 check_nickname_available 로
  const legacy = fakeRpc({ nickname_check: { data: null, error: { message: "Could not find the function", code: "PGRST202" } }, check_nickname_available: ({ next_nickname }) => ({ data: { valid: true, available: next_nickname !== "피리", nickname: next_nickname }, error: null }) });
  assert.equal(await live.nicknameCheck(legacy, "피리"), "taken");
  assert.equal(await live.nicknameCheck(legacy, "새벽피리"), "ok");
  assert.deepEqual(legacy.calls.map((call) => call.fn), ["nickname_check", "check_nickname_available", "nickname_check", "check_nickname_available"]);
  // 서버가 규칙을 더 엄하게 보면 그 결과를 따른다
  assert.equal(await live.nicknameCheck(fakeRpc({ nickname_check: { data: { status: "banned" }, error: null } }), "새벽피리"), "banned");
});

test("changeNickname · getNicknameStatus: 이름·인자·오류 코드", async () => {
  const ok = fakeRpc({ change_nickname: { data: { ok: true, nickname: "새벽피리", counted: true, next_change_at: "2027-01-06T05:00:00+00:00" }, error: null } });
  assert.deepEqual(await live.changeNickname(ok, "  새벽피리 "), { ok: true, data: { nickname: "새벽피리", counted: true, nextChangeAt: "2027-01-06T05:00:00+00:00" } });
  assert.deepEqual(ok.calls, [{ fn: "change_nickname", args: { p_nickname: "새벽피리" } }]);
  const bad = fakeRpc();
  const invalid = await live.changeNickname(bad, "피 리");
  assert.equal(invalid.ok, false);
  assert.equal(invalid.error.code, "NICKNAME_INVALID");
  assert.equal((await live.changeNickname(bad, "관리자1")).error.code, "NICKNAME_BANNED");
  assert.equal(bad.calls.length, 0);
  const race = await live.changeNickname(fakeRpc({ change_nickname: { data: null, error: { message: "NICKNAME_TAKEN", code: "23505", hint: "방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로" } } }), "새벽피리");
  assert.equal(race.error.code, "NICKNAME_TAKEN");
  const soon = await live.changeNickname(fakeRpc({ change_nickname: { data: null, error: { message: "NICKNAME_CHANGE_TOO_SOON", code: "P0001", hint: "2027-01-06" } } }), "새벽피리");
  assert.equal(soon.error.code, "NICKNAME_CHANGE_TOO_SOON");
  assert.equal(soon.error.hint, "2027-01-06");
  const state = await live.getNicknameStatus(fakeRpc({ get_nickname_status: { data: { nickname: "피리", can_change: false, next_change_at: "2027-01-06T05:00:00+00:00", last_changed_at: "2026-12-07T05:00:00+00:00" }, error: null } }));
  assert.deepEqual(state, { ok: true, data: { nickname: "피리", canChange: false, nextChangeAt: "2027-01-06T05:00:00+00:00", lastChangedAt: "2026-12-07T05:00:00+00:00" } });
  assert.equal(toLiveError({ message: "NICKNAME_BANNED", code: "P0001" }).text, "쓸 수 없는 말");
  assert.equal(toLiveError({ message: "NICKNAME_TAKEN", code: "23505" }).code, "NICKNAME_TAKEN", "23505 지만 도배 막기 아님");
});

test("가입 저장(complete_signup) 오류 → 화면 이유", async () => {
  const backend = (error) => ({ kind: "mock", async rpc() { return { data: null, error }; } });
  const input = { nickname: "새벽피리", birthYear: 1990, birthdayPassed: null, regionCode: "서울 마포구" };
  assert.deepEqual(await data.completeSignup(backend({ message: "NICKNAME_TAKEN", code: "23505" }), input), { ok: false, reason: "taken" });
  assert.deepEqual(await data.completeSignup(backend({ message: "NICKNAME_BANNED", code: "P0001" }), input), { ok: false, reason: "banned" });
  assert.deepEqual(await data.completeSignup(backend({ message: "NICKNAME_INVALID", code: "P0001" }), input), { ok: false, reason: "invalid" });
  assert.equal(data.RPC.nicknameCheck, "nickname_check");
});
