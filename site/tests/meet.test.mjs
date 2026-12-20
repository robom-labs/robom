// 모임(/meet/ — ⑲ 정모 찾기)·톡방 목록(/meet/chat/)·방 창(/meet/chat/room/) 렌더 결과 계약: 정모 제목 + 기준 칩, 거르기 6 · 가까운 순 카드,
// 산호 주 버튼 1개, 러닝 온도는 모임·톡방에서만(레벨과 나란히 두지 않음), 톡방 목록(카톡처럼)과 방 창의 거른 말·전화번호 가림.
import assert from "node:assert/strict";
import test from "node:test";
import { premiumVisible } from "../scripts/site-routes.mjs";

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
const FORBIDDEN = ["맛보기", "가오픈", "무료 체험", "곧 열려요", "Lv."];

test("모임: 정모 찾기(⑲ 19-M1) — 제목 정모 + 기준 칩, 가까운 순 카드, 거르기 6, 목록 | 지도, 산호 '정모 열기' 하나", async () => {
  const response = await render("/meet/");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = visibleHtml(html);
  const text = textOf(html);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.match(visible, /class="sh-preview"/);
  assert.match(text, /예시 러너의 화면 · 앱에서 달리면 내 기록으로/);
  assert.match(visible, /<h1[^>]*>정모<\/h1>/);
  assert.equal(count(visible, "<h1"), 1);
  // 기준 칩(📍 동네 → 동네 고르기 창). 손님 미리 보기는 예시 동네.
  assert.match(visible, /aria-label="기준 서울 마포구 · 바꾸기"/);
  // 탭은 정모 · 피드 둘(톡방은 아래 "내 톡방" 칸 · 톡방 목록).
  const tabs = visible.slice(visible.indexOf('class="mt-tabs"'), visible.indexOf("</nav>", visible.indexOf('class="mt-tabs"')));
  for (const label of ["정모", "피드"]) assert.ok(tabs.includes(label), `탭 ${label}`);
  for (const label of ["톡방", "장소"]) assert.ok(!tabs.includes(label), `탭 ${label} 없음`);
  // 거르기 6 칩(62-5 나): 요일 · 시간대 · 페이스 · 거리 · 반경 · 초보 환영. "처음 환영"은 0번(62-14 ④).
  const chipRow = visible.slice(visible.indexOf('aria-label="정모 거르기"'), visible.indexOf("</div>", visible.indexOf('aria-label="정모 거르기"')));
  assert.equal(count(chipRow, 'class="mf-fchip"'), 6, "거르기 6");
  for (const label of ["요일", "시간대", "페이스", "거리", "반경", "초보 환영"]) assert.ok(chipRow.includes(label), `거르기 ${label}`);
  assert.ok(!text.includes("처음 환영"), "처음 환영 0");
  // 목록 | 지도 · 가까운 순.
  assert.match(visible, /role="group" aria-label="보기"/);
  assert.match(text, /가까운 순/);
  // 카드: 날짜 칸(오늘 · 내일 · 요일 날짜) · 오전/오후 시각 · 장소 · 길찾기(네이버 지도 길찾기, 핀 자리) · 예시 꼬리표.
  // 아래 칸은 class="mt-below mt-side" — 앞부분으로 찾고, 두 경계가 다 있어야 목록 칸만 잘린다(없으면 문서 끝까지 잘려 규칙 칸 "22:00" 이 섞임).
  const listStart = visible.indexOf('class="mf-cards"');
  const listEnd = visible.indexOf('class="mt-below', listStart);
  assert.ok(listStart >= 0 && listEnd > listStart, "정모 카드 칸 · 아래 칸 경계");
  const list = visible.slice(listStart, listEnd);
  assert.ok(count(list, 'class="mf-card"') >= 6, "정모 카드");
  assert.match(list, /class="mf-date"/);
  assert.match(list, /data-weekend="true"/);
  assert.match(textOf(list), /(오전|오후|낮|밤) \d{1,2}:\d{2}/);
  assert.doesNotMatch(textOf(list), /\b(1[3-9]|2[0-3]):[0-5]\d\b/, "24시 표기 0");
  assert.match(list, /class="mf-way" href="https:\/\/map\.naver\.com\/p\/directions\//);
  assert.ok(count(list, "mf-tag--sample") >= 6, "예시 꼬리표");
  assert.doesNotMatch(text, /생기면 알림/);
  assert.ok(!text.includes("미리 보기 화면"), "미리 보기 화면 상태 칸 없음");
  // 산호 채움은 머리줄 "정모 열기" 하나(참석은 상세 시트).
  assert.equal(count(visible, "ui-btn--primary"), 1, "산호 주 버튼 1개");
  assert.match(visible, /ui-btn--primary"[^>]*>(?:<svg[\s\S]*?<\/svg>)?정모 열기</);
  // 아래 칸: 내 톡방(안 읽은 톡 16) · 모임에서 보이는 나 · 모임 규칙(19세 한 줄만 보임).
  assert.match(visible, /aria-label="안 읽은 톡 16"/);
  const rules = visible.slice(visible.indexOf('id="mt-rules-h"'), visible.indexOf("</section>", visible.indexOf('id="mt-rules-h"')));
  assert.match(rules, /aria-label="모임 규칙 더 보기"/);
  assert.match(rules, /class="idot-body mt-rulemore" hidden=""/);
  assert.equal(count(rules.slice(rules.indexOf('class="mt-rulelist"')), "<li"), 1, "보이는 규칙은 19세 한 줄");
  for (const line of ["만 19세 이상", "최소 3명 · 4~30명", "네이버 지도 공공장소 · 05:00~22:00", ...(premiumVisible ? ["3개 · 프리미엄 30개", "1개 · 프리미엄 5개"] : ["톡방 참여 3개", "크루방 운영 1개"]), "1:1 대화 없음"]) assert.ok(text.includes(line), line);
  assert.doesNotMatch(text, /러닝 온도 38° · 최소/);
  for (const line of ["따뜻 구간 · 38.0~41.9°", "왜 바뀌었나", "하루 최대 +0.6 · 칭찬 30일 1번 · 제재 중 안 오름"]) assert.ok(text.includes(line), line);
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
