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
  assert.match(read("components/shell/ProfileButton.tsx"), /memberLevel\(\)/, "머리줄도 같은 셈");
  assert.equal(level, 1, "웹엔 기록이 아직 없어 Lv1");
});

test("폰 머리줄: 로고 · 동네 칩 · 프로필 3덩어리, 찾기 버튼 · 종 · ▦ · 전체 없음", () => {
  const shell = read("components/shell/AppShell.tsx");
  const css = read("styles/shell.css");
  assert.match(shell, /<ProfileButton /, "프로필 동그라미");
  assert.match(shell, /<RegionPill \/>/, "동네 칩 = 지금 RegionPill 그대로");
  assert.doesNotMatch(shell, /sh-tab-more|overlay="more"/, '아래 "전체" 칸 없음');
  const phone = css.slice(css.indexOf("/* ── <768:"));
  for (const hidden of [".sh-find", ".sh-top .nb", ".sh-pm"]) assert.match(phone, new RegExp(`${hidden.replace(/\./g, "\\.")}[^{]*\\{[^}]*display: none`), `폰에서 ${hidden} 숨김`);
  assert.match(css, /@media \(min-width: 768px\) \{[^}]*\.sh-me \{ display: none; \}/, "태블릿·PC는 프로필 동그라미 없이 지금 그대로");
  // 누르는 칸 48: 동네 칩 · 프로필 모두 48 높이(보이는 알약 · 동그라미는 40)
  assert.match(phone, /\.sh-me \{[^}]*width: var\(--btn-md\); height: var\(--btn-md\)/);
  assert.match(phone, /\.sh-wx \{[^}]*height: var\(--btn-md\)/);
  // 앱 안 숨김 규칙(#225) 그대로
  assert.match(css, /^html\[data-robom-app\] \.sh-tabs \{ display: none; \}$/m);
  assert.match(css, /^html\[data-robom-app\] \.sh-side \{ display: none; \}$/m);
});

test("손님 프로필 = 사람 그림 + 로그인, 남의 레벨 · 닉네임 0", () => {
  const src = read("components/shell/ProfileButton.tsx");
  const guest = src.slice(src.indexOf('if (view.status !== "member")'), src.indexOf("const name"));
  assert.match(guest, /href="\/login\/" aria-label="로그인"/);
  assert.doesNotMatch(guest, /LevelFrame|nickname|Lv/);
});

test('"나" 화면(폰) 순서 5묶음: 프로필 → 알림 → 내 것 → 찾기 칸 + 전체 메뉴 → 설정 줄', () => {
  const hub = read("components/me/MeHub.tsx");
  const at = (needle) => { const index = hub.indexOf(needle); assert.ok(index > 0, needle); return index; };
  assert.doesNotMatch(hub, /<h1/, "h1 은 내 정보 제목 하나(me-settings 시험)");
  const order = [at('className="me-hub-card"'), at('<NotifyBell variant="row"'), at('aria-label="내 것"'), at("<SearchField"), at('aria-label="전체 메뉴"'), at('aria-label="설정 · 고객센터"')];
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  for (const href of ["/settings/", "/help/", "/premium/"]) assert.ok(hub.includes(`"${href}"`), href);
  const foot = hub.slice(hub.indexOf('aria-label="설정 · 고객센터"'));
  assert.match(foot, /<AppLink>[^\n]*앱 받기<\/AppLink>/, "⑤ 줄 앱 받기 = AppLink(data-overlay=\"phone\" → 앱 안에서는 숨김)");
  assert.match(hub, /href=\{raceHref\}/, "내 대회 링크");
  assert.match(hub, /"\/races\/\?mine=1"/, "내 대회 = ☆내 대회 거르기 켠 대회 화면(19-R1)");
  assert.match(read("components/me/MeScreen.tsx"), /<MeHub \/>/);
});

test("PcSide(⑱-15: PC 왼쪽 메뉴는 1440 부터): 1440×760 에서 계정 줄이 메뉴를 가리지 않게 촘촘 문턱 · 계정 한 줄", () => {
  const css = read("styles/shell.css");
  assert.match(css, /@media \(min-width: 1440px\) \{[^}]*\.sh-sfoot \{ display: flex;/, "앱 받기 · 계정을 한 줄로");
  assert.match(css, /@media \(min-width: 1440px\) and \(max-height: 820px\) \{[\s\S]*?\.sh-cap \{[^}]*display: none/, "낮은 화면은 묶음 제목 대신 줄");
  assert.doesNotMatch(css, /@media \(min-width: 1280px\)/, "1280–1439 는 태블릿 가로(아이콘 줄) — PC 문턱 없음");
});
