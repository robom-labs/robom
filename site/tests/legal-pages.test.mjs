// 개인정보 처리방침 · 이용약관 · 위치기반서비스 이용약관(2판)의 렌더 결과와 약속 숫자를 검증한다.
// 글은 data/legal.ts 하나(변호사 검토 초안 legal-drafts 와 같은 자료). 먼저 `npm run build` 가 돌아 있어야 한다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { LEGAL_DOCS, LEGAL_EMAIL, LEGAL_NUMBERS, LEGAL_VERSION, LOCATION_TERMS, PRIVACY, TERMS, TERMS_22_NOTICE } from "../data/legal.ts";

const workerPath = (path) => (path === "/" ? "/" : path.replace(/\/$/, ""));
const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `legal-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(routePath) {
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${workerPath(routePath)}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
const visible = (html) => html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "").replace(/<!-- -->/g, "");
const page = async (path) => {
  const response = await render(path);
  assert.equal(response.status, 200, path);
  return visible(await response.text());
};

test("법률 문서의 판·메일은 가입 동의(lib/auth/consents.ts)·사이트 값(lib/site.ts)과 같다", async () => {
  const consents = await readFile(new URL("../lib/auth/consents.ts", import.meta.url), "utf8");
  assert.match(consents, new RegExp(`CONSENT_VERSION = "${LEGAL_VERSION}"`));
  const site = await readFile(new URL("../lib/site.ts", import.meta.url), "utf8");
  assert.match(site, new RegExp(`SUPPORT_EMAIL = "${LEGAL_EMAIL.replace(/\./g, "\\.")}"`));
  assert.match(consents, /LOCATION_TERMS_HREF = "\/terms\/location\/"/);
  assert.equal(LOCATION_TERMS.path, "/terms/location/");
  for (const doc of LEGAL_DOCS) {
    const ids = doc.sections.map((section) => section.id);
    assert.equal(new Set(ids).size, ids.length, `${doc.title}: 절 id 겹침 없음`);
  }
});

test("개인정보 처리방침: 가입·탈퇴 15분·만 14세·모임 만 19세·연락처 가림 90일·기상청·네이버 지도", async () => {
  const html = await page("/privacy/");
  assert.match(html, /<h1[^>]*>개인정보처리방침<\/h1>/);
  for (const text of [
    "카카오", "네이버", "Google", `보통 ${LEGAL_NUMBERS.deleteMinutes}분 안`, `만 ${LEGAL_NUMBERS.signupAge}세 미만은 가입 불가`,
    `만 ${LEGAL_NUMBERS.meetAge}세 이상만`, "자동으로 가려짐", `${LEGAL_NUMBERS.maskedOriginalDays}일 뒤 자동 삭제`, "운영자만",
    "기상청 단기예보", "네이버 지도", "Supabase", "국외 이전", "robom-auth", "위치(좌표)는 서버로 보내거나 서버에 <b class=\"lgl-nw\">저장·기록하지 않음</b>", "[위치 쓰지 않기]", "사람이 판단", `판 ${LEGAL_VERSION}`,
    'href="/terms/location/"',
  ]) assert.ok(html.includes(text), `privacy: ${text}`);
  for (const old of ["기기 위치 안 씀", "회원가입, 로그인, 결제, 위치 추적, 광고 추적 기능이 없습니다", "sb-…-auth-token", "Open-Meteo에 직접"]) assert.ok(!html.includes(old), `privacy 옛 말: ${old}`);
  // 변호사 검토 메모는 화면에 나오지 않는다(초안에만).
  for (const section of PRIVACY.sections) for (const line of section.review ?? []) assert.ok(!html.includes(line), `review 메모 노출: ${line.slice(0, 20)}`);
});

test("이용약관: 1:1 없음 · 3명 · 러닝 온도 · 방장 · 제재 사다리 · 이의 신청 · 이모티콘 · 제11조와 제7장은 알린 날 기준(22-L1)", async () => {
  const html = await page("/terms/");
  assert.match(html, /<h1[^>]*>이용약관<\/h1>/);
  for (const text of [
    "1:1 대화(개인 메시지·2명 방)는 없음", "만 19세 이상만", "3명", "7일 안", "36.5°에서 시작", "−1.0", "+0.2", "+0.6",
    "공지 고정 1개", "사유 필수", "○○님이 내보냈어요", "경고", "영구", "최근 180일", "한 건마다 1번", "줄마다 1번",
    "연속 3개까지", "로봄 이모티콘·캐릭터의 권리는 로봄에 있음", "05:00~22:00", "공공장소만",
    "기상청", "네이버 지도", "만 14세 미만은 가입 불가",
  ]) assert.ok(html.includes(text), `terms: ${text}`);
  assert.ok(!html.includes("48시간"), "terms: 48시간 약속 없음");
  // ㉒ 22-L1: 2026년 12월 14일에 알림 → 본문은 새 제11조(시행 2026년 12월 21일) + 바뀌기 전 약관 접힘(지금 약관 · 환불 글은 접힘 안에만).
  assert.ok(TERMS_22_NOTICE, "알린 날이 들어감");
  const prevFold = html.match(/<details[^>]*data-legal-prev[^>]*>[\s\S]*?<\/details>/)?.[0] ?? "";
  assert.notEqual(prevFold, "", "알린 뒤: 바뀌기 전 약관 접힘 있음");
  assert.ok(prevFold.includes("2026년 12월 20일까지 적용"), "접힘 이름: 시행 전날까지 적용");
  const main = html.replace(prevFold, "");
  for (const text of ["제11조(이용 요금과 한도)", "로봄의 모든 기능은 <b class=\"lgl-nw\">지금 무료</b>", "고친 곳 나란히 보기", TERMS_22_NOTICE.title, "시행 2026년 12월 21일", "시행일 2026년 12월 21일"]) assert.ok(main.includes(text), `terms(새 약관): ${text}`);
  for (const text of ["전액", "3영업일 안", "제7장 프리미엄"]) assert.ok(!main.includes(text) && prevFold.includes(text), `terms: ${text} 는 접힘 안에만`);
  assert.ok(prevFold.includes("제11조(무료 한도)"), "접힘: 지금 약관 제11조 그대로");
  for (const section of TERMS.sections) for (const line of section.review ?? []) assert.ok(!html.includes(line), `review 메모 노출: ${line.slice(0, 20)}`);
});

test("위치기반서비스 이용약관: 새 주소, 웹 현재 위치는 브라우저 안에서만, 앱 첫 기록 때 따로 동의, 검색 허용", async () => {
  const response = await render("/terms/location/");
  assert.equal(response.status, 200);
  const raw = await response.text();
  const html = visible(raw);
  assert.match(html, /<h1[^>]*>위치기반서비스 이용약관<\/h1>/);
  for (const text of ["웹(robom.kr)의 현재 위치", "좌표는 서버로 보내거나 서버에 저장·기록하지 않음", "2026년 12월 8일 시작", "웹 가입에서 받지 않고", "따로 한 줄로 동의", "제공하지 않음", "6개월", "일시 중지"]) assert.ok(html.includes(text), `location: ${text}`);
  assert.ok(!html.includes("기기 위치를 쓰지 않음"), "location: 옛 말(웹은 위치 안 씀) 없음");
  assert.match(raw, /<link rel="canonical" href="https:\/\/robom\.kr\/terms\/location\/"/);
  const { sitemapRoutes, prerenderRoutes } = await import("../scripts/site-routes.mjs");
  // 위치 약관은 열리지만 검색으로 찾을 쪽이 아니라 사이트맵에서는 뺀다(SEO_PLAN 4-6). 이용약관·개인정보 처리방침은 사이트맵에 있다.
  assert.ok(!sitemapRoutes.includes("/terms/location/") && prerenderRoutes.includes("/terms/location/"));
  assert.ok(sitemapRoutes.includes("/terms/") && sitemapRoutes.includes("/privacy/"));
});

test("가입 화면 링크(약관·처리방침·위치 약관)가 모두 열린다", async () => {
  for (const path of ["/terms/", "/privacy/", "/terms/location/"]) assert.equal((await render(path)).status, 200, path);
});

test("12/12 사실 고침: 헬스 커넥트는 운동·거리·걸음만 · 앱 메뉴는 실제 이름 · 줄인 길 서버 저장 없음 · 탈퇴 경로", () => {
  const privacy = JSON.stringify(PRIVACY);
  const terms = JSON.stringify(TERMS);
  const location = JSON.stringify(LOCATION_TERMS);
  assert.ok(privacy.includes("운동 기록, 거리, 걸음(읽기만 · 심박·경로는 읽지 않음)"), "헬스 커넥트 읽는 것");
  assert.ok(privacy.includes("앱 내 계정 › 워치 기록"), "워치 연결 메뉴");
  assert.ok(terms.includes("로봄 앱 › 내 계정 › 계정 지우기"), "약관 제7조 앱 경로");
  for (const [name, text] of [["privacy", privacy], ["terms", terms], ["location", location]]) {
    for (const old of ["심박, 걸음, 경로", "앱 설정 › 기기 연결", "앱 설정 › 계정 › 탈퇴", "위치 사용 잠시 멈춤", "서버에는 줄인 길만", "앱에서 기록하면 줄인 달린 길", "64점 이하로 줄인 길", "계정 없는 지금의 러닝봄"]) {
      assert.ok(!text.includes(old), `${name} 옛 말: ${old}`);
    }
  }
});

test("12/12 사실 고침 2: 네이버 로그인 꺼짐 · 기록은 이 기기 · 앱 위치는 달리는 동안만(첫 기록 때 위치 약관 동의는 그대로)", () => {
  const privacy = JSON.stringify(PRIVACY);
  const terms = JSON.stringify(TERMS);
  const location = JSON.stringify(LOCATION_TERMS);
  for (const [name, text] of [["privacy", privacy], ["terms", terms], ["location", location]]) {
    for (const old of ["카카오·네이버·Google", "네이버 고유 ID", "이메일 제공을 거절해도", "주변 장소를 볼 때", "위치로 동네를 고를 때", "동네 자동 선택", "주변 달리기 장소", "동네 중심 또는 최근 위치"]) {
      assert.ok(!text.includes(old), `${name} 옛 말: ${old}`);
    }
  }
  assert.ok(privacy.includes("카카오·Google 로그인(앱은 이메일도)"), "처리방침 로그인 방법");
  assert.ok(terms.includes("카카오·Google(앱은 이메일도)로 로그인"), "약관 제5조 로그인 방법");
  assert.ok(privacy.includes("기록은 **이 기기**에 저장"), "기록은 이 기기");
  assert.ok(privacy.includes("처음 기록할 때 위치기반서비스 약관 동의를 따로 받음"), "앱 첫 기록 위치 약관 동의(처리방침) 그대로");
  assert.ok(terms.includes("④ 위치기반서비스 이용약관 동의는 웹 가입에서 받지 않고, 앱에서 처음 기록할 때 따로 받음."), "앱 첫 기록 위치 약관 동의(약관) 그대로");
});

test("12/12 사실 고침 3: 서버에 두는 가입 질문·첫 플랜·닉네임 기록·차단 목록이 처리방침에 있다", () => {
  const privacy = JSON.stringify(PRIVACY);
  for (const text of [
    "목표 답(선택 · 목표 1~3개·목표 대회·지금 실력·한 달 거리·주 몇 번·요일)", "플랜 만들기(첫 플랜 추천)",
    "플랜(선택 · 주차별 훈련·기간·진행)", "바꾸기 전 닉네임과 바꾼 때", "차단 목록(내가 차단한 회원, 차단한 때)",
    "출생연도", "동의 기록", "내 동네(시·군·구)", "톡 메시지", "신고한 사람",
  ]) assert.ok(privacy.includes(text), `privacy: ${text}`);
});

test("12/12 사실 고침 4 → DB 적용 날: 운영 DB 와 그 함수를 부르는 화면이 다 된 것만 방침에 있다(플랜 진행 · 내가 만든 훈련 · 피드 기록 카드)", async () => {
  // 원문은 저장소 밖 POLICY_ON_DB_APPLY.md — ov13·v2s 를 운영에 넣고 화면이 그 함수를 부르는 날 되살리고, 여기서 "아직"을 "있음"으로 옮긴다.
  const privacy = JSON.stringify(PRIVACY);
  const terms = JSON.stringify(TERMS);
  // 있음: 플랜 진행 = 20261210090200_ov13_plan_sessions(plan_sessions · put_plan_sessions · mark_session — 끝냄·건너뜀·옮김·자동 조정)
  assert.ok(privacy.includes("플랜(선택 · 주차별 훈련·기간·진행)"), "플랜 줄: 진행");
  // 있음: 내가 만든 훈련 = 20261212090000_v2s_sync(sync_items kind workout · sync_put_item, 탈퇴 때 auth.users 를 따라 지워짐)
  assert.ok(privacy.includes("플랜(선택 · 주차별 훈련·기간·진행), 내가 만든 훈련"), "플랜 줄: 내가 만든 훈련");
  const deletePage = await readFile(new URL("../app/account/delete/page.tsx", import.meta.url), "utf8");
  assert.ok(deletePage.includes("<span>달린 기록, 목표 답, 플랜, 내가 만든 훈련, 훈련 블록 줄, 쉬는 날</span>"), "계정 지우기: 내가 만든 훈련 · 훈련 블록 줄 · 쉬는 날도 지움");
  assert.ok(!deletePage.includes("줄인 길"), "계정 지우기: 줄인 길은 서버에 두는 곳이 없어 되살리지 않음");
  // 있음: 기록 카드 = 20261210090500_ov13_feed(posts 의 달린 기록 칸 run_km · run_sec · run_pace_sec · activity_id, create_feed_post · add_feed_comment · cheer_post)
  assert.ok(terms.includes("**게시물**: 회원이 올린 톡, 이모티콘, 방 소개·규칙·공지, 정모 글, 후기, 기록 카드 등."), "게시물 정의: 기록 카드");
  // 처리방침에는 피드 글·댓글·응원 줄을 따로 두지 않음(원래 없었음 — "글" 로 덮음).
  assert.ok(!privacy.includes("기록 카드"), "privacy: 기록 카드 줄 없음");
  // 있음: 서버 기록 = 20261210090300_ov13_activities_log(log_run) + 20261212110000_v2s_log_run_app(APP_TIMER · HEALTH_CONNECT · block_results, 앱 출처 심박 거절)
  const runCaptions = PRIVACY.sections.find((section) => section.id === "collect").blocks.filter((block) => block.kind === "table").map((block) => block.caption);
  assert.ok(runCaptions.includes("달리기 기록(새 로봄 앱)") && !runCaptions.some((caption) => caption.includes("이 기기에 저장)")), "달리기 기록 표 이름: 서버에도 둠");
  // 계정 저장은 30일 알림 시행일(2027년 1월 13일)부터 — 날짜 없이 "로그인하면 … 계정에도 저장"이라고 쓰지 않아요.
  assert.ok(privacy.includes("기록은 **이 기기**에 저장 · 2027년 1월 13일부터 로그인하면 앱 기록(타이머·워치)의 **요약**(끝난 시각·종류·거리·시간·느낌·케이던스·오르막·블록 결과)을 계정에도 저장 · 직접 적은 기록의 요약은 2027년 1월 20일부터 · 달린 길(좌표)·심박은 **기기에만** 둠 · 서버로 안 보냄."), "기록 요약은 시행일부터 계정에 · 길·심박은 기기에만");
  const logRunApp = await readFile(new URL("../../supabase/migrations/20261212110000_v2s_log_run_app.sql", import.meta.url), "utf8");
  assert.match(logRunApp, /activities_app_no_hr_check\s+check \(source not in \('APP_TIMER', 'HEALTH_CONNECT'\) or \(avg_hr is null and max_hr is null\)\)/, "앱 기록 심박은 서버가 거절(방침 \"심박은 기기에만\")");
  const appPrivacy = await readFile(new URL("../app/privacy/runningbom/page.tsx", import.meta.url), "utf8");
  assert.ok(appPrivacy.includes("{`${koreanDateOf(ACCOUNT_SAVE_NOTICE.effective)}부터 로그인하면 이 기록의 요약(끝난 시각, 운동 종류, 거리, 시간, 느낌, 케이던스, 오르막, 블록별 계획·실제 시간)을 로봄 계정에도 저장하고, 달린 길·심박은 보내지 않습니다."), "로봄 앱 방침: 계정 저장 문장(시행일로 시작)");
});

test("방침 30일 알림(2026년 12월 14일 → 2027년 1월 13일): 화면에 날짜가 붙은 계정 저장 글", async () => {
  const appHtml = await page("/privacy/runningbom/");
  assert.ok(appHtml.includes("2027년 1월 13일부터 로그인하면 이 기록의 요약(끝난 시각, 운동 종류, 거리, 시간, 느낌, 케이던스, 오르막, 블록별 계획·실제 시간)을 로봄 계정에도 저장하고"), "로봄 앱 방침 화면: 날짜가 붙은 문장");
  const html = await page("/privacy/");
  for (const text of ["계정에 저장하는 것이 늘어요", "시행 2027년 1월 13일", "2027년 1월 13일부터 계정에 저장", "robom:days-sync:v1", "robom:rest:v1"]) assert.ok(html.includes(text), `privacy 화면: ${text}`);
});

test("방침 빠진 줄 정정(바로 시행): 화면 8번 표에 내 플랜 · 내 몸 값 줄 · 15번 바뀐 기록에 정정 줄", async () => {
  const html = await page("/privacy/");
  for (const text of ["robom:plan:v2", "robom:me:v1", "robom:train-week:v1", "내 몸 값(몸무게·나이·최대 심박·안정 심박·최근 대회 기록·수준·거리별 최고 기록) · 이 기기에 저장 · 최근 대회 기록만 2027년 1월 20일부터", "robom:today-done:v1", "빠진 줄 정정(바로 시행)", "로그아웃 때 같이 지움(이용자에게 유리)", "robom:meet-find:v1", "(옛 이름 robom:train:taste:v1도 같이 지움)", "(옛 이름 robom:level:v1도 같이 지움)"]) assert.ok(html.includes(text), `privacy 화면: ${text}`);
});

test("⑲-S3 사실(#237): 웹 위치 키는 lib/region-keys KEYS_WHEN_OFF 와 방침 8번 표가 똑같다 · 저장소·시간·지우는 때가 코드와 같다 · 아직 안 켠 ⑲ 기능은 방침에 없다", async () => {
  const keys = await import("../lib/region-keys.ts");
  const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
  const store = await read("../lib/region-store.ts");
  const session = await read("../lib/auth/session.ts");
  const chip = await read("../components/region/RegionChip.tsx");
  const privacy = JSON.stringify(PRIVACY);
  const location = JSON.stringify(LOCATION_TERMS);

  // 방침 8번 표의 동네·위치 줄 = 스위치 loc.auto 꺼짐에서 쓰는 키(코드 한 곳). 더하거나 빼면 둘 다 고친다.
  const rows = PRIVACY.sections.find((section) => section.id === "storage").blocks
    .filter((block) => block.kind === "table").flatMap((block) => block.table.rows)
    .filter((row) => /^robom:(region|loc):/.test(row[0]));
  const off = keys.KEYS_WHEN_OFF;
  assert.deepEqual(rows.map((row) => row[0]).sort(), off.map((item) => item.key).sort(), "방침 표 = KEYS_WHEN_OFF");
  for (const { key, storage } of off) {
    const row = rows.find((item) => item[0] === key);
    // 이 탭(sessionStorage) 키만 "이 탭에만" · 탭을 닫을 때 지워짐. 이 브라우저(localStorage) 키는 아님.
    assert.equal(row[1].includes("이 탭에만"), storage === "session", `${key}: 저장소(${storage})`);
    assert.equal(row[2].includes("탭을 닫거나"), storage === "session", `${key}: 지워지는 때(${storage})`);
    assert.ok(row[2].includes("로그아웃"), `${key}: 로그아웃 때 지움`);
    // 로그아웃(forgetThisBrowser)은 localStorage · sessionStorage 둘 다에서 robom:region: · robom:loc: 를 지운다.
    assert.ok(/^robom:(region|loc):/.test(key), `${key}: 로그아웃 접두사`);
  }
  for (const prefix of ['"robom:region:"', '"robom:loc:"']) assert.ok(session.includes(prefix), `로그아웃 때 지움: ${prefix}`);
  assert.match(session, /for \(const store of \[window\.localStorage, window\.sessionStorage\]\)/, "로그아웃은 두 저장소 모두");
  // 방침에 나오는 동네·위치 키는 모두 지금 쓰는 키 — 켜짐 전용 키(KEYS_WHEN_ON_ONLY) · 옛 키(LOC_OLD_KEYS: 읽고 옮긴 뒤 지우기만)는 어디에도 적지 않는다.
  for (const [name, text] of [["privacy", privacy], ["location", location]]) {
    const named = new Set(text.match(/robom:(?:region|loc):[a-z0-9:]+/g) ?? []);
    for (const key of named) assert.ok(off.some((item) => item.key === key), `${name}: 꺼짐에서 쓰지 않는 키 — ${key}`);
  }

  // 줄마다 적은 사실이 코드 그대로인지(코드를 바꾸면 방침도 같이).
  assert.match(store, /HERE_TTL_MS = 30 \* 60_000/, "탭 점 30분");
  assert.match(store, /HERE_DIGITS = 3;/, "소수 셋째 자리 ≈ 100m");
  assert.match(store, /window\.sessionStorage\.setItem\(HERE_KEY/, "점은 이 탭(sessionStorage)");
  assert.match(store, /type HereFound = \{ mode: "found"; key: string; lat: number; lng: number; at: number; dong: DongPick \| null; near: DongPick\[\] \};\ntype HereRecord = HereFound \| \{ mode: "denied"; at: number \};/, "탭 점 = 점 · 시·군·구 · 찾은 때(동 · 옆 동은 켜짐에서만), 또는 거절");
  assert.ok(store.includes("const dong = dongOn() ? await dongFromPoint(") && store.includes("const shapes = dongOn() ? peekDongShapes("), "꺼짐이면 동 · 옆 동을 찾지 않음");
  assert.match(store, /if \(!\(now - record\.at < HERE_TTL_MS && now >= record\.at\)\) return null;/, "30분이 지나면 쓰지 않음(지우지는 않음)");
  assert.match(store, /export function stopLocating[\s\S]*?writeHere\(null\);\n  writeView\(null\);\n  writeLocRecord\(\{ mode: "off"/, "[위치 쓰지 않기]: 탭 점 · 보기를 지우고 v3 에 기록");
  assert.match(store, /if \(keep && !findRegion\(migrateRegionKey\(readKey\(\)\)\)\) writeHome\(keep, keepDong\);/, "[위치 쓰지 않기]: 내 동네가 없으면 보던 곳을 내 동네로");
  // 브라우저 위치 허락을 끄면(denied) 이 탭의 점을 지운다: 다시 쓰기 전에 허락을 보고, 처음 누른 뒤에는 바뀜을 듣는다(#237 661ea088).
  assert.match(store, /if \(state !== "denied"\) return reuse\(\);\n\s*writeHere\(null\);/, "다시 쓰기 전 허락 확인 → 막혔으면 점 지움");
  assert.match(store, /addEventListener\?\.\("change", \(\) => \{ if \(status\.state === "denied"\) forgetHerePoint\(\); \}\)/, "허락이 막힘으로 바뀌면 바로 지움");
  assert.match(store, /if \(typeof navigator\.permissions\?\.query !== "function"\) return Promise\.resolve\(reuse\(\)\);/, "허락 상태를 모르는 브라우저는 다시 씀(방침에 그대로 적음)");
  assert.match(store, /type LocRecord = \{ mode: "off" \| "denied"; at: number \};/, "v3 = 쓰지 않기 · 거절과 그때만");
  assert.match(store, /window\.localStorage\.setItem\(LOC_V3/, "v3 는 이 브라우저(localStorage)");
  assert.match(store, /writeHere\(\{ mode: "found"[^\n]*\n\s*writeLocRecord\(null\);/, "현재 위치를 다시 찾으면 v3 지움");
  assert.match(store, /const STORAGE_KEY = HOME_KEY;/, "내 동네 키");
  assert.match(store, /window\.localStorage\.setItem\(STORAGE_KEY, key\)/, "내 동네는 이 브라우저(localStorage)");
  assert.match(store, /export function adoptRegion/, "회원의 가입 동네를 내 동네로");
  assert.match(store, /value\?\.mode === "found"[^\n]*\n\s*window\.localStorage\.setItem\(STORAGE_KEY, value\.key\);/, "예전 판에서 찾아 둔 시·군·구를 내 동네로 옮김");
  assert.match(store, /window\.sessionStorage\.setItem\(VIEW_KEY, view\)/, "보기는 이 탭(sessionStorage)");
  assert.match(store, /export function setHome[\s\S]*?writeView\(null\);/, "동네를 고르면 보기 지움");
  assert.match(chip, /window\.sessionStorage\.setItem\(ASKED_KEY, "1"\)/, "확인 띠는 이 탭(sessionStorage)");
  for (const text of [
    "약 100m로 줄인 점은 **이 탭에만 30분**", "서버(회원)에는 **시·군·구만**", "그 점의 시·군·구와 찾은 때, 또는 이 탭에서 거절한 것",
    "탭을 닫거나 [위치 쓰지 않기]를 누르거나 브라우저 위치 허락을 끄거나 로그아웃할 때(점은 30분이 지나면 쓰지 않음)", "현재 위치를 다시 찾거나 로그아웃하거나 사이트 데이터를 지울 때",
    "내 동네 없이 현재 위치로 보다가 [위치 쓰지 않기]를 누를 때 보던 곳", "회원의 가입 동네",
    "허락을 끄면 이 탭에 둔 점도 지움 · 허락 상태를 알려 주지 않는 브라우저에서는 다음에 위치를 새로 찾을 때",
  ]) assert.ok(privacy.includes(text), `privacy: ${text}`);
  for (const text of ["약 100m로 줄인 점은 이 탭에만 30분", "허락을 끄면 이 탭에 둔 점도 지움"]) assert.ok(location.includes(text), `location: ${text}`);

  // 위치를 묻는 버튼: 방침에 적은 이름이 화면에 그대로 있다(화면을 열 때는 묻지 않음 — 스위치 꺼짐).
  const buttons = {
    "현재 위치로 찾기": "../components/region/RegionPicker.tsx", "내 위치로 찾기": "../components/region/LocateChip.tsx",
    "내 위치 켜기": "../app/places/PlacesBrowser.tsx", "내 위치 확인하기": "../components/welcome/ProfileStep.tsx",
    "내 주변": "../app/races/RacesBrowser.tsx", "위치 쓰지 않기": "../components/region/LocateChip.tsx",
  };
  for (const [label, path] of Object.entries(buttons)) {
    assert.ok((await read(path)).includes(label), `화면에 ${label}`);
    assert.ok(privacy.includes(`[${label}]`), `privacy: [${label}]`);
  }
  for (const [name, text] of [["privacy", privacy], ["location", location]]) {
    for (const old of ["시·군·구 이름만", "보내거나 저장·기록하지 않음", "보내거나 저장하지 않음", "[내 위치로 찾기]를 누를 때만", "처음 물을 때 이 약관을 함께 보여 줌", "찾은 시·군·구 이름은 이 브라우저에"]) assert.ok(!text.includes(old), `${name} 옛 말: ${old}`);
    // loc.auto(쪽을 열 때 묻지 않고 한 번 · 동 이름 · 새 키)는 공지 30일 뒤 켜는 날에만 방침에 넣는다.
    for (const later of ["물음창 없이 한 번", "robom:region:dong:v1", "robom:loc:terms", "robom:loc:auto", "시·군·구·동"]) assert.ok(!text.includes(later), `${name}: loc.auto 글은 켜는 날까지 없음 — ${later}`);
  }
  // 첫 기록 때 위치 약관 동의 문장은 그대로(⑲ 동의 한 번은 앱이 나간 날 — 저장소 밖 POLICY_ON_DB_APPLY.md ⑲-4).
  assert.ok(privacy.includes("처음 기록할 때 위치기반서비스 약관 동의를 따로 받음"), "앱 첫 기록 위치 약관 동의 그대로");
  // 게시판(board.enabled 꺼짐 · 운영 DB 전) · 정모 핀 "눈에 띄는 것"(pin_hint 운영 DB 전)은 아직 쓰지 않는다.
  const terms = JSON.stringify(TERMS);
  for (const [name, text] of [["privacy", privacy], ["terms", terms], ["location", location]]) {
    for (const notYet of ["게시판", "베스트", "말머리", "눈에 띄는 것"]) assert.ok(!text.includes(notYet), `${name}: 아직 안 켠 ⑲ — ${notYet}`);
  }
});
