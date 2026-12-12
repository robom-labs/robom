// 장소 코스 선을 시·도마다 따로 받는 조각으로 나눈다(v2 6+7 1차, 2-1 B-2).
// 화면 스크립트는 data/places-courses.json(선 600줄, 약 730KB)을 통째로 싣지 않고, 고른 곳의 시·도 선만 받는다.
// - "virtual:place-lines": { "서울": () => import("virtual:place-lines/0"), … } — 시·도 이름 → 그 시·도 선 묶음을 받는 함수.
// - "virtual:place-lines/<n>": 그 시·도 장소들의 선(점 · 길이 · 한 바퀴 · 출처). Vite 가 조각 하나씩으로 만든다.
// 원본은 그대로 data/places-courses.json 하나(나눈 파일을 저장소에 두지 않는다). 서버 쪽(상세 쪽·카드 값)은 원본을 그대로 쓴다.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const INDEX = "virtual:place-lines";
const PART = `${INDEX}/`;

type RawCourse = { path: [number, number][]; km: number; loop: boolean; durunubi?: { name: string } };

export function placeLines(): Plugin {
  let root = process.cwd();
  const read = () => {
    const courses = (JSON.parse(readFileSync(resolve(root, "data/places-courses.json"), "utf8")) as { courses: Record<string, RawCourse> }).courses;
    const places = (JSON.parse(readFileSync(resolve(root, "data/places.json"), "utf8")) as { places: { id: string; sido: string }[] }).places;
    const bySido = new Map<string, Record<string, unknown>>();
    for (const place of places) {
      const course = courses[place.id];
      if (!course) continue;
      const group = bySido.get(place.sido) ?? {};
      group[place.id] = course.durunubi
        ? { path: course.path, km: course.km, loop: course.loop, origin: "durunubi", routeName: course.durunubi.name }
        : { path: course.path, km: course.km, loop: course.loop, origin: "osm" };
      bySido.set(place.sido, group);
    }
    const names = [...bySido.keys()].sort();
    return { names, bySido };
  };
  return {
    name: "robom-place-lines",
    configResolved(config) { root = config.root; },
    resolveId(id) {
      if (id === INDEX || id.startsWith(PART)) return `\0${id}`;
      return null;
    },
    load(id) {
      if (!id.startsWith(`\0${INDEX}`)) return null;
      this.addWatchFile(resolve(root, "data/places-courses.json"));
      this.addWatchFile(resolve(root, "data/places.json"));
      const { names, bySido } = read();
      if (id === `\0${INDEX}`) {
        return `export default {${names.map((name, i) => `${JSON.stringify(name)}: () => import(${JSON.stringify(`${PART}${i}`)})`).join(",")}};`;
      }
      const name = names[Number(id.slice(`\0${PART}`.length))];
      return `export default ${JSON.stringify(name === undefined ? {} : bySido.get(name))};`;
    },
  };
}
