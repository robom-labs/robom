// 훈련 화면으로 오는 길: 옛 주소(/train/#tempo-run …) · 찾기(⌘K) · 메뉴가 지금 훈련 90 · 지금 탭으로 바로 가는지.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { workoutId, workoutLink } = await import("../data/workout-links.ts");
const { WORKOUT_LIBRARY } = await import("../data/train-library.ts");
const { LIBRARY } = await import("../lib/train-week/library.ts");
const { TAGS } = await import("../lib/train-week/item.ts");
const { search } = await import("../data/search-index.ts");
const ids = new Set(LIBRARY.map((item) => item.id));
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("옛 훈련 사전 id 는 모두 지금 훈련으로 · 지금 id 와 탭 이름은 그대로", () => {
  assert.equal(WORKOUT_LIBRARY.length, 40);
  for (const { id } of WORKOUT_LIBRARY) assert.ok(ids.has(workoutId(id)), `${id} → ${workoutId(id)}`);
  for (const id of [...ids, "strength", "program", "gym", "diet", "", "constructor"]) assert.equal(workoutId(id), id);
  assert.equal(workoutLink("yasso-800"), "/train/#adv-yasso-800-x8");
});

test("찾기: 훈련 줄은 지금 훈련으로만 가고, 예전 이름으로 쳐도 나옴 · 옛말은 화면에 없음", () => {
  const workouts = (query, limit) => search(query, limit).filter((item) => item.kind === "workout");
  for (const [query, name] of [["템포런", "템포런"], ["템포런", "템포런"], ["걷뛰기", "걷기·달리기"], ["스트라이드", "질주"], ["롱런", "롱런"], ["야소", "야소 800"], ["언덕", "언덕"], ["인터벌", "인터벌"]]) {
    const found = workouts(query);
    assert.ok(found.length && found.every((item) => `${item.title}${item.sub}`.includes(name)), `${query} → ${found.map((item) => item.title).join(" / ")}`);
  }
  const basics = workouts("");
  assert.deepEqual(basics.map((item) => item.title), ["30분 이지런", "25분 회복주", "60분 롱런"]);
  const all = [...new Map(Object.values(TAGS).flatMap((tag) => workouts(tag.name, 999)).map((item) => [item.href, item])).values()];
  assert.equal(all.length, LIBRARY.length, "묶음 이름으로 치면 90개 모두 나옴");
  for (const item of all) {
    assert.ok(ids.has(item.href.split("#")[1]), item.href);
    assert.doesNotMatch(`${item.title}${item.sub}`, /걷뛰|스트라이드|입문|초급/, item.title); // 시안 2판: 「템포런」은 지금 이름(이름 6가지)
  }
});

test("메뉴 · 오늘 · 근력이 거는 훈련 탭은 훈련 화면이 아는 탭", () => {
  const known = /HASH_TAB[^{]*\{([^}]*)\}/.exec(source("components/train-week/useTrainWeek.ts"))?.[1] ?? "";
  for (const path of ["components/shell/nav.tsx", "lib/today-model.ts", "components/kit/StrengthTab.tsx"]) {
    for (const [, hash] of source(path).matchAll(/"\/train\/#([a-z]+)"/g)) assert.match(known, new RegExp(`\\b${hash}:`), `${path} #${hash}`);
  }
  for (const old of ["gym", "diet"]) assert.match(known, new RegExp(`\\b${old}:`), `옛 탭 #${old}`);
});
