// 러닝 사전 화면(대개편 14 1단계): 주소 183+1개 · 검색(초성·영문·별칭·검색 전용 말) · 낱말 쪽 제목·설명 · 아픈 낱말 알림 글.
// 빌드 결과가 필요한 시험(183쪽이 실제로 구워졌나)은 scripts/e2e-page-dict.mjs 가 dist/static 을 센다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { sitemapRoutes, prerenderRoutes, dictRoutes, dictTermRoutes } from "../scripts/site-routes.mjs";

const { TERMS } = await import("../data/dict/terms.ts");
const S = await import("../components/dict/search.ts");
const items = TERMS.map(S.toListItem);
const index = S.prepareIndex(items);
const top = (query) => S.searchTerms(index, query)[0]?.id;
const ids = (query) => S.searchTerms(index, query).map((item) => item.id);

test("사전 주소: 모음 1 + 낱말 183, 낱말 id 와 같고 사이트맵·프리렌더 둘 다에 있음", () => {
  assert.equal(TERMS.length, 183);
  assert.equal(dictTermRoutes.length, TERMS.length, "site-routes 가 terms.ts 의 id 를 모두 읽음");
  assert.deepEqual(new Set(dictTermRoutes), new Set(TERMS.map((term) => `/dict/${term.id}/`)));
  assert.equal(dictRoutes[0], "/dict/");
  for (const path of dictRoutes) {
    assert.ok(sitemapRoutes.includes(path), `사이트맵: ${path}`);
    assert.ok(prerenderRoutes.includes(path), `프리렌더: ${path}`);
  }
  assert.equal(new Set(prerenderRoutes).size, prerenderRoutes.length, "주소 겹침 없음");
});

test("메뉴 스위치: 러닝 사전 칸이 켜져 있음(DICT_READY)", async () => {
  const source = await readFile(new URL("../components/shell/nav.tsx", import.meta.url), "utf8");
  assert.match(source, /export const DICT_READY = true;/);
});

test("검색: 첫소리(초성)·섞어 치기·영문 대소문자·빈칸 무시", () => {
  assert.equal(S.chosungText("페이스"), "ㅍㅇㅅ");
  assert.equal(top("ㅍㅇㅅ"), "pace");
  assert.equal(top("페ㅇ"), "pace");
  assert.equal(top("ㅇㅌㅂ"), "interval");
  assert.equal(top("lsd"), "lsd");
  assert.equal(top("LSD"), "lsd");
  assert.equal(top("근력운동"), "strength-training", "빈칸 없이 쳐도");
  assert.equal(top("족저 근막염"), "plantar-fasciitis", "빈칸 있게 쳐도");
  assert.equal(top("ㅈㅈㄱㅁㅇ"), "plantar-fasciitis");
});

test("검색: 별칭·검색 전용 말로도 찾고, 대표 낱말이 같으면 맨 위", () => {
  assert.equal(top("신스플린트"), "shin-splints", "별칭");
  assert.equal(top("일사병"), "heat-stroke", "검색 전용 말");
  assert.equal(top("잠"), "sleep", "검색 전용 한 글자");
  assert.equal(top("하프"), "half-marathon", "같은 이름이 먼저");
  assert.ok(ids("페이스").length >= 2, "이름에 '페이스'가 든 다른 낱말도 나옴");
});

test("검색: 케이던스는 '메트로놈'·'박자'로도 찾지만 화면의 같은 말(aliases)에는 안 보인다(62-8)", () => {
  assert.equal(top("케이던스"), "cadence");
  assert.equal(top("메트로놈"), "cadence", "검색 전용 말");
  assert.equal(top("박자"), "cadence", "검색 전용 말");
  const item = items.find((entry) => entry.id === "cadence");
  assert.deepEqual(item.searchOnly, ["메트로놈", "박자"]);
  assert.ok(!item.aliases.includes("메트로놈") && !item.aliases.includes("박자"), "같은 말 줄에 안 보임");
});

test("검색: 빈 검색어·없는 말은 빈 목록(빈 화면 → '검색 지우기' 하나)", () => {
  assert.deepEqual(ids(""), []);
  assert.deepEqual(ids("   "), []);
  assert.deepEqual(ids("zzzq없는말"), []);
  assert.deepEqual(ids("ㅋㅋㅋㅋㅋ"), []);
});

test("검색: 모든 낱말이 자기 이름과 자기 초성으로 찾아진다(183개)", () => {
  for (const term of TERMS) {
    assert.ok(ids(term.word).includes(term.id), `이름: ${term.word}`);
    const cho = S.chosungText(term.word);
    if (/^[ㄱ-ㅎ]+$/.test(cho) && cho.length >= 2) assert.ok(ids(cho).includes(term.id), `초성: ${term.word} (${cho})`);
  }
});

test("낱말 쪽 제목·설명: 183개 모두 서로 다르고, 설명은 30~160자", async () => {
  const D = await import("../components/dict/describe.ts");
  const titles = new Set();
  const descriptions = new Set();
  for (const term of TERMS) {
    const title = D.termTitle(term);
    assert.ok(!titles.has(title), `제목 겹침: ${title}`);
    titles.add(title);
    const description = D.termDescription(term);
    assert.ok(description.length >= 30 && description.length <= 160, `${term.id}: 설명 ${description.length}자`);
    assert.ok(description.startsWith(`${term.word} 뜻: `), term.id);
    assert.ok(!descriptions.has(description), `설명 겹침: ${term.id}`);
    descriptions.add(description);
  }
  assert.equal(D.firstSentence("하루 1.2~2g쯤이에요. 다음 문장."), "하루 1.2~2g쯤이에요.", "숫자 소수점에서 안 끊음");
});

test("모음 쪽 설명에 든 예시 낱말은 모두 사전에 있다", async () => {
  const source = await readFile(new URL("../components/dict/meta.ts", import.meta.url), "utf8");
  const description = source.match(/description: "(페이스[^"]+)"/)[1];
  for (const word of description.split("…")[0].split(", ")) assert.ok(TERMS.some((term) => term.word === word), `사전에 없음: ${word}`);
});

test("아픈 낱말 알림 글: 통증 = '아프면 쉬고 병원' · 응급 = '바로 119' (+ 병원), 알림 줄 대상은 care 낱말 모두", async () => {
  const source = await readFile(new URL("../components/dict/CareNote.tsx", import.meta.url), "utf8");
  const clinic = source.match(/clinic: \{ title: "([^"]+)", text: "([^"]+)"/);
  const emergency = source.match(/emergency: \{ title: "([^"]+)", text: "([^"]+)"/);
  assert.match(clinic[1], /아프면 쉬고/);
  assert.match(clinic[1] + clinic[2], /병원/);
  assert.match(emergency[1], /119/);
  assert.match(emergency[2], /119/);
  assert.match(emergency[2], /병원/);
  assert.match(source, /href="tel:119"/, "폰에서 바로 거는 119");
  const care = TERMS.filter((term) => term.care);
  assert.equal(care.filter((term) => term.care === "emergency").length, 5);
  assert.ok(care.length >= 18);
});

test("밑줄 함수 쓰는 법: AutoTerms 는 서버 부품(use client 아님)이고 같은 쪽에선 처음 한 번만", async () => {
  const source = await readFile(new URL("../components/dict/AutoTerms.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /^"use client"/m, "낱말 목록 전체가 브라우저로 가지 않게 서버에서만");
  const { createTermFinder } = await import("../data/dict/find.ts");
  const finder = createTermFinder(TERMS);
  const seen = new Set(["lsd"]);
  const first = finder.segments("LSD 다음 날엔 이지런으로 천천히 달려요.", { seen, max: 4 }).filter((part) => part.termId).map((part) => part.termId);
  const second = finder.segments("이지런은 대화할 만큼 편하게.", { seen, max: 4 }).filter((part) => part.termId).map((part) => part.termId);
  assert.deepEqual(first, ["easy-run"], "건너뛴 낱말(lsd)은 밑줄 없음");
  assert.deepEqual(second, [], "같은 쪽 두 번째 칸에서는 다시 밑줄 안 침");
});
