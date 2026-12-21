// 훈련 화면(내 플랜 · 러닝 · 근력 · 프로그램, 12/20 다섯째 판)을 사람처럼 눌러 보고 끌어 본다.
// PC 1440 · 태블릿 820 · 모바일 390, chromium 과 webkit(BROWSER 를 주면 그 브라우저만).
// 1) 움직임: 담기 · 빼기 · 끌기 · 밖으로 빼기 · 되돌리기 · 채우기 · 지난주 그대로 · 기록 1분씩 · 프로그램 등록/그만두기 ·
//    내 훈련표/프로그램 고르기 · 준비 운동 켬/끔 · 새로 고침 뒤 남음 · 시작 → 타이머 · 손가락으로 끌기 · 키보드
// 2) 꼴: 볼 폭 열하나 × 탭 넷 — 가로 넘침 · 글자 맞춤(fitcheck) · 누르는 곳 44px · 글자 13px · 쓰지 않기로 한 말 · 이모지 · 접근성(axe)
// 3) 서버로 보내는 것 0 · 콘솔 오류 0
// 시험 속 오늘은 시안과 같은 2026-12-23(수). 토 · 일요일 경계는 따로 본다.
// 자리는 글 · 역할(role) · data-part · data-tw-drop 으로 찾는다(클래스 이름을 쓰지 않음). 한 곳이 틀려도 끝까지 보고, 틀린 것을 모아 알린다.
// `npm run test:e2e` 가 프리렌더 다음에 돌린다. 개발 서버로 볼 때: BASE_URL=http://127.0.0.1:4316 ONLY=플랜 node scripts/e2e-page-train-week.mjs
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_TRAIN_WEEK_PORT ?? 4216);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const outputDir = process.env.SHOTS_DIR || fileURLToPath(new URL("../screenshots/train-week/", import.meta.url));
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");

const DAYS_KEY = "robom:days:v1";
const ME_KEY = "robom:me:v1";
const LOG_KEY = "robom:log:v1";
const SETTINGS_KEY = "robom:train-week:v1";
const SIZE = { pc: [1440, 1000], tablet: [820, 1180], mobile: [390, 844] };

// ── 시험 속 날짜 ──
const TODAY = "2026-12-23";
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const num = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const add = (iso, n) => new Date((num(iso) + n) * 86_400_000).toISOString().slice(0, 10);
const wd = (iso) => WD[new Date(`${iso}T00:00:00Z`).getUTCDay()];
const md = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
const SUN = "2026-12-20", MON = "2026-12-21", TUE = "2026-12-22", WED = TODAY, THU = "2026-12-24", FRI = "2026-12-25", SAT = "2026-12-26";
const NEXT = Array.from({ length: 7 }, (_, index) => add("2026-12-27", index));
const THIS = [SUN, MON, TUE, WED, THU, FRI, SAT];

// ── 심는 자료: 시안의 한 주 ──
const step = (kind, min, effort = 1, more = {}) => ({ kind, min, effort, ...more });
const run = (id, title, kind, min, steps) => ({ id, kind: "run", title, min, workout: { mode: "run", kind, min, steps, source: "custom" } });
const gym = (id, title, min, routineId, moves) => ({ id, kind: "strength", title, min, routineId, moves });
const easy = (id, min) => run(id, `${min}분 이지런`, "easy", min, [step("easy", min)]);
const tempo = (id) => run(id, "20분 템포런", "tempo", 40, [step("warmup", 10), step("tempo", 20, 2), step("cooldown", 10)]);
const interval = (id) => run(id, "800m 인터벌 × 4", "interval", 50, [step("warmup", 12), { kind: "interval", m: 800, effort: 3, reps: 4, rest: { kind: "jog", min: 2.5, effort: 1 } }, step("cooldown", 15)]);
const lsd = (id) => run(id, "70분 롱런", "lsd", 70, [step("long", 70)]);
const core = (id) => gym(id, "코어", 10, "tw:coreA", [{ moveId: "plank", sec: 40, sets: 2, restSec: 20 }, { moveId: "dead-bug", reps: 8, sets: 2, restSec: 20 }, { moveId: "bird-dog", reps: 8, sets: 2, restSec: 20 }, { moveId: "side-plank", sec: 30, sets: 2, restSec: 20 }]);
const legs = (id) => gym(id, "하체 기초", 15, "tw:leg", [{ moveId: "squat", reps: 12, sets: 3, restSec: 20 }, { moveId: "reverse-lunge", reps: 10, sets: 3, restSec: 20 }, { moveId: "split-squat", reps: 10, sets: 3, restSec: 20 }]);
const line = (date, blocks) => ({ id: `l-${date}`, date, slot: null, updatedAt: 1, blocks });
const daysOf = (lines) => JSON.stringify({ v: 1, lines, gone: [], mine: [], undo: null });
const WEEK = daysOf([
  line(SUN, [easy("b-sun", 30)]),
  line(TUE, [tempo("b-tue")]),
  line(WED, [easy("b-wed", 30), core("b-wed-core")]),
  line(THU, [legs("b-thu")]),
  line(FRI, [interval("b-fri")]),
  line(SAT, [lsd("b-sat")]),
]);
const ME = JSON.stringify({ race: { km: 10, sec: 52 * 60 } });
const SETTINGS = { v: 1, mode: "rec", dist: "10k", goals: { "10k": 48 }, run: 10, goalRun: 30, perWeek: 3, runMin: 30, gymMin: 10, care: true, warm: 5, cool: 5, pick: null, skip: null, programGym: true, set: true };
const LOG = JSON.stringify({ v: 1, runs: [{ id: "r-sun", date: SUN, km: 4.5, sec: 1800, from: "quick", at: Date.parse(`${SUN}T09:00:00+09:00`) }] });
const seedOf = (more = {}) => ({ [DAYS_KEY]: WEEK, [ME_KEY]: ME, [LOG_KEY]: LOG, [SETTINGS_KEY]: JSON.stringify(SETTINGS), ...more });
const FRESH = {};

// ── 화면에서 찾는 이름(한 곳) ──
const NAME = {
  put: /(폰|오늘)에 담기$/,
  add: /(담기|넣기)$/,
  out: /빼기$/,
  day: /날 고르기$/,
  undo: /^되돌리기$/,
  fix: /^(고치기|정하기)$/,
  fill: /내 기록에 맞게 채우기/,
  copy: /^(지난주|이번 주) 그대로$/,
  prev: /^(지난주|앞 주|한 주 앞으로)$/,
  next: /^(다음 주|뒤 주|한 주 뒤로)$/,
  move: /옮기기/,
  warm: /^준비 운동 \d+분/,
  cool: /^마무리 \d+분/,
  register: /^등록$/,
  quit: /^그만두기$/,
  mine: /^내 훈련표$/,
  program: /^프로그램$/,
  back: /^(목록|뒤로|닫기|러닝|근력|프로그램|내 플랜|러닝 목록으로|근력 목록으로)$/,
};
/** 화면 조각: 역할과 이름표로 찾고, 둘 다 없는 목록 줄 · 상세만 부품 방이 붙인 이름으로. data-part 가 붙으면 그것도 됨. */
const PART = {
  record: '[data-part="record"], section[aria-label="내 기록"]',
  tabs: '[data-part="tabs"], [role="tablist"][aria-label="훈련"]',
  picker: '[role="dialog"], .twt-drawer',
  "run-panel": '[data-part="run-panel"], .tw-run',
  "run-row": '[data-part="run-row"], .tw-row, .t3t-row',
  "run-detail": '[data-part="run-detail"], .tw-det, .t3d',
  "gym-panel": '[data-part="gym-panel"], section[aria-label="근력"]',
  "gym-row": '[data-part="gym-row"], .tw-gym-row',
  "gym-detail": '[data-part="gym-detail"], .tw-gym-detail',
  "program-panel": '[data-part="program-panel"], .tw-prog',
  "program-lap": '[data-part="program-lap"], .tw-prog-lap',
  "day-picker": '[data-part="day-picker"], [role="group"][aria-label$="넣을 날"]',
  "side-tabs": '[data-part="side-tabs"], [role="group"][aria-label="오늘 할 러닝"]',
  "today-list": '[data-part="today-list"], ul[aria-label="오늘 할 훈련"]',
  care: '[data-part="care"], [role="group"][aria-label="준비 운동 · 마무리"]',
  start: '[data-part="start"], main a[href*="?run="]',
};
const TAB = { plan: "내 플랜", run: "러닝", gym: "근력", program: "프로그램" };

// ── 도우미 ──
const clean = (text) => text.replace(/\s+/g, " ").trim();
const text = async (locator) => clean(await locator.innerText({ timeout: 4000 }).catch(() => ""));
/** 화면이 바뀔 때까지(길어도 4초). 끝내 안 되면 false. */
async function soon(check, limit = 4000) {
  const end = Date.now() + limit;
  for (;;) {
    try { if (await check()) return true; } catch { /* 다시 그리는 중 */ }
    if (Date.now() > end) return false;
    await new Promise((done) => setTimeout(done, 60));
  }
}
const seen = (locator) => locator.filter({ visible: true });
const byName = (root, name, role = "button") => seen(root.getByRole(role, { name }));
const part = (page, name) => seen(page.locator(PART[name]));
/** 오늘을 놓는 곳: PC 폰 · 태블릿과 모바일의 오늘 띠. */
const phone = async (page) => seen(page.locator('[data-tw-drop="phone"]')).first();
/** 그날 칸: 같은 날짜로 놓는 곳이 둘(달력 · 이번 주 띠)이면 큰 것이 달력 칸, 작은 것이 띠 칸. 지난날은 놓는 곳이 아니라 이름("화 12/22")으로 찾는다. */
async function mark(page, iso, small) {
  const key = small ? "data-e2e-slot" : "data-e2e-cell";
  const found = await page.evaluate(([iso, label, key, small]) => {
    document.querySelectorAll(`[${key}="${iso}"]`).forEach((el) => el.removeAttribute(key));
    const area = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
    const shown = (list) => [...list].filter((el) => area(el) > 0 && getComputedStyle(el).visibility !== "hidden").sort((a, b) => area(b) - area(a));
    let list = shown(document.querySelectorAll(`[data-tw-drop="${iso}"]`));
    if (!list.length) list = shown([...document.querySelectorAll("main *")].filter((el) => Object.entries(el.dataset).some(([name, value]) => value === iso && !name.startsWith("e2e"))));
    if (!list.length) list = shown([...document.querySelectorAll("[aria-label]")].filter((el) => el.getAttribute("aria-label").replace(/\s+/g, " ").startsWith(label)));
    const pick = small ? list.at(-1) : list[0];
    pick?.setAttribute(key, iso);
    return Boolean(pick);
  }, [iso, `${wd(iso)} ${md(iso)}`, key, small]);
  return found ? page.locator(`[${key}="${iso}"]`) : page.locator(`[${key}="없음"]`);
}
const cell = (page, iso) => mark(page, iso, false);
const slot = (page, iso) => mark(page, iso, true);
const cellText = async (page, iso) => text(await cell(page, iso));
/** 시안 2판 휴대폰 · 태블릿 내 플랜: 그날 줄을 누르면 아래 판(옮기기 · 바꾸기 · 빼기 · 자세히). */
const rowActs = async (page, iso) => { await (await cell(page, iso)).getByRole("button").first().click(); return part(page, "picker").first(); };
/** 휴대폰 · 태블릿 「다음 주」 펼치기(옮기는 중이면 이미 펼쳐져 있어 닫히지 않게). */
async function openNext(page) {
  const toggle = byName(page, NAME.next).first();
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
}
/** 휴대폰 오늘 화면: 내 플랜의 오늘 고리 → 상세 → 아래 오늘 띠. */
async function openToday(page) {
  // 시안 2판 TrainA: 고리는 길이 판, 이름을 누르면 그 훈련 → 아래 오늘 띠로 오늘 화면.
  await seen(page.locator(".t3p-today-n")).first().click();
  const opener = byName(await phone(page), /오늘|이지런/).first();
  if (await opener.count()) await opener.click(); else await (await phone(page)).click();
}
/** 프로그램 탭: 휴대폰은 목표 줄을 먼저 눌러 고르기 판을 열어요(시안 2판 TrainE). */
async function openProgram(page, goal = /10km 완주/) {
  await tabTo(page, "program");
  const pickRow = seen(page.locator(".t3t-row").filter({ hasText: goal })).first();
  if (await soon(async () => (await pickRow.count()) > 0, 1500)) await pickRow.click();
}
const phoneText = async (page) => text(await phone(page));
const row = (page, name) => seen(page.locator(`${PART["run-row"]}, ${PART["gym-row"]}`).filter({ hasText: name })).first();
const tabTo = async (page, key) => {
  const tabs = part(page, "tabs").first();
  const button = seen(tabs.getByRole("button", { name: TAB[key], exact: true }).or(tabs.getByRole("tab", { name: TAB[key], exact: true })).or(tabs.getByRole("link", { name: TAB[key], exact: true })));
  await button.first().click();
};
/** 모두 더한 분: 휴대폰은 [시작 · 50분], PC 는 폰 그림 위쪽 큰 숫자(시작은 휴대폰에만 있음). */
async function total(page) {
  const start = part(page, "start").first();
  const words = (await start.count()) ? `${await start.getAttribute("aria-label", { timeout: 4000 }).catch(() => "")} ${await text(start)}` : await text(page.locator(".twp-ph-head .twp-num").first());
  const said = /(\d+)\s*분/.exec(words);
  return said ? Number(said[1]) : -1;
}
/** − 값 + 단추. */
const stepper = (root, label, dir) => byName(root, new RegExp(`^${label}.*${dir > 0 ? "늘리기" : "줄이기"}$`)).first();
const store = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name) || "null"), key);
/** 기기에 저장된 그날 이름들(프로그램이 넣은 옛 블록 · 흐린 제안은 빼고). */
const saved = async (page, iso) => ((await store(page, DAYS_KEY))?.lines ?? []).filter((item) => item.date === iso).flatMap((item) => item.blocks).filter((block) => !block.suggested && !block.program).map((block) => block.title);
const filled = async (page, dates) => { let n = 0; for (const iso of dates) if (/분/.test(await cellText(page, iso))) n += 1; return n; };

const center = async (locator) => {
  await locator.scrollIntoViewIfNeeded({ timeout: 4000 });
  const box = await locator.boundingBox();
  assert.ok(box, "끌 것 · 놓을 곳이 화면에 없음");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
/** 사람처럼 끌기: 눌러서 조금 움직이고, 놓을 곳까지 나눠 가고, 잠깐 멈췄다 놓는다. */
async function drag(page, from, to, { drop = true } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(80);
  if (drop) await page.mouse.up();
}
/** 끄는 것의 손잡이: 이름 글자 위(안에 든 작은 단추를 피함). */
const grip = (root, name) => seen(root.getByText(name)).first();
/** 둘 다 화면에 들어오게 굴린 뒤 자리를 잰다. */
async function dragTo(page, fromLocator, toLocator, options) {
  await center(fromLocator);
  const to = await center(toLocator);
  const from = await fromLocator.boundingBox();
  const height = page.viewportSize().height;
  assert.ok(from && from.y >= 0 && from.y + from.height <= height, `끌 것과 놓을 곳이 한 화면에 안 들어옴(끌 것 ${Math.round(from?.y ?? -1)} / 화면 ${height})`);
  await drag(page, { x: from.x + Math.min(14, from.width / 2), y: from.y + Math.min(12, from.height / 2) }, to, options); // 글 첫머리를 잡음(× 가 글을 덮는지는 따로 봄)
}
/** 달력 · 폰 바깥의 빈 자리(놓는 곳이 아닌 점). */
const outside = (page) => page.evaluate(() => {
  for (let y = 8; y < innerHeight; y += 12) for (let x = 8; x < innerWidth; x += 24) {
    const el = document.elementFromPoint(x, y);
    if (el && !el.closest("[data-tw-drop]")) return { x, y };
  }
  return null;
});
/** 끌 수 있는 것마다 이름 글 위를 짚어 보고, 안에 든 작은 단추(× · ＋)가 대신 눌리는 몫. 이름을 눌렀는데 빠지면 안 됨. */
const hidden = (page) => page.evaluate(async () => {
  const out = [];
  for (const grab of document.querySelectorAll("[data-tw-grab]")) {
    if (!grab.checkVisibility?.({ checkVisibilityCSS: true }) || !grab.querySelector("[data-nodrag]")) continue;
    grab.scrollIntoView({ block: "center" });
    const walk = document.createTreeWalker(grab, NodeFilter.SHOW_TEXT);
    let all = 0, lost = 0, said = "";
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.data.trim() || node.parentElement.closest("[data-nodrag]")) continue;
      said += node.data;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) for (let x = box.left + 1; x < box.right; x += 2) for (let y = box.top + 2; y < box.bottom - 1; y += 2) {
        all += 1;
        if (document.elementFromPoint(x, y)?.closest("[data-nodrag]")) lost += 1;
      }
    }
    if (all && lost / all > 0.1) out.push(`${said.trim().slice(0, 24)} ${Math.round((lost / all) * 100)}%`);
  }
  return out;
});
/** 날 고르기(담기 · 옮기기)에서 그날을 누른다. 이름은 "12월 24일 목요일" 이나 "목 12/24로 옮기기" 꼴. */
async function chooseDay(page, iso) {
  const day = `(^|[^\\d])(${md(iso)}|${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8))}일)([^\\d]|$)`;
  const button = seen(page.locator(PART["day-picker"]).getByRole("button", { name: new RegExp(day) }).or(page.getByRole("button", { name: new RegExp(`${day}.*옮기기$`) }).and(page.getByRole("button", { name: /로 옮기기$/ }))));
  await button.first().click({ timeout: 4000 });
}

// ── 결과 모으기 ──
const problems = [];
let passed = 0;

async function axe(page) {
  await page.waitForTimeout(300);
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => `${id} ${nodes.slice(0, 3).map((node) => node.target.join(" ")).join(" , ")}`));
}
async function fit(page) {
  await page.evaluate(() => document.fonts?.ready);
  const size = page.viewportSize();
  let full = size.height;
  for (let i = 0; i < 3; i += 1) {
    const next = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
    if (next <= full) break;
    full = next;
    await page.setViewportSize({ width: size.width, height: full });
    await page.waitForTimeout(300);
  }
  await page.evaluate(fitSource);
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector("main")));
  if (full > size.height) { await page.setViewportSize(size); await page.waitForTimeout(150); }
  // 화면 읽기용 제목(.sr-only h1#page-title)은 1px 로 잘려 눈에 안 보여서, 글자끼리 겹침에서만 뺀다.
  return found.filter((item) => !(item.kind === "overlap" && [item.at, item.with].includes("h1#page-title"))).map((item) => JSON.stringify(item).slice(0, 220));
}
/** 이 화면에서 쓰지 않기로 한 말 · 안내 문장 냄새 · 이모지(BRIEF 4). */
const BANNED = /걷뛰|기록 없어요|입문|초급|지속주|LSD|회복런|스트라이드|조깅|프리미엄|곧 오픈|undefined|NaN|\[object/;
const EMOJI = /\p{Extended_Pictographic}/u;
const shape = (page) => page.evaluate(() => {
  const main = document.querySelector("main");
  const shown = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !el.closest("dialog:not([open])"); };
  const label = (el) => (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 24);
  const tap = [...main.querySelectorAll("button, a[href], [role=button], [role=tab], summary, input, select")].filter(shown);
  // 눌리는 자리: 상자가 44px 보다 작으면 가운데에서 네 쪽으로 짚어 가며 진짜 눌리는 폭 · 높이를 잰다(::after 로 넓힌 자리, 같은 일을 하는 끌기 줄까지).
  const reach = (el) => {
    el.scrollIntoView({ block: "center", inline: "center" });
    const r = el.getBoundingClientRect();
    const grab = el.closest("[data-tw-grab]") ?? el.closest(".twp-cell");
    const mine = (x, y) => { const hit = document.elementFromPoint(x, y); const owner = hit?.closest("button, a[href], [role=button], [role=tab], summary, input, select"); return owner ? owner === el : Boolean(grab && grab.contains(hit)); };
    const go = (x, y, dx, dy) => { let n = 0; while (n < 60 && mine(x + dx * (n + 1), y + dy * (n + 1))) n += 1; return n; };
    const x = r.left + Math.min(r.width / 2, 12), y = r.top + r.height / 2;
    if (!mine(x, y)) return [r.width, r.height];
    return [go(x, y, -1, 0) + go(x, y, 1, 0) + 1, go(x, y, 0, -1) + go(x, y, 0, 1) + 1];
  };
  // 한 줄을 일곱으로 나눈 자리(달력 칸 안 · 이번 주 띠)는 폭이 화면에서 정해져서 폭 38px 이상, 높이는 똑같이 44px.
  const seventh = (el) => Boolean(el.closest('[data-tw-drop^="20"], .twp-cell, .twt-day, .twp-slot')) && innerWidth >= 768;
  const spot = scrollY;
  const small = tap.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).map((el) => [el, reach(el)]).filter(([el, [w, h]]) => w < (seventh(el) ? 37.5 : 43.5) || h < 43.5).map(([el, [w, h]]) => `${label(el)} ${Math.round(w)}×${Math.round(h)}`);
  scrollTo(0, spot);
  const noName = tap.filter((el) => !label(el)).map((el) => el.outerHTML.slice(0, 80));
  const tiny = [...main.querySelectorAll("*")].filter((el) => !el.closest("svg") && !el.closest(".sr-only") && shown(el) && el.getBoundingClientRect().width > 2 && [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 12.95).map((el) => `${label(el)} ${getComputedStyle(el).fontSize}`);
  const vw = document.documentElement.clientWidth;
  const wide = [...main.querySelectorAll("*")].filter((el) => !(el.closest("svg") && el.tagName !== "svg") && shown(el)).filter((el) => { const r = el.getBoundingClientRect(); if (r.right <= vw + 1 && r.left >= -1) return false; for (let up = el.parentElement; up && up !== main; up = up.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowX)) return false; return true; }).map((el) => label(el) || el.tagName);
  return { scroll: [document.documentElement.scrollWidth, vw], small: [...new Set(small)].slice(0, 6), noName: noName.slice(0, 4), tiny: [...new Set(tiny)].slice(0, 6), wide: [...new Set(wide)].slice(0, 5), words: `${main.innerText} ${[...main.querySelectorAll("[aria-label]")].map((el) => el.getAttribute("aria-label")).join(" ")}` };
});

async function runBrowser(name, baseOf) {
  const type = name === "webkit" ? webkit : chromium;
  const browser = pinPreviewDay(await type.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));

  async function context(device, { seed = seedOf(), now = `${TODAY}T09:00:00+09:00`, size, storageState } = {}) {
    const [width, height] = size ?? SIZE[device];
    const made = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", locale: "ko-KR", timezoneId: "Asia/Seoul", hasTouch: device !== "pc", ...(storageState ? { storageState } : {}) });
    await made.clock.install({ time: new Date(now) });
    await made.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
    await stubKmaWeather(made);
    // 처음 한 번만 심어요(새로 고침 뒤에는 고친 값이 남아야 하니까).
    await made.addInitScript((items) => {
      try {
        if (sessionStorage.getItem("e2e-seeded")) return;
        sessionStorage.setItem("e2e-seeded", "1");
        for (const [key, value] of Object.entries(items)) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
      } catch { /* 없음 */ }
    }, seed);
    const page = await made.newPage();
    const errors = [];
    const posts = [];
    page.on("console", (message) => { if (message.type() === "error") errors.push(`${message.text().slice(0, 300)} @ ${message.location()?.url ?? ""}`); });
    page.on("pageerror", (error) => errors.push(error.message.slice(0, 300)));
    page.on("response", (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    made.on("request", (request) => { if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) posts.push(`${request.method()} ${request.url()}`); });
    return { context: made, page, errors, posts };
  }
  async function open(page, path) {
    const response = await page.goto(`${baseOf}${path}`, { waitUntil: "domcontentloaded" });
    assert.ok(!response || response.status() < 400, `${path} 응답 ${response?.status()}`);
    await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
    await part(page, "tabs").first().waitFor({ timeout: 20_000 });
  }
  const reload = async (page) => { await page.reload({ waitUntil: "domcontentloaded" }); await part(page, "tabs").first().waitFor({ timeout: 20_000 }); };

  /** 한 장면: 안에서 멈춰도 다음 장면으로 간다. 그때 화면을 남긴다. */
  async function scene(title, device, options, play) {
    const label = `${name} · ${title}`;
    if (only && !only.test(label)) return;
    const made = await context(device, options);
    const shot = async (tag) => { const file = resolve(outputDir, `${name}-${title}-${tag}.png`.replace(/[\s·/]+/g, "_")); await made.page.screenshot({ path: file }).catch(() => {}); return file; };
    const ok = async (what, pass, extra = "") => {
      if (pass) { passed += 1; return; }
      const more = typeof extra === "function" ? await Promise.resolve(extra()).catch(() => "") : extra;
      problems.push(`${label}: ${what}${more ? ` — ${String(more).slice(0, 420)}` : ""}  [${await shot(`틀림${problems.length + 1}`)}]`);
    };
    let stopped = false;
    try {
      await play({ ...made, ok, open: (path) => open(made.page, path), reload: () => reload(made.page), shot });
    } catch (error) {
      stopped = true;
      problems.push(`${label}: 멈춤 — ${error.message.split("\n").slice(0, 3).join(" ").slice(0, 420)}  [${await shot("멈춤")}]`);
    }
    if (made.errors.length) problems.push(`${label}: 콘솔 오류 ${made.errors.length} — ${made.errors.slice(0, 3).join(" | ")}`); else if (!stopped) passed += 1; // 멈춘 장면은 맞음으로 세지 않음
    if (made.posts.length) problems.push(`${label}: 서버로 보낸 요청 ${made.posts.slice(0, 3).join(" | ")}`); else if (!stopped) passed += 1;
    await made.context.close();
  }

  // ════ PC ════
  await scene("PC 러닝", "pc", {}, async ({ page, ok, open, reload }) => {
    await open("/train/");
    await ok("러닝 탭이 먼저 열림", await part(page, "run-panel").count() > 0);
    await ok("폰에 30분 이지런 · 모두 50분", /30분 이지런/.test(await phoneText(page)) && (await total(page)) === 50, () => phoneText(page));
    await ok("본 운동 40 · 준비 5 · 마무리 5 로 나눠 보임", /본 운동 40/.test(await phoneText(page)), () => phoneText(page));
    // 끌어서 담기 → 되돌리기
    await dragTo(page, grip(row(page, /템포런/), /템포런/), await phone(page));
    await ok("템포런를 폰에 끌어 놓으면 달리기가 바뀜", await soon(async () => /템포런/.test(await phoneText(page)) && !/이지런/.test(await phoneText(page))), () => phoneText(page));
    await ok("근력은 그대로", /코어/.test(await phoneText(page)), () => phoneText(page));
    await ok("끌고 난 뒤 상세가 엉뚱하게 바뀌거나 쪽이 넘어가지 않음", /^\/train\/?$/.test(new URL(page.url()).pathname), page.url());
    const undo = byName(page, NAME.undo).first();
    await ok("되돌리기가 나옴", await soon(() => undo.isVisible()));
    await undo.click();
    await ok("되돌리면 이지런으로 돌아옴", await soon(async () => /30분 이지런/.test(await phoneText(page))), () => phoneText(page));
    await ok("되돌린 것이 기기에도 남음", (await saved(page, WED)).includes("30분 이지런"), async () => (await saved(page, WED)).join());
    // 줄 끝 ＋
    await byName(row(page, /인터벌/), NAME.put).first().click();
    await ok("줄 끝 ＋ 로 담김", await soon(async () => /인터벌/.test(await phoneText(page))), () => phoneText(page));
    await ok("하루에 러닝은 하나", (await saved(page, WED)).filter((title) => /이지런|인터벌|템포런|롱런|회복주/.test(title)).length === 1, async () => (await saved(page, WED)).join());
    await reload();
    await ok("새로 고침 뒤에도 남음", /인터벌/.test(await phoneText(page)), () => phoneText(page));
    // 시간 10분씩
    const panel = part(page, "run-panel").first();
    await stepper(panel, "오늘 달릴 시간", 1).click();
    await ok("오늘 시간 ＋ → 40분 이지런", await soon(async () => /40분 이지런/.test(await text(panel))), async () => (await text(panel)).slice(0, 200));
    await stepper(panel, "오늘 달릴 시간", -1).click();
    await ok("오늘 시간 − → 30분 이지런", await soon(async () => /30분 이지런/.test(await text(panel))));
    // 줄 → 상세(트랙 · 순서 · 페이스)
    await grip(row(page, /대회 페이스/), /대회 페이스/).click();
    const detail = part(page, "run-detail").first();
    await ok("줄을 누르면 옆 상세가 그 훈련으로", await soon(async () => /대회 페이스/.test(await text(detail))), () => text(detail));
    await ok("상세에 트랙 그림 · 페이스", (await detail.locator("svg").count()) > 0 && /4:48\/km/.test(await text(detail)), () => text(detail));
    // 요일 띠 · 날 고르기
    await dragTo(page, grip(row(page, /회복주/), /회복주/), await slot(page, SAT));
    await ok("이번 주 띠(토)에 놓으면 그날에 들어감", await soon(async () => /회복주/.test((await saved(page, SAT)).join())), async () => (await saved(page, SAT)).join());
    await byName(row(page, /30분 이지런/), NAME.day).first().click();
    await chooseDay(page, THU);
    await ok("달력 단추로 목요일에 담음", await soon(async () => /30분 이지런/.test((await saved(page, THU)).join())), async () => (await saved(page, THU)).join());
    await tabTo(page, "plan");
    await ok("내 플랜 달력에도 같은 것", await soon(async () => /회복주/.test(await cellText(page, SAT)) && /이지런\s*30\s*분/.test(await cellText(page, THU))), async () => `${await cellText(page, THU)} | ${await cellText(page, SAT)}`);
  });

  await scene("PC 준비 운동", "pc", {}, async ({ page, ok, open, reload }) => {
    await open("/train/");
    const care = part(page, "care").first();
    const before = await total(page);
    await byName(care, NAME.warm).first().click();
    await ok("준비 운동 시간을 바꾸면 합계가 바뀜", await soon(async () => (await total(page)) !== before), async () => `${before} → ${await total(page)}`);
    const longer = await total(page);
    await ok("본 운동은 그대로 40", /본 운동 40/.test(await phoneText(page)), () => phoneText(page));
    const toggle = seen(care.getByRole("switch")).first();
    await toggle.click();
    await ok("끄면 본 운동 40분만", await soon(async () => (await total(page)) === 40), async () => `${longer} → ${await total(page)}`);
    await reload();
    await ok("끈 것이 새로 고침 뒤에도 남음", (await total(page)) === 40, async () => String(await total(page)));
    await toggle.click();
    await ok("다시 켜면 아까 시간으로", await soon(async () => (await total(page)) === longer), async () => String(await total(page)));
    // 본 운동을 빼거나 옮겨도 준비 운동 · 마무리 설정은 따라 움직이지 않아요.
    const runRow = part(page, "today-list").first();
    await byName(runRow, NAME.out).first().click();
    await ok("폰의 × 로 뺌", await soon(async () => !/이지런/.test((await saved(page, WED)).join())), async () => (await saved(page, WED)).join());
    await ok("달리기를 빼면 준비 운동 줄이 안 보임", await soon(async () => (await part(page, "care").count()) === 0));
    await byName(row(page, /이지런/), NAME.put).first().click();
    await ok("다시 담으면 준비 운동 설정이 그대로", await soon(async () => (await total(page)) === longer), async () => String(await total(page)));
    await ok("준비 운동 · 마무리가 훈련으로 저장되지 않음", !/준비|마무리/.test(JSON.stringify((await store(page, DAYS_KEY)).lines.map((item) => item.blocks.map((block) => block.title)))));
  });

  await scene("PC 플랜", "pc", {}, async ({ page, ok, open, reload }) => {
    await open("/plan/");
    // 시안 2판 PcB: 월요일부터 두 줄(이번 주 월~일 · 다음 주 월~토)
    const shown = [...THIS.slice(1), ...NEXT.slice(0, 7)];
    const days = async () => { let n = 0; for (const iso of shown) if (await (await cell(page, iso)).count()) n += 1; return n; };
    await ok("월요일부터 두 줄(13칸)", (await days()) === 13, async () => String(await days()));
    await ok("화요일 안 함", /안 함/.test(await cellText(page, TUE)), () => cellText(page, TUE));
    await ok("인터벌 전날 하체에 귀띔", /내일 인터벌/.test(await cellText(page, THU)), () => cellText(page, THU));
    await ok("칸에 훈련마다 분(이지런 30분 · 코어 10분)", /이지런\s*30\s*분/.test(await cellText(page, WED)) && /코어\s*10\s*분/.test(await cellText(page, WED)), () => cellText(page, WED));
    // 칸 → 칸
    await dragTo(page, grip(await cell(page, FRI), /인터벌/), await cell(page, THU));
    await ok("금요일 인터벌을 목요일로 끌어 옮김", await soon(async () => /인터벌/.test((await saved(page, THU)).join()) && !/인터벌/.test((await saved(page, FRI)).join())), async () => `${await saved(page, THU)} | ${await saved(page, FRI)}`);
    await ok("목요일 하체는 그대로", /하체/.test(await cellText(page, THU)), () => cellText(page, THU));
    // 칸을 누르면 오른쪽 상세 · [빼기] · 되돌리기
    await grip(await cell(page, SAT), /롱런/).click();
    const side = page.locator('aside[aria-label="고른 날"]');
    await ok("칸을 누르면 오른쪽에 그날 상세(큰 고리)", await soon(async () => /롱런/.test(await text(side)) && (await side.locator("svg").count()) > 0), () => text(side));
    await byName(side, /^빼기$/).first().click();
    await ok("상세의 [빼기]로 그날을 비움", await soon(async () => !/롱런/.test((await saved(page, SAT)).join())), async () => (await saved(page, SAT)).join());
    await byName(page, NAME.undo).first().click();
    await ok("되돌리면 돌아옴", await soon(async () => /롱런/.test((await saved(page, SAT)).join())), async () => (await saved(page, SAT)).join());
    // 못 한 날 → 앞으로의 날
    await dragTo(page, grip(await cell(page, TUE), /템포런/), await cell(page, FRI));
    await ok("안 한 화요일 템포런를 금요일로 옮김", await soon(async () => /템포런/.test((await saved(page, FRI)).join())), async () => (await saved(page, FRI)).join());
    // 칸 밖 = 빼기 · 되돌리기
    const heldBox = await (async () => { const at = grip(await cell(page, SAT), /롱런/); await at.scrollIntoViewIfNeeded({ timeout: 4000 }); return at.boundingBox(); })();
    const held = { x: heldBox.x + 14, y: heldBox.y + 10 };
    await drag(page, held, (await outside(page)) ?? { x: 4, y: 4 });
    await ok("칸 밖으로 끌면 빠짐", await soon(async () => !/롱런/.test((await saved(page, SAT)).join())), async () => (await saved(page, SAT)).join());
    await byName(page, NAME.undo).first().click();
    await ok("뺀 것을 되돌림", await soon(async () => /롱런/.test((await saved(page, SAT)).join())), async () => (await saved(page, SAT)).join());
    // 끌다가 Esc = 아무 일도 없음
    const before = JSON.stringify((await store(page, DAYS_KEY)).lines);
    await dragTo(page, grip(await cell(page, SAT), /롱런/), await cell(page, NEXT[2]), { drop: false });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await page.waitForTimeout(200);
    await ok("끌다가 Esc 를 누르면 그대로", JSON.stringify((await store(page, DAYS_KEY)).lines) === before);
    // 지난날에는 못 놓음
    await dragTo(page, grip(await cell(page, SAT), /롱런/), await cell(page, MON));
    await page.waitForTimeout(250);
    await ok("지난 월요일에는 들어가지 않음", (await saved(page, MON)).length === 0, async () => (await saved(page, MON)).join());
    await reload();
    await ok("옮긴 것이 새로 고침 뒤에도 남음", /인터벌/.test(await cellText(page, THU)) && /템포런/.test(await cellText(page, FRI)), async () => `${await cellText(page, THU)} | ${await cellText(page, FRI)}`);
  });

  // 밤에 켜 둔 화면: 날이 바뀌면 스스로 새 날로 — 아침에 담은 것이 어제 칸에 들어가지 않게.
  await scene("날이 바뀔 때", "mobile", { now: `${TODAY}T22:00:00+09:00` }, async ({ page, ok, open }) => {
    await open("/train/");
    await row(page, /회복주/).waitFor();
    const before = (await saved(page, WED)).join();
    await page.clock.fastForward("09:30:00");
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForTimeout(300);
    await row(page, /회복주/).click();
    await byName(part(page, "run-detail").first(), /^요일에 넣기$/).first().click();
    const first = seen(page.locator(PART["day-picker"]).getByRole("button")).first();
    await ok("날이 바뀌면 맨 앞 날이 그날(목)", await soon(async () => /12월 24일/.test((await first.getAttribute("aria-label")) ?? "")), async () => (await first.getAttribute("aria-label")) ?? "");
    await first.click();
    await ok("아침에 담은 것은 그날(목) 칸에", await soon(async () => /회복주/.test((await saved(page, THU)).join())), async () => `수 ${(await saved(page, WED)).join()} · 목 ${(await saved(page, THU)).join()}`);
    await ok("어제(수) 칸은 그대로", (await saved(page, WED)).join() === before, async () => `${before} → ${(await saved(page, WED)).join()}`);
  });

  await scene("PC 플랜 채우기", "pc", {}, async ({ page, ok, open, reload }) => {
    await open("/plan/");
    await byName(page, NAME.fill).first().click();
    await ok("다음 주를 내 기록에 맞게 채움(주 3번)", await soon(async () => (await filled(page, NEXT)) >= 3), async () => String(await filled(page, NEXT)));
    const runs = async () => { let n = 0; for (const iso of NEXT) if ((await saved(page, iso)).some((title) => /이지런|템포런|인터벌|롱런|회복주|대회 페이스/.test(title))) n += 1; return n; };
    await ok("러닝이 딱 3번", (await runs()) === 3, async () => String(await runs()));
    await ok("채운 주에는 채우기 단추가 없음", await soon(async () => (await byName(page, NAME.fill).count()) === 0));
    await byName(page, NAME.undo).first().click();
    await ok("채운 것을 한 번에 되돌림", await soon(async () => (await filled(page, NEXT)) === 0), async () => String(await filled(page, NEXT)));
    await byName(page, NAME.copy).first().click();
    await ok("지난주 그대로: 이번 주 여섯 날이 다음 주로", await soon(async () => (await filled(page, NEXT)) === 6), async () => String(await filled(page, NEXT)));
    await ok("요일이 맞음(금 인터벌 · 토 롱런)", /인터벌/.test(await cellText(page, NEXT[5])) && /롱런/.test(await cellText(page, NEXT[6])), async () => `${await cellText(page, NEXT[5])} | ${await cellText(page, NEXT[6])}`);
    await ok("이번 주는 그대로", /인터벌/.test(await cellText(page, FRI)), () => cellText(page, FRI));
    // 빈 칸 ＋ → 고르기 → 담기 → ×
    const monday = NEXT[1];
    await byName(await cell(page, monday), NAME.add).first().click();
    const picker = part(page, "picker").first();
    await ok("빈 칸 ＋ 를 누르면 고르기 판", await soon(() => picker.isVisible()));
    await byName(picker, /회복주/).first().click();
    await ok("빈 칸에 골라 넣음", await soon(async () => /회복주/.test(await cellText(page, monday))), () => cellText(page, monday));
    await ok("넣고 나면 판이 닫힘", await soon(async () => (await part(page, "picker").count()) === 0));
    await (await cell(page, monday)).hover();
    await byName(await cell(page, monday), NAME.out).first().click();
    await ok("칸의 × 로 뺌", await soon(async () => !/회복주/.test(await cellText(page, monday))), () => cellText(page, monday));
    // 러닝이 든 날 ＋ → 근력 더하기
    await byName(await cell(page, FRI), NAME.add).first().click();
    await byName(picker, /^근력$/).first().click();
    await byName(picker, /코어/).first().click();
    await ok("러닝이 든 날에 근력을 더함(러닝은 그대로)", await soon(async () => /인터벌/.test(await cellText(page, FRI)) && /코어/.test(await cellText(page, FRI))), () => cellText(page, FRI));
    // 지난주 보기
    await byName(page, NAME.prev).first().click();
    await ok("◀ 로 지난주를 봄", await soon(async () => (await (await cell(page, "2026-12-15")).count()) > 0), async () => (await text(page.locator("main"))).slice(0, 260));
    await ok("지난주는 보기만(담기 없음)", (await byName(await cell(page, "2026-12-15"), NAME.add).count()) === 0);
    await byName(page, NAME.next).first().click();
    await ok("▶ 로 이번 주에 돌아옴", await soon(async () => (await (await cell(page, NEXT[6])).count()) > 0 && (await (await cell(page, "2026-12-15")).count()) === 0));
    await reload();
    await ok("새로 고침 뒤에도 남음", (await filled(page, NEXT)) === 6, async () => String(await filled(page, NEXT)));
  });

  await scene("PC 기록", "pc", {}, async ({ page, ok, open, reload }) => {
    await open("/train/");
    const record = part(page, "record").first();
    await ok("지금 52분 · 목표 48분 · 4분 남음", /52분/.test(await text(record)) && /48분/.test(await text(record)) && /4분 남음/.test(await text(record)), () => text(record));
    await byName(record, NAME.fix).first().click();
    await stepper(record, "목표", -1).click();
    await ok("목표를 1분 줄이면 47분 · 5분 남음", await soon(async () => /47분/.test(await text(record)) && /5분 남음/.test(await text(record))), () => text(record));
    await ok("많이 멀면 중간 목표를 권함(먼저 50분)", /먼저\s*50분/.test(await text(record)), () => text(record));
    await stepper(record, "목표", 1).click();
    await ok("목표를 1분 늘리면 48분", await soon(async () => /48분/.test(await text(record)) && /4분 남음/.test(await text(record))), () => text(record));
    await stepper(record, "지금", -1).click();
    await ok("지금을 1분 줄이면 51분 · 3분 남음", await soon(async () => /51분/.test(await text(record)) && /3분 남음/.test(await text(record))), () => text(record));
    await reload();
    await ok("고친 기록이 새로 고침 뒤에도 남음", /51분/.test(await text(record)) && /48분/.test(await text(record)), () => text(record));
    await tabTo(page, "run");
    const pace = async () => text(row(page, /템포런/));
    const at51 = await pace();
    await ok("기록 줄은 러닝 탭에 하나", (await part(page, "record").count()) === 1);
    await byName(record, NAME.fix).first().click();
    for (let i = 0; i < 4; i += 1) await stepper(record, "지금", 1).click();
    await ok("지금 기록을 바꾸면 훈련 페이스가 바뀜", await soon(async () => (await pace()) !== at51), async () => `${at51} → ${await pace()}`);
    // 거리 · 한 번에 몇 분
    await byName(record, /^5K$/).first().click();
    await ok("5K 로 바꾸면 5K 기록", await soon(async () => /5K/.test(await text(record)) && !/55분/.test(await text(record))), () => text(record));
    await byName(record, /^한 번에/).first().click();
    await ok("기록을 모르면 한 번에 몇 분(지금 10분 · 목표 30분)", await soon(async () => /10분/.test(await text(record)) && /30분/.test(await text(record))), () => text(record));
    await ok("그때는 걷기·달리기부터", await soon(async () => /분 걷기/.test(await text(part(page, "run-panel").first()))), async () => (await text(part(page, "run-panel").first())).slice(0, 220));
    await ok("기록을 모를 때는 페이스 숫자가 없음", !/\d:\d\d\/km/.test(await text(part(page, "run-panel").first())));
  });

  await scene("PC 근력", "pc", {}, async ({ page, ok, open }) => {
    await open("/train/");
    await tabTo(page, "gym");
    const panel = part(page, "gym-panel").first();
    const ten = await text(panel);
    await ok("묶음 넷: 달리기 전 · 달린 뒤 · 쉬는 날 · 보강", ["달리기 전", "달린 뒤", "쉬는 날", "보강"].every((name) => ten.includes(name)), ten.slice(0, 200));
    const list = part(page, "today-list").first();
    const outs = () => byName(list, NAME.out).count();
    const n = await outs();
    await byName(row(page, /하체/), NAME.put).first().click();
    await ok("＋ 로 근력을 하나 더 담음", await soon(async () => (await outs()) === n + 1), async () => `${n} → ${await outs()}`);
    await ok("달리기는 그대로", /30분 이지런/.test(await phoneText(page)), () => phoneText(page));
    const friday = await slot(page, FRI);
    const still = (await friday.boundingBox()).y;
    await dragTo(page, grip(row(page, /코어/), /코어/), friday, { drop: false });
    await ok("끄는 동안 이번 주 칸이 제자리(셋 담긴 날에도)", Math.abs((await friday.boundingBox()).y - still) < 1, async () => `${still} → ${(await friday.boundingBox()).y}`);
    await page.mouse.up();
    await ok("근력을 금요일 띠에 끌어 놓음(인터벌은 그대로)", await soon(async () => { const titles = (await saved(page, FRI)).join(); return /코어/.test(titles) && /인터벌/.test(titles); }), async () => (await saved(page, FRI)).join());
    await stepper(panel, "근력 시간", 1).click();
    await ok("한 번에 10 → 15분", await soon(async () => (await text(panel)) !== ten && /15\s*분/.test(await text(panel))), async () => (await text(panel)).slice(0, 160));
    await grip(row(page, /하체/), /하체/).click();
    const detail = part(page, "gym-detail").first();
    await ok("상세: 시간 · 동작 · 세트", await soon(async () => { const said = await text(detail); return /하체/.test(said) && /동작/.test(said) && /세트/.test(said); }), () => text(detail));
    await ok("사람 그림 없음", (await detail.locator("img").count()) === 0);
  });

  await scene("PC 프로그램", "pc", { seed: seedOf({ [DAYS_KEY]: daysOf([...THIS.slice(3), ...NEXT].map((iso) => line(iso, [easy(`b-${iso}`, 30), core(`c-${iso}`)]))) }) }, async ({ page, context: made, ok, open, reload }) => {
    await open("/train/");
    await tabTo(page, "program");
    const panel = part(page, "program-panel").first();
    const chips = byName(panel, /^\d+주$/);
    const last = chips.last();
    const weeks = Number(/\d+/.exec(await text(last))?.[0] ?? 0);
    await last.click();
    await ok("기간을 고르면 이름이 바뀜", await soon(async () => new RegExp(`10K\\s*${weeks}주`).test(await text(panel))), async () => (await text(panel)).slice(0, 240));
    await ok("등록 전에는 내 훈련표에 아무것도 안 들어감", (await store(page, DAYS_KEY)).lines.every((item) => item.blocks.every((block) => !block.program)));
    await byName(panel, NAME.register).first().click();
    await ok("등록하면 진행 화면(다른 프로그램 · 그만두기 · 1주 차)", await soon(async () => { const said = await text(panel); return /다른 프로그램/.test(said) && /그만두기/.test(said) && /1주 차/.test(said); }), async () => (await text(panel)).slice(0, 260));
    await ok("한 바퀴 트랙", (await part(page, "program-lap").count()) > 0);
    await ok("프로그램 것이 내 훈련표에 저절로 들어가지 않음", (await saved(page, WED)).join() === "30분 이지런,코어", async () => (await saved(page, WED)).join());
    await reload();
    await tabTo(page, "program");
    await ok("등록이 새로 고침 뒤에도 남음", await soon(async () => /그만두기/.test(await text(part(page, "program-panel").first()))));
    await tabTo(page, "plan");
    const marks = async () => (await text(page.locator("main"))).match(/프로그램 · /g)?.length ?? 0;
    await ok("달력에 프로그램 훈련이 흐리게 한 줄씩", (await marks()) >= 2, async () => String(await marks()));

    // 내 훈련표 · 프로그램 고르기: 프로그램에 달리기가 있는 날을 찾아 그날로 연다.
    const storageState = await made.storageState();
    let found = null;
    for (let i = 0; i < 8 && !found; i += 1) {
      const iso = add(TODAY, i);
      const other = await context("pc", { seed: {}, storageState, now: `${iso}T09:00:00+09:00` });
      await open2(other.page, "/train/");
      if (await part(other.page, "side-tabs").count()) found = { ...other, iso }; else await other.context.close();
    }
    await ok("둘 다 있는 날 폰에 두 칸(내 훈련표 · 프로그램)", Boolean(found));
    if (found) {
      const there = found.page;
      const tabs = part(there, "side-tabs").first();
      const pick = (name) => seen(tabs.getByRole("button", { name }).or(tabs.getByRole("tab", { name })).or(tabs.getByRole("radio", { name }))).first();
      const listOf = () => text(part(there, "today-list").first());
      const mine = await listOf();
      await pick(NAME.program).click();
      await ok("프로그램을 누르면 달리기가 바뀌고 코어는 그대로", await soon(async () => (await listOf()) !== mine && /코어/.test(await listOf())), async () => `${mine} → ${await listOf()}`);
      const theirs = await listOf();
      await there.reload({ waitUntil: "domcontentloaded" });
      await part(there, "tabs").first().waitFor();
      await ok("그날은 고른 쪽을 기억함", (await listOf()) === theirs, () => listOf());
      await ok("안 고른 쪽은 제자리에 그대로", (await saved(there, found.iso)).includes("30분 이지런"), async () => (await saved(there, found.iso)).join());
      await pick(NAME.mine).click();
      await ok("내 훈련표로 돌아옴", await soon(async () => (await listOf()) === mine), () => listOf());
      await found.context.close();
    }

    // 그만두기
    await tabTo(page, "program");
    const before = JSON.stringify((await store(page, DAYS_KEY)).lines);
    await byName(part(page, "program-panel").first(), NAME.quit).first().click();
    await ok("그만두기 전에 한 번 물음", await soon(async () => /그만둘까요/.test(await text(part(page, "program-panel").first()))));
    await byName(part(page, "program-panel").first(), NAME.quit).first().click();
    await ok("그만두면 고르기 화면으로", await soon(async () => (await byName(part(page, "program-panel").first(), NAME.register).count()) > 0), async () => (await text(part(page, "program-panel").first())).slice(0, 200));
    await ok("내 훈련표는 그대로", JSON.stringify((await store(page, DAYS_KEY)).lines) === before);
    await reload();
    await ok("그만둔 것이 새로 고침 뒤에도 남음", (await part(page, "side-tabs").count()) === 0);
  });

  // 타이머와 [시작]은 휴대폰에서만: PC · 태블릿은 짜고 보는 화면
  for (const [name, device] of [["PC", "pc"], ["태블릿", "tablet"]]) await scene(`${name}에는 시작 없음`, device, {}, async ({ page, ok, open }) => {
    for (const path of ["/train/", "/plan/"]) {
      await open(path);
      await ok(`${path} 오늘 훈련이 보임`, await soon(async () => /이지런/.test(await text(page.locator("main")))));
      await ok(`${path} 시작 없음`, (await page.locator('main a[href*="run="]').count()) === 0 && (await part(page, "start").count()) === 0);
    }
    await page.goto(`${baseUrl}/train/?run=today-${WED}`, { waitUntil: "load" });
    await ok("받은 시작 주소는 휴대폰에서 하라고 알림", await soon(async () => /시작은 휴대폰에서 해요/.test(await text(page.locator("body")))));
    await ok("타이머는 안 열림", (await page.locator(".sq").count()) === 0 && !/run=/.test(page.url()), page.url());
  });

  await scene("모바일 시작", "mobile", {}, async ({ page, ok, open }) => {
    await open("/plan/");
    await part(page, "start").first().click();
    const timer = page.locator('.sq[role="dialog"], .sq').first();
    await ok("시작을 누르면 타이머", await soon(() => timer.isVisible(), 10_000), page.url());
    const plan = timer.locator('ol[aria-label="순서"] > li, ol.sq-plan > li'); // 맨 위에는 오늘 할 것 이름이 따로 있어요
    await soon(async () => (await plan.count()) === 4);
    const said = (await plan.allInnerTexts()).map(clean).join(" → ");
    const order = ["준비", "이지런", "코어", "마무리"].map((word) => said.indexOf(word));
    await ok("준비 운동 → 달리기 → 근력 → 마무리 차례", order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])), `${order.join()} ${said.slice(0, 260)}`);
  });

  await scene("PC 키보드", "pc", {}, async ({ page, ok, open }) => {
    await open("/plan/");
    const adder = byName(await cell(page, NEXT[2]), NAME.add).first();
    await adder.focus();
    await page.keyboard.press("Enter");
    const picker = part(page, "picker").first();
    await ok("키보드로 고르기 판을 엶", await soon(() => picker.isVisible()));
    await ok("초점이 판 안으로", await soon(() => picker.evaluate((el) => el.contains(document.activeElement))));
    await page.keyboard.press("Escape");
    await ok("Esc 로 닫힘", await soon(async () => (await part(page, "picker").count()) === 0));
    await ok("초점이 누른 ＋ 로 돌아옴", await soon(() => adder.evaluate((el) => el === document.activeElement)));
    await page.keyboard.press("Enter");
    await byName(picker, /이지런/).first().focus();
    await page.keyboard.press("Enter");
    await ok("키보드로 담음", await soon(async () => /이지런/.test((await saved(page, NEXT[2])).join())), async () => (await saved(page, NEXT[2])).join());
    // 끌기 없이 옮기기: 칸 → 상세의 [옮기기] → 날
    await ok("담은 뒤에도 초점이 남아 있음(그날 칸 안)", await soon(() => page.evaluate((iso) => Boolean(document.activeElement?.closest(`[data-tw-drop="${iso}"]`)), NEXT[2]), 1500), () => page.evaluate(() => document.activeElement?.tagName));
    await grip(await cell(page, FRI), /인터벌/).click({ position: { x: 12, y: 8 } });
    await byName(page.locator('aside[aria-label="고른 날"]'), /^다른 날로 옮기기$/).first().click();
    await chooseDay(page, THU);
    await ok("누르기만으로 금요일 → 목요일", await soon(async () => /인터벌/.test((await saved(page, THU)).join()) && !/인터벌/.test((await saved(page, FRI)).join())), async () => `${await saved(page, THU)} | ${await saved(page, FRI)}`);
  });

  await scene("PC 처음 온 사람", "pc", { seed: FRESH }, async ({ page, ok, open, reload }) => {
    await open("/train/");
    await ok("기록 줄이 펼쳐져 있음", await soon(async () => (await byName(part(page, "record").first(), /^지금.*늘리기$/).count()) > 0), () => text(part(page, "record").first()));
    await ok("빈 폰에 훈련 담기와 권하는 훈련 하나", /훈련 담기/.test(await phoneText(page)) && /이지런|템포런|달리기/.test(await phoneText(page)), () => phoneText(page));
    await ok("빈 폰에는 시작이 없음", (await part(page, "start").count()) === 0);
    await byName(await phone(page), /담기/).first().click();
    await ok("한 번 눌러 담음", await soon(async () => (await saved(page, WED)).length === 1), async () => (await saved(page, WED)).join());
    await ok("담으면 폰 한가운데에 큰 트랙과 이름", await soon(async () => /이지런/.test(await text((await phone(page)).locator(".tw-hero-name")))));
    await reload();
    await ok("새로 고침 뒤에도 남음", (await saved(page, WED)).length === 1);
  });

  // 첫 방문은 기록 판이 펼쳐져 길어요. 주 끝에 열어도 화면이 저절로 내려가 맨 위 [정하기]가 머리띠 밑으로 숨으면 안 돼요.
  await scene("모바일 처음 온 사람 · 주 끝", "mobile", { seed: FRESH, now: `${SAT}T09:00:00+09:00`, size: [360, 640] }, async ({ page, ok, open }) => {
    await open("/train/");
    await byName(part(page, "record").first(), /^지금 기록 줄이기$/).first().waitFor();
    await page.waitForTimeout(600);
    await ok("맨 위 기록부터 보임", (await page.evaluate(() => scrollY)) === 0, async () => String(await page.evaluate(() => scrollY)));
  });

  // 아직 안 정한 사람이 지금 기록만 한 번 고침: 보이던 목표는 그대로여야 해요(같이 내려가면 안 돼요).
  await scene("PC 처음 고치는 기록", "pc", { seed: FRESH }, async ({ page, ok, open }) => {
    await open("/train/");
    const record = part(page, "record").first();
    const pair = async () => (await text(record)).match(/지금\s*(\d+)\s*분.*?목표\s*(\d+)\s*분/)?.slice(1, 3).map(Number) ?? [];
    const [now, goal] = await pair();
    await byName(record, /^지금 기록 줄이기$/).first().click();
    await ok("지금 기록만 1분 줄어듦", await soon(async () => (await pair())[0] === now - 1), async () => `${now} → ${(await pair())[0]}`);
    await ok("목표는 그대로", goal > 0 && (await pair())[1] === goal, async () => `${goal} → ${(await pair())[1]}`);
  });

  // 저장이 안 되는 브라우저: 못 담은 것을 담은 것처럼 그리지 않음(되돌릴 것도 없음).
  for (const device of ["pc", "tablet", "mobile"]) {
    await scene(`${device === "pc" ? "PC" : device === "tablet" ? "태블릿" : "모바일"} 저장이 안 됨`, device, { seed: FRESH }, async ({ page, ok, open }) => {
      const phoneOnly = device === "mobile";
      await open(phoneOnly ? "/plan/" : "/train/");
      if (phoneOnly) await byName(page, /^오늘 훈련 넣기$/).first().waitFor(); else await row(page, /이지런/).waitFor();
      await page.evaluate(() => { const own = window.localStorage; Storage.prototype.setItem = function () { if (this === own) throw new DOMException("quota", "QuotaExceededError"); }; });
      if (phoneOnly) {
        await byName(page, /^오늘 훈련 넣기$/).first().click();
        await byName(part(page, "picker").first(), /이지런/).first().click();
      } else await byName(row(page, /이지런/), NAME.put).first().click();
      await ok("못 담았다고 알림", await soon(async () => /저장하지 못했어요/.test(await text(page.locator("body")))));
      await ok("담긴 것이 없음", (await saved(page, WED)).length === 0 && (await part(page, "start").count()) === 0, async () => (await saved(page, WED)).join());
      await ok("되돌리기가 없음", (await byName(page, NAME.undo).count()) === 0);
    });
  }

  // 예전 화면에서 만든 것: 옛 이름 · 준비/마무리 블록 · 하루 두 번 · 프로그램이 넣은 블록
  const OLD = daysOf([
    { id: "l-old-am", date: WED, slot: "am", updatedAt: 1, blocks: [
      { id: "o-warm", kind: "warmup", title: "준비 운동", min: 5, moves: [] },
      { id: "o-tempo", kind: "run", title: "지속주", min: 30, workout: { mode: "run", kind: "tempo", min: 30, steps: [step("jog", 5), step("tempo", 20, 3), step("jog", 5)], source: "fit", level: 4 } },
      { id: "o-cool", kind: "cooldown", title: "마무리 5분", min: 5 },
    ] },
    { id: "l-old-pm", date: WED, slot: "pm", updatedAt: 2, blocks: [{ id: "o-easy", kind: "run", title: "이지런", min: 40, workout: { mode: "run", kind: "easy", min: 40, steps: [step("easy", 40)], source: "fit", level: 4 } }] },
    { id: "l-old-fri", date: FRI, slot: null, updatedAt: 1, blocks: [{ id: "o-prog", kind: "run", title: "걷뛰", min: 30, program: { id: "p-old", week: 1, index: 0 }, workout: { mode: "run", kind: "walkrun", min: 30, steps: [step("walk", 5), { kind: "easy", min: 2, effort: 1, reps: 6, rest: { kind: "walk", min: 2, effort: 1 } }, step("walk", 3)], source: "program", level: 1 } }] },
  ]);
  await scene("PC 옛 자료", "pc", { seed: seedOf({ [DAYS_KEY]: OLD }) }, async ({ page, ok, open }) => {
    await open("/plan/");
    const said = await text(page.locator("main"));
    await ok("옛 이름이 새 이름으로(지속주 → 템포런)", /템포런/.test(await cellText(page, WED)) && !/지속주|걷뛰/.test(said), () => cellText(page, WED));
    await ok("하루 두 번 넣은 러닝도 보임", /이지런/.test(await cellText(page, WED)), () => cellText(page, WED));
    await ok("준비 · 마무리 블록이 칸에 안 보임", !/준비 운동|마무리/.test(await cellText(page, WED)), () => cellText(page, WED));
    const outs = byName(await cell(page, WED), NAME.out);
    const n = await outs.count();
    await ok("둘 다 뺄 수 있음", n >= 2, String(n));
    await outs.last().click();
    await ok("하나 빼면 하나만 남음", await soon(async () => (await byName(await cell(page, WED), NAME.out).count()) === n - 1));
  });

  for (const [title, iso] of [["토요일", SAT], ["일요일", NEXT[0]]]) {
    await scene(`PC 경계 ${title}`, "pc", { now: `${iso}T23:30:00+09:00` }, async ({ page, ok, open }) => {
      await open("/plan/");
      const sunday = add(iso, -new Date(`${iso}T00:00:00Z`).getUTCDay());
      const last = add(sunday, 13);
      await ok("오늘 칸에 담을 수 있음", (await byName(await cell(page, iso), NAME.add).count()) > 0 || (await page.locator(`[data-tw-drop="${iso}"]`).count()) > 0);
      await ok("다음 주 토요일까지 담을 수 있음", (await page.locator(`[data-tw-drop="${last}"]`).count()) > 0, last);
      await ok("그 뒤로는 없음", (await page.locator(`[data-tw-drop="${add(last, 1)}"]`).count()) === 0);
      await ok("어제는 놓는 곳이 아님", (await page.locator(`[data-tw-drop="${add(iso, -1)}"]`).count()) === 0);
      await byName(page, NAME.copy).first().click().catch(() => {});
      await page.waitForTimeout(300);
      await ok("지난날이 바뀌지 않음", (await saved(page, SUN)).join() === "30분 이지런", async () => (await saved(page, SUN)).join());
    });
  }

  // ════ 태블릿 ════
  await scene("태블릿 러닝", "tablet", {}, async ({ page, ok, open }) => {
    await open("/train/");
    await dragTo(page, grip(row(page, /템포런/), /템포런/), await phone(page));
    await ok("오늘 띠에 끌어 놓으면 담김", await soon(async () => /템포런/.test(await phoneText(page))), () => phoneText(page));
    await page.waitForTimeout(250);
    const opener = byName(await phone(page), /오늘|템포런/).first();
    if (await opener.count()) await opener.click(); else await (await phone(page)).click();
    await ok("오늘 띠를 누르면 오늘 화면(준비 운동 줄)", await soon(async () => (await part(page, "care").count()) > 0));
    await ok("오늘 화면에 방금 담은 훈련", /템포런/.test(await text(part(page, "today-list").first())), () => text(part(page, "today-list").first()));
  });

  await scene("태블릿 플랜", "tablet", {}, async ({ page, ok, open, reload }) => {
    await open("/plan/");
    // 시안 2판 TabA: 왼쪽 한 주 줄(위에서 아래로) · 오른쪽 고른 날 상세
    const ys = await Promise.all([THU, FRI, SAT].map(async (iso) => Math.round((await (await cell(page, iso)).boundingBox())?.y ?? -1)));
    await ok("요일 줄이 위에서 아래로", ys.every((y, i) => y > 0 && (i === 0 || y > ys[i - 1])), ys.join());
    await ok("오른쪽에 그날 상세", await soon(async () => /분/.test(await text(page.locator('aside[aria-label="고른 날"]')))));
    const acts = await rowActs(page, FRI);
    await byName(acts, /^옮기기$/).first().click();
    await chooseDay(page, THU);
    await ok("줄 → 옮기기 → 목요일", await soon(async () => /인터벌/.test((await saved(page, THU)).join())), async () => (await saved(page, THU)).join());
    await openNext(page);
    await byName(await cell(page, NEXT[1]), NAME.add).first().click();
    await byName(part(page, "picker").first(), /롱런/).first().click();
    await ok("＋ 로 골라 넣음", await soon(async () => /롱런/.test((await saved(page, NEXT[1])).join())), async () => (await saved(page, NEXT[1])).join());
    await reload();
    await ok("새로 고침 뒤에도 남음", /롱런/.test((await saved(page, NEXT[1])).join()) && /인터벌/.test(await cellText(page, THU)));
    // 가로로 돌리면(1180) PC 그림, 자료는 그대로
    await page.setViewportSize({ width: 1180, height: 820 });
    await ok("가로로 돌려도 자료가 그대로", await soon(async () => /롱런/.test(await cellText(page, NEXT[1])), 10000), () => cellText(page, NEXT[1])); // PC 그림으로 다시 그리는 데 4초 넘게 걸릴 때가 있음
  });

  // 손가락: 짧게 밀면 화면이 굴러가고, 0.35초 누르고 끌면 담겨요(chromium 만 진짜 손가락 신호를 보낼 수 있음).
  if (name === "chromium") {
    for (const device of ["tablet"]) {
      await scene(`${device === "tablet" ? "태블릿" : "모바일"} 손가락`, device, {}, async ({ page, context: made, ok, open }) => {
        await open(device === "tablet" ? "/train/" : "/plan/");
        const cdp = await made.newCDPSession(page);
        const touch = (kind, x, y) => cdp.send("Input.dispatchTouchEvent", { type: kind, touchPoints: kind === "touchEnd" ? [] : [{ x, y }] });
        const source = device === "tablet" ? grip(row(page, /템포런/), /템포런/) : grip(await cell(page, FRI), /인터벌/);
        const target = device === "tablet" ? await phone(page) : await cell(page, THU);
        const from = await center(source);
        const before = JSON.stringify((await store(page, DAYS_KEY)).lines);
        // 짧게 밀기
        await touch("touchStart", from.x, from.y);
        for (let i = 1; i <= 8; i += 1) { await touch("touchMove", from.x, from.y - i * 18); await page.waitForTimeout(16); }
        await touch("touchEnd");
        await page.waitForTimeout(400);
        await ok("짧게 밀면 담기지 않음", JSON.stringify((await store(page, DAYS_KEY)).lines) === before);
        // 누르고 끌기
        const to = await center(target);
        const start = await source.boundingBox();
        const sx = start.x + start.width / 2, sy = start.y + start.height / 2;
        await touch("touchStart", sx, sy);
        await page.waitForTimeout(550);
        for (let i = 1; i <= 12; i += 1) { await touch("touchMove", sx + ((to.x - sx) * i) / 12, sy + ((to.y - sy) * i) / 12); await page.waitForTimeout(16); }
        await page.waitForTimeout(80);
        await touch("touchEnd");
        const want = device === "tablet" ? [WED, /템포런/] : [THU, /인터벌/];
        await ok("길게 눌러 끌면 담김", await soon(async () => want[1].test((await saved(page, want[0])).join())), async () => (await saved(page, want[0])).join());
      });
    }
  }

  // ════ 모바일 ════
  await scene("모바일 러닝", "mobile", {}, async ({ page, ok, open }) => {
    await open("/train/");
    // 시안 2판 TrainC: 러닝 종류마다 큰 고리 줄 → 누르면 상세 → [요일에 넣기] [오늘 하기]
    await ok("러닝 종류 줄이 여섯 개 넘게", await soon(async () => (await part(page, "run-row").count()) >= 6), async () => String(await part(page, "run-row").count()));
    await row(page, /롱런/).click();
    const detail = part(page, "run-detail").first();
    await ok("줄을 누르면 훈련 상세(큰 고리)", await soon(async () => /롱런/.test(await text(detail)) && (await detail.locator("svg").count()) > 0), () => text(detail));
    await byName(page.locator("main"), NAME.back).first().click();
    await ok("목록으로 돌아옴", await soon(async () => (await part(page, "run-row").count()) >= 6));
    await row(page, /회복주/).click();
    await byName(part(page, "run-detail").first(), /^요일에 넣기$/).first().click();
    await chooseDay(page, SAT);
    await ok("상세의 [요일에 넣기]로 토요일에 담음", await soon(async () => /회복주/.test((await saved(page, SAT)).join())), async () => (await saved(page, SAT)).join());
    await ok("넣었다고 알리고 되돌리기", await soon(async () => (await byName(page, NAME.undo).count()) > 0));
    await byName(page, NAME.undo).first().click();
    await ok("되돌리면 원래(롱런)", await soon(async () => !/회복주/.test((await saved(page, SAT)).join()) && /롱런/.test((await saved(page, SAT)).join())), async () => (await saved(page, SAT)).join());
  });

  await scene("모바일 플랜", "mobile", {}, async ({ page, ok, open, reload }) => {
    await open("/plan/");
    let rows = 0;
    for (const iso of [...THIS.slice(1), NEXT[0]]) if (await (await cell(page, iso)).count()) rows += 1; // 시안 2판: 월~일
    await ok("요일 7줄(월~일)", rows === 7, String(rows));
    const acts = await rowActs(page, FRI);
    await ok("줄을 누르면 옮기기 · 바꾸기 · 빼기", await soon(async () => /옮기기/.test(await text(acts)) && /바꾸기/.test(await text(acts)) && /빼기/.test(await text(acts))), () => text(acts));
    await byName(acts, /^옮기기$/).first().click();
    await ok("옮기는 중 띠", await soon(async () => /옮기는 중/.test(await text(page.locator("main")))));
    await chooseDay(page, THU);
    await ok("누르기만으로 금요일 인터벌을 목요일로", await soon(async () => /인터벌/.test((await saved(page, THU)).join()) && !/인터벌/.test((await saved(page, FRI)).join())), async () => `${await saved(page, THU)} | ${await saved(page, FRI)}`);
    await openNext(page);
    await byName(await cell(page, NEXT[1]), NAME.add).first().click();
    const sheet = part(page, "picker").first();
    await ok("빈 날 ＋ → 아래에서 고르기 판", await soon(() => sheet.isVisible()));
    await byName(sheet, /롱런/).first().click();
    await ok("골라 넣음", await soon(async () => /롱런/.test((await saved(page, NEXT[1])).join())), async () => (await saved(page, NEXT[1])).join());
    await ok("넣고 나면 판이 닫힘", await soon(async () => (await part(page, "picker").count()) === 0));
    await reload();
    await ok("새로 고침 뒤에도 남음", /롱런/.test((await saved(page, NEXT[1])).join()) && /인터벌/.test(await cellText(page, THU)), () => cellText(page, THU));
    await ok("하루를 통째로 옮기면 그날 있던 하체는 금요일로 자리를 바꿈", /하체 기초/.test((await saved(page, FRI)).join()), async () => (await saved(page, FRI)).join());
    // 휴대폰 뒤로 단추: 판만 닫고 쪽은 그대로
    await openNext(page);
    await byName(await cell(page, NEXT[2]), NAME.add).first().click();
    await ok("비어 있는 날의 ＋ → 고르기 판", await soon(() => sheet.isVisible()));
    await page.goBack();
    await ok("뒤로 = 판만 닫힘", await soon(async () => (await part(page, "picker").count()) === 0) && /^\/plan\/?$/.test(new URL(page.url()).pathname), page.url());
  });

  // 근력을 여럿 담은 오늘 화면: 거리 · 페이스 숫자가 다음 줄에 덮이지 않아야 해요.
  for (const size of [[360, 820], [390, 844], [412, 820]]) {
    await scene(`모바일 오늘 숫자 ${size.join("×")}`, "mobile", { size, seed: seedOf({ [DAYS_KEY]: daysOf([line(WED, [easy("n-e", 30), core("n-c"), legs("n-l")])]) }) }, async ({ page, ok, open }) => {
      await open("/plan/");
      await openToday(page);
      await ok("오늘 화면이 열림", await soon(async () => (await part(page, "care").count()) > 0));
      await page.waitForTimeout(250);
      const seen = await page.evaluate(() => [/^4\.5/, /^6:04/].map((want) => {
        const el = [...document.querySelectorAll("main *")].filter((e) => want.test(e.textContent.trim()) && e.checkVisibility() && ![...e.children].some((kid) => want.test(kid.textContent.trim()))).pop();
        if (!el) return "없음";
        const box = el.getBoundingClientRect();
        const hidden = [[0.2, 0.15], [0.5, 0.5], [0.8, 0.85], [0.5, 0.95]].filter(([x, y]) => { const top = document.elementFromPoint(box.left + box.width * x, box.top + box.height * y); return !top || !(top === el || el.contains(top) || top.contains(el)); });
        return hidden.length ? `${hidden.length}곳 가려짐` : "보임";
      }));
      await ok("거리 · 페이스가 다 보임", seen.every((one) => one === "보임"), seen.join(" | "));
    });
  }

  await scene("모바일 훈련이 든 날", "mobile", {}, async ({ page, ok, open }) => {
    await open("/plan/");
    const acts = await rowActs(page, THU);
    await byName(acts, /^바꾸기$/).first().click();
    const sheet = part(page, "picker").first();
    await ok("줄 → 바꾸기 → 그날(목) 고르기 판", (await soon(() => sheet.isVisible())) && /목/.test(await text(sheet)), () => text(sheet));
    await byName(sheet, /이지런/).first().click();
    await ok("하체 기초를 이지런으로 바꿈", await soon(async () => /이지런/.test((await saved(page, THU)).join()) && !/하체 기초/.test((await saved(page, THU)).join())), async () => (await saved(page, THU)).join());
    await byName(page, NAME.undo).first().click();
    await ok("되돌리기 한 번이면 원래(하체 기초)", await soon(async () => (await saved(page, THU)).join() === "하체 기초"), async () => (await saved(page, THU)).join());
    await byName(await rowActs(page, THU), /^빼기$/).first().click();
    await ok("빼기", await soon(async () => (await saved(page, THU)).length === 0), async () => (await saved(page, THU)).join());
    await byName(page, NAME.undo).first().click();
    await ok("되돌리면 돌아옴", await soon(async () => /하체 기초/.test((await saved(page, THU)).join())), async () => (await saved(page, THU)).join());
  });

  await scene("모바일 오늘", "mobile", {}, async ({ page, ok, open }) => {
    await open("/plan/");
    await openToday(page);
    await ok("오늘 띠를 누르면 오늘 화면", await soon(async () => (await part(page, "care").count()) > 0));
    await ok("이 폰에만 저장", /이 폰에만 저장/.test(await text(page.locator("body"))));
    const before = await total(page);
    await byName(part(page, "care").first(), NAME.cool).first().click();
    await ok("마무리 시간을 바꾸면 합계가 바뀜", await soon(async () => (await total(page)) !== before && before > 0), async () => `${before} → ${await total(page)}`);
    await byName(part(page, "today-list").first(), NAME.out).last().click();
    await ok("근력을 뺌", await soon(async () => !/코어/.test((await saved(page, WED)).join())), async () => (await saved(page, WED)).join());
    await byName(page, NAME.undo).first().click();
    await ok("되돌림", await soon(async () => /코어/.test((await saved(page, WED)).join())), async () => (await saved(page, WED)).join());
    await part(page, "start").last().click();
    await ok("시작 → 타이머", await soon(() => page.locator(".sq").first().isVisible(), 10_000), page.url());
  });

  await scene("모바일 프로그램", "mobile", {}, async ({ page, ok, open }) => {
    await open("/train/");
    await openProgram(page);
    // 시안 2판 TrainD: 상세(주마다 한 칸 고리 · 단계 넷) → [시작] → 시작할 때(일주일에 · 요일) → [시작] → 진행 중
    const panel = () => part(page, "program-panel").first();
    await ok("상세에 단계 기초 · 쌓기 · 다지기 · 조절", await soon(async () => /기초[\s\S]*쌓기[\s\S]*다지기[\s\S]*조절/.test(await text(panel()))), async () => (await text(panel())).slice(0, 200));
    await byName(panel(), /^시작$/).first().click();
    await ok("시작할 때: 일주일에 · 요일", await soon(async () => /일주일에/.test(await text(panel())) && (await panel().getByRole("group", { name: "달리는 요일" }).count()) === 1));
    await byName(panel(), /^4일$/).first().click();
    await ok("4일을 고르면 요일 넷", await soon(async () => (await panel().getByRole("group", { name: "달리는 요일" }).locator('button[aria-pressed="true"]').count()) === 4));
    await byName(panel(), /^시작$/).first().click();
    await ok("시작하면 n주째 진행 화면", await soon(async () => /1\s*주째/.test(await text(panel()))), async () => (await text(panel())).slice(0, 200));
    // 1주째는 오늘부터 — 지난 요일은 비어요. 꽉 찬 2주째로 봐요.
    await byName(panel(), /^2주$/).first().click();
    await ok("고른 요일 넷에 러닝", await soon(async () => (await panel().locator(".t3g-days li").filter({ has: page.locator("i") }).count()) >= 4), async () => (await text(panel())).slice(0, 300));
    await byName(panel(), /^더 보기$/).first().click();
    await byName(panel(), NAME.quit).first().click();
    await ok("그만두기 전에 한 번 물음", await soon(async () => /그만둘까요/.test(await text(page.locator("body")))));
    await byName(page.locator('[role="dialog"]').last(), NAME.quit).first().click();
    await ok("그만두면 목록으로", await soon(async () => (await page.locator(".t3t-row").filter({ hasText: /10km 완주/ }).count()) > 0));
  });

  // 이번 주 줄: 목 · 토가 같은 "40분 이지런" 인 주의 목요일. 오늘에 든 것과 이름이 같아도 ✓ 와 빼기는 오늘 줄에서만.
  for (const [title, device] of [["PC", "pc"], ["태블릿", "tablet"]]) {
    await scene(`${title} 프로그램 이번 주 줄`, device, { now: `${THU}T09:00:00+09:00`, seed: seedOf({ [DAYS_KEY]: daysOf([line(THU, [legs("b-thu")])]) }) }, async ({ page, ok, open }) => {
      await open("/train/");
      await openProgram(page);
      const panel = part(page, "program-panel").first();
      await byName(panel, NAME.register).first().click();
      const rows = panel.locator(".tw-prog-row");
      await soon(async () => (await rows.count()) > 0);
      const at = (day, what) => rows.filter({ has: page.locator(".tw-prog-day", { hasText: day }) }).filter({ hasText: what }).first();
      const mark = (day, what) => seen(at(day, what).locator(".tw-add")).first();
      const said = async () => (await rows.evaluateAll((list) => list.map((item) => `${item.querySelector(".tw-prog-day").textContent} ${item.querySelector(".tw-row-t b").textContent} ${item.querySelector(".tw-add")?.hasAttribute("data-in") ? "✓" : "＋"}`))).join(" | ");
      const marked = async () => (await said()).split(" | ").filter((item) => item.endsWith("✓")).map((item) => item.slice(0, -2));
      const RUN = "목 40분 이지런";
      /** 오늘(목) 러닝 줄이 ✓ 이고, ✓ 가 켜진 다른 줄도 모두 오늘 것 */
      const onlyToday = async () => { const list = await marked(); return list.includes(RUN) && list.every((item) => item.startsWith("목 ")); };
      const store0 = async () => JSON.stringify([(await store(page, DAYS_KEY)).lines, await store(page, SETTINGS_KEY)]);
      await ok("같은 러닝이 목 · 토 두 줄에 있음(이 장면이 보는 주)", /목 40분 이지런/.test(await said()) && /토 40분 이지런/.test(await said()), said);
      await ok("오늘에 하체 기초가 있어도 다른 요일 하체 기초 줄은 ＋", / 하체 기초 ＋/.test(await said()) && !/[^목] 하체 기초 ✓/.test(await said()), said);
      // 내 훈련표 쪽이면 목 줄도 ＋ 예요. 목 줄을 담아 오늘에 같은 러닝이 있게 해요.
      if (!(await marked()).includes(RUN)) await mark("목", "40분 이지런").click();
      await ok("오늘 줄만 ✓", await soon(onlyToday), said);
      const before = await store0();
      await mark("토", "40분 이지런").click();
      await ok("토 줄을 눌러도 오늘 훈련이 안 빠짐", (await store0()) === before && await onlyToday(), said);
      await mark("목", "40분 이지런").click();
      await ok("오늘 줄의 ✓ 를 누르면 빠짐", await soon(async () => !(await marked()).includes(RUN) && !(await saved(page, THU)).includes("40분 이지런")), said);
      await mark("토", "40분 이지런").click();
      await ok("그다음 토 줄을 누르면 오늘에 담김", await soon(async () => (await saved(page, THU)).includes("40분 이지런")), async () => (await saved(page, THU)).join());
      await ok("담은 뒤에도 ✓ 는 오늘 줄에만", await soon(onlyToday), said);
      await ok("근력 같이: 분 없이 주 2번", /주 2번/.test(await text(panel)) && !/주 2번 · 10분/.test(await text(panel)));
    });
  }

  // ════ 꼴: 볼 폭 × 탭 넷 ════
  const LOOK = [["pc", 1440, 900], ["pc", 1280, 800], ["pc", 1180, 820], ["tablet", 1112, 834], ["tablet", 1024, 768], ["tablet", 820, 1180], ["tablet", 768, 1024], ["mobile", 412, 915], ["mobile", 390, 844], ["mobile", 360, 780], ["mobile", 320, 640]];
  for (const [device, width, height] of LOOK) {
    await scene(`꼴 ${width}`, device, { size: [width, height] }, async ({ page, ok, open, shot }) => {
      await open("/plan/");
      for (const key of ["plan", "run", "gym", "program"]) {
        await tabTo(page, key);
        await page.waitForTimeout(250);
        const found = await shape(page);
        const where = TAB[key];
        await ok(`${where}: 가로 넘침 0`, found.scroll[0] <= found.scroll[1] + 1 && !found.wide.length, `${found.scroll.join(" > ")} ${found.wide.join(" | ")}`);
        await ok(`${where}: 누르는 곳 44px`, !found.small.length, found.small.join(" | "));
        await ok(`${where}: 이름 없는 단추 0`, !found.noName.length, found.noName.join(" | "));
        await ok(`${where}: 글자 13px 이상`, !found.tiny.length, found.tiny.join(" | "));
        const word = found.words.match(BANNED)?.[0] ?? found.words.match(EMOJI)?.[0];
        await ok(`${where}: 쓰지 않기로 한 말 · 이모지 0`, !word, word);
        const under = await hidden(page);
        await ok(`${where}: × · ＋ 의 누르는 자리가 훈련 이름을 안 덮음(10% 아래)`, !under.length, under.slice(0, 4).join(" | "));
        const bad = await fit(page);
        await ok(`${where}: 글자 맞춤`, !bad.length, bad.slice(0, 3).join(" | "));
        if ([1440, 820, 390].includes(width)) { const wrong = await axe(page); await ok(`${where}: 접근성`, !wrong.length, wrong.slice(0, 3).join(" | ")); }
        await shot(where);
      }
      await ok("화면 한 벌만 그림", (await page.locator("[data-tw-device]").evaluateAll((els) => els.map((el) => el.dataset.twDevice).join())) === device, () => page.locator("[data-tw-device]").evaluateAll((els) => els.map((el) => el.dataset.twDevice).join()));
    });
  }
  await browser.close();

  async function open2(page, path) { return open(page, path); }
}

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const names = process.env.BROWSER ? [process.env.BROWSER === "webkit" ? "webkit" : "chromium"] : ["chromium", "webkit"];
try {
  for (const name of names) await runBrowser(name, baseUrl);
} finally {
  server?.close();
}
if (problems.length) console.error(`train-week e2e: 틀림 ${problems.length} · 맞음 ${passed}\n- ${problems.join("\n- ")}`);
assert.equal(problems.length, 0, `훈련 화면: 틀린 것 ${problems.length}`);
console.log(`train-week e2e (${names.join(" · ")}): PC 1440 · 태블릿 820 · 모바일 390 움직임 · 볼 폭 열하나 꼴 · 맞음 ${passed} · 틀림 0 · 서버 요청 0 · 콘솔 오류 0`);
