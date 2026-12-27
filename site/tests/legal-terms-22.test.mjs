// ㉒ 22-L1 이용약관 고침(REVISION §65-5): 제11조(이용 요금과 한도) 6항 · 제7장 뺌 · 조 번호 당김 · /refund/ 링크 뺌 · 알린 날 + 7일 시행.
// 빌드 없이 data/legal.ts 를 바로 읽어요.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  LEGAL_VERSION, TERMS, TERMS_22, TERMS_22_CHANGES, TERMS_22_NOTICE, TERMS_22_NOTICE_POSTED, TERMS_22_VERSION, TERMS_PREV, TERMS_V1, terms22, termsNotice,
} from "../data/legal.ts";
import { OPEN_FORBIDDEN } from "../scripts/lib/open-scan.mjs";
import { kstToday, prevFoldWord } from "../app/terms/fold-label.ts";

const DAY = 86_400_000;
/** 화면에 보이는 글(변호사 메모 review 는 초안에만 나와서 뺌). */
const visibleText = (doc) => [doc.title, doc.lead, doc.description, `시행일 ${doc.effective} · 판 ${doc.version}`, ...doc.sections.flatMap((section) => [
  section.title,
  ...section.blocks.flatMap((block) => (block.kind === "list" ? block.items : block.kind === "table" ? [block.caption, ...block.table.head, ...block.table.rows.flat()] : [block.text])),
])];
const POSTED = "2026-12-20";
const announced = terms22(termsNotice(POSTED));

test("알린 날(TERMS_22_NOTICE_POSTED = 2026-12-14): 약관 화면은 새 약관 · 시행 2026년 12월 21일 · 접힘에 지금 약관", () => {
  assert.equal(TERMS_22_NOTICE_POSTED, "2026-12-14", "이 공지가 main 에 올라간 날");
  assert.deepEqual(TERMS_22_NOTICE, { title: "이용약관이 바뀌어요", posted: "2026-12-14", effective: "2026-12-21", prevUntil: "2026-12-20" });
  assert.equal(TERMS, TERMS_22, "본문 = 새 약관");
  assert.equal(TERMS_PREV, TERMS_V1, "접힘 = 지금 약관");
  assert.equal(TERMS.version, TERMS_22_VERSION);
  assert.equal(TERMS.effective, "2026년 12월 21일");
  assert.equal(TERMS_PREV.version, LEGAL_VERSION);
  const t1 = JSON.stringify(TERMS.sections.find((section) => section.id === "t1").blocks);
  assert.ok(t1.includes("**[공지 2026년 12월 14일] 이용약관이 바뀌어요** — 시행 2026년 12월 21일."), "알림 글");
  assert.ok(t1.includes("2026년 12월 20일까지는 바뀌기 전 약관"), "그 전날까지는 바뀌기 전 약관");
  assert.ok(t1.includes("고친 곳 나란히 보기"), "나란히 보기");
  // 지금 약관(접힘)에는 알림 · 나란히 보기가 붙지 않아요.
  const prevJson = JSON.stringify(TERMS_PREV);
  for (const word of ["바뀌어요", "고친 곳 나란히 보기", "[공지"]) assert.ok(!prevJson.includes(word), `${TERMS_PREV.version}: ${word} 없음`);
  const source = readFileSync(new URL("../data/legal.ts", import.meta.url), "utf8");
  assert.match(source, /TODO\(notice-day\)[^\n]*\n\s*export const TERMS_22_NOTICE_POSTED: string \| null = "2026-12-14";/, "날짜는 한 곳(TODO(notice-day) 바로 아래)에서만");
});

test("알리지 않았을 때(순수 함수에 null): 알림 없음 · 시행일은 아직 정하지 않음", () => {
  assert.equal(termsNotice(null), null);
  const unannounced = terms22(null);
  assert.equal(unannounced.effective, "알린 날 + 7일(알릴 때 정함)");
  const text = JSON.stringify(unannounced);
  for (const word of ["바뀌어요", "고친 곳 나란히 보기", "[공지"]) assert.ok(!text.includes(word), `알리기 전: ${word} 없음`);
});

test("알린 날을 넣으면: 시행일 = 알린 날 + 7일 · 제4조 아래 알림 + 고친 곳 나란히 보기", () => {
  const notice = termsNotice(POSTED);
  assert.deepEqual(notice, { title: "이용약관이 바뀌어요", posted: POSTED, effective: "2026-12-27", prevUntil: "2026-12-26" });
  assert.ok((Date.parse(notice.effective) - Date.parse(notice.posted)) / DAY >= 7, "시행일은 알린 날 + 7일 이후");
  assert.equal(announced.effective, "2026년 12월 27일");
  assert.equal(announced.version, TERMS_22_VERSION);
  const t1 = JSON.stringify(announced.sections.find((section) => section.id === "t1").blocks);
  assert.ok(t1.includes("**[공지 2026년 12월 20일] 이용약관이 바뀌어요** — 시행 2026년 12월 27일."), "알림 글");
  assert.ok(t1.includes("2026년 12월 26일까지는 바뀌기 전 약관"), "그 전날까지는 바뀌기 전 약관");
  const sideBySide = announced.sections[0].blocks.find((block) => block.kind === "table" && block.caption === "고친 곳 나란히 보기");
  assert.deepEqual(sideBySide.table.head, ["고친 곳", "지금 약관", "바뀐 약관"]);
  assert.equal(sideBySide.table.rows, TERMS_22_CHANGES);
  for (const name of ["제11조", "제7장(제24조 · 제25조)", "제26조(광고) → 제24조", "제31조(다른 문서) → 제29조", "부칙", "제13조(톡방과 크루방) 한도", "제14조(정모) 인원", "제3조(말의 뜻) 게시물"]) {
    assert.ok(TERMS_22_CHANGES.some(([where]) => where === name), `나란히 보기: ${name}`);
  }
  assert.equal(TERMS_22_CHANGES.length, 13, "나란히 보기 13줄");
  // 게시물(기록 카드) 줄은 제3조 바로 다음 — 조 차례대로.
  assert.deepEqual(TERMS_22_CHANGES.slice(0, 3).map(([where]) => where), ["제2조(운영자 정보)", "제3조(말의 뜻)", "제3조(말의 뜻) 게시물"]);
  assert.deepEqual([...TERMS_22_CHANGES.find(([where]) => where === "제3조(말의 뜻) 게시물")], ["제3조(말의 뜻) 게시물", "게시물: 톡, 이모티콘, 방 소개·규칙·공지, 정모 글, 후기 등", "게시물에 기록 카드를 더함"]);
  assert.ok(t1.includes("그 뒤 조 번호를 당김 · 게시물 뜻에 기록 카드를 더함(제3조) · 한도가"), "알림 글: 게시물 뜻");
  assert.deepEqual(announced.sections.map((section) => section.id), ["t1", "t2", "t3", "t4", "t5", "t6", "t7"]);
});

test("새 약관 보이는 글: 프리미엄 · 사전 체험 · 값 0 · /refund/ · /premium/ 0 · '유료'는 제11조에만", () => {
  for (const doc of [TERMS_22, announced]) {
    const parts = visibleText(doc);
    for (const text of parts) for (const { word, re } of OPEN_FORBIDDEN) assert.equal(text.match(re), null, `${word}: ${text.slice(0, 40)}`);
    const all = parts.join("\n");
    assert.ok(!all.includes("/refund/") && !all.includes("/premium/"), "환불 · 상품 링크 없음");
    // 뺀 조항 이름은 나란히 보기의 "지금 약관" 칸에서만 나와요.
    const body = parts.filter((text) => !TERMS_22_CHANGES.flat().includes(text)).join("\n");
    for (const word of ["환불", "가격 인상", "Google Play 정기 결제"]) assert.ok(!body.includes(word), `${word} 없음`);
    const paid = parts.filter((text) => text.includes("유료"));
    assert.equal(paid.length, 1, "유료는 한 줄에만");
    assert.ok(paid[0].startsWith("**제11조(이용 요금과 한도)**"), "그 줄은 제11조");
  }
});

test("제11조(이용 요금과 한도) 6항 · 제13조 한도 · 제24조(광고) · 제29조(다른 문서) · 부칙", () => {
  const items = TERMS_22.sections.flatMap((section) => section.blocks.flatMap((block) => (block.kind === "list" ? block.items : [])));
  const a11 = items.find((item) => item.startsWith("**제11조("));
  assert.ok(a11.startsWith("**제11조(이용 요금과 한도)** ① 로봄의 모든 기능은 **지금 무료**."));
  assert.deepEqual([...a11.matchAll(/[①-⑩]/g)].map((m) => m[0]), ["①", "②", "③", "④", "⑤", "⑥"], "6항");
  for (const fact of [
    "**일부 기능을 유료로 바꿀 수 있음**", "**적용 30일 전부터** 첫 화면과 알림으로 알리고, 바뀌기 전과 뒤를 나란히 보여 줌",
    "**무료가 저절로 유료로 넘어가지 않음**", "회원이 직접 고르고 결제할 때만 유료가 시작됨", "결제 정보를 미리 받지 않음",
    "**달린 기록은 지우지 않고** 계속 볼 수 있음", "지우지 않고 잠가 두며, 회원이 열어 둘 것을 고를 수 있음",
    "⑥ 도배·부정 이용을 막고 서비스를 안정되게 운영하기 위한 **이용 한도**(만들 수 있는 방 수, 글·톡을 올리는 속도 등)를 두며 고객센터에 적음.",
  ]) assert.ok(a11.includes(fact), `제11조: ${fact}`);
  // "모두에게 같게 · 요금과 상관없음"은 서버 launch.free_open 을 켜는 날 ⑥ 에 되살려요(지금 운영 한도표는 등급별로 다름).
  for (const doc of [TERMS_22, announced]) for (const later of ["요금과 상관없음", "모두에게 같게"]) assert.ok(!JSON.stringify(doc).includes(later), `${doc.version}: ${later} 없음`);
  const json = JSON.stringify(TERMS_22);
  // 제13 · 14조: 한도 숫자는 약관에 적지 않고 고객센터 이용 한도로 돌려요(총괄 결정). 한도가 아닌 규칙 숫자는 그대로.
  const rowOf = (caption, name) => TERMS_22.sections.find((s) => s.id === "t4").blocks.find((b) => b.kind === "table" && b.caption === caption).table.rows.find(([n]) => n === name)[1];
  const a13 = rowOf("제13조(톡방과 크루방)", "한도");
  const a14 = rowOf("제14조(정모)", "인원");
  assert.equal(a13, "들어갈 수 있는 톡방 수 · 운영할 수 있는 크루방 수는 이용 한도로 정하며 고객센터에 적음 · 공식 동네방은 한도 밖");
  assert.equal(a14, "최대 4~30명 중 고름 · 최소 3명(연 사람 포함) · 출발 **2시간 전** 3명이 안 되면 자동 취소 + 알림 · 한 사람이 동시에 열 수 있는 정모 수는 이용 한도로 정하며 고객센터에 적음");
  for (const text of [a13, a14]) {
    assert.ok(text.includes("이용 한도로 정하며 고객센터에 적음"), "고객센터로 돌림");
    for (const n of ["참여 3개", "운영 1개", "정모 2개", "정모 3개", "5개", "100개", "7개", "10개", "2개"]) assert.ok(!text.includes(n), `한도 숫자 없음: ${n}`);
  }
  assert.ok(JSON.stringify(TERMS_22.sections.find((s) => s.id === "t4")).includes("연속 3개까지"), "한도가 아닌 규칙 숫자는 그대로");
  assert.ok(JSON.stringify(TERMS_V1).includes("한 사람이 동시에 여는 정모 3개까지"), "지금 약관은 그대로");
  // ㉒ 값(방장 5 · 들어가기 100 · 정모 7)도 새 약관에 없음 — launch.free_open 을 켜는 날에는 고객센터 숫자만 바꿔요.
  for (const doc of [TERMS_22, announced]) for (const later of ["방장인 방 5개", "100개", "정모 7개", "정모 2개"]) assert.ok(!JSON.stringify(doc).includes(later), `${doc.version}: ${later} 없음`);
  assert.ok(items.includes("**제24조(광고)** 지금 광고 없음. 광고를 넣게 되면 그 전에 이 약관과 처리방침을 고쳐 알림."));
  assert.ok(items.includes("**제29조(다른 문서)** 위치정보는 [위치기반서비스 이용약관](/terms/location/), 개인정보는 [개인정보 처리방침](/privacy/)."));
  assert.equal(TERMS_22.lead, "로봄 웹(robom.kr)과 새 로봄 앱 공통 · 가입 · 모임 규칙 · 제재 · 이용 요금");
  assert.ok(!json.includes("**프리미엄**"), "말의 뜻: 그 줄 뺌");
  assert.ok(!json.includes("만 19세 미만**: 법정대리인"), "만 19세 미만 결제 취소 줄 뺌");
  const rules = TERMS_22.sections.at(-1).blocks.find((block) => block.kind === "table" && block.caption === "부칙").table.rows;
  assert.deepEqual(rules.map(([name]) => name), ["시행", "이전 판"], "부칙: 유료 조항 줄 뺌");
  assert.ok(rules[0][1].includes(`판 ${TERMS_22_VERSION}`));
});

test("조 번호: 제1조~제30조가 한 번씩 차례대로 · 약관 안 가리킴은 있는 조 · 맞는 조", () => {
  for (const doc of [TERMS_22, announced]) {
    // 조 머리(줄 맨 앞 **제N조( 또는 표 이름 제N조()만 세요 — 나란히 보기 · 알림 글은 빼고.
    const heads = [];
    const titles = new Map();
    for (const section of doc.sections) for (const block of section.blocks) {
      const texts = block.kind === "list" ? block.items : block.kind === "table" ? [block.caption] : [block.text];
      for (const text of texts) {
        const m = text.match(/^(?:\*\*)?제(\d+)조\(([^)]+)\)/);
        if (m) { heads.push(Number(m[1])); titles.set(Number(m[1]), m[2]); }
      }
    }
    assert.deepEqual(heads, Array.from({ length: 30 }, (_, i) => i + 1), `${doc.version}: 제1조~제30조 차례대로`);
    const all = visibleText(doc).filter((text) => !TERMS_22_CHANGES.flat().includes(text)).join("\n");
    for (const m of all.matchAll(/\(제(\d+)조\)/g)) assert.ok(Number(m[1]) >= 1 && Number(m[1]) <= 30, `가리킴 제${m[1]}조`);
    for (const [ref, title] of [["계산한 값(제16조)", "러닝 온도"], ["이용 제한(제20조)", "신고와 이용 제한"], ["이의 신청 1번**(제21조)", "이의 신청"], ["제25조를 따르지", "건강 안내는 의료 조언이 아님"], ["요금과 한도(제11조)", "이용 요금과 한도"]]) {
      assert.ok(all.includes(ref), `${doc.version}: ${ref}`);
      assert.equal(titles.get(Number(ref.match(/제(\d+)조/)[1])), title, `${ref} → ${title}`);
    }
  }
});

test("제3조 게시물 뜻: 새 약관에만 기록 카드 · 지금 약관은 그대로", () => {
  const item = (doc) => doc.sections.find((s) => s.id === "t1").blocks.flatMap((b) => (b.kind === "list" ? b.items : [])).find((text) => text.startsWith("**게시물**: "));
  assert.equal(item(TERMS_22), "**게시물**: 회원이 올린 톡, 이모티콘, 방 소개·규칙·공지, 정모 글, 후기, 기록 카드 등.");
  assert.equal(item(announced), item(TERMS_22));
  assert.equal(item(TERMS_V1), "**게시물**: 회원이 올린 톡, 이모티콘, 방 소개·규칙·공지, 정모 글, 후기 등.");
  assert.ok(!JSON.stringify(TERMS_V1).includes("기록 카드"), "지금 약관에는 기록 카드 없음");
});

test("지금 약관(2026-12-v1)은 그대로 남음: 제7장 · 제11조(무료 한도) · /refund/ · 부칙 유료 조항", () => {
  const json = JSON.stringify(TERMS_V1);
  for (const text of ["제7장 프리미엄", "**제11조(무료 한도)**", "[환불 안내](/refund/)", "유료 조항", "**제32조(분쟁·관할)**"]) assert.ok(json.includes(text), `지금 약관: ${text}`);
  assert.equal(TERMS_V1.version, LEGAL_VERSION);
  // 새 약관은 지금 약관의 6장을 그대로 씀(글 한 곳). 5장은 모이는 곳 한 줄만 다름(tests/meet-place-notice.test.mjs).
  for (const id of ["t6"]) assert.equal(TERMS_22.sections.find((s) => s.id === id), TERMS_V1.sections.find((s) => s.id === id));
});

test("접힘 이름: 시행일 전 '지금 약관' · 시행일부터 '이전 약관'(한국 날짜)", () => {
  assert.equal(prevFoldWord("2026-12-26", "2026-12-27"), "지금 약관");
  assert.equal(prevFoldWord("2026-12-27", "2026-12-27"), "이전 약관");
  assert.equal(prevFoldWord("2027-01-03", "2026-12-27"), "이전 약관");
  assert.equal(kstToday(Date.parse("2026-12-26T15:00:00Z")), "2026-12-27", "한국 자정 넘으면 다음 날");
  assert.equal(kstToday(Date.parse("2026-12-26T14:59:59Z")), "2026-12-26");
});
