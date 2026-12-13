#!/usr/bin/env node
// 하늘 그림 18장(6 날씨 × 낮·노을·밤) × 가로·세로 → public/sky/<가로|세로>/sky-<날씨>-<시간>-<폭>.webp, 용량 표 data/sky-art.json.
// 원본은 이 맥 안에서 만든 art-v25/sky/{wide,tall}/sky-<날씨>-<시간>.webp(1920×1080 · 1080×1920). 가장 큰 폭은 원본 그대로, 나머지는 줄여서 다시 담는다.
//   node scripts/build-sky-art.mjs --src <art-v25/sky 폴더>   그림 만들기 + 표
//   node scripts/build-sky-art.mjs                            public/sky 에 있는 파일로 표만 다시 씀
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(SITE, "public", "sky");
const WEATHERS = ["clear", "cloud", "overcast", "rain", "snow", "fog"];
const TIMES = ["day", "sunset", "night"];
const WIDTHS = { wide: [960, 1280, 1920], tall: [540, 720, 1080] };
/** 한 장 용량 상한(바이트). 폰 첫 화면(세로 1080 이하)은 100KB 안. */
const BUDGET = { wide: { 960: 30_000, 1280: 40_000, 1920: 120_000 }, tall: { 540: 30_000, 720: 40_000, 1080: 100_000 } };

const at = process.argv.indexOf("--src");
const src = at > 0 ? process.argv[at + 1] : null;
const sharp = src ? (await import("sharp")).default : null;
if (sharp) sharp.concurrency(1);

const bytes = {};
for (const orient of Object.keys(WIDTHS)) {
  await mkdir(join(OUT, orient), { recursive: true });
  for (const weather of WEATHERS) for (const time of TIMES) {
    const name = `sky-${weather}-${time}`;
    const widths = WIDTHS[orient];
    bytes[`${orient}/${name}`] = [];
    for (const width of widths) {
      const dst = join(OUT, orient, `${name}-${width}.webp`);
      if (sharp) {
        const from = join(src, orient, `${name}.webp`);
        if (width === widths.at(-1)) await copyFile(from, dst);
        else await sharp(from).resize({ width }).webp({ quality: 74, effort: 6 }).toFile(dst);
      }
      bytes[`${orient}/${name}`].push((await stat(dst)).size);
    }
  }
}
const table = { _note: "scripts/build-sky-art.mjs 가 만듦. 손으로 고치지 않기.", weathers: WEATHERS, times: TIMES, widths: WIDTHS, budget: BUDGET, bytes };
await writeFile(join(SITE, "data", "sky-art.json"), `${JSON.stringify(table, null, 1)}\n`);
console.log(`하늘 그림 ${Object.keys(bytes).length * 3}장 · ${Math.round(Object.values(bytes).flat().reduce((a, b) => a + b, 0) / 1024)}KB`);
