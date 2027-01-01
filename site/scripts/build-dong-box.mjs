// 시군구 231곳의 네모(위도와 경도의 끝)만 모은 작은 표. 정모 지도가 핀이 든 시군구의 동 경계 파일 하나만 받게 한다(말씀 530).
// node scripts/build-dong-box.mjs → public/geo/dong-box.json. 동 경계(build-dong-shapes.mjs)를 새로 만들면 같이 돌린다.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../public/geo/dong/", import.meta.url), rows = [];
for (const name of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
  const file = JSON.parse(readFileSync(new URL(name, dir))), box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [, , , , rings] of file.d) for (const flat of rings) for (let i = 0, y = 0, x = 0; i < flat.length; i += 2) {
    y += flat[i]; x += flat[i + 1];
    box[0] = Math.min(box[0], y); box[1] = Math.min(box[1], x); box[2] = Math.max(box[2], y); box[3] = Math.max(box[3], x);
  }
  rows.push([name.slice(0, -5), file.key, ...box]);
}
writeFileSync(new URL("../public/geo/dong-box.json", import.meta.url), JSON.stringify({ v: 1, q: 1e5, s: rows }) + "\n");
console.log(rows.length);
