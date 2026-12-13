// 오늘 2차(T2-P) 계산 — 하늘 창 때 5가지 · 하루 하늘 띠 자료 · 하늘 그림 고르기(lib/sky-art) · 마네킹 이름표 5 · 챙길 것 알약 3.
// 빌드 없이 .ts 를 바로 불러온다(`node --experimental-strip-types --test`). 화면 없이 값만 본다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);
const sky = await import("../lib/today-sky.ts");
const outfit = await import("../lib/outfit.ts");
const { scoreHour } = await import("../lib/score.ts");
const model = await import("../lib/today-model.ts");

const scored = (hour) => ({ ...hour, ...scoreHour(hour) });
const SEOUL = { lat: 37.5665, lng: 126.978 };
const hourOf = (hour, more = {}) => ({ time: `2026-12-13T${String(hour).padStart(2, "0")}:00`, hour, temp: 4, feel: 2, humidity: 50, dew: -6, pop: 0, rain: 0, wind: 2, uv: 1, code: 0, pm25: null, light: hour >= 8 && hour <= 17, ...more });

test("sunHours: 서울 동지 무렵 해 뜨고 지는 시각(오전 7:4x · 오후 5:1x), 하지 무렵(5:1x · 7:5x)", () => {
  const winter = sky.sunHours(SEOUL.lat, SEOUL.lng, "2026-12-13");
  assert.ok(winter.rise > 7.5 && winter.rise < 7.85, `동지 해 뜸 ${winter.rise}`);
  assert.ok(winter.set > 17.1 && winter.set < 17.4, `동지 해 짐 ${winter.set}`);
  const summer = sky.sunHours(SEOUL.lat, SEOUL.lng, "2026-06-21");
  assert.ok(summer.rise > 5.1 && summer.rise < 5.35, `하지 해 뜸 ${summer.rise}`);
  assert.ok(summer.set > 19.8 && summer.set < 20.05, `하지 해 짐 ${summer.set}`);
  const busan = sky.sunHours(35.1796, 129.0756, "2026-12-13");
  assert.ok(busan.rise < winter.rise, "동쪽(부산)이 더 일찍 뜸");
});

test("skyCond: 날씨 코드·강수 → 하늘 6가지(맑음 · 구름 · 흐림 · 비 · 눈 · 안개)", () => {
  assert.equal(sky.skyCond({ code: 0, rain: 0, pop: 0 }), "clear");
  assert.equal(sky.skyCond({ code: 2, rain: 0, pop: 10 }), "cloud");
  assert.equal(sky.skyCond({ code: 3, rain: 0, pop: 30 }), "overcast");
  assert.equal(sky.skyCond({ code: 45, rain: 0, pop: 0 }), "fog");
  assert.equal(sky.skyCond({ code: 61, rain: 0.5, pop: 70 }), "rain");
  assert.equal(sky.skyCond({ code: 3, rain: 0, pop: 60 }), "rain", "확률 60% 이상이면 비(today-model skyKind 와 같은 기준)");
  assert.equal(sky.skyCond({ code: 71, rain: 0, pop: 70 }), "snow");
  assert.equal(sky.skyCond({ code: 3, rain: 0, pop: 20, snow: 1 }), "snow", "적설이 있으면 눈");
});

test("skyTime: 때 5가지 — 해 뜨고 지는 시각으로 새벽 · 낮 · 노을 · 밤, 비가 오면 비", () => {
  const sun = { rise: 7.7, set: 17.25 };
  assert.equal(sky.skyTime(3, "clear", sun), "night");
  assert.equal(sky.skyTime(7.5, "clear", sun), "dawn");
  assert.equal(sky.skyTime(8.2, "cloud", sun), "dawn", "해 뜬 뒤 45분까지 새벽");
  assert.equal(sky.skyTime(12, "clear", sun), "day");
  assert.equal(sky.skyTime(17, "overcast", sun), "dusk");
  assert.equal(sky.skyTime(17.9, "clear", sun), "dusk", "해 진 뒤 45분까지 노을");
  assert.equal(sky.skyTime(18.5, "clear", sun), "night");
  assert.equal(sky.skyTime(12, "rain", sun), "rain");
  assert.equal(sky.skyTime(22, "rain", sun), "rain", "밤비도 비(그림은 비-밤)");
  assert.equal(sky.skyTime(12, "snow", sun), "day", "눈은 때 그림 + 눈송이");
  assert.deepEqual([...sky.SKY_TIMES].sort(), ["dawn", "day", "dusk", "night", "rain"]);
});

test("하늘 그림: 때 · 하늘 → lib/sky-art(T2-D) 그림 한 장(새벽 = 노을 그림, 비 오는 밤 = 비-밤), 첫 화면은 <picture> 하나", async () => {
  const art = await import("../lib/sky-art.ts");
  assert.deepEqual(sky.skyArt("day", "clear", false), { weather: "clear", time: "day" });
  assert.deepEqual(sky.skyArt("dawn", "cloud", false), { weather: "cloud", time: "sunset" }, "새벽은 노을 그림");
  assert.deepEqual(sky.skyArt("dusk", "fog", false), { weather: "fog", time: "sunset" });
  assert.deepEqual(sky.skyArt("night", "snow", true), { weather: "snow", time: "night" });
  assert.deepEqual(sky.skyArt("rain", "rain", true), { weather: "rain", time: "night" }, "비 오는 밤");
  assert.deepEqual(sky.skyArt("rain", "rain", false), { weather: "rain", time: "day" });
  // 하늘 6가지 = 그림 날씨 6가지, 때 5가지 = 하늘 창 5가지(같은 이름 한 벌)
  assert.deepEqual([...sky.SKY_TIMES], [...art.SKY_MODES]);
  for (const weather of art.ART_WEATHERS) assert.equal(sky.skyCond({ code: { clear: 0, cloud: 2, overcast: 3, rain: 61, snow: 73, fog: 45 }[weather], rain: weather === "rain" ? 1 : 0, pop: 0 }), weather);
  const names = new Set();
  for (const time of sky.SKY_TIMES) for (const cond of art.ART_WEATHERS) for (const dark of [false, true]) {
    const one = sky.skyArt(time, cond, dark);
    names.add(`sky-${one.weather}-${one.time}`);
    const pic = art.skyPicture(one);
    const files = new Set([pic.src, ...pic.sources.flatMap((source) => source.srcSet.split(", ").map((part) => part.split(" ")[0]))].map((url) => url.replace(/^\/sky\/(wide|tall)\//, "").replace(/-\d+\.webp$/, "")));
    assert.equal(files.size, 1, `${time}/${cond}: 그림 한 장만 받는다`);
  }
  for (const name of names) assert.match(name, /^sky-(clear|cloud|overcast|rain|snow|fog)-(day|sunset|night)$/);
});

test("rainLevel · rainRuns: 비 세기 단계와 비 오는 시간 묶음(40% 이상 또는 양)", () => {
  assert.equal(sky.rainLevel("clear", 5), 0);
  assert.equal(sky.rainLevel("rain", 0.5), 1);
  assert.equal(sky.rainLevel("rain", 3), 2);
  assert.equal(sky.rainLevel("rain", 15), 3);
  const day = Array.from({ length: 24 }, (_, hour) => ({ hour, pop: hour >= 21 ? 60 : hour === 5 ? 30 : 0, rain: hour === 22 ? 1.5 : 0 }));
  assert.deepEqual(sky.rainRuns(day), [{ a: 21, b: 24, pop: 60, mm: 1.5 }]);
});

test("dayStrip: 시간마다 하늘 · 점수 · 비를 예보 그대로, 좋은 때 1·2·3등 표시", () => {
  const sun = sky.sunHours(SEOUL.lat, SEOUL.lng, "2026-12-13");
  const raw = Array.from({ length: 24 }, (_, hour) => hourOf(hour, hour >= 21 ? { pop: 60, rain: 1, code: 61 } : hour === 15 ? { code: 3 } : {}));
  const day = raw.map((hour) => ({ ...hour, ...scoreHour(hour) }));
  const top = model.topWindows([day, day], 9);
  const strip = sky.dayStrip(day, sun, top.ranks);
  assert.equal(strip.length, 24);
  for (const [index, cell] of strip.entries()) {
    assert.equal(cell.score, day[index].score, "점수는 예보 점수 그대로");
    assert.equal(cell.temp, raw[index].temp);
    assert.equal(cell.wind, raw[index].wind);
    assert.equal(cell.pop, raw[index].pop);
  }
  assert.equal(strip[3].sky, "night");
  assert.equal(strip[12].sky, "day");
  assert.equal(strip[15].cond, "overcast");
  assert.equal(strip[22].sky, "rain");
  assert.ok(strip[22].wet && !strip[12].wet);
  const ranked = strip.filter((cell) => cell.rank === 1);
  assert.ok(ranked.length >= 1 && ranked.every((cell) => cell.hour >= top.ranks[0].a && cell.hour < top.ranks[0].b), "1등 시간 칸");
  assert.deepEqual(sky.flagsOf(top.ranks).map((flag) => flag.no), top.ranks.slice(0, 3).map((_, index) => index + 1));
  assert.equal(sky.flagsOf(top.ranks)[0].at, (top.ranks[0].a + top.ranks[0].b) / 2);
});

test("bandStops · sunAt: 하늘 띠 색은 해 뜨고 지는 시각을 따라가고, 해는 밤에 없다", async () => {
  const sun = { rise: 7.7, set: 17.25 };
  const stops = sky.bandStops(sun);
  assert.equal(stops[0].at, 0);
  assert.equal(stops.at(-1).at, 24);
  for (let index = 1; index < stops.length; index += 1) assert.ok(stops[index].at >= stops[index - 1].at, "앞으로만");
  assert.equal(stops.find((stop) => stop.tone === "dawn").at, 7.7);
  assert.equal(stops.find((stop) => stop.tone === "dusk").at, 17.25);
  assert.equal(sky.sunAt(3, sun), null);
  assert.equal(sky.sunAt(20, sun), null);
  const noon = sky.sunAt((7.7 + 17.25) / 2, sun);
  assert.ok(Math.abs(noon.y) < 1e-9, "한낮에 꼭대기");
  assert.equal(sky.sunAt(7.7, sun).y, 1, "해 뜰 때 바닥");
  // 백야 같은 극단 좌표에서도 멈춤점이 0..24 밖으로 나가지 않음
  for (const stop of sky.bandStops({ rise: -1, set: 25 })) assert.ok(stop.at >= 0 && stop.at <= 24);
  const tokens = await readFile(new URL("../styles/tokens.css", import.meta.url), "utf8");
  for (const stop of stops) assert.match(tokens, new RegExp(`--sky-band-${stop.tone}\\s*:`), `--sky-band-${stop.tone} 토큰`);
});

test("numberRows: [숫자로 보기] 줄은 3시간마다 + 고른 시각", () => {
  assert.deepEqual(sky.numberRows(13, null), [13, 15, 18, 21]);
  assert.deepEqual(sky.numberRows(13, 14), [13, 14, 15, 18, 21]);
  assert.deepEqual(sky.numberRows(6, null), [6, 9, 12, 15, 18, 21]);
  assert.deepEqual(sky.numberRows(23, null), [23]);
});

test("mannequinTags: 이름표 5(머리 · 윗옷 · 장갑 · 아래 · 양말), 그림 점에 잇고, 없는 부위는 '없이'", () => {
  const cold = outfit.outfitFor(hourOf(9, { feel: -6, light: true }), "fit", "w");
  const tags = outfit.mannequinTags(cold.parts, cold.pic);
  assert.deepEqual(tags.map((tag) => tag.label), ["머리", "윗옷", "장갑", "아래", "양말"]);
  assert.deepEqual(tags.map((tag) => tag.text), ["비니", "바람막이", "장갑", "기모 타이츠", "긴 양말"]);
  const wind = cold.pic.dots.find((dot) => dot.item === "바람막이");
  assert.deepEqual(tags[1].at, wind.at, "윗옷 이름표는 겉옷(바람막이) 점에");
  assert.deepEqual(tags[2].at, cold.pic.dots.find((dot) => dot.item === "장갑").at);
  for (const tag of tags) assert.ok(tag.at[0] >= 0 && tag.at[0] <= 1 && tag.at[1] >= 0 && tag.at[1] <= 1, `${tag.label} 점은 그림 안`);
  assert.ok(tags.every((tag, index) => index === 0 || tag.at[1] >= tags[0].at[1]), "머리가 맨 위");
  const warm = outfit.outfitFor(hourOf(13, { feel: 18, light: true }), "fit", "m");
  const warmTags = outfit.mannequinTags(warm.parts, warm.pic);
  assert.equal(warmTags.length, 5);
  assert.equal(warmTags[0].none, true);
  assert.equal(warmTags[0].text, outfit.TAG_NONE);
  assert.equal(warmTags[2].text, outfit.TAG_NONE, "따뜻하면 장갑 없이");
  assert.equal(warmTags[1].text, "반팔");
  // 밤 그림(N1): 그림 속 옷 이름으로
  const night = outfit.outfitFor(hourOf(22, { feel: -3, light: false }), "fit", "w");
  assert.equal(night.sit?.id, "N1");
  const nightTags = outfit.mannequinTags(night.parts, night.pic);
  assert.equal(nightTags[1].text, "바람막이");
  assert.deepEqual(nightTags[1].at, night.pic.dots.find((dot) => dot.item === "바람막이").at);
  assert.equal(outfit.tagText("반팔(빨리 마르는 옷, 면은 피하기)"), "반팔");
  assert.equal(outfit.tagText("기모 긴팔 + 패딩 러닝 재킷(지퍼 끝까지)"), "패딩 러닝 재킷");
});

test("마네킹 그림: 비 오는 밤 = RN · 눈 = SN · 폭염 = H1 그림과 그 그림 옷 이름표(R · L12 로 대신 안 씀)", () => {
  const fitAt = (more) => outfit.outfitFor(scored(hourOf(12, { light: true, ...more })), "fit", "w");
  const rainNight = fitAt({ feel: 10, temp: 10, rain: 1, pop: 80, code: 61, light: false });
  assert.equal(outfit.wantedArtId(rainNight), "RN2");
  const snow = fitAt({ feel: -2, temp: -2, snow: 1, pop: 80, code: 73 });
  assert.equal(outfit.wantedArtId(snow), "SN1");
  const heat = fitAt({ feel: 33, temp: 32 });
  assert.equal(outfit.wantedArtId(heat), "H1");
  assert.equal(outfit.wantedArtId(fitAt({ feel: 10, temp: 10, rain: 1, pop: 80, code: 61 })), "R2", "낮 비는 R 그림 그대로");
  assert.equal(outfit.wantedArtId(fitAt({ feel: 10, temp: 10, light: false })), "N2", "맑은 밤은 N 그림 그대로");
  const want = {
    RN2: { head: "챙 모자", top: "방수 재킷", bottom: "긴 타이츠" },
    SN1: { head: "비니", top: "보온 방수 재킷", hand: "방한 장갑", bottom: "기모 타이츠", feet: "방한 양말" },
    H1: { head: "모자", top: "메시 싱글렛", bottom: "짧은 스플릿 반바지" },
  };
  for (const fit of [rainNight, snow, heat]) for (const who of ["w", "m"]) {
    const id = outfit.wantedArtId(fit);
    const look = outfit.mannequinFor(fit, who);
    assert.ok(outfit.outfitArt(id), `${id} 자료`);
    assert.equal(look.pic?.src, `/outfit/v24/${who}_${id}.webp`, `${id}/${who} 그림`);
    assert.equal(look.tags.length, 5);
    for (const [key, text] of Object.entries(want[id])) assert.equal(look.tags.find((tag) => tag.key === key).text, text, `${id}/${who} ${key}`);
    // 그림 옷 이름표는 그 그림 점 위에(점 없는 옷만 기본 자리), 모두 0~1 안
    for (const tag of look.tags) for (const v of tag.at) assert.ok(v >= 0 && v <= 1, `${id}/${who} ${tag.key}`);
    const dotted = look.tags.filter((tag) => look.pic.dots.some((dot) => dot.at[0] === tag.at[0] && dot.at[1] === tag.at[1]));
    assert.ok(dotted.length >= 3, `${id}/${who}: 이름표 3개 이상이 그림 점에`);
  }
  assert.equal(outfit.partOf("반사 띠"), "gear");
  assert.equal(outfit.partOf("미끄럼 방지 러닝화"), "feet");
});

test("마네킹 그림: 모든 체감 · 날씨 · 두께 · 여남 칸에 그림이 있고(빠진 칸 0), 가리키는 그림은 public 에 있다", async () => {
  const { existsSync } = await import("node:fs");
  const { execFileSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const root = fileURLToPath(new URL("..", import.meta.url));
  // 성긴(sparse) 작업 폴더에서는 public 이 비어 있을 수 있어 git 목록도 본다(CI 는 파일 그대로).
  let tracked = new Set();
  try { tracked = new Set(execFileSync("git", ["ls-files", "public/outfit"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean)); } catch { /* git 없음: 파일만 본다 */ }
  const has = (url) => existsSync(`${root}public${url}`) || tracked.has(`public${url}`);
  let cells = 0;
  for (let feel = -16; feel <= 36; feel += 2) for (const weather of ["day", "night", "rain", "rain_night", "snow"]) for (const sense of ["light", "fit", "warm"]) for (const who of ["w", "m"]) {
    const wet = weather.startsWith("rain");
    const hour = scored(hourOf(12, { feel, temp: feel, light: !weather.endsWith("night"), rain: wet ? 1 : 0, pop: wet || weather === "snow" ? 80 : 0, code: wet ? 61 : weather === "snow" ? 73 : 0, snow: weather === "snow" ? 1 : 0 }));
    const look = outfit.mannequinFor(outfit.outfitFor(hour, sense, who), who);
    cells += 1;
    assert.equal(look.tags.length, 5);
    assert.ok(look.pic, `${feel}°/${weather}/${sense}/${who}: ${look.id} 그림 빠짐`);
    assert.ok(has(look.pic.src), `${feel}°/${weather}/${sense}/${who}: ${look.pic.src} 없음`);
  }
  assert.ok(cells > 500);
});

test("carryPills: 챙길 것 알약 3 — 상황 → 단계 → 늘 챙길 것, 괄호 덧말 없이, 겹침 없이", () => {
  const rainy = outfit.outfitFor(hourOf(14, { feel: 10, pop: 80, rain: 2, code: 61, light: true }), "fit", "w");
  const pills = outfit.carryPills(rainy.conds, rainy.level);
  assert.equal(pills.length, 3);
  assert.deepEqual(pills, ["휴대폰 넣을 지퍼백", "바셀린", "끝나고 갈아입을 마른 양말·수건"]);
  const mild = outfit.outfitFor(hourOf(10, { feel: 10, light: true }), "fit", "w");
  assert.deepEqual(outfit.carryPills(mild.conds, mild.level), ["휴대폰", "교통카드나 카드 한 장", "집 열쇠"], "상황·단계 것이 없으면 늘 챙길 것");
  for (const pill of [...pills, ...outfit.carryPills(mild.conds, mild.level)]) assert.doesNotMatch(pill, /[()]/);
});

test("오늘 화면 2차: 반원 게이지 · 24칸 막대 띠 · 시간별 막대 그래프 · 표가 없다", async () => {
  const screen = await readFile(new URL("../app/today/TodayScreen.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(screen, /ScoreGauge|ScoreBand|td-hch|td-hcol|td-bars|<table|<Table/, "옛 반원 · 막대 띠 · 막대 그래프 · 표 없음");
  assert.match(screen, /<SkyWindow/);
  assert.match(screen, /<DayBand/);
  assert.match(screen, /<Mannequin/);
});

test("이번 주말 대회: race-collections weekendsFrom 과 같은 주말, 동네에서 가까운 것, 없으면 다음 주말, 그것도 없으면 null", async () => {
  const weekend = await import("../lib/weekend-race.ts");
  const { weekendsFrom } = await import("../lib/race-collections.ts");
  for (const today of ["2026-12-14", "2026-12-18", "2026-12-19", "2026-12-20", "2027-01-01"]) assert.deepEqual(weekend.weekendPair(today), weekendsFrom(today), today);
  const race = (id, date, sido, city) => ({ id, name: id, date, sido, city, distances: [] });
  const seoul = { lat: 37.5665, lng: 126.978, sido: "서울" };
  const list = [race("busan", "2026-12-19", "부산", "해운대구"), race("mapo", "2026-12-20", "서울", "마포구"), race("old", "2026-12-12", "서울", "마포구")];
  const hit = weekend.weekendRaceNear("2026-12-14", seoul, list);
  assert.equal(hit.race.id, "mapo", "가까운 대회");
  assert.equal(hit.next, false);
  assert.equal(hit.days, 6);
  const later = weekend.weekendRaceNear("2026-12-14", seoul, [race("next", "2026-12-26", "부산", "해운대구")]);
  assert.equal(later.race.id, "next");
  assert.equal(later.next, true, "이번 주말이 비면 다음 주말");
  assert.equal(weekend.weekendRaceNear("2026-12-14", seoul, [race("far", "2027-01-09", "서울", "마포구"), race("tba", null, "서울", null)]), null, "두 주말 다 없으면 칸 없음");
  assert.equal(weekend.weekendRaceNear("2026-12-20", seoul, [race("sat", "2026-12-19", "서울", "마포구")]), null, "지난 토요일 대회는 안 보임");
});
