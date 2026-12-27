// ⑲ 게시판 화면(19-B1) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 화면 창구 lib/live/board 가 부르는 모양(스위치 · 동의) ② 스위치 꺼짐이면 숨김(사이트 설정 · 서버 스위치 · 창구 없음 · 오류)
// ③ 말머리 5 + 색(금색은 베스트만) ④ 시간 · 링크 · 쓰던 글 · 오류 한 줄 ⑤ 알림 두 종류 ⑥ 화면은 서버를 직접 부르지 않음 · 메뉴 자리.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
delete process.env.NEXT_PUBLIC_BOARD;
const board = await import("../lib/live/board.ts");
const { LIVE_RPC, COMMUNITY_RULES } = await import("../lib/live/api.ts");
const notify = await import("../lib/live/notify.ts");

const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function fakeDb(answers = {}) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args) { calls.push({ fn, args }); return answers[fn] ?? { data: null, error: null }; },
    async query(table, spec) { calls.push({ table, spec }); if (answers.throw) throw new Error("down"); return answers[table] ?? { data: [], error: null }; },
    async insert() { return { data: null, error: null }; },
    listen() { return () => {}; },
  };
}

test("스위치: board.enabled 한 줄만 읽고, 켜짐일 때만 true", async () => {
  const on = fakeDb({ feature_flags: { data: [{ key: "board.enabled", enabled: true }], error: null } });
  assert.equal(await board.boardOn(on), true);
  assert.deepEqual(on.calls, [{ table: "feature_flags", spec: { select: "key,enabled", filters: [{ col: "key", op: "eq", value: "board.enabled" }], limit: 1 } }]);
  assert.equal(await board.boardOn(fakeDb({ feature_flags: { data: [{ key: "board.enabled", enabled: false }], error: null } })), false, "서버 스위치 꺼짐");
  assert.equal(await board.boardOn(fakeDb()), false, "스위치 줄 없음(운영 DB 지금) = 꺼짐");
  assert.equal(await board.boardOn(fakeDb({ feature_flags: { data: null, error: { message: "relation does not exist" } } })), false, "서버 오류 = 꺼짐");
  assert.equal(await board.boardOn(fakeDb({ throw: true })), false, "끊김 = 꺼짐");
  assert.equal(await board.boardOn(null), false, "서버 창구 없음(미리 보기 빌드) = 꺼짐");
  const siteOff = fakeDb({ feature_flags: { data: [{ key: "board.enabled", enabled: true }], error: null } });
  assert.equal(await board.boardOn(siteOff, true), false, "사이트 설정 꺼짐이면 서버가 켜져도 꺼짐");
  assert.equal(siteOff.calls.length, 0, "사이트 설정 꺼짐 = 서버를 부르지 않음");
});

test("판정 한 곳(board-site): 첫 그림 = 숨김 · 서버 켜짐을 알면 보임 · 사이트 설정 0 이면 늘 숨김", async () => {
  const site = await import("../lib/live/board-site.ts?gate=1");
  assert.equal(site.BOARD_SITE_OFF, false, "기본 = 서버 스위치를 따름");
  assert.equal(site.boardMenuServerSnapshot(), false, "서버 렌더 · 첫 그림 = 숨김(하이드레이션 같음)");
  assert.equal(site.boardMenuSnapshot(), false, "묻기 전 = 숨김");
  assert.equal(site.gateOpen(undefined, false), true, "gate 없는 칸은 늘 보임");
  assert.equal(site.gateOpen("board", true, true), false, "사이트 설정 꺼짐이면 서버가 켜져도 숨김");
  let heard = 0;
  const stop = site.subscribeBoardMenu(() => { heard += 1; });
  let asked = 0;
  site.boardMenuCheck(async () => { asked += 1; return true; });
  site.boardMenuCheck(async () => { asked += 1; return true; });
  await new Promise((done) => setTimeout(done, 0));
  assert.equal(asked, 1, "서버는 한 번만 물음");
  assert.equal(site.boardMenuSnapshot(), true);
  assert.equal(heard, 1);
  site.setBoardServerOn(false);
  assert.equal(site.boardMenuSnapshot(), false, "꺼짐을 알면 다시 숨김");
  stop();
  process.env.NEXT_PUBLIC_BOARD = "0";
  const off = await import("../lib/live/board-site.ts?gate=0");
  assert.equal(off.BOARD_SITE_OFF, true);
  let offAsked = 0;
  off.boardMenuCheck(async () => { offAsked += 1; return true; });
  assert.equal(offAsked, 0, "사이트 설정 0 = 서버를 묻지 않음");
  delete process.env.NEXT_PUBLIC_BOARD;
});

test("메뉴 자리: 모임 묶음 맨 위 게시판(gate) · 틀 · 나 메뉴가 gate 를 따름 · 탭 이름 대회", () => {
  const nav = src("components/shell/nav.tsx");
  assert.match(nav, /import \{ BOARD_SITE_OFF, type BoardGateName \} from "@\/lib\/live\/board-site";/, "메뉴는 작은 조각만 부름(모든 쪽에 실림)");
  assert.match(nav, /const BOARD_SUBS: readonly NavSub\[\] = !BOARD_SITE_OFF \? \[\{ key: "board", label: "게시판", href: "\/board\/", on: "board", gate: "board" \}\] : \[\];/);
  assert.match(nav, /item\("meet", "모임", "\/meet\/", \{ also: \["chat", "board"\], subs: \[\.\.\.BOARD_SUBS, \{ key: "meet"/, "게시판이 모임 묶음 맨 위");
  assert.match(nav, /item\("races", "대회", "\/races\/", \{ also: \["places"\] \}\)/, "폰 · PC 모두 이름은 대회(시안 2판), 코스는 대회 안");
  assert.doesNotMatch(src("lib/live/board-site.ts"), /^import /m, "board-site 는 아무것도 부르지 않음");
  const shell = src("components/shell/AppShell.tsx");
  assert.match(shell, /<SubLinks item=\{item\} active=\{active\} \/>/);
  assert.match(src("components/shell/SubLinks.tsx"), /<GatedLink key=\{sub\.key\} gate=\{sub\.gate\}/, "PC · 태블릿 메뉴 칸이 gate 를 따름");
  assert.match(shell, /<span className="sh-tab-lb">\{phoneTabLabel\(entry\)\}<\/span>/, "폰 아래 탭 = tabLabel ?? label");
  assert.match(src("components/shell/phone-tabs.ts"), /export const phoneTabLabel = \(entry: Pick<NavItem, "label" \| "tabLabel">\) => entry\.tabLabel \?\? entry\.label;/);
  const gate = src("components/shell/board-gate.tsx");
  assert.match(gate, /useSyncExternalStore\(subscribeBoardMenu, boardMenuSnapshot, boardMenuServerSnapshot\)/, "첫 그림은 서버 값(숨김)");
  assert.match(gate, /import\("@\/lib\/live\/board"\)/, "서버 창구는 나중에 불러옴(틀 가볍게)");
  const hub = src("components/me/MeHub.tsx");
  assert.match(hub, /MENU\.filter\(\(item\) => !item\.gate \|\| boardOpen\)/, "나 메뉴도 gate");
  assert.match(hub, /\{BOARD && boardOpen && <A href=\{BOARD\.href\}>/, "내 글도 gate");
  assert.match(src("components/board/use-board.ts"), /setBoardServerOn\(on\)/, "게시판 화면이 안 값도 같은 판정에");
});

test("모임 3칸: 게시판 칸은 스위치 켜짐일 때만 · 정모 화면 탭 줄에 한 줄", () => {
  const parts = src("components/board/parts.tsx");
  assert.match(parts, /\{state === "on" && <A href="\/board\/" aria-current/, "3칸 게시판 칸도 켜짐일 때만(게시판 쪽에서도)");
  assert.match(parts, /return state === "on" \? <A href="\/board\/" data-board-tab="">게시판<\/A> : null;/);
  const meet = src("app/meet/MeetBoard.tsx");
  const tabs = meet.slice(meet.indexOf('<nav className="mt-tabs"'), meet.indexOf("</nav>", meet.indexOf('<nav className="mt-tabs"')));
  assert.ok(tabs.indexOf(">정모</button>") >= 0 && tabs.indexOf(">정모</button>") < tabs.indexOf("<BoardTabLink") && tabs.indexOf("<BoardTabLink") < tabs.indexOf(">피드</button>"), "정모 · 게시판 · 피드 순서");
});

test("꺼짐 문: 목록 · 글 · 글쓰기 세 쪽 모두 BoardGate 안", () => {
  assert.match(src("components/board/BoardList.tsx"), /<BoardGate><BoardListOn \/><\/BoardGate>/);
  assert.match(src("components/board/BoardPost.tsx"), /<BoardGate skeleton=\{10\}><PostOn \/><\/BoardGate>/);
  assert.match(src("components/board/BoardWrite.tsx"), /<BoardGate skeleton=\{8\}><WriteOn \/><\/BoardGate>/);
  const parts = src("components/board/parts.tsx");
  assert.match(parts, /if \(state === "off"\) return \(/);
  assert.match(parts, /<Button href="\/meet\/">정모 보기<\/Button>/);
  assert.doesNotMatch(parts, /준비 중/, "꺼져 있어도 준비 중이라고 하지 않음");
});

test("말머리 5 + 공지 · 색(질문 파랑 · 잡담 초록 · 훈련 코랄 · 장비 보라 · 대회 주황) · 금색은 베스트만", () => {
  assert.deepEqual([...board.BOARD_CATS], ["질문", "잡담", "훈련", "장비", "대회"]);
  assert.deepEqual([...board.BOARD_FILTERS], ["전체", "질문", "잡담", "훈련", "장비", "대회"]);
  assert.deepEqual(board.BOARD_CAT_TONE, { 질문: "blue", 잡담: "green", 훈련: "coral", 장비: "purple", 대회: "orange", 공지: "navy" });
  const css = src("components/board/board.css");
  const rule = (sel) => css.match(new RegExp(`\\${sel} \\{([^}]*)\\}`))?.[1] ?? "";
  assert.match(rule(".bd-cat--blue"), /var\(--c-info\)/);
  assert.match(rule(".bd-cat--green"), /var\(--c-ok\)/);
  assert.match(rule(".bd-cat--coral"), /var\(--c-accent-ink\)/);
  assert.match(rule(".bd-cat--purple"), /var\(--t-strength-ink\)/);
  assert.match(rule(".bd-cat--orange"), /var\(--t-tempo-ink\)/);
  const gold = css.split("\n").filter((line) => /--t-race|--gold/.test(line)).map((line) => line.split(" {")[0].trim());
  assert.deepEqual(gold, [".bd-best", ".bd-upbox"], "금색 = 베스트 딱지 · 베스트 탭 추천 칸만");
  assert.match(css, /\.bd\[data-board-list\] \{ padding-bottom: var\(--sp-8\); \}/, "폰 목록 아래 빈칸 64px(62-14 ⑦)");
});

test("소통 규칙 동의: 지금 COMMUNITY_RULES 그대로 record_consent", async () => {
  const db = fakeDb();
  assert.equal(await board.agreeBoardRules(db), true);
  assert.deepEqual(db.calls, [{ fn: LIVE_RPC.recordConsent, args: { next_consent_type: COMMUNITY_RULES.type, next_consent_version: COMMUNITY_RULES.version, next_action: "ACCEPTED" } }]);
  assert.equal(await board.agreeBoardRules(fakeDb({ [LIVE_RPC.recordConsent]: { data: null, error: { message: "x" } } })), false);
});

test("목록 시간 · 링크 · 쓰던 글 · 오류 한 줄", () => {
  const now = Date.parse("2026-12-12T09:00:00Z"); // 한국 18:00
  assert.equal(board.boardAgo("2026-12-12T08:59:30Z", now), "방금");
  assert.equal(board.boardAgo("2026-12-12T08:48:00Z", now), "12분 전");
  assert.equal(board.boardAgo("2026-12-12T00:00:00Z", now), "9시간 전");
  assert.equal(board.boardAgo("2026-12-11T14:00:00Z", now), "12.11", "어제(한국 날짜)는 날짜로");
  assert.deepEqual(board.linkParts("코스 https://example.com/a. 좋아요", true), [{ text: "코스 " }, { text: "https://example.com/a", href: "https://example.com/a" }, { text: ". 좋아요" }]);
  assert.deepEqual(board.linkParts("코스 https://example.com/a", false), [{ text: "코스 https://example.com/a" }], "가입 7일 안 = 글자로만");
  assert.deepEqual(board.linkParts("javascript:alert(1)", true), [{ text: "javascript:alert(1)" }], "http(s) 만 링크");
  assert.deepEqual(board.readDraft(JSON.stringify({ cat: "질문", title: "첫 하프", body: "", at: 5 })), { cat: "질문", title: "첫 하프", body: "", at: 5 });
  assert.equal(board.readDraft(JSON.stringify({ cat: "공지", title: "", body: "" })), null, "공지 · 빈 글은 안 살림");
  assert.equal(board.readDraft("{깨짐"), null);
  assert.equal(board.boardErrorText({ code: "NEW_ACCOUNT_LIMIT", text: "x" }, "post"), "가입 7일 안 · 하루 글 2개");
  assert.equal(board.boardErrorText({ code: "NEW_ACCOUNT_LIMIT", text: "x" }, "comment"), "가입 7일 안 · 하루 댓글 20개");
  assert.equal(board.boardErrorText({ code: "BANNED_WORD", text: "x" }), "다시 써 주세요");
  assert.equal(board.boardErrorText({ code: "SOMETHING", text: "서버 한 줄" }), "서버 한 줄");
  assert.equal(board.boardPostHref("a b"), "/board/post/?id=a%20b");
});

test("알림: board_comment · board_reply → 짧은 한 줄 + 그 글의 댓글 자리", () => {
  const item = (kind, payload) => ({ id: 1, kind, refId: "p-1", payload, createdAt: "2026-12-12T00:00:00Z", readAt: null });
  const c = notify.notificationView(item("board_comment", { post_id: "p-1", title: "첫 하프 롱런", comments: 3, replies: 0, last_nickname: "봄길러너", last_comment_id: "c-9" }));
  assert.equal(c.title, "내 글에 댓글 3개 · 봄길러너");
  assert.equal(c.sub, "첫 하프 롱런");
  assert.equal(c.href, "/board/post/?id=p-1#c-c-9");
  const r = notify.notificationView(item("board_reply", { post_id: "p-1", title: "첫 하프 롱런", comments: 4, replies: 2, last_nickname: "달팽이런" }));
  assert.equal(r.title, "내 댓글에 답글 2개 · 달팽이런");
  assert.equal(r.href, "/board/post/?id=p-1#bd-comments");
  for (const view of [c, r]) assert.doesNotMatch(`${view.title} ${view.sub}`, /[.!?]$|요$/, "설명 문장 없음");
});

test("화면은 서버를 직접 부르지 않음(lib/live/board 한 곳)", () => {
  const files = [...readdirSync(new URL("../components/board/", import.meta.url)).map((f) => `components/board/${f}`), "app/board/page.tsx", "app/board/post/page.tsx", "app/board/write/page.tsx"].filter((f) => /\.tsx?$/.test(f));
  for (const file of files) {
    const text = src(file);
    assert.doesNotMatch(text, /\.rpc\(|\.query\(|\.insert\(|from "@\/lib\/live\/(api|board-v2)"/, `${file}: 서버 직접 부름`);
  }
});
