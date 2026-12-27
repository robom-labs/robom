// 지킴이가 뽑는 줄(race-factory/factory/lines.mjs): 값이 든 줄만 짧게 · 연락처와 계좌는 버림 · 여러 대회 일정표에서는 이 대회만 · 요강 쪽 찾기 · 새 날짜 후보.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { dateCandidates, detailLinks, editionCues, pageOrder, pickLines, withHiddenText } from "../../race-factory/factory/lines.mjs";
import { normalizeHtml } from "../../race-factory/factory/watch.mjs";

test("줄 뽑기: 날짜 · 접수 · 참가비를 갈래와 함께 90자 안으로, 시각은 남긴다", () => {
  const html = "<p>제12회 가람마라톤</p><p>대회일시 2027년 3월 14일(일) 08:30</p><p>접수기간 2027. 1. 4.(월) 10:00 ~ 2. 5.(금) 18:00</p><p>참가비 하프 50,000원</p><p>인사말 달리기는 즐거워요</p>";
  const lines = pickLines(normalizeHtml(html, { keepTimes: true }));
  const of = (kind) => lines.filter((line) => line.kind === kind).map((line) => line.text).join(" | ");
  assert.match(of("date"), /2027년 3월 14일\(일\) 08:30/);
  assert.match(of("entry"), /2027\. 1\. 4\.\(월\) 10:00 ~ 2\. 5\.\(금\) 18:00/);
  assert.match(of("fee"), /50,000원/);
  assert.ok(lines.every((line) => line.text.length <= 90));
  assert.doesNotMatch(normalizeHtml(html), /08:30/, "바뀜을 견주는 글은 지금처럼 시각을 지움");
});

test("연락처 · 메일 · 계좌는 남기지 않고 그 앞에서 끊는다", () => {
  for (const secret of ["010-1234-5678", "033-651-0112", "help@example.com", "농협 301-0123-4567-81 예금주 가람"]) {
    const lines = pickLines(`접수 문의 2027년 1월 4일 ${secret}`);
    assert.deepEqual(lines.filter((line) => line.text.includes(secret.slice(0, 6))), [], secret);
    assert.match(lines[0].text, /2027년 1월 4일/, `${secret}: 앞의 날짜는 남음`);
  }
});

test("여러 대회 일정표: 이 대회 이름 곁의 날짜가 맨 앞", () => {
  const lines = pickLines("일정 한들산 트레일런 ( 2027년 05월 02일 08:00 ) 청계,인릉산 트레일런 ( 2027년 07월 25일 08:00 )", "제8회 청계·인릉산 트레일런");
  assert.equal(lines[0].kind, "name");
  assert.match(lines[0].text, /2027년 07월 25일/);
});

test("그림 설명과 잘린 제목도 글로 보고, 숨은 주석은 안 본다", () => {
  const text = normalizeHtml(withHiddenText('<!-- 2027년 9월 9일 --><img src="a.png" alt="제34회 벚꽃대회 2027년 4월 3일 토요일"><a href="/n" title="2027년 접수 안내 1월 4일">2027년 접…</a>'), { keepTimes: true });
  assert.match(text, /4월 3일/);
  assert.match(text, /1월 4일/);
  assert.doesNotMatch(text, /9월 9일/);
});

test("몇 년 · 몇 회 글인지, 요강과 접수로 가는 같은 사이트 링크만", () => {
  assert.deepEqual(editionCues("제 12회 2027년 대회 2027년 접수 2026년 사진"), ["2027×2", "제12회×1", "2026×1"]);
  const links = detailLinks('<a href="/notice">공지사항</a><a href="/info">대회요강</a><a href="https://other.example/x">대회요강</a><a href="/f.pdf">대회요강</a><a href="/shop">기념품</a>', "https://run.example/");
  assert.deepEqual(links, ["https://run.example/info", "https://run.example/notice"]);
});

test("쪽 차례: 공식 → 신청 → 날짜 · 접수를 적어 둔 근거 → 지난 대회만 적은 근거", () => {
  assert.deepEqual(pageOrder({ official_url: "https://a.example/", registration_url: "https://b.example/", sources: [
    { url: "https://a.example/date", fields: ["date"] }, { url: "https://a.example/old", fields: ["prev_edition"] }, { url: "https://a.example/", fields: ["organizer"] },
  ] }), ["https://a.example/", "https://b.example/", "https://a.example/date", "https://a.example/old"]);
});

test("새 날짜 후보: 앞날이고 우리 날짜와 다른 것만(날씨를 미리 받을 날)", () => {
  const race = { id: "r", name: "가람마라톤", sido: "서울", city: "중구", date: "2027-03-14", start_time: "08:30" };
  const pages = [{ lines: ["date: 대회일시 2027년 3월 21일(일)", "date: 대회일시 2027년 3월 14일(일)", "date: 대회일시 2026년 3월 15일", "entry: 접수기간 2027년 1월 4일"] }];
  assert.deepEqual(dateCandidates(race, pages, "2026-12-27").map((item) => item.id), ["r@2027-03-21"]);
});

test("워크플로: 줄 뽑기가 실패해도 지킴이는 끝까지 가고, 날씨 열쇠는 그 단계에만", async () => {
  const watch = await readFile(new URL("../../.github/workflows/race-watch.yml", import.meta.url), "utf8");
  assert.equal(watch.match(/continue-on-error: true/g)?.length, 4); // 브라우저 준비 · 줄 뽑기 · 새 대회 찾기 · 날씨
  assert.equal(watch.match(/secrets\.DATA_GO_KR_SERVICE_KEY/g)?.length, 1);
  assert.match(watch, /new-races\.json race-lines\.json watch-state\.json watch\.json weather-candidates\.json/);
});
