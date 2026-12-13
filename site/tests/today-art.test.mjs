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
const { default: outfitData } = await import("../data/outfit-v24.json");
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
    const kind = { day: /^L(0[1-9]|1[0-2])$/, night: /^N[123]$/, rain: /^R[123]$/, rain_night: /^RN[123]$/, snow: /^SN[123]$/ }[cell.weather];
    // 체감 0° 이하 비 = 빙판(lib/outfit conditionsOf snow_ice) → 눈·빙판 SN 그림
    const icy = cell.weather.startsWith("rain") && (outfitData.levels.find((level) => level.id === cell.level).max ?? 99) <= 0;
    assert.match(cell.pic, icy ? /^SN[123]$/ : kind, `${where} → ${cell.pic}`);
    // 비·비 오는 밤·눈 묶음 번호 = levels.json 비 띠(1 = L01~L05, 2 = L06~L08, 3 = L09~L12)
    if (/^(R|RN|SN)\d$/.test(cell.pic)) assert.ok(outfitData.bands.rain[`R${cell.pic.slice(-1)}`].includes(cell.level), `${where} → ${cell.pic}`);
    for (const who of ["w", "m"]) assert.equal(cell.pics[who].src, `/outfit/v24/${who}_${cell.pic}.webp`, `${where} 그림 = 고른 id`);
    assert.equal(cell.want, null, `${where}: 빠진 그림 칸 0`);
  }
  assert.deepEqual([...new Set(grid.OUTFIT_GRID.filter((cell) => cell.weather === "rain_night").map((cell) => cell.pic))], ["SN1", "RN1", "RN2", "RN3"]);
  assert.deepEqual([...new Set(grid.OUTFIT_GRID.filter((cell) => cell.weather === "snow").map((cell) => cell.pic))], ["SN1", "SN2", "SN3"]);
});

test("옷 그림 자료: 빠진 그림 0, 모든 그림 파일이 있고 점 좌표는 0~1 안", () => {
  assert.deepEqual(grid.OUTFIT_ART_MISSING, [], "빠진 옷 그림 목록은 비어 있다");
  const ids = ["RN1", "RN2", "RN3", "SN1", "SN2", "SN3", "H1"];
  for (const id of ids) assert.ok(outfitData.situations.some((sit) => sit.id === id), `${id} 자료`);
  const arts = [...outfitData.levels, ...outfitData.situations];
  assert.equal(arts.length, 12 + 13);
  for (const art of arts) for (const who of ["w", "m"]) {
    const pic = art.pics[who];
    assert.equal(pic.src, `/outfit/v24/${who}_${art.id}.webp`);
    assert.ok(existsSync(file(pic.src)), `${pic.src} 없음`);
    assert.ok(pic.dots.length > 0, `${art.id}/${who} 점`);
    for (const dot of pic.dots) {
      assert.ok(art.items.includes(dot.item), `${art.id}/${who}: 점 "${dot.item}" 은 그림 옷`);
      for (const v of dot.at) assert.ok(v >= 0 && v <= 1, `${art.id}/${who} ${dot.item} ${dot.at}`);
    }
  }
  for (const cell of grid.OUTFIT_GRID) for (const tag of cell.tags) for (const who of ["w", "m"]) {
    const at = tag.at[who];
    if (at) for (const v of at) assert.ok(v >= 0 && v <= 1, `${cell.level}/${cell.weather} ${tag.slot}`);
  }
});
