// 방침 15번 30일 알림 "계정에 저장하는 것이 늘어요"(플랜 진행 · 내가 만든 훈련 · 앱 기록 요약 · 날짜별 훈련 블록 줄 · 쉬는 날).
// 시행일(알린 날 + 30일) 전에는 방침 어디에도 날짜 없이 "계정에 저장"이라고 쓰지 않아요. 빌드 없이 data/legal.ts 와 서버 마이그레이션을 바로 읽어요.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

const { ACCOUNT_SAVE_NOTICE, ACCOUNT_SAVE_NOTICE_DAYS, ACCOUNT_SAVE_NOTICE_POSTED, LEGAL_EFFECTIVE, LEGAL_VERSION, PRIVACY, SAME_ID_NOTICE, SAME_ID_NOTICE_POSTED, GARMIN_NOTICE, TOGETHER_NOTICE, koreanDateOf } = await import("../data/legal.ts");
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const FROM = "2027년 1월 13일";
/** 같은 아이디로 이어 보기(두 번째 공지)의 시행일. */
const NEXT = koreanDateOf(SAME_ID_NOTICE.effective);
const section = (id) => PRIVACY.sections.find((item) => item.id === id);
const tableOf = (id, caption) => section(id).blocks.find((block) => block.kind === "table" && block.caption === caption);
const texts = (block) => (block.kind === "list" ? block.items : block.kind === "table" ? [] : [block.text]);

test("알림 날짜: 2026-12-14 알림 · 30일 뒤 2027-01-13 시행 · 동의 판은 그대로", () => {
  assert.equal(ACCOUNT_SAVE_NOTICE_POSTED, "2026-12-14");
  assert.equal(ACCOUNT_SAVE_NOTICE_DAYS, 30);
  assert.deepEqual(ACCOUNT_SAVE_NOTICE, { title: "계정에 저장하는 것이 늘어요", posted: "2026-12-14", effective: "2027-01-13" });
  assert.equal(LEGAL_VERSION, "2026-12-v1");
  assert.equal(LEGAL_EFFECTIVE, "2026년 12월 8일");
  assert.match(read("../lib/auth/consents.ts"), /CONSENT_VERSION = "2026-12-v1"/);
  const source = read("../data/legal.ts");
  assert.match(source, /이 공지가 main 에 올라간 날이에요\. 배포가 다음 날로 넘어가면 이 날짜도 같이 옮겨요[^\n]*\*\/\nexport const ACCOUNT_SAVE_NOTICE_POSTED = "2026-12-14";/, "날짜는 한 곳에서만");
});

test("15번 공지: 알린 날 · 시행일 · 다섯 가지 · 그 전엔 이 기기에만 · 길·심박 안 보냄 · 탈퇴하면 삭제", () => {
  const blocks = section("changes").blocks;
  const at = blocks.findIndex((block) => block.kind === "p" && block.text.startsWith("**[공지 2026년 12월 14일] 계정에 저장하는 것이 늘어요**"));
  assert.ok(at > 0, "15번에 공지");
  assert.ok(blocks[at - 1].kind === "p" && blocks[at - 1].text.includes("위치 사용 방식이 바뀌어요"), "위치 공지 바로 뒤");
  assert.equal(blocks[at].text, `**[공지 2026년 12월 14일] 계정에 저장하는 것이 늘어요** — 시행 ${FROM}. 시행일부터 로그인한 회원의 **플랜 진행**(끝냄·건너뜀·옮김), **내가 만든 훈련**, **앱 기록 요약**(끝난 시각·종류·거리·시간·느낌·케이던스·오르막·블록 결과), **날짜별 훈련 블록 줄**, **쉬는 날**(날짜·쉬기 켬/끔)을 계정에도 저장 · 쓰는 곳은 기기를 바꿔도 이어 쓰기 · 시행일 전에는 지금처럼 이 기기에만 저장 · 달린 길(좌표)·심박은 시행 뒤에도 서버로 보내지 않음 · 탈퇴하면 계정의 이 자료도 함께 삭제.`);
  const changes = tableOf("changes", "바뀐 기록").table.rows;
  const own = changes.filter((row) => row[2] !== GARMIN_NOTICE.change[2] && !(TOGETHER_NOTICE && row[2] === TOGETHER_NOTICE.change[2])); // 톡과 피드 공지를 알린 뒤에는 그 줄이 맨 끝에 하나 더 온다(tests/legal-together.test.mjs)
  assert.equal(changes.length - own.length, TOGETHER_NOTICE ? 2 : 1); // 톡과 피드, 그다음 가민
  assert.deepEqual([...own.at(-2)], ["2판 고침", FROM, "계정에 저장하는 것이 늘어남: 플랜 진행, 내가 만든 훈련, 앱 기록 요약, 날짜별 훈련 블록 줄, 쉬는 날(2026년 12월 14일 알림)"]);
});

test("15번 두 번째 공지(같은 아이디로 이어 보기): 알린 날 + 30일 · 네 가지 · 몸 값·심박·길 안 보냄 · 스위치는 꺼져 있음", () => {
  assert.equal(Date.parse(SAME_ID_NOTICE.effective) - Date.parse(SAME_ID_NOTICE_POSTED), 30 * 86_400_000);
  assert.match(read("../data/legal.ts"), /이 공지가 main 에 올라간 날이에요\. 배포가 다음 날로 넘어가면 이 날짜도 같이 옮겨요[^\n]*\*\/\nexport const SAME_ID_NOTICE_POSTED = "\d{4}-\d{2}-\d{2}";/, "날짜는 한 곳에서만");
  const blocks = section("changes").blocks;
  const at = blocks.findIndex((block) => block.kind === "p" && block.text.includes("같은 아이디로 훈련을 이어 봐요"));
  assert.ok(at > 0 && blocks[at - 1].text.includes("계정에 저장하는 것이 늘어요"), "앞 공지 바로 뒤");
  const text = blocks[at].text;
  assert.ok(text.startsWith(`**[공지 ${koreanDateOf(SAME_ID_NOTICE_POSTED)}]`) && text.includes(`시행 ${NEXT}`));
  for (const word of ["**프로그램**", "**지금 기록과 목표**", "**훈련 화면 설정**", "**훈련 기록 요약**", "시행일 전에는 지금처럼 이 기기에만 저장", "몸무게·나이·심박·달린 길(좌표)은 시행 뒤에도 서버로 보내지 않음", "탈퇴하면 계정의 이 자료도 함께 삭제"]) assert.ok(text.includes(word), word);
  assert.equal(tableOf("changes", "바뀐 기록").table.rows.at(TOGETHER_NOTICE ? -3 : -2)[1], NEXT);
  const gate = read("../lib/live/server-save.ts");
  assert.match(gate, /export const SERVER_SAVE_ON = false;/);
  assert.match(gate, /export const SAME_ID_ON = false;/);
  assert.match(gate, /sameIdOn = \(\) => SAME_ID_ON \|\| operator;/);
  // 운영자 본인 계정만: 서버가 확인한 뒤(is_admin)에만 켜요.
  const mount = read("../components/account/AccountSync.tsx");
  assert.ok(mount.indexOf("await checkAdmin(") > 0 && mount.indexOf("await checkAdmin(") < mount.indexOf("setOperatorSave(true)"), "확인 먼저");
  // 보내는 글에 몸 값 · 심박 · 길이 없음(합치기 쪽 검사는 account-sync.test.mjs).
  assert.doesNotMatch(read("../lib/account-sync/docs.ts"), /weightKg|hrRest|\bage\b/);
});

test("계정 저장을 말하는 곳은 모두 시행일(2027년 1월 13일 · 이어 보기는 그 공지의 시행일)을 같은 칸 · 같은 줄에 적음", () => {
  const SAYS = /계정에도?\s*저장/;
  let found = 0;
  for (const { id, blocks } of PRIVACY.sections) {
    for (const block of blocks) {
      if (block.kind === "table") {
        for (const row of block.table.rows) {
          if (!row.some((cell) => SAYS.test(cell))) continue;
          found += 1;
          assert.ok(row.some((cell) => cell.includes(FROM) || cell.includes(NEXT)), `${id} 표 "${block.caption}": ${row[0]}`);
        }
      } else {
        for (const text of texts(block)) {
          if (!SAYS.test(text)) continue;
          found += 1;
          assert.ok(text.includes(FROM) || text.includes(NEXT), `${id}: ${text.slice(0, 40)}`);
        }
      }
    }
  }
  // 15번 공지 · 표 아래 줄 · 기록 문단 · 저장소 표 3줄(log · days · rest) · 바뀐 기록 1줄
  // + 이어 보기: 공지 하나 · 저장소 표 3줄(train-week · plan · me)
  assert.equal(found, 11, "계정 저장을 말하는 곳 11");
  // 날짜 없는 옛 글(④)이 남지 않음.
  assert.ok(!JSON.stringify(PRIVACY).includes("저장 · 로그인하면 앱 기록"), "날짜 없는 기록 문단 없음");
});

test("1번 표: 블록 줄 · 쉬는 날 두 줄(코드가 보내는 칸) · 표 아래 시행일 한 줄 · 기록 문단", () => {
  const blocks = section("collect").blocks;
  const at = blocks.findIndex((block) => block.kind === "table" && block.caption === "목표·플랜·대회");
  const rows = blocks[at].table.rows.map((row) => [...row]);
  const plan = rows.findIndex(([name]) => name === "플랜(선택 · 주차별 훈련·기간·진행), 내가 만든 훈련");
  assert.ok(plan >= 0, "서버 방 플랜 줄 그대로");
  assert.deepEqual(rows[plan + 1], ["날짜별 훈련 블록 줄(날짜·아침/저녁·블록·이름·줄 번호·고친 때)", "훈련 안내, 기기를 바꿔도 이어 쓰기", "계약 이행"]);
  assert.deepEqual(rows[plan + 2], ["쉬는 날(날짜·쉬기 켬/끔·고친 때)", "이어 가기 계산, 기기를 바꿔도 이어 쓰기", "계약 이행"]);
  assert.deepEqual(blocks[at + 1], { kind: "p", text: `**진행** · **내가 만든 훈련** · **날짜별 훈련 블록 줄** · **쉬는 날**은 ${FROM}부터 계정에 저장 · 그 전에는 이 기기에만 둠(15번 공지).` });
  assert.ok(blocks.some((block) => block.kind === "p" && block.text === `기록은 **이 기기**에 저장 · ${FROM}부터 로그인하면 앱 기록(타이머·워치)의 **요약**(끝난 시각·종류·거리·시간·느낌·케이던스·오르막·블록 결과)을 계정에도 저장 · 직접 적은 기록의 요약은 ${NEXT}부터 · 달린 길(좌표)·심박은 **기기에만** 둠 · 서버로 안 보냄.`), "기록 문단");
});

test("표에 적은 칸 = 코드가 보내는 칸: 블록 줄(pushDays · linePayload) · 쉬는 날(setRestDay)", () => {
  // 이 가지(next 위)에는 lib/blocks/sync.ts 가 아직 없을 수 있어요 — 보내는 함수(lib/live/sync-v2.ts)만 봐요.
  const sync = read("../lib/live/sync-v2.ts");
  assert.match(sync, /export function linePayload\(line: SyncLineInput\): Row \{\n  const p: Row = \{ id: line\.id, date: line\.date, slot: line\.slot \?\? null, blocks: line\.blocks, client_ms: Math\.max\(0, Math\.round\(line\.updatedAt\)\) \};/, "블록 줄: 줄 번호 · 날짜 · 아침/저녁 · 블록 · 고친 때");
  assert.match(sync, /const name = line\.name\?\.trim\(\);\n  if \(name\) p\.name = name;/, "블록 줄: 이름(있으면)");
  assert.match(sync, /export type SyncSlot = "am" \| "pm" \| null;/, "아침/저녁");
  assert.match(sync, /const args: Row = \{ p_date: date, p_rest: rest \};\n  if \(updatedAt !== undefined\) args\.p_client_ms = /, "쉬는 날: 날짜 · 쉬기 켬/끔 · 고친 때");
});

test("8번 저장소 표: 기록 · 블록 줄은 이 기기 + 시행일부터 계정 · 맞춤 기억 · 쉬는 날 키", () => {
  const rows = tableOf("storage", "브라우저 저장소(이 브라우저 안에 저장 · 계정에도 두는 것은 줄마다 적음)").table.rows.map((row) => [...row]);
  const row = (key) => rows.find(([name]) => name === key);
  assert.deepEqual(row("robom:log:v1"), ["robom:log:v1", `훈련 기록(날짜·종류·거리·시간·느낌 등) · 이 기기에 저장 · ${FROM}부터 로그인하면 앱 기록의 요약, ${NEXT}부터는 직접 적은 기록의 요약도 계정에도 저장`, "로그아웃하거나 사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:days:v1"), ["robom:days:v1", `날짜별 훈련 블록 줄, 저장한 루틴 · 이 기기에 저장 · ${FROM}부터 로그인하면 블록 줄을 계정에도 저장`, "로그아웃하거나 사이트 데이터를 지울 때"]);
  // 맞춤 기억 · 쉬는 날 키도 로그아웃 목록(lib/auth/session.ts PERSON_KEYS)에 있어요 → "로그아웃하거나 사이트 데이터를 지울 때"(다음 사람 계정으로 앞사람 것이 올라가지 않게).
  assert.deepEqual(row("robom:days-sync:v1"), ["robom:days-sync:v1", "블록 줄을 계정과 맞춘 때(줄 번호와 고친 때만) · 이 기기에만", "로그아웃하거나 사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:rest:v1"), ["robom:rest:v1", `쉬는 날 날짜 · 이 기기에 저장 · ${FROM}부터 로그인하면 계정에도 저장`, "로그아웃하거나 사이트 데이터를 지울 때"]);
  // 표 이름은 "서버로 안 보냄"이라고 뭉뚱그리지 않아요(계정에도 두는 줄이 생겨서) · 화면 설정 키 세 개도 표에 있어요(로그아웃 목록에 없음).
  assert.ok(!JSON.stringify(PRIVACY).includes("이 브라우저 안에만, 서버로 안 보냄"), "표 이름: 뭉뚱그린 말 없음");
  assert.deepEqual(row("robom:plan-day:v1, robom:train-fit:v1, robom:relevel:v1"), ["robom:plan-day:v1, robom:train-fit:v1, robom:relevel:v1", "내 플랜 판 설정(운동을 저절로 넣을지 · 플랜을 넣은 주), 훈련 화면에서 고른 보기(달리기·걷기 · 걷기 빠르기 등), 수준을 바꿀지 물은 날과 답 · 이 기기에만", "사이트 데이터를 지울 때"]);
  const session = read("../lib/auth/session.ts");
  const personKeys = session.match(/const PERSON_KEYS = \[([\s\S]*?)\];/)[1];
  // 목록의 글자만 봐요(주석 줄은 빼고) — 표의 "로그아웃" 글과 실제 로그아웃 목록이 같은 말을 해야 해요.
  const prefixes = [...personKeys.replace(/\/\/.*$/gm, "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const clearedAtLogout = (key) => prefixes.some((prefix) => key.startsWith(prefix));
  for (const key of ["robom:log:v1", "robom:days:v1", "robom:days-sync:v1", "robom:rest:v1", "robom:train-week:v1"]) {
    assert.ok(clearedAtLogout(key), `로그아웃 때 지움: ${key}`);
    assert.ok(row(key)[2].startsWith("로그아웃하거나"), `${key}: 표에도 로그아웃이라고 씀`);
  }
  for (const key of ["robom:plan-day:v1", "robom:train-fit:v1", "robom:relevel:v1"]) {
    assert.ok(!clearedAtLogout(key), `${key}: 로그아웃 목록 밖이면 "로그아웃" 이라고 쓰지 않음`);
  }
  assert.equal(row("robom:plan-day:v1, robom:train-fit:v1, robom:relevel:v1")[2], "사이트 데이터를 지울 때");
  assert.match(session, /if \(all \? key\.startsWith\("robom"\)/, "계정을 지우면 robom 저장을 모두 지움");
});

test("탈퇴하면 계정의 다섯 가지도 함께 삭제: 다섯 표 모두 auth.users 를 따라 지워짐 · 지우는 함수는 auth.users 를 지움", () => {
  const sql = (name) => read(`../../supabase/migrations/${name}`);
  const cascade = (text, table) => {
    const body = text.match(new RegExp(`create table (?:if not exists )?public\\.${table} \\(([\\s\\S]*?)\\n\\);`))?.[1] ?? "";
    return /\n\s*user_id uuid not null references auth\.users\(id\) on delete cascade,/.test(body);
  };
  const sync = sql("20261212090000_v2s_sync.sql");
  assert.ok(cascade(sync, "sync_lines"), "날짜별 훈련 블록 줄(sync_lines)");
  assert.ok(cascade(sync, "sync_items"), "내가 만든 훈련(sync_items kind workout)");
  assert.ok(cascade(sync, "sync_rest_days"), "쉬는 날(sync_rest_days)");
  assert.ok(cascade(sql("20261210090200_ov13_plan_sessions.sql"), "plan_sessions"), "플랜 진행(plan_sessions)");
  assert.ok(cascade(sql("20261018090404_vnext_social_foundation.sql"), "activities"), "앱 기록 요약(activities · log_run)");
  assert.match(sql("20261212110000_v2s_log_run_app.sql"), /alter table public\.activities add column if not exists block_results jsonb;/, "앱 기록 블록 결과도 activities 한 줄에");
  assert.match(sql("20261020153904_storage_account_cleanup_dispatch.sql"), /create or replace function runningbom_private\.process_account_deletions\(\)[\s\S]*delete from auth\.users where id=j\.user_id;/, "계정 지우기 = auth.users 지움");
  assert.ok(read("../app/account/delete/page.tsx").includes("<span>달린 기록, 목표 답, 플랜, 내가 만든 훈련, 훈련 블록 줄, 쉬는 날</span>"), "계정 지우기 쪽 목록");
});

test("로봄 앱 방침: 시행일로 시작하는 계정 저장 문장(날짜는 ACCOUNT_SAVE_NOTICE 에서)", () => {
  const app = read("../app/privacy/runningbom/page.tsx");
  assert.match(app, /import \{ ACCOUNT_SAVE_NOTICE, [^}]*koreanDateOf \} from "@\/data\/legal";/);
  assert.ok(app.includes("<p>{`${koreanDateOf(ACCOUNT_SAVE_NOTICE.effective)}부터 로그인하면 이 기록의 요약(끝난 시각, 운동 종류, 거리, 시간, 느낌, 케이던스, 오르막, 블록별 계획·실제 시간)을 로봄 계정에도 저장하고, 달린 길·심박은 보내지 않습니다. 계정에 저장한 기록 요약은 탈퇴할 때까지 보관합니다.`}</p>"));
  assert.ok(!app.includes("<p>로그인하면 이 기록의 요약"), "날짜 없는 옛 문장 없음");
  assert.ok(!/2027년 1월 13일|2027-01-13/.test(app), "날짜를 손으로 적지 않음");
});
