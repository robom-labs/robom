// 새 화면(public/m/)이 나눠 받는 자료: 대회 하나, 코스 지역마다 하나, 출처 하나. 모두 site/data 의 진짜 자료에서 굽는다(scripts/build-ui.mjs 가 부른다).
// 화면에는 window.__UI.data 로 파일 이름만 실린다 — { spots: 주소, races: 주소, credits: 주소, cx: { 지역: [주소, 곳 수, [남, 서, 북, 동]] } }.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** 화면의 지역 17개(광주와 전남은 자료에서 "전남광주"라 시·군·구로 나눈다). */
const SLUG = { 서울: "seoul", 경기: "gyeonggi", 인천: "incheon", 강원: "gangwon", 대전: "daejeon", 세종: "sejong", 충북: "chungbuk", 충남: "chungnam", 부산: "busan", 대구: "daegu", 울산: "ulsan", 경북: "gyeongbuk", 경남: "gyeongnam", 광주: "gwangju", 전북: "jeonbuk", 전남: "jeonnam", 제주: "jeju" };
export const sidoOf = (sido, city) => (sido === "전남광주" ? (/^(동구|서구|남구|북구|광산구)$/.test(city ?? "") ? "광주" : "전남") : sido);

const courseName = (name) => name.replace(/ ?\(.*\)/, "").replace(/ ?· ?/g, ", ").replace(/ 구간$/, "").replace(/^한강 (강북|강남) /, "한강 ").trim();
const raceName = (name) => name.replace(/ ?· ?/g, " ").trim();
const day = (value) => (value ? value.slice(0, 10) : undefined);

const hour = (iso) => { const at = typeof iso === "string" ? iso.slice(11, 16) : ""; return /^\d\d:\d\d$/.test(at) && at !== "00:00" && at !== "23:59" ? at : ""; };

/** 대회 전부. 접수 상태는 화면이 오늘 날짜로 다시 계산한다(lib/race-reg.ts 와 같은 규칙). */
/** 올해 값이 비었을 때 보일 지난 대회 값(h)과 제한 시간(m). 화면은 늘 해를 함께 적는다(말씀 382). */
function lastBits(race, last) {
  const { l, m } = last[race.id] ?? {};
  const h = l && { ...(l.y ? { y: l.y } : {}), ...(!race.venue && l.v ? { v: l.v.replace(/ ?· ?/g, ", ") } : {}), ...(!race.startTime && l.t ? { t: l.t } : {}), ...(!race.distances.length && l.k ? { k: l.k } : {}) };
  return { ...(h && (h.v || h.t || h.k) ? { h } : {}), ...(m ? { m: [m.y === race.year ? 0 : m.y, ...m.i.map(([label, sec]) => [label, Math.round(sec / 60)])] } : {}) };
}

/** 올해 날짜를 모르는 대회: nd 1 = 지난 대회가 열린 달에 묶는다(d 는 그 달의 마지막 날, 화면에는 「날짜 미정」과 지난 대회 날만), nd 2 = 달도 모름. */
function undated(race) {
  const month = race.prevDate?.slice(5, 7);
  return month ? { d: new Date(Date.UTC(race.year, +month, 0)).toISOString().slice(0, 10), nd: 1 } : { d: `${race.year}-12-31`, nd: 2 };
}

export function uiRaces(races, venues, locateAt, last = {}) {
  const names = new Map();
  return races.map((race) => {
    let n = raceName(race.name);
    const again = names.get(n) ?? 0;
    names.set(n, again + 1);
    if (again) n = `${n} ${race.city ?? race.sido}${again > 1 ? ` ${again}` : ""}`;
    const spot = venues[race.id];
    const exact = Number.isFinite(spot?.lat) && Number.isFinite(spot?.lng);
    const at = exact ? [spot.lat, spot.lng] : locateAt(race.sido, race.city);
    return {
      i: race.id, n, s: sidoOf(race.sido, race.city), c: race.city ?? "", k: race.distances.map((item) => item.label),
      ...(race.date ? { d: race.date } : undated(race)), ...(race.prevDate ? { pd: race.prevDate } : {}), ...(race.startTime ? { t: race.startTime } : {}),
      ...(race.venue ? { v: race.venue.replace(/ ?· ?/g, ", ") } : {}), ...(day(race.regOpen) ? { o: day(race.regOpen) } : {}), ...(day(race.regClose) ? { e: day(race.regClose) } : {}),
      // 그날 안에서도 열고 닫히는 시각(하루의 처음과 끝은 날짜로 충분해 적지 않는다).
      ...(hour(race.regOpen) ? { oh: hour(race.regOpen) } : {}), ...(hour(race.regClose) ? { eh: hour(race.regClose) } : {}),
      ...(race.fee ? { f: race.fee } : {}), u: race.registrationUrl ?? race.officialUrl, ...(race.registrationUrl && race.officialUrl !== race.registrationUrl ? { w: race.officialUrl } : {}),
      ...(race.status === "tentative" ? { tt: 1 } : {}), ...lastBits(race, last), p: at.map((v) => +v.toFixed(5)), ...(exact ? { px: 1 } : {}),
    };
  });
}

/** 선을 약 4m 로 단순화하고 소수 다섯째 자리로. */
function slim(path, tolerance = 4) {
  if (path.length < 3) return path;
  const k = Math.cos((path[0][0] * Math.PI) / 180) * 111_320;
  const xy = path.map(([lat, lng]) => [lng * k, lat * 110_540]);
  const keep = new Uint8Array(path.length);
  keep[0] = keep[path.length - 1] = 1;
  const stack = [[0, path.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop();
    const [ax, ay] = xy[from];
    const dx = xy[to][0] - ax, dy = xy[to][1] - ay, len = Math.hypot(dx, dy);
    let far = 0, at = 0;
    for (let i = from + 1; i < to; i += 1) {
      const d = len < 1 ? Math.hypot(xy[i][0] - ax, xy[i][1] - ay) : Math.abs(dy * (xy[i][0] - ax) - dx * (xy[i][1] - ay)) / len;
      if (d > far) { far = d; at = i; }
    }
    if (far > tolerance) { keep[at] = 1; stack.push([from, at], [at, to]); }
  }
  return path.filter((_, i) => keep[i]);
}
const points = (path) => slim(path).map(([lat, lng]) => [+lat.toFixed(5), +lng.toFixed(5)]);

/** 코스: 사람이 검수한 곳(places.json) + 선이 있는 자료(공공데이터 · OpenStreetMap). 선이 없으면 그릴 길이 없어 뺀다. */
export function uiCourses(site) {
  const json = (path) => JSON.parse(readFileSync(join(site, "data", path), "utf8"));
  const { places } = json("places.json");
  const { courses } = json("places-courses.json");
  const { photos } = json("place-photos.json");
  const { conditions } = json("place-conditions.json");
  const easy = json("place-easy.json").places;
  const out = {};
  const credits = {};
  const add = (region, item) => (out[region] ??= []).push(item);
  for (const place of places) {
    const course = courses[place.id];
    if (!course?.path || course.path.length < 2) continue;
    const photo = photos[place.id]?.[0];
    const cond = conditions[place.id] ?? {};
    const near = (spot) => spot && spot.meters <= 200;
    add(SLUG[sidoOf(place.sido, place.city)], {
      i: place.id, n: courseName(place.name), k: place.kind, c: place.city, a: +place.lat.toFixed(5), g: +place.lng.toFixed(5), km: +course.km.toFixed(1), l: Boolean(course.loop), p: points(course.path),
      ...(photo ? { ph: photo.src } : {}), ...(near(cond.toilet) ? { wc: 1 } : {}), ...(near(cond.water) ? { wt: 1 } : {}), ...(easy[place.id]?.labels?.includes("밝은 길") ? { lt: 1 } : {}),
    });
    if (photo) credits[place.id] = [photo.author ?? "", photo.license ?? "", photo.page ?? photo.licenseUrl ?? ""];
  }
  for (const [dir, tier] of [["d2-places", "p"], ["osm-places", "o"]]) {
    const base = join(site, "data", dir);
    if (!existsSync(base)) continue;
    const lines = {};
    for (const name of readdirSync(join(base, "lines"))) if (name.endsWith(".json")) Object.assign(lines, json(`${dir}/lines/${name}`).lines);
    for (const name of readdirSync(base)) {
      if (!name.endsWith(".json")) continue;
      for (const place of json(`${dir}/${name}`).places) {
        const path = lines[place.id]?.path;
        if (!path || path.length < 2 || !((place.km ?? place.edgeKm) >= 0.3)) continue;
        add(SLUG[sidoOf(place.sido, place.city)], { i: place.id, n: courseName(place.name), k: place.kind, c: place.city, a: +place.lat.toFixed(5), g: +place.lng.toFixed(5), km: +(place.km ?? place.edgeKm).toFixed(1), l: Boolean(place.loop || place.edgeKm), p: points(path), r: tier });
      }
    }
  }
  return { regions: out, credits };
}

export async function writeUiData(site, outDir) {
  const json = (path) => JSON.parse(readFileSync(join(site, "data", path), "utf8"));
  mkdirSync(join(outDir, "data"), { recursive: true });
  const put = (name, value) => {
    const text = JSON.stringify(value);
    const file = `data/${name}-${createHash("sha256").update(text).digest("hex").slice(0, 10)}.json`;
    writeFileSync(join(outDir, file), text);
    return file;
  };
  const { locate } = await import("../../data/regions.ts");
  const at = (sido, city) => { const spot = locate(sido, city); return [spot.lat, spot.lng]; };
  const { regions, credits } = uiCourses(site);
  const cx = {};
  for (const [region, list] of Object.entries(regions)) {
    const box = [90, 180, -90, -180];
    for (const { p } of list) for (const [lat, lng] of p) { box[0] = Math.min(box[0], lat); box[1] = Math.min(box[1], lng); box[2] = Math.max(box[2], lat); box[3] = Math.max(box[3], lng); }
    cx[region] = [put(`cx-${region}`, list), list.length, box.map((v) => +v.toFixed(3))];
  }
  // 정모를 짜 볼 때의 모일 곳(로그인 전에도 보임): 서버의 정모 장소와 같은 목록(places.json).
  const spots = json("places.json").places.map((place) => [place.id, place.name.replace(/ ?· ?/g, ", "), +place.lat.toFixed(5), +place.lng.toFixed(5)]);
  return { spots: put("spots", spots), races: put("races", uiRaces(json("races.json").races, json("race-venues.json"), at, json("race-last.json"))), credits: put("credits", credits), cx };
}
