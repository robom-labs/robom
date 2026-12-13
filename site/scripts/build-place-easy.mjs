#!/usr/bin/env node
// 걷기 길 분류 · 초보 딱지 5 · "처음 달리기 좋은 곳"(MASTER_PLAN_V2 ⑱-8 · ⑱-9, 시안 판 Easy ⑤)을 이미 있는 자료로만 만든다.
//   읽음: data/places.json(종류) · data/places-courses.json(선 길이 · 한 바퀴) · data/place-conditions.json(바닥 · 조명 · 신호 · 화장실)
//   씀:   data/place-easy.json
// 지어내지 않음: 자료로 정할 수 없으면 딱지를 달지 않는다(모름 = 없음 아님, 그냥 비움).
//   평지     = 코스 바닥이 육상 트랙(OSM surface · leisure=track). 다른 곳은 높이 자료(지표면 DEM)가 없어 비움.
//   한 바퀴  = 코스 선이 한 바퀴(시작 · 끝 50m 안)이고 1~3km.
//   신호 없음 = OSM 길로 만든 선에서 12m 안 신호 건널목 0(두루누비 선은 모름 → 비움).
//   화장실   = 코스 선 500m 안 공중화장실(전국공중화장실표준데이터 · OSM amenity=toilets).
//   밝은 길   = 조명 켜진 길이 90% 이상(OSM lit).
// 쓰임(달리기 · 걷뛰 · 걷기): 실내 빼고 모두 걷기 · 걷뛰. 달리기는 걷기 길로 공개된 곳(둘레길 · 성곽길 · 두루누비 구간)을 뺀 나머지.
// 처음 달리기 좋은 곳 = 화장실이 있고, (트랙) 또는 (한 바퀴 1~3km + 신호 없음).
//   node scripts/build-place-easy.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const read = (name) => JSON.parse(readFileSync(join(DATA, name), "utf8"));
const { places } = read("places.json");
const { courses } = read("places-courses.json");
const conditionsDoc = read("place-conditions.json");

export const LABELS = ["평지", "한 바퀴", "신호 없음", "화장실", "밝은 길"];
const WALK_TRAIL_KINDS = new Set(["둘레길", "성곽길"]);

const out = {};
for (const place of places) {
  const course = courses[place.id];
  const c = conditionsDoc.conditions[place.id] ?? {};
  const labels = [];
  if (c.surface === "트랙") labels.push("평지");
  if (course?.loop === true && course.km >= 1 && course.km <= 3) labels.push("한 바퀴");
  if (c.signals === 0) labels.push("신호 없음");
  if (c.toilet) labels.push("화장실");
  if (c.lit === "전 구간") labels.push("밝은 길");
  const indoor = place.kind === "실내";
  const walkTrail = WALK_TRAIL_KINDS.has(place.kind) || Boolean(course?.durunubi);
  const modes = indoor ? ["run"] : walkTrail ? ["runwalk", "walk"] : ["run", "runwalk", "walk"];
  const firstRun = labels.includes("화장실") && (labels.includes("평지") || (labels.includes("한 바퀴") && labels.includes("신호 없음")));
  out[place.id] = { modes, labels, ...(firstRun ? { firstRun: true } : {}) };
}
const doc = {
  asOf: conditionsDoc.asOf,
  source: `${conditionsDoc.source} · 코스 선 ${read("places-courses.json").source}`,
  labels: LABELS,
  count: Object.keys(out).length,
  places: out,
};
const text = JSON.stringify(doc) + "\n";
const target = join(DATA, "place-easy.json");
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8") !== text) { console.error("data/place-easy.json 이 원본 자료와 다름 — node scripts/build-place-easy.mjs"); process.exit(1); }
} else writeFileSync(target, text);
const count = (label) => Object.values(out).filter((p) => p.labels.includes(label)).length;
console.log(Object.fromEntries([...LABELS.map((l) => [l, count(l)]), ["firstRun", Object.values(out).filter((p) => p.firstRun).length], ["walk", Object.values(out).filter((p) => p.modes.includes("walk")).length], ["run", Object.values(out).filter((p) => p.modes.includes("run")).length]]));
