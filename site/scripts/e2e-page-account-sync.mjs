// 같은 아이디로 이어 보기(12/21 피리님 "PC랑 같은 아이디로 로그인 했을 때"): PC 와 휴대폰 두 브라우저가 가짜 서버 하나를 같이 써요.
// 운영자로 확인된 계정: PC 에서 담은 훈련 · 기록 · 프로그램이 휴대폰에 그대로, 휴대폰에서 담고 달린 것이 PC 에 그대로. "폰과 이어짐 · PC와 이어짐"은 맞춘 뒤에만.
// 보통 회원(시행일 전): 서버로 보내는 것 0 · "이 PC에만 저장 · 이 폰에만 저장" 그대로.
// 먼저 `npm run build && node scripts/prerender-static.mjs`. BROWSER=webkit 로 웹킷. E2E_ACCOUNT_SYNC_PORT 로 포트(기본 4247). 개발 서버로 볼 때 BASE_URL.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_ACCOUNT_SYNC_PORT ?? 4247);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };
const KEY = { days: "robom:days:v1", plan: "robom:plan:v2", me: "robom:me:v1", log: "robom:log:v1", week: "robom:train-week:v1" };
const kst = (ms) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);
const TODAY = kst(Date.now());

/** 서버 sync_pull · sync_put_lines · sync_put_item 과 같은 규칙(20261212090000_v2s_sync.sql). */
function makeServer(isAdmin) {
  const lines = new Map();
  const items = new Map();
  const calls = [];
  let clock = Date.now();
  const iso = (at) => new Date(at).toISOString();
  const put = (store, p, row) => {
    const had = store.get(p.id);
    if (had && had.ms > p.client_ms) return { had, applied: false };
    const next = p.deleted ? { ...(had ?? {}), id: p.id, deleted: true } : { ...row, deleted: false };
    store.set(p.id, { ...next, ms: p.client_ms, at: clock });
    return { had: store.get(p.id), applied: true };
  };
  const line = (x) => ({ id: x.id, date: x.date ?? null, slot: x.slot ?? null, seq: 0, name: x.name ?? null, blocks: x.blocks ?? [], schema_version: 1, client_ms: x.ms, rev: 1, updated_at: iso(x.at), deleted: x.deleted });
  const item = (x) => ({ kind: x.kind, id: x.id, name: x.name, body: x.body, schema_version: 1, client_ms: x.ms, rev: 1, updated_at: iso(x.at), deleted: x.deleted });
  function rpc(fn, args) {
    calls.push(fn);
    clock = Math.max(clock + 1, Date.now());
    if (fn === "is_admin") return isAdmin;
    if (fn === "sync_pull") {
      const since = args.p_since ? Date.parse(args.p_since) : null;
      const pick = (store, map) => [...store.values()].filter((x) => (since === null ? !x.deleted : x.at >= since)).map(map);
      return { now: iso(clock), next_since: iso(clock - 1), full: since === null, lines: pick(lines, line), items: pick(items, item), rest_days: [] };
    }
    if (fn === "sync_put_lines") return { results: args.p_lines.map((p) => { const { applied, had } = put(lines, p, p); return { id: p.id, applied, rev: 1, updated_at: iso(had.at), ...(applied ? {} : { line: line(had) }) }; }) };
    if (fn === "sync_put_item") { const { applied, had } = put(items, args.p, args.p); return { applied, item: item(had) }; }
    return null;
  }
  return { rpc, lines, items, calls, writes: () => calls.filter((fn) => fn.startsWith("sync_") || fn === "log_run") };
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];

async function device(name, backend, { width, height, touch = false, seed = {} }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: touch, reducedMotion: "reduce", locale: "ko-KR", timezoneId: "Asia/Seoul" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await context.route(/oapi\.map\.naver\.com/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  await stubKmaWeather(context);
  await context.exposeFunction("__e2eRpc", (fn, args) => backend.rpc(fn, args ?? {}));
  await context.addInitScript(([member, values]) => {
    window.__robomAuthMock = member;
    try { localStorage.setItem("robom-auth", "{}"); for (const [key, value] of Object.entries(values)) if (localStorage.getItem(key) === null) localStorage.setItem(key, value); } catch { /* 없음 */ }
    window.__robomLiveDb = {
      async rpc(fn, args) { return { data: await window.__e2eRpc(fn, args), error: null }; },
      async query() { return { data: [], error: null }; },
      async insert() { return { data: null, error: null }; },
      listen() { return () => {}; },
    };
  }, [MEMBER, seed]);
  const page = await context.newPage();
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503|404/.test(message.text())) errors.push(`${name} ${page.url()}: ${message.text()}`); });
  page.on("pageerror", (error) => errors.push(`${name} ${page.url()}: ${error.message}`));
  const open = async (path) => {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready", null, { timeout: 15_000 });
    await page.locator(".sh-me[data-member]").waitFor({ state: "attached", timeout: 15_000 });
  };
  const stored = async (key) => JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? "null");
  /** 이 기기에 담긴 훈련 이름(오늘). */
  const todayTitles = async () => ((await stored(KEY.days))?.lines ?? []).filter((each) => each.date === TODAY).flatMap((each) => each.blocks.map((block) => block.title));
  const until = async (what, read, ok) => {
    const end = Date.now() + 15_000;
    let value;
    do { value = await read(); if (ok(value)) return value; await page.waitForTimeout(150); } while (Date.now() < end);
    assert.fail(`${name}: ${what} — ${JSON.stringify(value)?.slice(0, 300)}`);
  };
  return { name, context, page, open, stored, todayTitles, until };
}
const RUN = { id: "pc-run-1", date: TODAY, km: 5.2, sec: 1800, from: "quick", kind: "run", at: Date.now() - 3_600_000, hrAvg: 151 };
const PC_SEED = {
  [KEY.me]: JSON.stringify({ race: { km: 10, sec: 52 * 60 }, weightKg: 70, age: 40 }),
  [KEY.week]: JSON.stringify({ v: 1, mode: "rec", dist: "10k", goals: { "10k": 49 }, perWeek: 3, runMin: 30, set: true }),
  [KEY.log]: JSON.stringify({ v: 1, runs: [RUN] }),
};
/** 러닝 첫 줄을 오늘에 담기(PC · 휴대폰 모두 글 · 역할로 찾음). 담은 이름을 돌려줘요. */
async function putRun(dev, index) {
  await dev.open("/train/");
  const row = dev.page.locator(".tw-row").nth(index);
  await row.waitFor();
  const had = await dev.todayTitles();
  await row.getByRole("button", { name: /(폰|오늘)에 담기$/ }).first().click();
  const now = await dev.until("담김", dev.todayTitles, (list) => list.length > had.length);
  return now.filter((title) => !had.includes(title))[0];
}
/** 다른 앱에 갔다가 돌아온 것처럼: 다시 열기. */
const reopen = (dev, path = "/plan/") => dev.open(path);

try {
  // ── 1. 운영자로 확인된 계정: 두 기기가 이어짐 ──
  {
    const backend = makeServer(true);
    const pc = await device("PC", backend, { width: 1440, height: 1000, seed: PC_SEED });
    const first = await putRun(pc, 0);
    await pc.until("PC 글 '폰과 이어짐'", () => pc.page.locator(".twp-foot").innerText().catch(() => ""), (text) => /되돌리기|폰과 이어짐/.test(text));
    await pc.until("서버에 줄", () => [...backend.lines.values()].flatMap((each) => each.blocks.map((b) => b.title)), (list) => list.includes(first));
    await pc.until("서버에 기록", () => [...backend.items.keys()], (ids) => ids.includes("tw-record") && ids.some((id) => id.startsWith("tw-log-")));
    assert.doesNotMatch(JSON.stringify([...backend.items.values()]), /weightKg|"age"|hrAvg|hrMax|"line"|splits/, "몸 값 · 심박 · 길은 안 보냄");

    const phone = await device("휴대폰", backend, { width: 390, height: 844, touch: true });
    await phone.open("/plan/");
    await phone.until("PC 에서 담은 훈련이 휴대폰에", phone.todayTitles, (list) => list.includes(first));
    await phone.until("지금 기록", () => phone.stored(KEY.me), (me) => me?.race?.sec === 52 * 60);
    assert.equal((await phone.stored(KEY.me)).weightKg, undefined, "몸무게는 안 넘어옴");
    await phone.until("목표", () => phone.stored(KEY.week), (week) => week?.goals?.["10k"] === 49);
    await phone.until("달린 기록", () => phone.stored(KEY.log), (log) => log?.runs?.some((each) => each.id === RUN.id && each.km === RUN.km && each.hrAvg === undefined));
    assert.ok((await phone.page.locator("main").innerText()).includes(first.replace(/^오늘 /, "").replace(/^\d+분 /, "")), "휴대폰 화면에 그 훈련 이름(시안 2판: 분은 고리 안 큰 숫자)");
    await phone.until("PC 에서 넣은 기록이 오면 내 기록 판이 접힘", () => phone.page.locator("main").innerText(), (text) => /지금\s*52분/.test(text) && text.includes("고치기") && !text.includes("목표 빼기"));
    // 시안 2판 TrainA: 폰 내 플랜에는 오늘 띠가 없어요. 러닝 상세의 오늘 띠를 열어 「PC와 이어짐」을 봐요.
    await phone.open("/train/#yasso-800");
    await phone.page.locator(".twm-dock-main").click();
    await phone.until("휴대폰 글 'PC와 이어짐'", () => phone.page.locator(".twm-today-bar").innerText(), (text) => text.includes("PC와 이어짐"));

    // 휴대폰에서 근력도 담고 달린 기록을 남기면 PC 로.
    await phone.open("/train/#strength");
    const gymRow = phone.page.locator(".tw-gym-row, .tw-row").filter({ hasText: "코어" }).first();
    await gymRow.waitFor();
    const before = await phone.todayTitles();
    await gymRow.getByRole("button", { name: /(폰|오늘)에 담기$/ }).first().click();
    const after = await phone.until("근력 담김", phone.todayTitles, (list) => list.length > before.length);
    const gym = after.find((title) => !before.includes(title));
    await phone.page.evaluate(([key, run]) => {
      const log = JSON.parse(localStorage.getItem(key)); log.runs.unshift(run);
      localStorage.setItem(key, JSON.stringify(log)); window.dispatchEvent(new Event("robom:log"));
    }, [KEY.log, { id: "phone-timer-1", date: TODAY, km: 6.1, sec: 2100, from: "timer", origin: "timer", kind: "run", at: Date.now() }]);
    await phone.until("서버에 근력", () => [...backend.lines.values()].flatMap((each) => (each.blocks ?? []).map((b) => b.title)), (list) => list.includes(gym));
    await reopen(phone);
    await phone.until("서버에 휴대폰 기록", () => JSON.stringify([...backend.items.values()]), (text) => text.includes("phone-timer-1"));
    await reopen(pc);
    await pc.until("휴대폰에서 담은 근력이 PC 에", pc.todayTitles, (list) => list.includes(gym) && list.includes(first));
    await pc.until("휴대폰 기록이 PC 에", () => pc.stored(KEY.log), (log) => log.runs.some((each) => each.id === "phone-timer-1") && log.runs.some((each) => each.id === RUN.id && each.hrAvg === 151));
    await pc.until("PC 글", () => pc.page.locator(".twp-foot").innerText(), (text) => text.includes("폰과 이어짐"));

    // 프로그램: PC 에서 등록 → 휴대폰에.
    await pc.open("/train/#program");
    await pc.page.locator("main").getByRole("button", { name: /^등록$/ }).first().click();
    const plan = await pc.until("프로그램 등록", () => pc.stored(KEY.plan), (value) => Boolean(value?.id));
    await pc.until("서버에 프로그램", () => [...backend.items.keys()], (ids) => ids.includes("tw-program"));
    await reopen(phone);
    const got = await phone.until("프로그램이 휴대폰에", () => phone.stored(KEY.plan), (value) => value?.id === plan.id);
    assert.deepEqual(got.plan.weeks.map((week) => week.sessions.length), plan.plan.weeks.map((week) => week.sessions.length), "같은 프로그램");
    await pc.context.close();
    await phone.context.close();
  }

  // ── 2. 보통 회원(시행일 전): 아무것도 안 보냄 ──
  {
    const backend = makeServer(false);
    const pc = await device("보통 회원 PC", backend, { width: 1440, height: 1000, seed: PC_SEED });
    await putRun(pc, 0);
    await pc.page.waitForTimeout(3500);
    await reopen(pc);
    await pc.until("PC 글 '이 PC에만 저장'", () => pc.page.locator(".twp-foot").innerText(), (text) => text.includes("이 PC에만 저장"));
    assert.ok(backend.calls.includes("is_admin"), "운영자인지만 물어봄");
    assert.deepEqual(backend.writes(), [], "서버로 보내는 것 0");
    await pc.context.close();
  }
  assert.deepEqual(errors, [], "콘솔 오류 0");
  console.log(`같은 아이디로 이어 보기 통과(${browserType.name()}): PC ↔ 휴대폰 훈련 · 근력 · 기록 · 목표 · 프로그램 · 보통 회원은 보내는 것 0`);
} finally {
  await browser.close();
  server?.close?.();
}
