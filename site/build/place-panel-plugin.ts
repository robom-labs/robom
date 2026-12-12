// 고른 코스 칸(PlacePanel)의 사진 출처·장소 안내를 시·도마다 따로 받는 조각으로 나눈다(build/place-lines-plugin.ts 와 같은 방식).
// 찾기 화면은 data/place-photos.json(사진 출처 약 1MB)·data/place-info.json(안내 약 340KB)을 통째로 싣지 않고, 고른 곳의 시·도 몫만 받는다.
// - "virtual:place-panel": { meta: 안내 출처·기준일, default: { "서울": () => import("virtual:place-panel/0"), … } }.
// - "virtual:place-panel/<n>": 그 시·도 장소들의 { info: { id: 안내 }, photos: { id: 사진[] } }. Vite 가 조각 하나씩으로 만든다.
// 원본은 그대로 data/place-photos.json · data/place-info.json(나눈 파일을 저장소에 두지 않는다). 서버 쪽(상세 쪽·카드 값)은 원본을 그대로 쓴다.
// 좌표는 넣지 않는다 — 어느 조각을 받을지는 화면이 고른 곳의 시·도 이름으로 정한다(주소에 좌표 없음).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const INDEX = "virtual:place-panel";
const PART = `${INDEX}/`;
const SOURCES = ["data/places.json", "data/place-photos.json", "data/place-info.json"];

type RawInfo = { asOf: string; source: string; sourceUrl: string; license: string; licenseUrl: string; areaSource?: string; facilitySource?: string; places: Record<string, unknown> };
export type PanelPart = { info: Record<string, unknown>; photos: Record<string, unknown[]> };
export type PanelMeta = { asOf: string; credits: { info: { text: string; license: string; url: string; licenseUrl: string }; area: string; facility: string } };

/** 원본 세 파일을 읽어 시·도마다 나눈다(시험도 이 함수를 그대로 부른다). names = 시·도 이름 차례(조각 번호). */
export function panelParts(root: string): { names: string[]; bySido: Map<string, PanelPart>; meta: PanelMeta } {
  const readJson = (path: string) => JSON.parse(readFileSync(resolve(root, path), "utf8"));
  const places = (readJson("data/places.json") as { places: { id: string; sido: string }[] }).places;
  const photos = (readJson("data/place-photos.json") as { photos: Record<string, unknown[]> }).photos;
  const info = readJson("data/place-info.json") as RawInfo;
  const bySido = new Map<string, PanelPart>();
  for (const place of places) {
    const part = bySido.get(place.sido) ?? { info: {}, photos: {} };
    if (info.places[place.id]) part.info[place.id] = info.places[place.id];
    if (photos[place.id]?.length) part.photos[place.id] = photos[place.id];
    bySido.set(place.sido, part);
  }
  const meta: PanelMeta = {
    asOf: info.asOf,
    credits: { info: { text: info.source, license: info.license, url: info.sourceUrl, licenseUrl: info.licenseUrl }, area: info.areaSource ?? "", facility: info.facilitySource ?? "" },
  };
  return { names: [...bySido.keys()].sort(), bySido, meta };
}

export function placePanel(): Plugin {
  let root = process.cwd();
  return {
    name: "robom-place-panel",
    configResolved(config) { root = config.root; },
    resolveId(id) {
      if (id === INDEX || id.startsWith(PART)) return `\0${id}`;
      return null;
    },
    load(id) {
      if (!id.startsWith(`\0${INDEX}`)) return null;
      for (const source of SOURCES) this.addWatchFile(resolve(root, source));
      const { names, bySido, meta } = panelParts(root);
      if (id === `\0${INDEX}`) {
        return `export const meta = ${JSON.stringify(meta)};\nexport default {${names.map((name, i) => `${JSON.stringify(name)}: () => import(${JSON.stringify(`${PART}${i}`)})`).join(",")}};`;
      }
      const name = names[Number(id.slice(`\0${PART}`.length))];
      return `export default ${JSON.stringify(name === undefined ? { info: {}, photos: {} } : bySido.get(name))};`;
    },
  };
}
