// 오늘 2차 자료: 하늘 그림 18장(public/sky) · 하늘 창 5가지 때 · 하루 띠 표시 · 옷차림 마네킹 칸(lib/sky-art.ts · lib/outfit-grid.ts).
// 빌드 없이 .ts 를 바로 불러온다(`node --experimental-strip-types --test`).
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);
const sky = await import("../lib/sky-art.ts");
const grid = await import("../lib/outfit-grid.ts");
const { skyKind } = await import("../lib/today-model.ts");

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const file = (url) => join(PUBLIC, url.replace(/^\//, ""));

test("하늘 그림: 6 날씨 × 3 시간 = 18장, 가로·세로 폭마다 파일이 있고 표의 용량과 같다", () => {
  assert.equal(sky.ART_WEATHERS.length * sky.ART_TIMES.length, 18);
  for (const orient of ["wide", "tall"]) for (const weather of sky.ART_WEATHERS) for (const time of sky.ART_TIMES) {
    const sizes = sky.SKY_ART_BYTES[`${orient}/sky-${weather}-${time}`];
    assert.equal(sizes.length, sky.SKY_ART_WIDTHS[orient].length);
    sky.SKY_ART_WIDTHS[orient].forEach((width, index) => {
      const path = file(sky.skyArtSrc({ weather, time }, orient, width));
      assert.ok(existsSync(path), path);
      assert.equal(statSync(path).size, sizes[index], `${path} 용량이 표와 다름(scripts/build-sky-art.mjs 다시)`);
    });
  }
});

test("하늘 그림: 한 장마다 용량 표 상한 안", () => {
  for (const [key, sizes] of Object.entries(sky.SKY_ART_BYTES)) {
    const orient = key.split("/")[0];
    sky.SKY_ART_WIDTHS[orient].forEach((width, index) => {
      const cap = sky.SKY_ART_BUDGET[orient][String(width)];
      assert.ok(cap > 0, `${orient} ${width} 상한 없음`);
      assert.ok(sizes[index] <= cap, `${key}-${width}: ${sizes[index]}B > ${cap}B`);
    });
  }
});

test("첫 화면 그림 1장: 하늘 창은 <picture> 하나 = 한 그림의 세로·가로 폭들뿐, 모든 때·날씨가 있는 파일로 간다", () => {
  for (const mode of sky.SKY_MODES) for (const weather of sky.ART_WEATHERS) for (const light of [true, false]) {
    const art = sky.skyArtFor(mode, weather, light);
    const pic = sky.skyPicture(art);
    const urls = [pic.src, ...pic.sources.flatMap((source) => source.srcSet.split(", ").map((part) => part.split(" ")[0]))];
    const names = new Set(urls.map((url) => url.replace(/^\/sky\/(wide|tall)\//, "").replace(/-\d+\.webp$/, "")));
    assert.deepEqual([...names], [`sky-${art.weather}-${art.time}`], `${mode}/${weather}: 그림 한 장만`);
    for (const url of urls) assert.ok(existsSync(file(url)), url);
  }
});

test("하늘 창 5가지 때: 낮 · 새벽 · 노을 · 밤 · 비, 그림 시간이 맞다", () => {
  assert.deepEqual([...sky.SKY_MODES], ["day", "dawn", "dusk", "night", "rain"]);
  assert.equal(sky.skyArtFor("dawn", "clear").time, "sunset");
  assert.equal(sky.skyArtFor("night", "cloud").time, "night");
  assert.deepEqual(sky.skyArtFor("rain", "clear", false), { weather: "rain", time: "night" });
  assert.deepEqual(sky.skyArtFor("rain", "snow"), { weather: "snow", time: "day" });
  for (const mode of sky.SKY_MODES) assert.equal(sky.SKY_WINDOW[mode].palette.sky.length, 3);
});

test("하늘 색은 한 벌: 하늘 창 5겹 · 하루 띠 · 띠 표시 색은 모두 tokens.css 의 --sky-* 토큰 이름(hex 없음)", async () => {
  const { readFile } = await import("node:fs/promises");
  const tokens = await readFile(new URL("../styles/tokens.css", import.meta.url), "utf8");
  const defined = new Set([...tokens.matchAll(/(--sky-[a-z0-9-]+)\s*:/g)].map((hit) => hit[1]));
  const colors = [
    ...sky.SKY_MODES.flatMap((mode) => Object.values(sky.SKY_WINDOW[mode].palette).flat()),
    ...sky.DAY_STRIP_STOPS.map(([, color]) => color),
    ...Object.values(sky.STRIP_MARKS).map((mark) => mark.cloud).filter(Boolean),
    sky.STRIP_RAIN_LINE,
  ];
  assert.ok(colors.length > 60);
  for (const color of colors) {
    const name = /^var\((--sky-[a-z0-9-]+)\)$/.exec(color)?.[1];
    assert.ok(name, `토큰 이름이 아님: ${color}`);
    assert.ok(defined.has(name), `tokens.css 에 없음: ${name}`);
  }
  const source = await readFile(new URL("../lib/sky-art.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b|rgba?\(/i, "lib/sky-art.ts 에 날 색 없음");
});

test("그림 날씨: 비·눈은 skyKind 와 같은 기준, 흐림·안개·구름은 WMO 코드", () => {
  const hour = (code, rain = 0, pop = 0) => ({ code, rain, pop, light: true, hour: 12 });
  for (const h of [hour(0), hour(2), hour(3), hour(45), hour(61), hour(73), hour(0, 0.3), hour(0, 0, 60), hour(95), hour(81), hour(86)]) {
    const kind = skyKind(h);
    const art = sky.artWeather(h);
    if (kind === "rain" || kind === "snow") assert.equal(art, kind, `code ${h.code}`);
    else assert.ok(!["rain", "snow"].includes(art), `code ${h.code}`);
  }
  assert.equal(sky.artWeather(hour(45)), "fog");
  assert.equal(sky.artWeather(hour(3)), "overcast");
  assert.equal(sky.artWeather(hour(1)), "cloud");
  assert.equal(sky.artWeather(hour(0)), "clear");
  for (const weather of sky.ART_WEATHERS) assert.ok(sky.STRIP_MARKS[weather], weather);
});

test("마네킹: 체감 12단계 × 날씨 5칸 모두 그림 한 장 + 윗옷·아래·양말", () => {
  assert.equal(grid.OUTFIT_GRID.length, 12 * grid.OUTFIT_WEATHERS.length);
  for (const cell of grid.OUTFIT_GRID) {
    const where = `${cell.level}/${cell.weather}`;
    for (const who of ["w", "m"]) assert.ok(existsSync(file(cell.pics[who].src)), `${where} ${cell.pics[who].src}`);
    assert.deepEqual(cell.tags.map((tag) => tag.slot), ["head", "top", "hand", "bottom", "feet"]);
    for (const slot of ["top", "bottom", "feet"]) assert.ok(cell.tags.find((tag) => tag.slot === slot).item, `${where} ${slot}`);
    const kind = { day: "L", night: "N", rain: "R", rain_night: "R", snow: "R" }[cell.weather];
    assert.equal(cell.pic[0], kind, `${where} → ${cell.pic}`);
  }
});

test("빠진 옷 그림 목록: 아직 파일이 없고, 그 칸들은 want 로 가리킨다", () => {
  const wants = new Set(grid.OUTFIT_GRID.map((cell) => cell.want).filter(Boolean));
  for (const art of grid.OUTFIT_ART_MISSING) {
    for (const url of art.files) assert.ok(!existsSync(file(url)), `${url} 이 생겼으면 목록·자료를 고치기`);
    if (art.id !== "H1") assert.ok(wants.has(art.id), art.id);
  }
  for (const id of wants) assert.ok(grid.OUTFIT_ART_MISSING.some((art) => art.id === id), id);
});
