// ⑲ 19-F2: 폰 머리줄 3덩어리 · "나" 화면 · 찾기 칸 공용 부품 · PcSide 높이. 셈은 바로 부르고, 틀은 소스로 본다(빌드 없이).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { orderByKind, filterByWords, searchWords } = await import("../components/search/order.ts");
const { hubMenu } = await import("../components/shell/hub-menu.ts");
const { memberLevel, levelTabText } = await import("../components/me/level.ts");

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

test("찾기 창은 찾기 칸이 고른 종류를 먼저 보여 주고, 종류 묶음 · 같은 종류 안 순서는 그대로", () => {
  const items = [{ kind: "race", t: 1 }, { kind: "race", t: 2 }, { kind: "place", t: 3 }, { kind: "workout", t: 4 }, { kind: "workout", t: 5 }];
  assert.deepEqual(orderByKind(items, "workout").map((item) => item.t), [4, 5, 1, 2, 3]);
  assert.deepEqual(orderByKind(items, "place").map((item) => item.t), [3, 1, 2, 4, 5]);
  assert.deepEqual(orderByKind(items, null).map((item) => item.t), [1, 2, 3, 4, 5], "⌘K(힌트 없음)는 그대로");
});

test("화면 안 찾기 칸은 두 글자부터 거른다(띄어 쓴 낱말은 모두 들어야)", () => {
  assert.equal(searchWords("러"), null);
  assert.equal(searchWords("  "), null);
  assert.deepEqual(searchWords("러닝"), ["러닝"]);
  const menu = [{ label: "러닝 코스" }, { label: "러닝 도구" }, { label: "러닝 사전" }, { label: "톡방" }];
  assert.equal(filterByWords(menu, "러", (item) => item.label).length, 4, "한 글자는 거르지 않음");
  assert.deepEqual(filterByWords(menu, "러닝", (item) => item.label).map((item) => item.label), ["러닝 코스", "러닝 도구", "러닝 사전"]);
  assert.deepEqual(filterByWords(menu, "러닝 사전", (item) => item.label).map((item) => item.label), ["러닝 사전"]);
  assert.deepEqual(filterByWords(menu, "톡방", (item) => item.label).map((item) => item.label), ["톡방"]);
});

test('"나" 전체 메뉴 = 아래 탭에 없는 칸 + 모임 안 칸, "나" 묶음 · 훈련 안 칸은 빼고(옛 전체 시트 합침)', () => {
  const groups = [
    { label: "달리기", items: [{ key: "today", label: "오늘", href: "/today/" }, { key: "train", label: "훈련", href: "/plan/", subs: [{ key: "plan", label: "내 플랜", href: "/plan/" }, { key: "run", label: "러닝", href: "/train/" }] }, { key: "log", label: "기록", href: "/log/" }] },
    { label: "둘러보기", items: [{ key: "races", label: "대회", href: "/races/" }, { key: "places", label: "러닝 코스", href: "/places/" }, { key: "meet", label: "모임", href: "/meet/", subs: [{ key: "meet", label: "정모", href: "/meet/" }, { key: "chat", label: "톡방", href: "/meet/chat/" }, { key: "board", label: "게시판", href: "/board/" }] }] },
    { label: "도움", items: [{ key: "tools", label: "러닝 도구", href: "/tools/" }, { key: "dict", label: "러닝 사전", href: "/dict/" }] },
    { label: "나", items: [{ key: "me", label: "내 정보", href: "/me/" }, { key: "settings", label: "설정", href: "/settings/" }, { key: "help", label: "고객센터", href: "/help/" }] },
  ];
  const menu = hubMenu(groups, ["today", "train", "log", "races", "meet"], { skip: ["me", "settings", "help"], subsOf: ["meet"] });
  assert.deepEqual(menu.map((item) => item.label), ["러닝 코스", "톡방", "게시판", "러닝 도구", "러닝 사전"]);
});

test("레벨 한 곳: 머리줄 딱지 = 숫자만, 큰 자리 = Lv12 · 회원 레벨은 내 정보와 같은 셈", () => {
  assert.equal(levelTabText(12, true), "12");
  assert.equal(levelTabText(12, false), "Lv12");
  const { level } = memberLevel();
  assert.match(read("components/me/MeMember.tsx"), /memberLevel\(\)/, "내 정보도 같은 셈");
  assert.equal(level, 1, "웹엔 기록이 아직 없어 Lv1");
});

test("위 메뉴: 로고 · 여섯 칸 · 찾기 · 로그인, 휴대폰은 로고와 찾기와 로그인만(새 화면과 같음)", () => {
  const bars = read("components/shell/SiteBars.tsx");
  const css = read("styles/shell.css");
  const frame = read("ui-pc/js/pc257_frame.js");
  const menu = [...bars.slice(0, bars.indexOf("const PHONE_MENU")).matchAll(/label: "([^"]+)", href/g)].map((match) => match[1]);
  assert.deepEqual(menu, ["오늘", "훈련", "헬스", "대회 코스", "모임", "기록"]);
  let at = -1;
  for (const name of menu) { const next = frame.indexOf(`'${name}'`, at + 1); assert.ok(next > at, `새 화면 위 메뉴와 같은 차례: ${name}`); at = next; }
  assert.match(bars, /<ProfileButton /, "로그인 · 내 사진");
  assert.match(bars, /\{tools && <RegionPill \/>\}[\s\S]*\{tools && <NotifyBell \/>\}/, "동네 · 알림은 옛 기능 화면(비상용)에만");
  assert.doesNotMatch(bars, /앱 받기|sh-tab-more|overlay="more"/, "옛 머리줄 칸 없음");
  const phone = css.slice(css.indexOf("@media (max-width: 767px) {\n  .sh {"));
  assert.match(phone, /\.sh-nav, \.sh-top \.sh-wx \{ display: none; \}/);
  // 누르는 칸은 44 이상
  assert.match(css, /\.sh-ib \{[^}]*width: var\(--tap\); height: var\(--tap\)/);
  assert.match(css, /\.sh-me \{[^}]*width: var\(--btn-md\); height: var\(--btn-md\)/);
  assert.match(css, /^html\[data-robom-app\] \.sh-tabs \{ display: none; \}$/m);
});

test("손님 = 로그인 단추, 남의 레벨 · 닉네임 0", () => {
  const src = read("components/shell/ProfileButton.tsx");
  const guest = src.slice(src.indexOf('if (view.status !== "member")'), src.indexOf("const name"));
  assert.match(guest, /<A className="sh-login" href="\/login\/">로그인<\/A>/);
  assert.doesNotMatch(guest, /LevelFrame|nickname|Lv/);
});

test('"나" 화면(폰) 순서 5묶음: 사진 → 이번 달 → 내 것 → 찾기 칸 + 전체 메뉴 → 설정 줄', () => {
  const hub = read("components/me/MeHub.tsx");
  const at = (needle) => { const index = hub.indexOf(needle); assert.ok(index > 0, needle); return index; };
  assert.doesNotMatch(hub, /<h1/, "h1 은 내 정보 제목 하나(me-settings 시험)");
  const order = [at('className="me-hub-card"'), at("<MonthKm />"), at('aria-label="내 것"'), at("<SearchField"), at('aria-label="전체 메뉴"'), at('aria-label="설정 · 고객센터"')];
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  for (const href of ["/settings/", "/help/", "/premium/"]) assert.ok(hub.includes(`"${href}"`), href);
  const foot = hub.slice(hub.indexOf('aria-label="설정 · 고객센터"'));
  assert.match(foot, /<AppLink>[^\n]*앱 받기<\/AppLink>/, "⑤ 줄 앱 받기 = AppLink(data-overlay=\"phone\" → 앱 안에서는 숨김)");
  assert.match(hub, /href=\{raceHref\}/, "내 대회 링크");
  assert.match(hub, /"\/races\/\?mine=1"/, "내 대회 = ☆내 대회 거르기 켠 대회 화면(19-R1)");
  assert.match(read("components/me/MeScreen.tsx"), /<MeHub \/>/);
});
