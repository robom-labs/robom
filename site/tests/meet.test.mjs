// 모임(/meet/)·톡방 목록(/meet/chat/)·방 창(/meet/chat/room/) 렌더 결과 계약(§55): 맨 위 내 위치 줄, 배치(내 동네 → 가까운 곳 → 전국),
// 행정 순서 시·도, 산호 주 버튼 1개, 러닝 온도는 모임·톡방에서만(레벨과 나란히 두지 않음), 톡방 목록(카톡처럼)과 방 창의 거른 말·전화번호 가림.
import assert from "node:assert/strict";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `meet-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function render(path) {
  const { default: worker } = await workerModule;
  return worker.fetch(
    new Request(`https://robom.kr${path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
const visibleHtml = (html) => html.replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "");
const textOf = (html) => visibleHtml(html).replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const count = (haystack, needle) => haystack.split(needle).length - 1;
const ADMIN_ORDER = ["부산", "대구", "인천", "대전", "울산", "세종", "경기", "강원", "충북", "충남", "전북", "전남광주", "경북", "경남", "제주"];
const FORBIDDEN = ["맛보기", "가오픈", "무료 체험", "곧 열려요", "Lv."];

test("모임: 미리 보기 틀, 내 동네 → 가까운 곳 → 전국, 산호 '참석해요' 하나", async () => {
  const response = await render("/meet/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  const text = textOf(html);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(visible, /class="sh-preview"/);
  assert.match(text, /예시 러너의 화면 · 앱에서 달리면 내 기록으로/);
  assert.match(visible, /<h1[^>]*>모임<\/h1>/);
  assert.equal(count(visible, "<h1"), 1);
  // 맨 위 내 위치 줄(§55): 기준 동네 + 바꾸기(동네 고르기 창). 손님은 예시 동네.
  assert.ok(visible.indexOf('class="mt-where"') < visible.indexOf("<h1"), "내 위치 줄이 제목 위");
  assert.match(text, /서울 마포구 기준 예시 동네 · 가까운 정모 먼저 바꾸기/);
  assert.match(text, /이번 주 내 동네 정모 4 · 가까운 곳 \d+/);
  // 톡방은 머리줄 버튼(안 읽은 톡 16)으로 따로.
  assert.match(visible, /<a class="[^"]*mt-chatbtn"[^>]*href="\/meet\/chat\/"|<a href="\/meet\/chat\/"[^>]*class="[^"]*mt-chatbtn"/);
  assert.match(visible, /aria-label="안 읽은 톡 16"/);

  // 탭은 정모·피드 둘(장소는 러닝 코스로, 톡방은 따로).
  const tabs = visible.slice(visible.indexOf('class="mt-tabs"'), visible.indexOf("</nav>", visible.indexOf('class="mt-tabs"')));
  for (const label of ["정모", "피드"]) assert.ok(tabs.includes(label), `탭 ${label}`);
  for (const label of ["톡방", "장소"]) assert.ok(!tabs.includes(label), `탭 ${label} 없음`);

  // 배치 순서와 비 칩.
  const order = ["mt-local", "mt-near", "mt-nation"].map((id) => visible.indexOf(`id="${id}"`));
  assert.ok(order.every((at) => at > 0) && order[0] < order[1] && order[1] < order[2], `순서 ${order}`);
  const local = visible.slice(order[0], order[1]);
  assert.equal(count(local, 'class="mt-card"'), 4, "내 동네 정모 4개");
  assert.match(local, /class="mt-rain"/, "내 동네 정모 비 칩");
  // 정모 시각 예보 칩(§15-18): 목요일 저녁(4일 뒤, 중기예보)은 확률만 + "양은 3일 전부터", 오늘 새벽은 "비 10%"(회색).
  assert.match(text, /비 60% 양은 3일 전부터/);
  assert.match(local, /class="mt-fc"[^>]*>(?:<svg[\s\S]*?<\/svg>)?비 10%/);
  // 정모 날짜(§15-7): 큰 "토 오전 7:00" + 작은 "12월 12일 · 6일 뒤"(미리 보기 오늘 12월 6일), 오늘·내일은 말로.
  // QA 1: 미리 보기 오늘은 12월 6일(일) — 그날 정모는 "내일"이 아니라 "오늘".
  assert.match(text, /오늘 오전 7:00 12월 6일 \(일\)/);
  assert.match(text, /목 저녁 8:00 12월 10일 · 4일 뒤/);
  assert.match(text, /토 오전 7:00 12월 12일 · 6일 뒤/);
  // 안전·조건(§15-5): 만 19세 이상, 정모 최소 3명·4~30명, 톡방 3개·운영 1개, 1:1 대화 없음. 미리 보기 화면 상태 칸은 손님 화면에 없음(§15-22 A, 주소로만).
  // 처음 기간에는 정모 열기 온도 조건 없음(meet.create_min_temp 꺼짐).
  assert.doesNotMatch(text, /러닝 온도 38° · 최소/);
  // 러닝 온도(§15-12): 원장으로 계산한 38.2°, 색 구간 한 단어, 왜 바뀌었나.
  for (const line of ["따뜻 구간 · 38.0~41.9°", "왜 바뀌었나", "하루 최대 +0.6 · 칭찬 30일 1번 · 제재 중 안 오름"]) assert.ok(text.includes(line), line);
  for (const line of ["만 19세 이상", "최소 3명 · 4~30명", "네이버 지도 공공장소 · 05:00~22:00", "3개 · 프리미엄 30개", "1개 · 프리미엄 5개", "1:1 대화 없음"]) assert.ok(text.includes(line), line);
  // v2 8 1차(3-1 C): 모임 규칙은 19세 한 줄만 보이고 나머지는 ⓘ 안(누르기 전 hidden). 러닝 온도 규칙도 ⓘ.
  const rules = visible.slice(visible.indexOf('id="mt-rules-h"'), visible.indexOf("</section>", visible.indexOf('id="mt-rules-h"')));
  assert.match(rules, /aria-label="모임 규칙 더 보기"/);
  assert.match(rules, /class="idot-body mt-rulemore" hidden=""/);
  assert.equal(count(rules.slice(rules.indexOf('class="mt-rulelist"')), "<li"), 1, "보이는 규칙은 19세 한 줄");
  assert.doesNotMatch(text, /3명 이상 방만/);
  // 손님 미리 보기 정모는 "예시" 꼬리표, 저장 안 되는 "생기면 알림" · 피드 "글쓰기" 없음.
  assert.ok(count(visible, "mt-chip--sample") >= 4, "예시 꼬리표");
  assert.doesNotMatch(text, /생기면 알림/);
  assert.ok(!text.includes("미리 보기 화면"), "미리 보기 화면 상태 칸 없음");

  // 산호 채움은 고른 정모의 "참석해요" 하나. 목록은 테두리 "참석", 참석한 정모는 "참석함".
  assert.equal(count(visible, "ui-btn--primary"), 1, "산호 주 버튼 1개");
  assert.match(visible, /ui-btn--primary"[^>]*>참석해요</);
  assert.ok(count(visible, "mt-att\"") >= 8, "흰 바탕 산호 테두리 참석");
  assert.match(visible, /mt-att mt-att--on/);
  assert.match(text, /참석함/);

  // 고른 정모: 진짜 장소 지도·연 사람 온도.
  const pick = visible.slice(visible.indexOf('id="mt-pick-h"'), visible.indexOf('id="mt-rooms-h"'));
  assert.match(pick, /role="img" aria-label="망원한강공원 망원나들목 앞 위치 그림 지도 \(위도 37\.555, 경도 126\.896\)"/);
  assert.match(pick, /href="https:\/\/map\.naver\.com\/p\/search\//);
  assert.match(pick, /href="\/places\/seoul\/mangwon-hangang\/"[^>]*>(?:<svg[\s\S]*?<\/svg>)?이 코스 보기</, "정모 장소 → 러닝 코스 상세(§55)");
  assert.match(pick, /class="mt-temp"/);

  // 전국 시·도 칩은 행정 순서(서울부터), 지방 방이 있다.
  const sidoGroup = visible.slice(visible.indexOf('aria-label="시·도 고르기"'));
  const chips = [...sidoGroup.slice(0, sidoGroup.indexOf("</div>")).matchAll(/>([가-힣]+)(?:<!-- -->)? <small>/g)].map((match) => match[1]);
  // v2 8 1차(3-1 B-5): 0개 시·도는 접고(고른 칩만 남김) 남은 칩은 행정 순서 그대로.
  const sidoOrder = ["전체", "서울", ...ADMIN_ORDER];
  assert.equal(chips[0], "전체");
  assert.ok(chips.length >= 2 && chips.every((name, index) => sidoOrder.includes(name) && (index === 0 || sidoOrder.indexOf(chips[index - 1]) < sidoOrder.indexOf(name))), `시·도 행정 순서 ${chips}`);
  const chipCounts = [...sidoGroup.slice(0, sidoGroup.indexOf("</div>")).matchAll(/<small>(\d+)<\/small>/g)].map((match) => Number(match[1]));
  assert.equal(chipCounts.length, chips.length);
  assert.ok(chipCounts.slice(1).every((n) => n >= 1), "보이는 시·도 칩은 1개 이상");
  assert.equal(chipCounts.slice(1).reduce((sum, n) => sum + n, 0), chipCounts[0], "빠진 시·도 없음(합 = 전체)");
  for (const where of ["부산 수영구", "대구 수성구", "전남광주 서구", "전북 전주시", "대전 유성구", "제주 제주시", "강원 춘천시"]) assert.ok(text.includes(where), `지방 정모 ${where}`);
  assert.doesNotMatch(sidoGroup.slice(0, sidoGroup.indexOf("</div>")), /data-zero/, "0개 지역은 접힘");

  // 내 톡방 한도·모임에서 보이는 나(온도 크게, 36.5° 시작).
  assert.match(text, /사전 체험 톡방 참여 2 \/ 3개/);
  assert.match(text, /운영 0 \/ 1개/);
  assert.match(text, /빈자리 1개 · 톡방 찾기/);
  assert.match(text, /러닝 온도 38\.2°/);
  assert.match(text, /처음 36\.5°/);
  for (const word of FORBIDDEN) assert.ok(!text.includes(word), `금지 말 ${word}`);
});

test("톡방 목록: 카톡 채팅 목록처럼 내 톡방 · 방 찾기, 주 버튼은 방 만들기 하나", async () => {
  const response = await render("/meet/chat/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  const text = textOf(html);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/robom\.kr\/meet\/chat\/"/);
  assert.match(visible, /class="sh-preview"/);
  assert.match(visible, /<h1[^>]*>톡방<\/h1>/);
  assert.equal(count(visible, "<h1"), 1);
  assert.match(text, /서울 마포구 기준 예시 동네 · 가까운 방 먼저 바꾸기/);
  // v2 8 1차(3-1 C): 머리 설명 줄은 지움 — 안 읽은 수는 "내 톡방" 탭 배지, 참여·운영은 아래 한도 막대.
  assert.doesNotMatch(visible.slice(visible.indexOf('class="mc-head"'), visible.indexOf('class="mc-list"')), /ui-head-meta/);
  assert.match(visible, /aria-label="안 읽은 톡 16"/);
  assert.doesNotMatch(text, /생기면 알림/);
  assert.match(visible, /<a [^>]*href="\/meet\/"[^>]*>(?:<svg[\s\S]*?<\/svg>)?정모·피드<\/a>/, "정모·피드로 가는 길");
  assert.equal(count(visible, "ui-btn--primary"), 1, "산호 주 버튼 1개");
  assert.match(visible, /ui-btn--primary"[^>]*>(?:<svg[\s\S]*?<\/svg>)?방 만들기</);
  // 목록에는 대화·방 정보 칸이 없고, 방마다 줄 하나(안 읽은 수 · 마지막 말).
  for (const cls of ["mc-chat", "mc-info", "mc-input"]) assert.ok(!visible.includes(`class="${cls}"`), `${cls} 없음`);
  assert.equal(count(visible, 'class="mc-chatrow"'), 2, "내 톡방 2개");
  assert.match(visible, /href="\/meet\/chat\/room\/\?room=mapo-hangang"/, "방은 따로 뜨는 창 주소");
  assert.match(visible, /aria-label="마포 한강 러너 열기 · 안 읽은 톡 12"/);
  assert.match(text, /사전 체험 톡방 참여 2 \/ 3개/);
  assert.match(text, /빈자리 1개 내 주변 방 찾기/);
  // 옛 프리미엄 상한(참여 10 · 운영 2)은 어디에도 없음.
  assert.doesNotMatch(text, /프리미엄 (참여 )?10\b|운영 2\b|프리미엄 2개|프리미엄 10개/);
  assert.doesNotMatch(text, /1:1 대화하기|개인 메시지|DM 보내기/);
  for (const word of [...FORBIDDEN, "ㅅㅂ", "씨발"]) assert.ok(!text.includes(word), `금지 말 ${word}`);
});

test("방 창: 공통 틀 없이 대화 · 방 정보 서랍, 주 버튼은 보내기 하나", async () => {
  const response = await render("/meet/chat/room/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  const text = textOf(html);
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.ok(!visible.includes('class="sh-side"'), "공통 틀 없음");
  assert.match(visible, /class="mc-win"/);
  for (const cls of ["mc-chat", "mc-info"]) assert.match(visible, new RegExp(`class="${cls}[" ]`), cls);
  assert.equal(count(visible, "ui-btn--primary"), 1, "산호 주 버튼 1개");
  assert.match(visible, /ui-btn--primary mc-send"[^>]*>.*?보내기</);
  assert.match(visible, /id="mc-room-name"[^>]*>마포 한강 러너</);

  // 날짜 구분, 다음 정모 고정 띠(테두리 참석해요), 정모 카드, 거른 말, 전화번호 가림, 입력창.
  assert.ok(count(visible, 'class="mc-day"') >= 2, "날짜 구분");
  // 미리 보기 시계(12월 6일 일요일) 기준: 그저께 · 어제.
  assert.match(text, /12월 4일 금요일/);
  assert.match(text, /어제 · 12월 5일 토요일/);
  assert.match(visible, /class="mc-pin"/);
  assert.match(visible, /class="ui-btn ui-btn--sm mt-att"[^>]*>참석해요</);
  assert.match(text, /정모 공지/);
  assert.match(text, /거른 말이 있어 가렸어요/);
  assert.match(text, /010-\*\*\*\*-\*\*\*\*/);
  assert.match(text, /연락처 가림 · 전화번호/);
  assert.match(text, /링크 가림/);
  assert.match(text, /연락처 가림 · 링크/);
  assert.doesNotMatch(visible, /01[016789]-?\d{3,4}-?\d{4}/, "전화번호 그대로 나오지 않음");
  assert.match(visible, /<input id="mc-input"/);
  assert.match(visible, /로봄 마포 러너|마포 한강 러너/);

  // 방 정보(서랍): 다음 정모 지도, 멤버 온도, 신고·나가기. 공통 규칙 3줄은 들어갈 때 한 번(동의 창), 저장 안 되는 알림 스위치 · 첨부 단추는 없음(v2 8 1차).
  const info = visible.slice(visible.indexOf('class="mc-info'));
  assert.match(info, /role="img" aria-label="망원한강공원/);
  assert.equal(count(info, 'class="mc-rule-ic"'), 0);
  assert.ok(count(info, 'class="mt-temp"') >= 4, "멤버 러닝 온도");
  assert.equal(count(info, 'role="switch"'), 0);
  assert.equal(count(visible, 'class="mc-attach"'), 0, "사진·코스·정모·투표 단추(새 앱 알림) 없음");
  assert.match(info, /신고하기/);
  assert.match(info, /나가기/);
  assert.doesNotMatch(text, /1:1 대화하기|개인 메시지|DM 보내기/);
  for (const word of [...FORBIDDEN, "ㅅㅂ", "씨발"]) assert.ok(!text.includes(word), `금지 말 ${word}`);
});
