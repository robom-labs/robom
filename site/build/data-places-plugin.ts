// "자료로만 있는 곳"(v2 6+7 2차 · D2) 파일을 받을 때만 받는 조각으로 잇는다(코스 선 조각 build/place-lines-plugin.ts 와 같은 방법).
// - "virtual:data-places": { points: { 시·도: { public?, osm? } }, lines: { public: { 칸: … }, osm: { 칸: … } } } — 값은 그 파일을 받는 함수.
//   점 파일(data/d2-places/<시·도>.json · data/osm-places/<시·도>.json)과 선 칸(…/lines/<칸>.json)이 저마다 따로 조각이 된다.
// 파일은 scripts/build-data-places.mjs 가 만든다. 공공(d2-places)과 OSM(osm-places)은 같은 조각에 섞이지 않는다.
import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const ID = "virtual:data-places";
const DIRS = { public: "data/d2-places", osm: "data/osm-places" } as const;
const SLUGS: Record<string, string> = {
  seoul: "서울", busan: "부산", daegu: "대구", incheon: "인천", daejeon: "대전", ulsan: "울산", sejong: "세종", gyeonggi: "경기", gangwon: "강원",
  chungbuk: "충북", chungnam: "충남", jeonbuk: "전북", "jeonnam-gwangju": "전남광주", gyeongbuk: "경북", gyeongnam: "경남", jeju: "제주",
};

export function dataPlaces(): Plugin {
  let root = process.cwd();
  const list = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(".json")).sort() : []);
  return {
    name: "robom-data-places",
    configResolved(config) { root = config.root; },
    resolveId(id) { return id === ID ? `\0${ID}` : null; },
    load(id) {
      if (id !== `\0${ID}`) return null;
      const points: Record<string, string[]> = {};
      const lines: string[] = [];
      for (const [tier, dir] of Object.entries(DIRS)) {
        const base = resolve(root, dir);
        this.addWatchFile(base);
        for (const name of list(base)) {
          const sido = SLUGS[name.replace(/\.json$/, "")];
          if (!sido) continue;
          (points[sido] ??= []).push(`${tier}: () => import(${JSON.stringify(resolve(base, name))})`);
        }
        lines.push(`${tier}: {${list(resolve(base, "lines")).map((name) => `${JSON.stringify(name.replace(/\.json$/, ""))}: () => import(${JSON.stringify(resolve(base, "lines", name))})`).join(",")}}`);
      }
      return `export default { points: {${Object.entries(points).map(([sido, items]) => `${JSON.stringify(sido)}: {${items.join(",")}}`).join(",")}}, lines: {${lines.join(",")}} };`;
    },
  };
}
