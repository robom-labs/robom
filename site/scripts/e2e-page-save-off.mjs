// 묶음 4 서버 저장 스위치(lib/live/server-save.ts SERVER_SAVE_ON = false) 꺼짐 = 로그인한 회원이 화면을 눌러도 새 서버 요청 0.
// 가짜 로그인(window.__robomAuthMock) + 가짜 서버 창구(window.__robomLiveDb)를 심는다. 가짜 창구는 부를 때마다 같은 출처
// /__e2e-supabase/rest/v1/rpc/<함수> · /rest/v1/<표> 로 진짜 요청을 보내서(시험이 받아 줌), 모든 요청 기록에 Supabase 와 같은 꼴로 남는다.
// 폭 390 · 1440 마다(보통 브라우저):
//   /plan/ 키보드로 내일에 담기 · 되돌리기 · 근력 담기 → /plan/new/?step=1 플랜 시작(10K · 초급 · 다음 · 오늘부터 시작하기) → 프로그램 그만두기 · 다시 등록
//   → /train/#yasso-800 [담기] · 오늘 시간 바꾸고 담기 · 내 기록 고치기 → /log/ ([오늘은 쉬기] · [되돌리기] · 기록 넣기 · "이 훈련 했어요?" — 회원에게 기록 판이 보일 때) → /today/
// 390 로봄 앱 웹 화면(UA RobomApp/): 안 올린 타이머 · 워치 기록을 심고 /today/ · /plan/ · /train/ · /log/ (앱 기록 올리기 자리).
// 본다: 아래 WATCH 함수 · 표로 가는 요청 0 · 쪽마다 회원 머리줄(.sh-me[data-member]) · 기기 저장 그대로 · 시험 줄(가짜 창구 → 요청 기록) 살아 있음 · 콘솔 오류 0.
// 스위치를 켜는 날(방침 30일 알림 시행일) 서버 방은 EXPECT_SERVER_SAVE_ON 과 이 시험을 일부러 고쳐야 한다(tests/save-off-e2e.test.mjs 가 둘을 맞춰 봄).
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다. BROWSER=webkit 로 웹킷. E2E_SAVE_OFF_PORT 로 포트(기본 4241).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

// ── 0. 스위치 지킴: 이 시험은 "꺼짐"을 본다. 켜면 여기서 멈춤 → 켠 사람이 이 시험을 일부러 고친다. ──
const EXPECT_SERVER_SAVE_ON = false;
const switchSource = await readFile(new URL("../lib/live/server-save.ts", import.meta.url), "utf8");
const switchNow = switchSource.match(/export const SERVER_SAVE_ON\s*=\s*(true|false)\s*;/)?.[1];
assert.equal(switchNow, String(EXPECT_SERVER_SAVE_ON), `lib/live/server-save.ts SERVER_SAVE_ON = ${switchNow} — 이 시험(e2e-page-save-off)은 꺼짐(${EXPECT_SERVER_SAVE_ON})을 봐요. 켰다면 이 시험을 일부러 고쳐 주세요.`);

// ── 1. 0이어야 하는 요청: 묶음 4 의 새 서버 호출(함수 이름 → 부르는 파일) ──
const WATCH_RPC = {
  // 스위치(serverSaveOn)를 보는 화면 호출
  sync_pull: "components/log/rest-store.ts(pullSync · 쉬는 날 받기) · lib/blocks/sync.ts(pullDays ← components/blocks/use-days-sync.ts)",
  sync_put_lines: "lib/blocks/sync.ts(pushDays ← components/blocks/use-days-sync.ts · 블록 줄 맞추기)",
  sync_set_rest_day: "components/log/rest-store.ts(쉬기 · 되돌리기) · lib/records/rest.ts(pushDeviceRest)",
  log_run: "lib/records/app-upload.ts → lib/records/upload.ts(uploadAppRun ← components/records/AppRecordsInbox.tsx · 앱 기록 올리기)",
  // 창구만 있고 아직 부르는 화면이 없음(lib/live/sync-v2.ts) — 화면에 붙으면 스위치를 봐야 함
  sync_revert_line: "lib/live/sync-v2.ts(revertLine)",
  sync_put_item: "lib/live/sync-v2.ts(putItem · deleteItem — 내가 만든 훈련 routine · workout · day)",
  sync_revert_item: "lib/live/sync-v2.ts(revertItem)",
  sync_set_favorite: "lib/live/sync-v2.ts(setFavorite)",
  sync_put_settings: "lib/live/sync-v2.ts(putSettings)",
  sync_put_resume: "lib/live/sync-v2.ts(putResume · 이어 하기)",
  sync_clear_resume: "lib/live/sync-v2.ts(clearResume)",
  merge_runs: "lib/live/sync-v2.ts(mergeRuns)",
  split_runs: "lib/live/sync-v2.ts(splitRuns)",
  sync_revert_rest_day: "lib/live/sync-v2.ts(revertRestDay)",
  // 플랜 진행(ov13 · lib/live/api.ts LIVE_RPC) — 아직 부르는 화면 없음
  save_plan: "lib/live/api.ts LIVE_RPC.savePlan",
  set_plan_status: "lib/live/api.ts LIVE_RPC.setPlanStatus",
  put_plan_sessions: "lib/live/api.ts LIVE_RPC.putPlanSessions",
  mark_session: "lib/live/api.ts LIVE_RPC.markSession",
};
/** 묶음 4 표(직접 읽기 · 쓰기도 0): supabase/migrations/20261212090000_v2s_sync.sql · 20261210090200_ov13_plan_sessions.sql */
const WATCH_TABLE = ["sync_lines", "sync_items", "sync_favorites", "sync_settings", "sync_resume", "run_merges", "sync_rest_days", "plan_sessions"];
const WATCH = new RegExp(`/rest/v1/(?:rpc/(?:${Object.keys(WATCH_RPC).join("|")})|(?:${WATCH_TABLE.join("|")}))(?:[/?#]|$)`);
// 거르개 스스로 시험: 진짜 Supabase 꼴은 잡고, 이름이 비슷한 옛 호출(save_first_plan · plans)은 안 잡음.
assert.ok(WATCH.test("https://x.supabase.co/rest/v1/rpc/sync_pull") && WATCH.test("https://x.supabase.co/rest/v1/sync_lines?select=*"), "거르개: 잡아야 할 꼴");
assert.ok(!WATCH.test("https://x.supabase.co/rest/v1/rpc/save_first_plan") && !WATCH.test("https://x.supabase.co/rest/v1/plans?select=*") && !WATCH.test("https://x.supabase.co/rest/v1/rpc/log_run_x"), "거르개: 옛 호출은 안 잡음");

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_SAVE_OFF_PORT ?? 4241);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
const APP_UA = "Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 RobomApp/57";
const DAYS_KEY = "robom:days:v1";
const PLAN_KEY = "robom:plan:v2";
const LOG_KEY = "robom:log:v1";
const REST_KEY = "robom:rest:v1";

const kst = (ms) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);
const FIXED = process.env.E2E_DAY ? Date.parse(`${process.env.E2E_DAY}T12:00:00+09:00`) : null; // E2E_DAY=2026-12-27 = 그날로 돌려 보기(기본은 진짜 오늘)
const NOW = FIXED ?? Date.now();
const TODAY = kst(NOW);
const dayNum = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const isoOf = (n) => new Date(n * 86_400_000).toISOString().slice(0, 10);
const SUNDAY = isoOf(dayNum(TODAY) - new Date(`${TODAY}T00:00:00Z`).getUTCDay());
// 내일은 늘 비워 둬요(planFlow 가 내일에 담음) — 일요일에는 모레에 심어요.
const OTHER = TODAY === SUNDAY ? isoOf(dayNum(SUNDAY) + 2) : SUNDAY;
const tempo = { mode: "run", kind: "tempo", min: 30, steps: [{ kind: "jog", min: 5, effort: 1 }, { kind: "tempo", min: 20, effort: 3 }, { kind: "jog", min: 5, effort: 1 }], source: "fit" };
/** e2e-page-plan 과 같은 블록 줄(오늘 3개 + 같은 주 다른 날 1개). */
const DAYS_SEED = JSON.stringify({
  v: 1,
  lines: [
    { id: "l-today", date: TODAY, slot: null, updatedAt: 1, blocks: [
      { id: "b-tempo", kind: "run", title: "템포런", min: 30, workout: tempo },
      { id: "b-gym", kind: "strength", title: "근력 10분", min: 15, moves: [{ moveId: "squat", reps: 12, sets: 2, restSec: 45 }] },
      { id: "b-cool", kind: "cooldown", title: "마무리 5분", min: 5 },
    ] },
    { id: "l-other", date: OTHER, slot: null, updatedAt: 1, blocks: [{ id: "b-easy", kind: "run", title: "이지런", min: 40, workout: { ...tempo, kind: "easy", min: 40, steps: [{ kind: "easy", min: 40, effort: 1 }] } }] },
  ],
  gone: [], mine: [], undo: null,
});
/** 앱이 넘긴 것과 같은 안 올린 기록(타이머 + 워치 · serverId 없음) — 스위치가 켜져 있으면 AppRecordsInbox 가 log_run 으로 올릴 것. */
function appRunsSeed() {
  const start = NOW - 3 * 3_600_000;
  const base = { date: kst(start), sec: 1800, kind: "run", elapsedSec: 1800 };
  return [
    { ...base, id: "e2e-save-off-timer", km: 4.85, from: "timer", origin: "timer", startAt: start, at: NOW - 1000 },
    { ...base, id: "e2e-save-off-watch", km: 5.03, sec: 1841, from: "watch", origin: "watch", startAt: start + 60_000, cadence: 176, at: NOW - 900 },
  ];
}

/** 브라우저 안 가짜 서버 창구: 부를 때마다 같은 출처로 진짜 요청(Supabase 와 같은 /rest/v1 꼴)을 보내고 빈 답을 돌려준다. 바깥 변수를 쓰지 않는다. */
function installFakeLiveDb() {
  const send = (path, init) => fetch(`${location.origin}/__e2e-supabase/rest/v1/${path}`, { headers: { "content-type": "application/json" }, ...init }).catch(() => null);
  const ok = (data) => ({ data, error: null });
  window.__robomLiveDb = {
    async rpc(fn, args = {}) { await send(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) }); return ok(null); },
    async query(table, spec) { await send(`${table}?select=${encodeURIComponent(spec?.select ?? "*")}`, { method: "GET" }); return ok([]); },
    async insert(table, row) { await send(table, { method: "POST", body: JSON.stringify(row) }); return ok(null); },
    listen() { return () => {}; },
  };
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const watched = [];
let otherCalls = 0;
const done = [];

async function memberContext({ width, height, userAgent, seedDays = true, seedLog = null }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", locale: "ko-KR", timezoneId: "Asia/Seoul", ...(userAgent ? { userAgent } : {}) });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await context.route(/oapi\.map\.naver\.com/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  if (FIXED !== null) await context.clock.install({ time: FIXED });
  await stubKmaWeather(context);
  await context.route(/\/__e2e-supabase\//, (route) => route.fulfill({ status: 200, contentType: "application/json", body: "null" }));
  await context.addInitScript((seed) => { window.__robomAuthMock = seed; }, MEMBER);
  await context.addInitScript(() => { try { localStorage.setItem("robom-auth", "{}"); } catch { /* 없음 */ } });
  await context.addInitScript(installFakeLiveDb);
  // 처음 한 번만 심어요(새로고침 · 쪽 옮김 뒤에는 고친 값이 남아야 하니까).
  if (seedDays) await context.addInitScript(([key, value]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, value); } catch { /* 없음 */ } }, [DAYS_KEY, DAYS_SEED]);
  if (seedLog) await context.addInitScript(([key, value]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, value); } catch { /* 없음 */ } }, [LOG_KEY, JSON.stringify({ v: 1, runs: seedLog })]);
  // 모든 요청을 처음부터 끝까지 적어요(쪽 · 조각 · 가짜 창구 모두).
  const sent = [];
  context.on("request", (request) => sent.push(request.url()));
  const page = await context.newPage();
  const errors = [];
  const http = [];
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(`${page.url()}: ${message.text()}`); });
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  page.on("response", (response) => { if (response.status() >= 400) http.push(`${response.status()} ${response.url()}`); });
  return { context, page, sent, errors, http };
}

/** 쪽을 열고 셸이 하이드레이션될 때까지 + 회원 확인이 끝나 머리줄이 회원 모양인지. */
async function open(page, path, label) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  assert.ok(!response || response.status() < 400, `${label}: ${path} 응답 ${response?.status()}`);
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready", null, { timeout: 15_000 });
  await page.locator(".sh-me[data-member]").waitFor({ state: "attached", timeout: 15_000 });
  assert.equal(await page.locator(".sh-me[data-guest]").count(), 0, `${label}: ${path} 머리줄이 손님 모양`);
  await page.waitForFunction(() => !document.querySelector('main [role="status"][aria-busy="true"]'), null, { timeout: 15_000 });
  assert.ok((await page.locator("main").innerText()).trim().length > 20, `${label}: ${path} 회원 화면 내용`);
}
/** 화면이 다시 보임(쉬는 날 · 블록 줄 맞추기 훅이 다시 받는 때)을 흉내. */
const visible = (page) => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
/** 창을 Esc 로 닫으면 쌓았던 history 칸을 스스로 되돌려요(lib/back-close) — 그 되돌리기가 끝난 뒤에 다음 쪽으로. */
const settled = (page) => page.waitForFunction(() => !history.state?.__robomLayer);
const store = (page, key) => page.evaluate((name) => localStorage.getItem(name), key);
const blockTitles = async (page) => (JSON.parse((await store(page, DAYS_KEY)) || "null")?.lines ?? []).flatMap((line) => line.blocks.map((block) => block.title));

/** 시험 줄이 살아 있나: 가짜 창구를 한 번 직접 불러 그 요청이 기록에 /rest/v1/rpc/<이름> 꼴로 남는지(0이 헛것이 아님). */
async function probe(page, sent, label) {
  await page.evaluate(() => window.__robomLiveDb.rpc("e2e_probe", { ok: true }));
  const hit = sent.filter((url) => /\/__e2e-supabase\/rest\/v1\/rpc\/e2e_probe$/.test(url));
  assert.equal(hit.length, 1, `${label}: 가짜 창구 → 요청 기록 줄이 안 이어짐 ${JSON.stringify(sent.filter((url) => url.includes("__e2e-supabase")).slice(0, 5))}`);
  assert.ok(WATCH.test(hit[0].replace("e2e_probe", "sync_set_rest_day")), `${label}: 같은 꼴의 새 저장 호출이면 거르개가 잡음`);
}

function finish(label, { sent, errors, http }) {
  const hits = sent.filter((url) => WATCH.test(url));
  watched.push(...hits.map((url) => `${label}: ${url}`));
  otherCalls += sent.filter((url) => url.includes("/__e2e-supabase/") && !url.includes("e2e_probe") && !WATCH.test(url)).length;
  assert.deepEqual(hits, [], `${label}: 스위치가 꺼져 있는데 새 서버 저장 요청이 나감`);
  assert.deepEqual(errors, [], `${label}: 콘솔 오류 · 400 넘는 응답 ${JSON.stringify(http)}`);
}

// ── 훈련 화면 두 쪽(내 플랜 · 러닝)이 함께 쓰는 손잡이 ──
const trainTabs = (page) => page.getByRole("tablist", { name: "훈련" });
/** 담는 단추는 "담기", 담긴 뒤에는 "빼기" — 자리 이름은 PC 폰 · 나머지 오늘. */
const rowButton = (page, name, kind) => page.locator("main").getByRole("button", { name: new RegExp(`${name}.*(폰|오늘)에${kind === "put" ? " 담기" : "서 빼기"}$`) }).filter({ visible: true }).first();

// ── 플랜: 키보드로 내일에 담기 · 빼기 · 되돌리기 · 근력 담기 · 플랜 시작 ──
async function planFlow(page, width) {
  await open(page, "/plan/", `${width} 플랜`);
  await trainTabs(page).waitFor();
  assert.deepEqual(await blockTitles(page), ["템포런", "근력 10분", "마무리 5분", "이지런"], `${width}: 심은 줄`);
  const cellOf = (date) => page.locator(`main [data-tw-drop="${date}"]`).filter({ visible: true }).first();
  const tomorrow = isoOf(dayNum(TODAY) + 1);
  if (dayNum(tomorrow) > dayNum(SUNDAY) + 6 && width < 1180) await page.getByRole("button", { name: /^(다음 주|뒤 주)$/ }).filter({ visible: true }).first().click(); // 토요일에는 내일이 다음 주
  const add = cellOf(tomorrow).getByRole("button", { name: /(담기|넣기)$/ }).filter({ visible: true }).first();
  await add.focus();
  await page.keyboard.press("Enter");
  const picker = page.locator('[role="dialog"], .twt-drawer').filter({ visible: true }).first();
  await picker.waitFor();
  const before = (await blockTitles(page)).length;
  const pick = picker.getByRole("button", { name: /^이지런$|이지런.*담기$/ }).filter({ visible: true }).first(); // 폰(시안 2판 TrainA)은 종류 이름 단추
  await pick.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(([key, n]) => (JSON.parse(localStorage.getItem(key) || "null")?.lines ?? []).flatMap((line) => line.blocks).length === n + 1, [DAYS_KEY, before]);
  await settled(page);
  // 되돌리기도 기기에서만
  await page.getByRole("button", { name: "되돌리기", exact: true }).filter({ visible: true }).first().click();
  await page.waitForFunction(([key, n]) => (JSON.parse(localStorage.getItem(key) || "null")?.lines ?? []).flatMap((line) => line.blocks).length === n, [DAYS_KEY, before]);
  // 근력 탭에서 오늘에 하나 더(PC · 태블릿 — 폰 근력 루틴은 e2e-page-train-week 이 봄)
  if (width >= 768) {
    await trainTabs(page).getByRole("tab", { name: "근력", exact: true }).click();
    await rowButton(page, "종아리 · 발", "put").click();
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("종아리 · 발"), DAYS_KEY);
  }
  await visible(page);
  // 블록 줄 맞추기는 바뀐 뒤 3초 있다가 불러요(use-days-sync) — 그만큼 기다려도 0.
  await page.waitForTimeout(3500);

  // 플랜 시작(단계 주소로 바로). 옛 주소라 훈련 › 프로그램으로 넘기므로 넘김만 멈추고 남겨 둔 화면의 저장을 본다.
  await page.addInitScript({ content: "window.__robomStay = true;" });
  await open(page, "/plan/new/?step=1", `${width} 플랜 시작`);
  await page.locator(".plan-go").waitFor();
  await page.waitForFunction(() => Object.keys(document.querySelector(".plan-go-opt") ?? {}).some((key) => key.startsWith("__react")));
  await page.locator('.plan-go-opt:has(b:text-is("10K"))').click();
  await page.waitForURL(/step=2&dist=10K/);
  await page.locator('.plan-go-opt:has(b:text-is("초급"))').click();
  await page.waitForURL(/step=3/);
  await page.locator('.plan-go .ui-btn--primary:has-text("다음")').click();
  await page.waitForURL(/step=4/);
  await page.locator('.plan-go .ui-btn--primary:has-text("오늘부터 시작하기")').click();
  await page.waitForURL(/\/plan\/$/);
  await trainTabs(page).waitFor();
  assert.equal(JSON.parse((await store(page, PLAN_KEY)) || "null")?.v, 2, `${width}: 플랜은 기기에 저장`);
  if (width < 768) { await visible(page); await page.waitForTimeout(3500); return; } // 폰 프로그램(시안 2판 TrainD)은 e2e-page-train-week 이 봄
  // 프로그램 탭: 그만두고 다시 등록(둘 다 기기에서만)
  await trainTabs(page).getByRole("tab", { name: "프로그램", exact: true }).click();
  const button = (name) => page.locator("main").getByRole("button", { name, exact: true }).filter({ visible: true }).first();
  await button("그만두기").click();
  await page.getByText("그만둘까요?").waitFor();
  await button("그만두기").click();
  await button("등록").click();
  await button("그만두기").waitFor();
  assert.equal(JSON.parse((await store(page, PLAN_KEY)) || "null")?.v, 2, `${width}: 다시 등록한 프로그램도 기기에`);
  await visible(page);
  await page.waitForTimeout(3500);
}

// ── 훈련: /train/#yasso-800 [담기] · 오늘 시간 바꾸고 줄 끝 ＋ · 내 기록 바꾸기 ──
async function trainFlow(page, width) {
  await open(page, "/train/#yasso-800", `${width} 훈련`);
  if (width < 768) {
    // 폰(시안 2판 TrainC): 상세 [요일에 넣기] → 고른 날 → 기기에만
    const phone = page.locator(".t3d").filter({ visible: true }).first();
    await phone.waitFor();
    await phone.getByRole("button", { name: "요일에 넣기", exact: true }).click();
    await page.locator('[role="group"][aria-label$="넣을 날"] button:not([disabled])').first().click();
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("야소 800"), DAYS_KEY);
    await visible(page);
    await page.waitForTimeout(3500);
    return;
  }
  const detail = page.locator(".tw-det").filter({ visible: true }).first();
  await detail.waitFor();
  await detail.getByRole("button", { name: /^(폰|오늘)에 담기$/ }).click();
  await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("야소 800"), DAYS_KEY);
  await open(page, "/train/", `${width} 훈련`);
  await page.getByRole("button", { name: "오늘 달릴 시간 늘리기" }).filter({ visible: true }).first().click();
  await rowButton(page, "40분 이지런", "put").click();
  await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("40분 이지런"), DAYS_KEY);
  // 내 기록(정하기 · 고치기)도 이 기기에만
  const record = page.locator('section[aria-label="내 기록"]');
  const form = record.locator("#tw-rec-form");
  if (await form.count()) throw new Error(`${width} 훈련을 담은 사람에게 내 기록 칸이 펼쳐져 있어요`);
  await record.getByRole("button", { name: "정하기", exact: true }).click(); // 훈련을 담은 뒤에는 접혀 있고 [정하기]로 펼쳐요
  await form.waitFor();
  await record.getByRole("button", { name: /^일주일에 달리는 횟수.*늘리기$/ }).click();
  await record.getByRole("button", { name: "닫기", exact: true }).click(); // 값을 바꾸면 내 기록이 되어 [닫기] · [고치기]
  await form.waitFor({ state: "detached" });
  await record.getByRole("button", { name: "고치기", exact: true }).click();
  await form.waitFor();
  await record.getByRole("button", { name: "닫기", exact: true }).click();
  await visible(page);
  await page.waitForTimeout(3500);
}

// ── 기록: 회원에게 기록 판(LogSync)이 보이면 쉬기 · 되돌리기 · 기록 넣기 · "이 훈련 했어요?" ──
async function logFlow(page, width) {
  await open(page, "/log/", `${width} 기록`);
  await page.waitForFunction(() => document.querySelector(".lgs") || document.querySelector('.mb-view[data-page="log"]'), null, { timeout: 15_000 });
  if (!(await page.locator(".lgs").count())) {
    // 지금 /log/ 는 회원에게 MemberGate 빈 상태(기록 판 · [오늘은 쉬기] 없음). 기록 판이 회원에게 열리면 아래가 저절로 돈다.
    await visible(page);
    await page.waitForTimeout(1500);
    return "회원 빈 상태(쉬기 버튼 없음)";
  }
  await page.waitForFunction(() => !document.querySelector('.lgs [aria-busy="true"]'));
  const actions = [];
  const rest = page.locator(".lgs-rest");
  if (await rest.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
    await rest.locator('button:has-text("오늘은 쉬기")').click();
    await page.locator('.lgs-rest h2:text-is("오늘은 쉬는 날이에요")').waitFor();
    const saved = JSON.parse((await store(page, REST_KEY)) || "null");
    assert.ok(saved?.dates?.includes(TODAY), `${width}: 쉬는 날은 기기에 ${JSON.stringify(saved)}`);
    assert.deepEqual(saved.pushed, [], `${width}: 서버에 보냈다고 적지 않음`);
    await rest.locator('button:has-text("되돌리기")').click();
    await page.locator('.lgs-rest h2:text-is("오늘 쉬어도 괜찮아요")').waitFor();
    actions.push("쉬기 · 되돌리기");
  }
  const planDone = page.locator('.lgs-plan a:has-text("했어요")');
  if (await planDone.count()) { await planDone.click(); actions.push("플랜 했어요"); } else await open(page, "/log/new/", `${width} 기록 넣기`);
  await page.locator(".lgw input[name=time]").waitFor();
  await page.locator(".lgw input[name=time]").fill("30:00");
  await page.locator(".lgw input[name=km]").fill("5");
  await page.locator(".lgw button[type=submit]").click();
  await page.waitForURL(/\/log\/$/);
  await page.locator(".lgs-card").first().waitFor();
  actions.push("기록 넣기");
  const ask = page.locator('.lgs-ask button:has-text("네, 했어요")');
  if (await ask.count()) { await ask.click(); actions.push("이 훈련 했어요"); }
  await visible(page);
  await page.waitForTimeout(1500);
  return actions.join(" · ");
}

// ── 오늘 ──
async function todayFlow(page, width) {
  await open(page, "/today/", `${width} 오늘`);
  await page.locator(".t3-head").waitFor();
  await visible(page);
  await page.waitForTimeout(1500);
}

let logNote = "";
try {
  // 1) 보통 브라우저 · 회원 · 390 · 1440
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const run = await memberContext({ width, height });
    const { context, page, sent } = run;
    await open(page, "/today/", `${width} 시작`);
    await probe(page, sent, `${width}`);
    await planFlow(page, width);
    await trainFlow(page, width);
    logNote = await logFlow(page, width);
    await todayFlow(page, width);
    finish(`${width}`, run);
    done.push(width);
    await context.close();
  }

  // 2) 로봄 앱 웹 화면 · 회원 · 안 올린 앱 기록(타이머 · 워치) → 앱 기록 올리기 자리
  {
    const run = await memberContext({ width: 390, height: 844, userAgent: APP_UA, seedDays: false, seedLog: appRunsSeed() });
    const { context, page, sent } = run;
    await open(page, "/today/", "앱 390");
    assert.match(await page.evaluate(() => navigator.userAgent), /\bRobomApp\/\d/, "앱 UA");
    await probe(page, sent, "앱 390");
    for (const path of ["/today/", "/plan/", "/train/", "/log/"]) {
      await open(page, path, `앱 390 ${path}`);
      await visible(page);
      await page.waitForTimeout(1500);
    }
    const runs = JSON.parse((await store(page, LOG_KEY)) || "null")?.runs ?? [];
    const app = runs.filter((item) => item.id?.startsWith("e2e-save-off-"));
    assert.equal(app.length, 2, `앱 390: 심은 앱 기록 그대로 기기에 ${JSON.stringify(runs.map((item) => item.id))}`);
    assert.deepEqual(app.filter((item) => item.serverId), [], "앱 390: 올렸다는 표시(serverId) 없음");
    finish("앱 390", run);
    await context.close();
  }

  assert.deepEqual(watched, [], "새 서버 저장 요청");
  const names = [...Object.keys(WATCH_RPC).map((name) => `rpc/${name}`), ...WATCH_TABLE].join(" ");
  console.log(`save-off e2e: 요청 0 (${names}) · ${done.join("·")} · 앱 UA 390 · 기록: ${logNote} · 다른 가짜 창구 요청 ${otherCalls} · 콘솔 오류 0 · 통과`);
} finally {
  await browser.close();
  server?.close();
}
