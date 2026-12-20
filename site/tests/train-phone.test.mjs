// 훈련 화면 옆 내 폰 미리보기(⑱-4) 시험: 넣기 → 폰 그림 목록(① ②) · × 빼기(플랜 화면과 같게 그 블록만) · 끌어 순서 바꾸기 ·
// 뺀 훈련은 다시 [+ 넣기] · 플랜 화면과 같은 저장 한 곳 · 화면 규칙(폭마다 · 가짜 표시 · 서버로 보내는 값 0)은 소스로.
//   node --experimental-strip-types --test tests/train-phone.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const T = await import("../components/train/phone/phone-list.ts");
const F = await import("../lib/fit/index.ts");
const S = await import("../lib/blocks/store.ts");
const P = await import("../lib/plan-day/index.ts");

const DATE = "2026-12-14";
const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const memory = () => {
  const map = new Map();
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), map };
};
const ok = (edit) => {
  assert.ok(edit.ok, `고치기 실패: ${edit.reason}`);
  return edit.days;
};
const kinds = (days) => S.dayLines(days, DATE).flatMap((line) => line.blocks.map((block) => `${block.kind}${block.suggested ? "?" : ""}`));
const tempo = () => F.fitToTime({ mode: "run", kind: "tempo", min: 30, level: 5 });
/** 근력 탭 [+ 오늘에 넣기]와 같은 넣기. */
const gym = (days, now) => S.insertBlock(days, { kind: "strength", title: "러너 근력 15분", min: 15 }, { date: DATE }, now);

test("넣기 → 폰 그림 ①, 하나 더 → ② · 합친 분 · 러닝 다음 근력은 아래에 쌓임", () => {
  const empty = S.emptyDays();
  assert.deepEqual(T.phoneItems(empty, DATE), []);
  const one = ok(F.addWorkoutToDay(empty, tempo(), DATE, 1000));
  const first = T.phoneItems(one, DATE);
  assert.deepEqual(first.map((item) => [item.no, item.title, item.min]), [[1, "지속주 30분", 30]], "흐린 준비 · 마무리는 번호 밖");
  assert.deepEqual(kinds(one), ["warmup?", "run", "cooldown?"]);
  const two = ok(gym(one, 2000));
  const items = T.phoneItems(two, DATE);
  assert.deepEqual(items.map((item) => `${item.no}:${item.kind}`), ["1:run", "2:strength"], "근력은 아래(②)");
  assert.equal(T.phoneMinutes(two, DATE), 45);
  assert.equal(T.phoneMinutes(two, "2026-12-15"), 0, "다른 날은 따로");
});

test("새로 넣은 주 블록 id(제안 아님) · 빼면 stillIn 이 false → 카드가 다시 [+ 넣기]", () => {
  const before = S.emptyDays();
  const after = ok(F.addWorkoutToDay(before, tempo(), DATE, 1000));
  const id = T.newMainId(before, after);
  const run = S.dayLines(after, DATE)[0].blocks.find((block) => block.kind === "run");
  assert.equal(id, run.id);
  assert.equal(T.newMainId(after, after), null, "바뀐 것 없으면 null");
  assert.equal(T.stillIn(after, id), true);
  const gone = ok(T.dropFromPhone(after, id, 2000));
  assert.equal(T.stillIn(gone, id), false);
  assert.equal(T.stillIn(gone, null), false);
});

test("× 빼기: 플랜 화면과 똑같이 그 훈련만 — 앞뒤 흐린 제안 · 다른 훈련 · 받아들인 준비는 그대로 · 되돌리기 한 번", () => {
  const one = ok(F.addWorkoutToDay(S.emptyDays(), tempo(), DATE, 1000));
  const two = ok(gym(one, 2000));
  const runId = T.phoneItems(two, DATE)[0].id;
  const out = ok(T.dropFromPhone(two, runId, 3000));
  assert.deepEqual(kinds(out), ["warmup?", "cooldown?", "strength"], "흐린 제안은 남음");
  assert.deepEqual(out.lines, ok(P.applyDrag(two, { kind: "remove", item: { id: runId }, from: { list: P.firstKey(two, DATE), index: 1 } }, 3000)).lines, "플랜 화면 빼기와 같음");
  assert.deepEqual(T.phoneItems(out, DATE).map((item) => item.no), [1], "남은 근력이 ① 로");
  assert.deepEqual(S.undoDays(out).lines, two.lines, "되돌리기는 빼기 전 그대로");
  // 받아들인(흐리지 않은) 준비 · 마무리는 남겨요.
  const auto = ok(F.addWorkoutToDay(S.emptyDays(), tempo(), DATE, 1000, { auto: true }));
  assert.deepEqual(kinds(auto), ["warmup", "run", "cooldown"]);
  const kept = ok(T.dropFromPhone(auto, T.phoneItems(auto, DATE)[1].id, 2000));
  assert.deepEqual(kinds(kept), ["warmup", "cooldown"]);
  // 없는 id 는 실패(저장 그대로).
  assert.equal(T.dropFromPhone(two, "nope", 4000).ok, false);
});

test("폰 그림 속 끌기: 메뉴 빼기 = × 와 같음 · 끌어 순서 바꾸기 = 플랜 화면과 같은 applyDrag", () => {
  let days = ok(S.insertBlock(S.emptyDays(), { kind: "run", title: "이지런 30분", min: 30 }, { date: DATE }, 1));
  days = ok(gym(days, 2));
  const { lists } = P.boardLists(days, [DATE]);
  const key = P.firstKey(days, DATE);
  const [run, strength] = lists[key];
  const moved = ok(T.phoneChange(days, { kind: "move", item: strength, from: { list: key, index: 1 }, to: { list: key, index: 0 } }, 3));
  assert.deepEqual(T.phoneItems(moved, DATE).map((item) => `${item.no}:${item.title}`), ["1:러너 근력 15분", "2:이지런 30분"]);
  assert.deepEqual(T.phoneChange(moved, { kind: "move", item: strength, from: { list: key, index: 0 }, to: { list: key, index: 1 } }, 4).ok, true);
  const removed = ok(T.phoneChange(days, { kind: "remove", item: run, from: { list: key, index: 0 } }, 5));
  assert.deepEqual(T.phoneItems(removed, DATE).map((item) => item.title), ["러너 근력 15분"]);
});

test("저장 한 곳: 훈련 화면에서 넣은 것이 플랜 화면 목록(같은 키 · 같은 날)에 그대로", () => {
  const store = memory();
  const one = ok(F.addWorkoutToDay(S.readDays(store), tempo(), DATE, 1000));
  assert.ok(S.writeDays(one, store));
  assert.deepEqual([...store.map.keys()], [S.DAYS_STORAGE_KEY], "새 저장 칸 0");
  const back = S.readDays(store);
  const plan = P.boardLists(back, [DATE]).lists[P.firstKey(back, DATE)].filter((block) => !block.suggested).map((block) => block.id);
  assert.deepEqual(plan, T.phoneItems(back, DATE).map((item) => item.id));
});

test("소스: 부품 하나(PhonePreview) · 저장 한 곳 · 폭마다(1680 곁칸 · 1024~1679 접은 단추 · 그보다 좁으면 0)", async () => {
  const screen = await source("components/train/TrainScreen.tsx");
  const phone = await source("components/train/phone/TrainPhone.tsx");
  assert.match(phone, /from "@\/components\/plan-day\/PhonePreview"/, "플랜 화면 부품을 그대로");
  assert.ok(!/function PhonePreview|pd-phone-frame/.test(phone + screen), "폰 그림을 베끼지 않음");
  assert.match(phone, /from "@\/lib\/blocks\/store"/);
  assert.match(screen, /layout === "pc" \|\| layout === "wide"/, "PC · 태블릿 가로에서만");
  assert.ok(screen.includes('const COL_QUERY = "(min-width: 1680px)";'), "오른쪽 칸은 1680부터");
  assert.match(screen, /const col = useWide\(COL_QUERY\);/);
  assert.match(screen, /\? \(col \? "col" : "fold"\) : null;/, "1024~1679 는 접은 단추");
  // 1680~ 는 오른쪽 곁칸 하나: 위 자세히 자리(훈련 고르기가 채움) · 아래 폰. 자리는 곁칸이 있을 때만 생겨요.
  assert.match(screen, /side === "col" \? \(\s*<div className="tr-side">\s*<div className="tr-side-slot" ref=\{setSlot\} \/>\s*<div className="tr-phone">\{phone\}<\/div>\s*<\/div>\s*\) : null/, "1680~ 는 오른쪽 곁칸");
  assert.match(screen, /const \[slot, setSlot\] = useState<HTMLDivElement \| null>\(null\);/);
  assert.match(screen, /slot,\s*\}\), \[date, slot\]\);/, "자리는 같은 길(TrainPhoneContext)로");
  assert.match(phone, /slot: HTMLElement \| null;/);
  assert.match(phone, /const NONE: TrainPhoneApi = \{.*, slot: null \};/, "곁칸이 없으면 자리 없음");
  assert.match(screen, /side === "fold" \? <PhoneFold/, "1024~1679 는 탭 줄의 접은 단추");
  assert.match(screen, /side === "fold" && open \? <PhonePanel/, "1024~1679 는 열 때만");
  assert.match(phone, /useBackClose\(true, onClose\)/, "뒤로 = 닫기");
  // 서랍(1440~1679)과 함께 열려도 Esc 한 번 = 맨 위(폰 칸)만: 먼저 듣고(capture) 알림(서랍은 defaultPrevented 를 보고 그대로).
  assert.match(phone, /event\.preventDefault\(\);\s*onClose\(\);/);
  assert.match(phone, /window\.addEventListener\("keydown", onKey, true\)/);
  assert.match(phone, /reducedMotion\(\)/, "움직임 줄이기면 날지 않음");
  assert.match(phone, /duration: 400/, "0.4초");
  const fitPicker = await source("components/train/fit/FitPicker.tsx");
  assert.match(fitPicker, /phone\.landed\(from, date\)/, "훈련 고르기 [+ 넣기] → 폰 그림");
  assert.match(fitPicker, /stillIn\(days, added\.id\)/, "빼면 다시 [+ 넣기]");
  assert.match(await source("components/train/GymTab.tsx"), /phone\.landed\(event\.currentTarget, today\)/, "근력 [+ 오늘에 넣기] → 폰 그림");
  const css = await source("app/train/train.css");
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.tr-phone-panel \{ animation: none; \}/);
  // 공용 0.01ms 전환(styles/base.css) 때문에 자리를 바꾸는 것(쪽 폭 · 칸 나눔 · 탭 줄 비킴)은 움직임 줄이기에서 전환 없이 바로(CI "1920: 폰 칸은 본문 오른쪽").
  assert.match(css, /prefers-reduced-motion: reduce\) \{[^}]*\}[^}]*\.tr-main, \.tr-cols, \.tr-tabs \{ transition: none; \}/);
});

test("소스: 위 표시는 사실만 · 서버로 보내는 값 0 · 가짜 단추 0 · 새 저장 칸 0 · 프리미엄 0", async () => {
  const files = ["components/train/TrainScreen.tsx", "components/train/phone/TrainPhone.tsx", "components/train/phone/phone-list.ts"];
  const all = (await Promise.all(files.map(source))).join("\n");
  const code = all.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const bad of ["폰과 맞춰짐", "폰에 알림", "전송", "fetch(", "/api/", "sendBeacon", "localStorage", "sessionStorage", "SERVER_SAVE", "PREMIUM", "프리미엄"]) {
    assert.ok(!code.includes(bad), `${bad} 없음`);
  }
  // 글은 제목 하나(접은 단추 이름) — 풀이 글 0. "훈련"은 원래 있던 화면 읽기용 h1.
  const texts = [...code.matchAll(/>([^<>{}]*[가-힣][^<>{}]*)</g)].map((match) => match[1].trim()).filter(Boolean);
  assert.deepEqual(texts, ["훈련", "내 폰 미리보기"]);
});

/** 맨 위 CSS 규칙들: { media, selector, body } (주석 뺌 · 중괄호 짝 맞춤). */
function cssRules(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  const walk = (chunk, media) => {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf("{", i);
      if (open < 0) break;
      const head = chunk.slice(i, open).trim();
      let depth = 1, j = open + 1;
      while (depth && j < chunk.length) { if (chunk[j] === "{") depth += 1; else if (chunk[j] === "}") depth -= 1; j += 1; }
      const body = chunk.slice(open + 1, j - 1);
      if (head.startsWith("@media")) walk(body, head.slice(6).trim());
      else if (!head.startsWith("@keyframes")) out.push({ media, selector: head, body });
      i = j;
    }
  };
  walk(text, null);
  return out;
}

test("폭 규칙(⑱-15): 곁칸 · 쪽 넓히기는 1680~ 에서만, 1440~1679 는 본문 그대로 + 서랍이 열리면 탭 줄(접은 단추)도 비킴", async () => {
  const rules = cssRules(await source("app/train/train.css"));
  const column = rules.filter((rule) => rule.selector.includes("data-phone"));
  assert.ok(column.length >= 2, "폰 칸 규칙");
  for (const rule of column) {
    assert.equal(rule.media, "(min-width: 1680px)", `${rule.selector}: 1680~ 에서만`);
    assert.match(rule.selector, /data-phone="col"/, `${rule.selector}: 칸 이름`);
  }
  const grid = column.find((rule) => rule.selector === '.tr-cols[data-phone="col"]');
  assert.match(grid.body, /grid-template-columns:\s*minmax\(0, 1fr\) 304px/, "칸 폭 304");
  const widen = column.find((rule) => rule.selector.startsWith(".sh-page.tr-main"));
  assert.match(widen.body, /max-width:\s*1456px/, "넓히기는 칸이 있을 때만 · 1456 = 본문 1,080 + 사이 24 + 곁칸 304 + 여백 48(⑱-15)");
  assert.match(widen.body, /padding-left:\s*var\(--sp-5\);\s*padding-right:\s*var\(--sp-5\)/, "여백 24");
  assert.match(grid.body, /gap:\s*var\(--sp-5\)/, "사이 24");
  assert.ok(!rules.some((rule) => rule.selector.includes(".sh-page") && rule.media !== "(min-width: 1680px)"), "1680 밖에서 틀 폭을 건드리지 않음");
  // 서랍이 열리면 탭 줄도 서랍 폭(fit.css --fp-drawer-w)만큼 비켜요(접은 단추가 서랍 밑에 숨지 않게).
  const shift = rules.find((rule) => rule.selector.includes(".fp[data-drawer]") && rule.selector.includes(".tr-tabs"));
  assert.equal(shift?.media, "(min-width: 1440px) and (max-width: 1679px)");
  assert.match(shift.body, /padding-right:\s*calc\(304px \+ 16px\)/);
  const fit = await source("components/train/fit/fit.css");
  assert.match(fit, /--fp-drawer-w: 304px;/, "서랍 폭과 같음");
  assert.match(fit, /\.fp\[data-drawer\] \{ padding-right: calc\(var\(--fp-drawer-w\) \+ 16px\); \}/, "표가 비키는 만큼과 같음");
  // 곁칸(1680~): 304 · 윗줄 밑에 붙음(sticky) · 화면보다 길면 칸 안에서 밀기 · 순서는 order 한 줄 · 빈 자리는 숨김 · 폰 그림은 칸 안에서 붙지 않음.
  const side = (selector) => rules.find((rule) => rule.selector === selector);
  for (const selector of [".tr-side", ".tr-side > .tr-phone", ".tr-side-slot:empty", ".tr-side .pd-phone"]) assert.equal(side(selector)?.media, "(min-width: 1680px)", `${selector}: 1680~ 에서만`);
  const box = side(".tr-side").body;
  assert.match(box, /position:\s*sticky/);
  assert.match(box, /top:\s*calc\(var\(--top-h\) \+ var\(--sp-3\)\)/);
  assert.match(box, /max-height:\s*calc\(100dvh - var\(--top-h\) - var\(--sp-3\) \* 2\)/);
  assert.match(box, /overflow-y:\s*auto/);
  assert.doesNotMatch(box, /position:\s*fixed|(^|;)\s*width:|order:/, "폭은 칸(304)이 정하고, 순서는 한 줄에서");
  assert.equal(side(".tr-side > .tr-phone").body.trim(), "order: 1;", "순서 한 줄(폰이 아래)");
  assert.equal(rules.filter((rule) => rule.selector.includes(".tr-side") && /(^|;)\s*order:/.test(rule.body)).length, 1, "곁칸 order 는 한 곳");
  assert.match(side(".tr-side-slot:empty").body, /display:\s*none/);
  assert.match(side(".tr-side .pd-phone").body, /position:\s*static/);
  // 메뉴 폭(248)을 빼서 재는 곳 없음(앱 웹 화면은 메뉴가 없음) · 그리드가 폭을 정함.
  assert.ok(!/248/.test(await source("app/train/train.css")), "248 빼기 없음");
  // 부품은 CSS 를 새로 부르지 않음(쪽이 부름).
  for (const file of ["components/train/TrainScreen.tsx", "components/train/phone/TrainPhone.tsx"]) assert.doesNotMatch(await source(file), /import\s+["'][^"']+\.css["']/, file);
  // 플랜 화면은 그대로 1440~ 3단(화면 꼴 PC 경계는 바꾸지 않음).
  assert.match(await source("components/plan-day/stores.ts"), /const QUERIES = \["\(min-width: 1440px\)", "\(min-width: 1024px\)", "\(min-width: 600px\)"\] as const;/);
});
