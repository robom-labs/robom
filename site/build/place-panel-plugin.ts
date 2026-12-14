// 고른 코스 칸(찾기 화면 PlacePanel)의 사진 출처 · 장소 안내를 시·도마다 따로 받는 조각으로 나눈다(v2 6+7 2차, 코스 선 조각과 같은 방법).
// 고른 코스 칸이 사진 출처 전체(place-photos.json 약 1MB) · 안내 전체(place-info.json 약 337KB)를 통째로 싣지 않고, 고른 곳의 시·도 몫만 받는다.
// - "virtual:place-panel": { "서울": () => import("virtual:place-panel/0"), … } — 시·도 이름 → 그 시·도 칸 자료를 받는 함수.
// - "virtual:place-panel/<n>": { meta(안내 출처 글), places: { 장소 id: { photos, info, facts } } }. 사진은 화면에 쓰는 칸만(제목 등은 뺌).
//   안내 줄(facts)은 서버 쪽과 같은 data/place-info.ts 의 placeFacts 로 빌드 때 만든다(안내 글은 그 파일 한 곳에만) —
//   vite.config.ts 가 placeFacts · PLACE_INFO_META 를 넘긴다(이 파일은 자료 모듈을 부르지 않아 node 시험에서 바로 읽힌다).
// 원본은 그대로 data/place-photos.json · place-info.json(나눈 파일을 저장소에 두지 않는다). 서버 쪽(상세 쪽·시·도 쪽)은 원본을 그대로 쓴다.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import type { PlaceFact, PlaceInfoMeta } from "../data/place-info";
import type { Place } from "../data/places";

const INDEX = "virtual:place-panel";
const PART = `${INDEX}/`;
const FILES = ["data/place-photos.json", "data/place-info.json", "data/places.json"];
type FactPlace = Pick<Place, "id" | "sido" | "city" | "fee" | "hours">;
/** 안내 줄 만들기(data/place-info.ts 의 placeFacts)와 출처 글(PLACE_INFO_META). */
export type PanelFacts = { facts: (place: FactPlace) => PlaceFact[]; meta: PlaceInfoMeta };

type RawPhoto = { src: string; w: number; h: number; thumb: string; page: string; fit?: string; author: string; license: string; source: string };

export function placePanel({ facts, meta }: PanelFacts): Plugin {
  let root = process.cwd();
  const read = () => {
    const json = (file: string) => JSON.parse(readFileSync(resolve(root, file), "utf8"));
    const photos = (json(FILES[0]) as { photos: Record<string, RawPhoto[]> }).photos;
    const info = (json(FILES[1]) as { places: Record<string, unknown> }).places;
    const places = (json(FILES[2]) as { places: FactPlace[] }).places;
    const bySido = new Map<string, Record<string, unknown>>();
    for (const place of places) {
      const group = bySido.get(place.sido) ?? {};
      group[place.id] = {
        photos: (photos[place.id] ?? []).map(({ src, w, h, thumb, page, fit, author, license, source }) => ({ src, w, h, thumb, page, ...(fit ? { fit } : {}), author, license, source })),
        info: info[place.id] ?? null,
        facts: facts(place),
      };
      bySido.set(place.sido, group);
    }
    return { names: [...bySido.keys()].sort(), bySido, meta };
  };
  return {
    name: "robom-place-panel",
    configResolved(config) { root = config.root; },
    resolveId(id) {
      if (id === INDEX || id.startsWith(PART)) return `\0${id}`;
      return null;
    },
    load(id) {
      if (!id.startsWith(`\0${INDEX}`)) return null;
      for (const file of FILES) this.addWatchFile(resolve(root, file));
      const { names, bySido, meta } = read();
      if (id === `\0${INDEX}`) {
        return `export default {${names.map((name, i) => `${JSON.stringify(name)}: () => import(${JSON.stringify(`${PART}${i}`)})`).join(",")}};`;
      }
      const name = names[Number(id.slice(`\0${PART}`.length))];
      return `export default ${JSON.stringify({ meta, places: name === undefined ? {} : bySido.get(name) })};`;
    },
  };
}
