// 검색 제목과 설명 다듬기(lib/seo-text, PLAN_354).
import assert from "node:assert/strict";
import test from "node:test";
import { fitTitle, tidyDescription, tidyTitle } from "../lib/seo-text.ts";

test("제목: 가운뎃점은 쉼표로, 3·1절은 그대로", () => {
  assert.equal(tidyTitle("서울 러닝 코스 · 공원·하천"), "서울 러닝 코스, 공원, 하천");
  assert.equal(tidyTitle("2027 3·1절 마라톤 · 광주"), "2027 3·1절 마라톤, 광주");
});

test("제목: 자리가 모자라면 뒤 조각부터 빼고, 이름은 자르지 않는다", () => {
  assert.equal(fitTitle(["가나다", null, "라마"], 10), "가나다, 라마");
  assert.equal(fitTitle(["가나다라마바사", "아자차카"], 10), "가나다라마바사");
});

test("설명: 90자를 넘으면 뒤 문장부터 빼고 말허리는 자르지 않는다", () => {
  const long = "가".repeat(60) + ". " + "나".repeat(40) + ".";
  assert.equal(tidyDescription(long), "가".repeat(60) + ".");
  assert.equal(tidyDescription("짧아요. 둘째예요."), "짧아요. 둘째예요.");
});

const { build } = await import("esbuild");
const out = await build({ entryPoints: [new URL("../lib/race-seo.ts", import.meta.url).pathname], bundle: true, write: false, format: "esm", platform: "neutral", alias: { "@": new URL("..", import.meta.url).pathname } });
const { raceTitle } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString("base64")}`);

test("대회 제목: 다가오는 대회, 끝난 대회, 날짜 없는 대회", () => {
  const race = { name: "제3회 2027 봄 마라톤", date: "2027-03-07", year: 2027, sido: "서울", city: "마포구" };
  assert.equal(raceTitle(race, "2026-12-28"), "2027 봄 마라톤 접수와 코스, 3월 7일(일), 마포구");
  assert.equal(raceTitle({ ...race, name: "2026 봄 마라톤", date: "2026-03-08", year: 2026 }, "2026-12-28"), "2027 봄 마라톤 일정, 날짜 발표 전");
  assert.equal(raceTitle(race, "2027-05-01"), "2027 봄 마라톤 코스, 지난 대회");
  assert.equal(raceTitle({ ...race, date: null }, "2026-12-28"), "2027 봄 마라톤 일정, 날짜 발표 전");
});
