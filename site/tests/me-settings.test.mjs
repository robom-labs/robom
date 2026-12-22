// 내 정보(/me/)·설정(/settings/) 렌더 결과 계약. LAYOUT_MAP §11·§13, REVISION_v24 §6(연결 3줄)·§7(레벨과 러닝 온도 나란히 두지 않기).
// 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 빌드한 뒤 tests/*.test.mjs 를 돌린다).
import assert from "node:assert/strict";
import test from "node:test";
// ㉒ 22-W0: 여는 단계(open · paid)를 빌드와 같은 값으로 읽어 두 갈래를 다 지킨다(open = 프리미엄 칸 · 줄 없음 · paid = 예전 그대로).
import { premiumVisible } from "../scripts/site-routes.mjs";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `me-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function page(path) {
  const { default: worker } = await workerModule;
  const response = await worker.fetch(
    new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const visible = html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "");
  const main = visible.slice(visible.indexOf('<main id="main"'), visible.indexOf("</main>"));
  return { html, visible, main };
}

const count = (haystack, needle) => haystack.split(needle).length - 1;
/** 여는 태그부터 짝이 맞는 닫는 태그까지(같은 이름 태그 중첩을 센다). */
function block(html, startMarker) {
  const start = html.indexOf(startMarker);
  assert.ok(start >= 0, `없음: ${startMarker}`);
  const tag = html.slice(start + 1).match(/^[a-z]+/)[0];
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, "g");
  re.lastIndex = start + 1;
  let depth = 1;
  for (let match = re.exec(html); match; match = re.exec(html)) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(start, re.lastIndex);
  }
  throw new Error(`닫는 태그 없음: ${startMarker}`);
}
const text = (html) => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");

for (const path of ["/me/", "/settings/"]) {
  test(`${path} 미리 보기 띠·문구 규칙`, async () => {
    const { html, visible, main } = await page(path);
    assert.match(visible, /class="sh-preview"/);
    assert.match(visible, /예시 러너의 화면 · 앱에서 달리면 내 기록으로/);
    assert.match(html, /<meta name="robots" content="noindex, follow"/);
    for (const banned of ["가오픈", "맛보기", "곧 열려요", "무료 체험", "파일 올리기", "1월 오픈"]) assert.ok(!main.includes(banned), `${path}: "${banned}"`);
    assert.equal(count(main, "<h1"), 1, `${path}: h1 하나`);
    assert.doesNotMatch(main, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, `${path}: 이모지 아이콘 없음`);
    // §15-2 명사형: 늘인 설명 문장 없음.
    for (const sentence of [/입니다/, /할 수 있어요/, /수 있습니다/, /해 드려요/, /알려 드려요/]) assert.doesNotMatch(text(main), sentence, `${path}: ${sentence}`);
  });
}

test("/me/ 는 위 띠·왼쪽 2/3·오른쪽 1/3·아래 묶음과 보드 숫자를 담는다", async () => {
  const { main } = await page("/me/");
  const all = text(main);
  // §56: 주 버튼 없음(§52 3절 "내 정보 = 보는 화면"). 웹에서 못 하는 "프로필 고치기" 코랄을 뺐고, 머리줄은 흰 "설정" 하나.
  assert.equal(count(main, "ui-btn--primary"), 0, "코랄 주 버튼 없음");
  assert.ok(!text(main).includes("프로필 고치기"), "프로필 고치기 없음");
  // §56: 프리미엄 안내는 윗줄 버튼 하나 — 내 정보 안 프리미엄 칩·카드 없음.
  assert.ok(!main.includes("me-prem"), "내 정보 프리미엄 카드 없음");
  // ㉒ 22-W1(§65-4): 맨 아래(아래 묶음 끝) 안내 글 — 피리님 글 그대로 · paid 에는 없음.
  const bottom = text(block(main, '<div class="me-bottom"'));
  assert.equal(bottom.includes("지금은 로봄의 모든 기능을 무료로 마음껏 경험해 보세요!") && bottom.includes("달리고, 기록하고, 함께 나누는 모든 걸 열어 두었어요."), !premiumVisible, "내 정보 맨 아래 안내 글");
  assert.doesNotMatch(all, /유료|30일 전|나중에 .*바뀔/, "내 정보: 나중 이야기 0");
  // 위 띠: 프로필(레벨 테·대표 배지·동네·누적 3개) + 레벨 카드.
  const prof = text(block(main, '<section class="ui-card me-prof"'));
  for (const word of ["피리", "새벽 러너", "서울 마포구", "함께한 지 2년 3개월", "대표 배지", "2,416", "352", "18", "/ 38"]) assert.ok(prof.includes(word), `프로필: ${word}`);
  const lv = text(block(main, '<section class="ui-card me-lv"'));
  for (const word of ["Lv.", "23", "2,340", "/ 2,600 XP", "260 XP", "26km 남음", "달리기 · 플랜 지키기 · 배지", "러닝 기록", "헬스 기록"]) assert.ok(lv.includes(word), `레벨: ${word}`);
  // 왼쪽·오른쪽 칸과 순서.
  const left = block(main, '<div class="me-l"');
  const right = block(main, '<div class="me-r"');
  const order = (html, keys) => keys.map((key) => html.indexOf(`me-b-${key}`)).every((at, index, list) => at >= 0 && (index === 0 || at > list[index - 1]));
  assert.ok(order(left, ["next", "goal", "badges", "bests", "totals", "year"]), "왼쪽 L1~L5 순서");
  assert.ok(order(right, ["season", "detail", "shoes", "devs", "social", "priv"]), "오른쪽 R1~R6 순서");
  const l = text(left);
  for (const word of ["곧 받을 것", "Lv.24", "올해 1,300km", "겨울 200km", "내 목표", "안중근 평화 마라톤", "1:55:00", "배지 모음", "내 최고 기록", "52:10", "누적·연속 주", "주 연속", "올해 결산", "1,284.0"]) assert.ok(l.includes(word), `왼쪽: ${word}`);
  const r = text(right);
  for (const word of ["겨울 시즌 1", "12.2", "/ 200km", "고른 배지", "새벽 러너", "신발", "588", "/ 600km", "교체 시기", "연결된 기기", "갤럭시 워치", "모임에서 보이는 나", "38.2°", "공개 범위", "집 주변 300m 가리기"]) assert.ok(r.includes(word), `오른쪽: ${word}`);
  // 배지 18/38: SVG 그림 38개(손으로 그린 SVG, 이미지 파일 없음).
  const badges = block(main, '<section class="ui-card me-badges"');
  assert.equal(count(badges, 'class="me-badge"'), 38, "배지 38개");
  assert.equal(count(badges, 'class="me-art"'), 38, "배지 SVG 38개");
  assert.equal(count(badges, "data-got=\"true\""), 18, "받은 배지 18개");
  assert.doesNotMatch(badges, /<img/);
  // 아래: 레벨 길은 접혀 있다.
  const road = block(main, '<details class="ui-card me-road"');
  assert.doesNotMatch(road.slice(0, road.indexOf(">")), /\sopen/);
  assert.ok(text(road).includes("XP 얻는 법"));
  assert.ok(main.indexOf("me-road") > main.indexOf('class="me-r"'), "레벨 길은 맨 아래");
  assert.ok(all.includes("내 대회") && all.includes("저장한 장소"), "바로가기");
  assert.ok(!all.includes("계정·설정"), "바로가기에 머리줄 설정과 겹치는 계정·설정 없음(§56)");
});

test("/me/ 내 목표는 가입 질문과 같은 답(목표 1~3개·실력·요일)을 보여 주고 바꾸기가 있다(§15-3)", async () => {
  const { main } = await page("/me/");
  const goal = text(block(main, '<section class="ui-card me-goal"'));
  for (const word of ["목표", "기록 · 대회", "지금 실력", "최근 기록", "달리는 날", "주 4회 · 화목토일", "목표 바꾸기"]) assert.ok(goal.includes(word), `내 목표: ${word}`);
  const meGoals = await import("../data/me-goals.ts").catch(() => null);
  if (meGoals) {
    // 가입(s4-auth data/welcome-plan.ts)과 같은 열쇠.
    assert.deepEqual(meGoals.GOAL_OPTIONS.map((item) => item.key), ["finish", "record", "health", "diet", "race"]);
    assert.deepEqual(meGoals.LEVEL_OPTIONS.map((item) => item.key), ["none", "10min", "30min", "recent"]);
    assert.equal(meGoals.MAX_GOALS, 3);
    assert.deepEqual(meGoals.toServerShape(meGoals.PREVIEW_ANSWERS), { goals: ["record", "race"], level: "recent", days: [1, 3, 5, 6], race_id: "ahn-jung-geun-peace-marathon" });
    assert.deepEqual(meGoals.normalizeGoals({ goal: "diet", level: "10min", days: [6, 0, 9] }).goals, ["diet"], "예전 goal 하나도 읽음");
  }
});

test("/me/ 레벨과 러닝 온도는 한 줄에 나란히 있지 않다(24판 §7)", async () => {
  const { main } = await page("/me/");
  assert.equal(count(text(main), "38.2°"), 1, "러닝 온도는 한 번만");
  const social = block(main, '<section class="ui-card me-social"');
  assert.match(social, /class="me-temp"/, "온도는 작은 알약");
  assert.doesNotMatch(text(social), /Lv\.|레벨/, "모임에서 보이는 나 안에 레벨 없음");
  for (const marker of ['<section class="ui-card me-prof"', '<section class="ui-card me-lv"', '<div class="me-l"']) assert.doesNotMatch(text(block(main, marker)), /°/, `${marker}: 온도 없음`);
});

test("/settings/ 는 목차(알림 먼저)·연결 3줄·표시 저장을 갖춘다", async () => {
  const { main } = await page("/settings/");
  const toc = block(main, '<nav class="ui-card st-toc"');
  const labels = [...toc.matchAll(/<a href="#([a-z]+)"[^>]*>[\s\S]*?<span>([^<]+)<\/span>/g)].map((match) => [match[1], match[2]]);
  // 시안 2판 SetA(12/21): 묶음 넷(프로필 | 훈련 · 근력 · 알림 | 연결 · 공개 범위 · 이용 안내 · 내보내기 · 도움말 | 로그아웃 글자), 이름에 가운뎃점 없음.
  assert.deepEqual(labels.map(([, label]) => label), ["프로필", "훈련", "근력", "알림", "연결", "공개 범위", ...(premiumVisible ? ["프리미엄 결제"] : ["이용 안내"]), "내보내기", "도움말", "로그아웃"]);
  assert.equal(count(toc, 'class="st-toc-g"'), 3, "묶음 셋 + 로그아웃 글자");
  assert.match(toc, /<ul class="st-toc-out"><li data-tone="danger"><a href="#leave"[^>]*><span>로그아웃<\/span><\/a>/);
  assert.match(toc, /<a href="#account" aria-current="true"/, "처음 열린 칸은 프로필");
  // 칸은 모두 그려 두고 지금 칸만 보인다(프로필).
  if (!premiumVisible) assert.ok(!main.includes('id="st-premium"'), "open: 프리미엄·결제 칸 없음");
  for (const key of ["notify", "connect", "account", "privacy", "display", "strength", ...(premiumVisible ? ["premium"] : ["usage"]), "export", "help", "leave"]) {
    const panel = block(main, `<section class="ui-card st-panel" id="st-${key}"`);
    const opening = panel.slice(0, panel.indexOf(">"));
    if (key === "account") assert.doesNotMatch(opening, /hidden/, "프로필 칸 보임");
    else assert.match(opening, /hidden/, `${key} 칸 숨김`);
  }
  // 기록·연결(§49, 기록 화면 "기록 가져오기" 창과 같은 부품): 갤럭시 워치·삼성 헬스 / 가민 2줄. 애플워치·받은 시각은 없다(앱은 안드로이드뿐).
  const connect = block(main, '<section class="ui-card st-panel" id="st-connect"');
  const rows = [...connect.matchAll(/<li class="st-conn"[\s\S]*?<\/li>/g)].map((match) => match[0]);
  assert.equal(rows.length, 2, "연결 2줄");
  assert.deepEqual(rows.map((row) => text(row).match(/(갤럭시 워치 · 삼성 헬스|가민)/)[1]), ["갤럭시 워치 · 삼성 헬스", "가민"]);
  // 갤럭시는 연결됨 · 앱을 열 때마다 자동(웹에서 누를 버튼 없음), 가민은 준비 중 · 열리면 알림, 줄마다 가져오는 항목
  assert.equal(count(rows[0], "<button"), 0, "갤럭시(연결됨)는 버튼 없음");
  assert.match(text(rows[0]), /앱을 열 때마다 자동으로 들어와요/);
  // ㉒: open 단계에는 "오픈하면 알림 받기" 대신 "앱에서 연결하기"(22-W1 · 갤럭시 줄과 같은 꼴) · paid 는 예전처럼 알림 버튼 하나.
  assert.equal(count(rows[1], "<button"), 1, "가민 버튼");
  assert.equal(count(rows[1], ">앱에서 연결하기</button>"), premiumVisible ? 0 : 1, "가민: 앱에서 연결");
  assert.equal(count(connect, ">지금 가져오기</button>"), 0);
  assert.equal(count(connect, ">오픈하면 알림 받기</button>"), premiumVisible ? 1 : 0);
  assert.equal(count(text(connect), "가져오는 항목"), 2);
  assert.ok(!text(connect).includes("애플워치"), "애플워치 줄 없음");
  assert.ok(!/가져옴/.test(text(connect)), "받은 시각 없음");
  for (const other of ["스트라바", "코로스", "순토", "폴라", "픽셀 워치"]) assert.ok(!connect.includes(other), other);
  assert.ok(!connect.includes("ui-btn--primary"), "연결 칸은 코랄 없음");
  // 처음 그린 화면에는 바꾼 것이 없으니 코랄 저장 버튼이 없다.
  assert.equal(count(main, "ui-btn--primary"), 0, "바꾼 것 없을 때 코랄 0개");
  const display = text(block(main, '<section class="ui-card st-panel" id="st-display"'));
  for (const word of ["거리 단위", "페이스 표시", "주 시작 요일", "이 브라우저에 저장됨", "날씨 동네"]) assert.ok(display.includes(word), `표시: ${word}`);
  // 대개편 9: 어느 화면도 읽지 않는 줄(시간 표시·옷차림)은 저장해도 바뀌는 것이 없어 보이지 않는다(가짜 동작 금지).
  for (const word of ["시간 표시", "옷차림 캐릭터", "옷차림 고르기"]) assert.ok(!display.includes(word), `표시: ${word} 없음`);
  // 위치 문구(0-B 부탁 · ⑲ #237): 좌표는 이 기기에서만 · 서버엔 시·군·구만(방침과 같은 뜻).
  assert.ok(display.includes("좌표는 이 기기에서만 · 서버엔 시·군·구만"), "표시: 위치 문구");
  assert.ok(!display.includes("찾은 동네 이름만 이 브라우저에"), "표시: 방침과 다른 옛 위치 문구 없음");
  // 켜짐·꺼짐은 누르는 알약이 아니라 글자(12/9: 초록 알약이 스위치처럼 보임).
  const notify = block(main, '<section class="ui-card st-panel" id="st-notify"');
  assert.equal(count(notify, "ui-chip--green"), 0, "알림: 초록 알약 없음");
  // §56: 프리미엄 값·혜택은 /premium/ 한 곳 — 설정 칸에는 내 상태·구독 관리·환불만, 값 카드 없음.
  if (premiumVisible) {
    const premium = text(block(main, '<section class="ui-card st-panel" id="st-premium"'));
    for (const word of ["결제 후 7일 안 전액 환불", "값·혜택 보기", "사전 체험 중", "구독 관리", "환불 안내"]) assert.ok(premium.includes(word), `프리미엄: ${word}`);
    for (const word of ["11,900", "59,900", "99,000"]) assert.ok(!premium.includes(word), `설정에 값 없음: ${word}`);
    assert.ok(text(notify).includes("프리미엄 오픈 알림"), "paid: 알림 › 프리미엄 오픈 알림");
    assert.ok(text(notify).includes("새 기능과 할인"), "paid: 알림 › 소식·혜택");
  } else {
    // ㉒ §65-3: open 단계 — 칸 · 알림 줄 · 7일 환불 칩 · [값·혜택 보기] · 환불 줄 · "할인" 낱말 없음(자리에는 아무것도 넣지 않음 · 안내 글은 22-W1).
    for (const word of ["프리미엄", "사전 체험", "곧 오픈", "오픈하면 알림", "결제 후 7일 안 전액 환불", "값·혜택 보기", "환불 안내", "할인"]) assert.ok(!text(main).includes(word), `open: 설정에 "${word}" 없음`);
    assert.ok(!main.includes('href="/premium/"') && !main.includes('href="/refund/"'), "open: /premium/ · /refund/ 링크 없음");
    assert.match(text(notify), /소식 · 새 기능\s*선택/, "open: 알림 › 소식 · 새 기능");
    // 22-W1(§65-4): 옛 프리미엄·결제 자리에 "이용 안내" — 피리님 글 그대로 + [약관 보기] · 알림 줄 없음.
    const usage = block(main, '<section class="ui-card st-panel" id="st-usage"');
    assert.ok(text(usage).includes("지금은 로봄의 모든 기능을 무료로 마음껏 경험해 보세요!") && text(usage).includes("달리고, 기록하고, 함께 나누는 모든 걸 열어 두었어요."), "이용 안내: 안내 글");
    assert.match(usage, /<a class="st-link" href="\/terms\/">약관 보기/, "이용 안내: 약관 보기");
    assert.doesNotMatch(text(usage), /유료|30일 전|나중에 .*바뀔/, "이용 안내: 나중 이야기 0");
  }
  // §56: 목차 맨 아래 "자료 안내" → 출처·기준일 모음(날씨 기상청 · 대회 공식 사이트 · 러닝 코스 · 지도 네이버).
  assert.match(main, /<p class="st-toc-data"><a href="#data"[^>]*>자료 안내<\/a>/);
  const data = text(block(main, '<section class="ui-card st-panel" id="st-data"'));
  for (const word of ["자료 안내", "기상청", "각 대회 공식 사이트", "기준일", "OpenStreetMap", "네이버 지도", "사진·코스 선 출처", "공공데이터포털", "통계청 SGIS", "지어낸 별점 없음"]) assert.ok(data.includes(word), `자료 안내: ${word}`);
  // §56 S2(§47 뒤): 표시 칸에 현재 위치 켜기·끄기 — 이 브라우저 안에서만, 위치 약관 링크.
  for (const word of ["현재 위치로 동네 찾기", "위치기반서비스 이용약관"]) assert.ok(display.includes(word), `표시: ${word}`);
  const help = text(block(main, '<section class="ui-card st-panel" id="st-help"'));
  assert.ok(help.includes("위치기반서비스 이용약관"), "고객센터·약관에 위치 약관");
  const leave = text(block(main, '<section class="ui-card st-panel" id="st-leave"'));
  assert.ok(leave.includes("보통 15분 안 삭제"), "탈퇴는 약 15분(MASTER_PLAN §4-13)");
  assert.ok(!leave.includes("30일 보관"), "옛 30일 보관 문구 없음");
});

// ── 대개편 9(1단계): 예시 값 0 — 소스 규칙(빌드 없이) ──
import { readFile } from "node:fs/promises";
const src = (rel) => readFile(new URL(`../${rel}`, import.meta.url), "utf8");
const MINE = ["components/me/MeScreen.tsx", "components/me/MeLive.tsx", "components/me/MeMember.tsx", "components/me/MeView.tsx", "components/me/MyGoals.tsx", "components/me/Units.tsx", "components/me/goal-store.ts", "components/settings/SettingsScreen.tsx", "app/me/page.tsx", "app/settings/page.tsx"];

test("내 정보·설정 화면은 예시 러너 파일을 직접 부르지 않고 ESLint 예외에도 없다", async () => {
  for (const file of MINE) assert.doesNotMatch(await src(file), /from\s+["']@\/data\/preview-runner["']/, `${file}: preview-runner 직접 import`);
  const eslint = await src("eslint.config.mjs");
  for (const file of ["components/me/MeScreen.tsx", "components/me/MeLive.tsx"]) assert.ok(!eslint.includes(`"${file}"`), `eslint 예외 목록에서 뺌: ${file}`);
});

test("내 정보 회원 화면은 9번(MeView·useRunner)이 그린다 — 회원 규칙 same, 확인 중 뼈대, 로그인 표시면 예시 가림", async () => {
  assert.match(await src("components/auth/page-rules.ts"), /me: \{ guest: "login", member: "same", hold: true \}/);
  const view = await src("components/me/MeView.tsx");
  assert.match(view, /useRunner\(\)/);
  assert.match(view, /status === "member"[\s\S]*MeMember/);
  assert.match(view, /status === "checking"[\s\S]*Skeleton/);
  assert.match(await src("app/me/me.css"), /html\[data-member="1"\] \.me-ex\[data-runner="example"\] \{ visibility: hidden; \}/);
  assert.match(await src("app/settings/settings.css"), /html\[data-member="1"\] \.st\[data-runner="example"\] \{ visibility: hidden; \}/);
  const member = await src("components/me/MeMember.tsx");
  assert.doesNotMatch(member, /meProfile|meLevel|meGoal|meTotals|meShoes|meStory|meSocial|mePrivacy/, "회원 화면은 예시 러너 값(meProfile 등)을 쓰지 않음");
  assert.equal((member.match(/variant="primary"/g) ?? []).length, 1, "회원 내 정보: 할 일 버튼 하나");
});

test("내 목표: 회원은 서버 답만(읽기 전·없으면 빈 답), 요일은 주 시작 순서", async () => {
  const store = await src("components/me/goal-store.ts");
  assert.match(store, /member \? \(mine && current \? current : EMPTY_GOALS\)/, "회원은 서버 답 전엔 빈 답");
  assert.match(store, /step\.source !== "rpc"/, "못 읽으면 오류(선택 전으로 속이지 않음)");
  const goals = await import("../data/me-goals.ts");
  assert.deepEqual([...goals.dayOrder("mon")], [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...goals.dayOrder("sun")], [6, 0, 1, 2, 3, 4, 5]);
  assert.equal(goals.daysLabel([1, 3, 5, 6]), "주 4회 · 화목토일");
  assert.equal(goals.daysLabel([1, 3, 5, 6], goals.dayOrder("sun")), "주 4회 · 일화목토");
});

test("설정: 회원에게 예시 값(켜짐·친구·카카오 메일·차단 없음) 대신 앱에서·로그인 방법·정직한 한 줄", async () => {
  const screen = await src("components/settings/SettingsScreen.tsx");
  // 예시 러너 값은 ex(손님 미리 보기)일 때만.
  for (const line of screen.split("\n").filter((l) => /<State on|친구만|"친구"|밤 10시/.test(l) && !/function State|^\s*\/\//.test(l))) assert.match(line, /ex \?/, `손님에게만: ${line.trim().slice(0, 80)}`);
  assert.match(screen, /`\$\{provider\} 계정 메일`/);
  assert.match(screen, /차단한 러너[\s\S]{0,120}ex \? undefined : "[^"]*준비 중"/, "차단 목록: 버튼 없이 정직한 한 줄");
  assert.doesNotMatch(screen, /unblock|풀기<\/button>/, "가짜 풀기 버튼 없음");
});
