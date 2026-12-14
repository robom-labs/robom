// 장소·프리미엄·고객센터·환불·계정 지우기·없는 주소 쪽의 렌더 결과를 검증한다(s4-misc 담당 쪽 전용 시험).
// 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 빌드를 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
// ㉒ 22-W0: 여는 단계(open · paid)를 빌드와 같은 값으로 읽어 두 갈래를 다 지킨다.
import { premiumVisible } from "../scripts/site-routes.mjs";
import { findForbidden, visibleParts } from "../scripts/lib/open-scan.mjs";

const workerPath = (path) => (path === "/" ? "/" : path.replace(/\/$/, ""));
const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `misc-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(routePath) {
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${workerPath(routePath)}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
const visibleHtml = (html) => html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "");
const page = async (path) => visibleHtml(await (await render(path)).text());
const count = (html, needle) => html.split(needle).length - 1;
/** 산호색 주 버튼(채움) 수. 휴대폰 아래 고정 버튼은 같은 행동의 반복이라 따로 센다. */
const primaries = (html) => count(html, "ui-btn--primary");

const SIDO_ORDER = ["서울", "부산", "대구", "인천", "대전", "울산", "세종", "경기", "강원", "충북", "충남", "전북", "전남광주", "경북", "경남", "제주"];
/** 명사형 말투(§15-2): 늘인 설명 문장 금지. */
const WORDY = [/입니다/, /할 수 있어요/, /볼 수 있어요/, /해 드려요/, /알려 드려요/];
const FORBIDDEN = ["1월 오픈", "1월 1일", "12월 31일", "1월 31일", "맛보기", "가오픈", "곧 열려요", "열리면 알림", "무료 체험", "7일 무료", "월 9,900원"];

test("장소: 지역 바로가기는 전국 + 16개 시·도 행정 순서, 코랄 버튼 없이 시작, 아래 작은 글(후기 준비 중·자료 기준일) 없음", async () => {
  const html = await page("/places/");
  assert.match(html, /<h1[^>]*>러닝 코스<\/h1>/, "화면 이름은 러닝 코스(주소 /places/ 그대로)");
  assert.doesNotMatch(visibleHtml(html), /좋은 장소/, "예전 이름 없음");
  assert.ok(!html.includes("달리기 좋은 곳"), "옛 제목 없음");
  const strip = html.slice(html.indexOf('aria-label="지역 바로가기"'));
  const names = [...strip.matchAll(/<button[^>]*class="pl-region"[^>]*><b>([^<]+)<\/b>/g)].map((match) => match[1]).slice(0, 17);
  assert.deepEqual(names, ["전국", ...SIDO_ORDER]);
  // §54: "후기·별점 준비 중"·자료 기준일 같은 아래 작은 글은 설정 맨 아래 "자료 안내"로 옮겼다.
  assert.doesNotMatch(visibleHtml(html), /후기·별점 준비 중|자료 기준일|장소 알려 주기/, "아래 작은 글 없음");
  // 서버 렌더(위치·동네를 모름)는 서울 근처 코스부터 보여 주되, 사람이 정하지 않은 기준이라 거리 숫자는 찍지 않는다(§54 내 위치 먼저).
  assert.doesNotMatch(strip.slice(0, strip.indexOf("</div>")), /aria-pressed="true"/, "지역 칩은 아무것도 안 눌림");
  assert.match(visibleHtml(html), /서울 근처/);
  assert.match(visibleHtml(html), /내 위치 켜기/);
  assert.equal(count(html, 'class="pl-km"'), 0, "기준을 정하기 전 거리 없음");
  assert.equal(primaries(html), 0, "고른 장소 칸 전에는 코랄 없음");
  assert.ok(!/별점 \d|후기 \d+개|★/.test(html), "지어낸 별점·후기 수 없음");
});

test("시·도별 장소 쪽: 맨 위 지역 바로가기(전국 + 16), 지금 지역 표시, 아래 작은 글 없음", async () => {
  const html = await page("/places/busan/");
  const strip = html.slice(html.indexOf('aria-label="지역 바로가기"'));
  const names = [...strip.matchAll(/class="pl-region"[^>]*><b>([^<]+)<\/b>/g)].map((match) => match[1]).slice(0, 17);
  assert.deepEqual(names, ["전국", ...SIDO_ORDER]);
  assert.match(strip, /href="\/places\/busan\/"[^>]*aria-current="page"/);
  assert.doesNotMatch(visibleHtml(html), /후기·별점 준비 중|자료 기준일/, "아래 작은 글 없음");
  assert.match(html, /<h1[^>]*>부산 러닝 코스<\/h1>/);
  assert.doesNotMatch(visibleHtml(html), /좋은 장소/, "예전 이름 없음");
  assert.match(html, /href="\/places\/jeonnam-gwangju\/"/);
});

test("㉒ open: /premium/ · /refund/ = noindex + 곧바로 넘김 · 로봄 러너 + [오늘로 가기] 하나 · 글 · 값 0", { skip: premiumVisible && "paid 빌드" }, async () => {
  for (const [path, to] of [["/premium/", '"/today/"'], ["/refund/", '"/help/"']]) {
    const full = await (await render(path)).text();
    assert.match(full, /<meta name="robots" content="noindex, follow"/, `${path} noindex`);
    assert.match(full, /<title>로봄<\/title>/, `${path} 탭 제목`);
    assert.ok(full.includes("location.replace(") && full.includes(to), `${path} → ${to}`);
    const html = visibleHtml(full);
    assert.deepEqual(findForbidden(visibleParts(html)), [], `${path} 보이는 곳에 프리미엄 글 · 값 없음`);
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    assert.match(main, /<h1 class="lr-mark"><img[^>]*alt="로봄"/, `${path} 로봄 러너`);
    assert.equal(count(main, "<a "), 1, `${path} 누를 것 하나`);
    assert.match(main, /<a href="\/today\/" class="ui-btn ui-btn--primary ui-btn--lg">오늘로 가기<\/a>/, `${path} 오늘로 가기`);
    assert.equal(main.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), "오늘로 가기", `${path} 글 없음`);
    for (const word of ["준비 중", "곧 오픈", "결제", "환불"]) assert.ok(!main.includes(word), `${path}: ${word} 없음`);
  }
});

test("프리미엄: 사전 체험 문구·값 3장(한 달 → 1년 → 평생)·무료 › 프리미엄·결제 없음 한 줄·코랄 하나", { skip: !premiumVisible && "open 빌드(프리미엄 가림)" }, async () => {
  const html = await page("/premium/");
  for (const text of ["프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정", "지금은 결제 없음", "결제 방법은 정식 오픈 때 먼저 안내", "오픈하면 알림 받기", "무료 › 프리미엄", "창립 러너 평생", "첫 1,000명", "그 뒤 129,000원", "전액 환불", "자주 묻는 질문"]) assert.ok(html.includes(text), `premium: ${text}`);
  // v2 11a 1차(MASTER_PLAN_V2 3-15): 값 카드 3장이 왼쪽 → 오른쪽 한 달 → 1년 → 평생 순서.
  const order = [...html.matchAll(/class="pm-plan" data-plan="(\w+)"/g)].map((match) => match[1]);
  assert.deepEqual(order, ["monthly", "yearly", "lifetime"], "값 카드 순서");
  for (const price of ["11,900", "59,900", "99,000"]) assert.match(html, new RegExp(`<span class="num">${price}</span>`), price);
  // 비교 값은 계산한 것만(⑮): 한 달 × 12 = 142,800 · 1년 × 2 = 119,800.
  assert.match(html, /한 달 × 12 <s><span class="num">142,800<\/span>원<\/s>/);
  assert.match(html, /1년 × 2 <s><span class="num">119,800<\/span>원<\/s>/);
  // 웹에서 못 세는 숫자(남은 개수·처음 받는 개수·남은 자리)는 없다.
  for (const gone of ["남은 개수", "처음 받는 개수", "남은 자리", "pm-left", "pm-dots", "pm-life", "pm-taste"]) assert.ok(!html.includes(gone), `premium 지운 것: ${gone}`);
  // "결제 없음"은 맨 아래 한 줄 한 번(⑨ 합격선 1). "자동 결제 없음"(평생 카드 약속)은 다른 말이라 빼고 센다.
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  assert.equal(count(main.replaceAll("자동 결제 없음", ""), "결제 없음"), 1, "결제 없음 한 번");
  // 결제 버튼 없음: 버튼은 모두 [오픈하면 알림 받기]뿐.
  assert.doesNotMatch(html, /결제하기|구매하기|구독하기|지금 시작/, "결제 버튼 없음");
  // 무료 › 프리미엄(다른 것만): §15-20 한도.
  const perks = html.slice(html.indexOf('class="pm-perks"'));
  for (const [label, free, premium] of [["톡방 참여", "3개", "30개"], ["크루방 운영", "1개", "5개"], ["동시에 여는 정모", "3개", "7개"], ["진행 중 플랜", "1개", "5개"],
    ["장소 추가 요청", "2개", "5개"], ["대회 접수 알림", "3개", "30개"], ["내가 만든 훈련·루틴 저장", "3개씩", "100개씩"]]) {
    assert.match(perks, new RegExp(`<b>${label}</b><span><span class="pm-free">${free}</span>.*?<strong>${premium}</strong>`), label);
  }
  for (const label of ["코치 목소리", "프리미엄 훈련법", "러너 헬스 프로그램", "공유 카드 디자인"]) assert.match(perks, new RegExp(`<b>${label}</b>.*?<strong>전부</strong>`), label);
  assert.doesNotMatch(perks.slice(0, perks.indexOf("</section>")), /무제한|<strong>(10|2)개<\/strong>/, "프리미엄 칸에 옛 상한 10·2, 무제한 없음");
  // 코랄 채움: 1년 카드 1(PC) + 휴대폰 큰 버튼 1(처음 고른 1년, 같은 행동 — 폭마다 하나만 보임).
  assert.equal(primaries(html), 2);
  // 질문은 다 접힌 채.
  assert.equal(count(html, '<details class="ui-acc" open'), 0, "질문 다 접힘");
  for (const word of FORBIDDEN) assert.ok(!html.includes(word), `premium: ${word}`);
  // D-day 글은 어디에도 없다. 빌드가 붙이는 파일 이름(/assets/hooks-D-4s122M.js 같은 내용 해시)은 글이 아니라서 그 주소만 빼고 본다.
  assert.doesNotMatch(html.replace(/\/assets\/[\w.-]+\.(?:js|css|woff2|webp|png|svg)/g, "/assets/…"), /D-\d/);
});

test("고객센터: 찾기·분류·문의하기(메일 주소), 코랄 하나 · 위쪽 칩 줄 없음(§56)", async () => {
  const html = await page("/help/");
  // §56 H3: 찾기 칸 아래 "많이 찾는 말" 칩 줄은 왼쪽 분류와 겹쳐 뺌. 칩은 찾기 결과 0개일 때만(FAQ_KEYWORDS).
  assert.ok(!html.includes('aria-label="많이 찾는 말"'), "위쪽 많이 찾는 말 칩 줄 없음");
  const faqSrc = await readFile(new URL("../app/help/faq.ts", import.meta.url), "utf8");
  for (const word of ["환불", "워치", "해지", "플랜", "톡방", "탈퇴"]) assert.ok(new RegExp(`FAQ_KEYWORDS[^\\n]*"${word}"`).test(faqSrc), `결과 0개일 때 칩 ${word}`);
  // §47·§56: 앱은 이미 나와 있음 — "새 로봄 앱"·"준비 중 · 아직 Google Play에 없음" 말 없음.
  assert.doesNotMatch(faqSrc, /새 로봄 앱|아직 Google Play에 없음/, "고객센터 낡은 앱 말");
  for (const cat of ["많이 찾는", "전체", "계정·로그인", "기록·기기 연결", "훈련·플랜", ...(premiumVisible ? ["프리미엄·결제", "환불"] : []), "대회·장소", "모임·신고"]) assert.ok(html.includes(`<span>${cat}</span>`), `분류 ${cat}`);
  // ㉒ §65-3: open 단계에는 "프리미엄·결제" · "환불" 두 묶음 · 문의 종류 · 환불 카드가 없다.
  if (!premiumVisible) {
    for (const cat of ["프리미엄·결제", "환불"]) assert.ok(!html.includes(`<span>${cat}</span>`) && !html.includes(`<option>${cat}</option>`), `open: 분류 · 문의 종류 ${cat} 없음`);
    assert.deepEqual(findForbidden(visibleParts(html)), [], "open: 고객센터 보이는 곳에 프리미엄 글 · 값 없음");
    assert.ok(!html.includes('href="/refund/"') && !html.includes('href="/premium/"'), "open: /refund/ · /premium/ 링크 없음");
  }
  assert.ok(html.includes("hello.robom@gmail.com"));
  assert.ok(html.includes("답을 못 찾았나요?"));
  // 모임 안전(§15-5) 질문이 모임·신고 분류에 있다.
  const faq = await readFile(new URL("../app/help/faq.ts", import.meta.url), "utf8");
  for (const text of ["1:1 대화가 있나요?", "만 19세 이상", "3명 모이면 열림", "자동 가림", "경고 → 1일 → 3일 → 7일 → 30일 → 영구"]) assert.ok(faq.includes(text), `모임 안전: ${text}`);
  // §15-20: 톡방 무료 3 · 프리미엄 30, 크루방 운영 무료 1 · 프리미엄 5, 대회 알림 프리미엄 30.
  assert.ok(faq.includes("들어가는 톡방: 무료 3개 · 프리미엄 30개 · 운영하는 크루방: 무료 1개 · 프리미엄 5개."), "톡방·크루방 한도");
  assert.ok(faq.includes("무료 3개 · 프리미엄 30개 · 웹은"), "대회 알림 한도");
  assert.doesNotMatch(faq, /프리미엄 10개|프리미엄 2개|무제한/);
  assert.equal(primaries(html), 1, "코랄 문의하기 하나");
  for (const word of FORBIDDEN) assert.ok(!html.includes(word), `help: ${word}`);
  // 환불 카드: §2-1 "48시간" 길 없음, 7일 · 3영업일만(paid 에서만 보임).
  assert.ok(!html.includes("48시간"), "help: 48시간 문구 없음");
  if (premiumVisible) assert.ok(html.includes("결제 후 7일 안") && html.includes("3영업일 안 처리"), "help: 7일 전액 · 3영업일");
  else assert.ok(!html.includes('id="refund"'), "open: 환불 카드 없음");
});

test("환불·계정 지우기: 약관·처리방침과 같은 숫자(7일 전액 · 3영업일 · 보통 15분 안 삭제)", async () => {
  const refund = await page("/refund/");
  // ㉒: open 단계의 /refund/ 는 넘기는 화면(위 시험) · paid 는 예전 환불 안내.
  if (premiumVisible) for (const text of ["7일", "전액 환불", "3영업일 안", "지금 결제 없음"]) assert.ok(refund.includes(text), `refund: ${text}`);
  for (const old of ["48시간", "최종 문구 검토 중"]) assert.ok(!refund.includes(old), `refund 옛 말: ${old}`);
  const remove = await page("/account/delete/");
  for (const text of ["계정 지우기", "보통 15분 안 삭제", "되살리기 없음", 'href="/settings/"', "hello.robom@gmail.com"]) assert.ok(remove.includes(text), `account/delete: ${text}`);
  for (const old of ["30일 보관", "되돌리기", "최종 문구 검토 중"]) assert.ok(!remove.includes(old), `account/delete 옛 말: ${old}`);
  // ㉒ §65-3: open 단계에는 "프리미엄 정기 결제 … 따로 해지" 줄이 없다 · paid 는 그대로.
  assert.equal(remove.includes("프리미엄 정기 결제는 Google Play › 정기 결제에서 따로 해지"), premiumVisible, "account/delete 프리미엄 해지 줄");
  // 새 로봄 앱(Play 계정 삭제 신고)과 같은 말: 앱 경로 · 가입 방법은 운영에서 켜진 것만(웹 카카오·Google, 앱 이메일 · 네이버 꺼짐) · 계정 없는 앱 안내 없음 · 심박 없음.
  const removeMain = remove.slice(remove.indexOf("<main"), remove.indexOf("</main>"));
  for (const text of ["앱 › 내 계정 › 계정 지우기", "카카오·Google · 앱은 이메일도"]) assert.ok(removeMain.includes(text), `account/delete: ${text}`);
  for (const old of ["설정 › 계정 › 탈퇴", "지울 계정이 없", "대회 달력 앱", "계정 없음", "네이버", "심박"]) assert.ok(!removeMain.includes(old), `account/delete 옛 말: ${old}`);
});

test("로봄 앱 개인정보처리방침(/privacy/runningbom/): 새 앱 계정 · 위치는 휴대폰 안 · 헬스 커넥트 읽기만 · 계정 지우기 링크", async () => {
  const html = await page("/privacy/runningbom/");
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  assert.match(main, /<h1[^>]*>로봄 앱 개인정보처리방침<\/h1>/);
  assert.match(main, /<article class="legal-page" data-copy="legal">/, "법 문구 칸 표시");
  for (const text of ["카카오, Google, 이메일", "이메일, 닉네임, 계정 번호", "백그라운드 위치 권한은 요청하지 않습니다", "로봄 서버로 보내지 않습니다", "헬스 커넥트", "심박수는 읽지 않으며", "제3자에게 제공하지 않습니다", 'href="/account/delete/"', "hello.robom@gmail.com"]) assert.ok(main.includes(text), `privacy/runningbom: ${text}`);
  for (const old of ["회원 계정은 운영하지 않습니다", "러닝봄 개인정보처리방침"]) assert.ok(!main.includes(old), `privacy/runningbom 옛 말: ${old}`);
});

test("없는 주소: 찾기, 뒤로, 오늘로 가기(코랄), 대회", async () => {
  const response = await render("/zzz-misc-nope");
  assert.equal(response.status, 404);
  const html = visibleHtml(await response.text());
  assert.ok(html.includes("길을 잘못 들었어요"));
  assert.ok(html.includes("대회·장소·훈련 찾기"), "찾기");
  assert.ok(html.includes(">뒤로<"), "뒤로");
  assert.match(html, /<a href="\/today\/" class="ui-btn ui-btn--primary ui-btn--lg"/);
  assert.match(html, /href="\/races\/"/);
});

test("명사형 말투: 담당 쪽에 늘인 설명 문장이 없다", async () => {
  for (const path of ["/places/", "/places/busan/", "/premium/", "/help/", "/refund/", "/account/delete/"]) {
    const full = await page(path);
    // 틀(메뉴·바닥글)은 다른 담당 몫이라 본문(main)만 본다.
    const html = full.slice(full.indexOf("<main"), full.indexOf("</main>")).replace(/<[^>]+>/g, " ");
    for (const pattern of WORDY) assert.doesNotMatch(html, pattern, `${path}: ${pattern}`);
  }
});

test("상태 부품: 오류 쪽·인터넷 끊김 띠가 있고, 서비스워커는 여전히 스스로 지운다(오프라인 쪽 없음)", async () => {
  const error = await readFile(new URL("../app/error.tsx", import.meta.url), "utf8");
  assert.match(error, /다시 시도/);
  const band = await readFile(new URL("../components/states/States.tsx", import.meta.url), "utf8");
  assert.match(band, /인터넷이 끊겼어요/);
  const sw = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");
  assert.match(sw, /registration\.unregister\(\)/, "PWA 캐시가 없어 오프라인 쪽을 따로 두지 않는다");
});
