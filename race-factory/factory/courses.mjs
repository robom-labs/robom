// courses.mjs — 대회 자료 칸(gpx_url)의 주최 측 GPX 를 사이트 코스 선으로 바꿔 race-factory/courses/gpx-lines.json 에 둔다.
// 사이트로 옮기는 일은 site/scripts/import-race-courses.mjs --factory 가 한다(장소 좌표·종목별 이유도 함께).
//
// race-factory 대회 한 개에 붙일 수 있는 코스 칸(모두 없어도 됨, 공식 페이지에서 본 것만):
//   "course_url":  "https://…"                      공식 코스 안내 쪽(그림은 복사하지 않고 링크만)
//   "gpx_url":     {"하프": "https://…/half.gpx", "트레일20K": {"url": "https://…/20k.gpx", "km": 18.5}}
//                   km = 공식 실거리(트레일은 종목 이름과 다를 때가 많다). 없으면 종목 이름의 거리.
//   "venue_lat", "venue_lng":  출발·도착 장소(venue) 좌표 — 공식 안내의 장소를 지도에서 찾은 것
//   "course_notes": {"트레일12K": "주최 측 12K GPX 미공개"}   선이 없는 종목의 쉬운 말 이유(10자 이상)
//
// 규칙: 주최 측 .gpx 파일만 선으로 쓴다(압축 파일·그림 따라 그리기는 사람이 확인해 따로). 길이가 공식 거리 ±3% 밖이면 넣지 않는다.
// 같은 주소의 선이 이미 있으면 다시 받지 않는다. 받을 때는 정직한 UA, 20초 제한, 한 파일씩.
//
// 쓰는 법:  node race-factory/factory/courses.mjs [--today YYYY-MM-DD] [--offline]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const UA = "Mozilla/5.0 (compatible; robom-race-courses/1.0; +https://robom.kr/help/)";
export const LINES_PATH = join(ROOT, "courses", "gpx-lines.json");

/** 자료 공장의 종목 글자 → 사이트 종목 이름과 거리(site/scripts/build-races.mjs 와 같은 규칙). */
export function siteDistance(raw) {
  const text = String(raw).trim();
  if (text === "풀") return { label: "풀", km: 42.195 };
  if (text === "하프") return { label: "하프", km: 21.0975 };
  const trail = text.match(/^트레일\s*([\d.]+)K$/i);
  if (trail) return { label: `트레일 ${trail[1]}K`, km: Number(trail[1]) };
  const road = text.match(/^([\d.]+)K$/i);
  if (road) return { label: `${road[1]}K`, km: Number(road[1]) };
  return { label: text, km: null };
}

const toRad = (deg) => (deg * Math.PI) / 180;
export function haversineKm(a, b) {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const lineKm = (points) => points.reduce((sum, point, index) => (index ? sum + haversineKm(points[index - 1], point) : 0), 0);

/** GPX 글에서 [위도, 경도, 높이?] 점들(trkpt 먼저, 없으면 rtept). */
export function parseGpx(xml) {
  const read = (tag) => [...String(xml).matchAll(new RegExp(`<${tag}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${tag}>)`, "g"))].map((match) => {
    const lat = Number(/lat=["']([-\d.]+)["']/.exec(match[1])?.[1]);
    const lng = Number(/lon=["']([-\d.]+)["']/.exec(match[1])?.[1]);
    const ele = Number(/<ele>\s*([-\d.]+)\s*<\/ele>/.exec(match[2] ?? "")?.[1]);
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng, Number.isFinite(ele) ? ele : null] : null;
  }).filter(Boolean);
  const track = read("trkpt");
  return track.length ? track : read("rtept");
}

/** 점 줄이기(Douglas–Peucker, 미터 단위 허용 오차). */
export function simplify(points, toleranceM) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  const meters = (p, a, b) => {
    // 짧은 거리라 평면 근사로 충분하다.
    const k = 111_320;
    const cos = Math.cos(toRad(a[0]));
    const [x, y] = [(p[1] - a[1]) * k * cos, (p[0] - a[0]) * k];
    const [bx, by] = [(b[1] - a[1]) * k * cos, (b[0] - a[0]) * k];
    const len = bx * bx + by * by;
    const t = len ? Math.max(0, Math.min(1, (x * bx + y * by) / len)) : 0;
    return Math.hypot(x - t * bx, y - t * by);
  };
  while (stack.length) {
    const [start, end] = stack.pop();
    let far = -1;
    let farIndex = -1;
    for (let index = start + 1; index < end; index += 1) {
      const d = meters(points[index], points[start], points[end]);
      if (d > far) { far = d; farIndex = index; }
    }
    if (far > toleranceM) { keep[farIndex] = 1; stack.push([start, farIndex], [farIndex, end]); }
  }
  return points.filter((_, index) => keep[index]);
}

/** GPX 점 → 사이트 코스 칸(선·높이·길이). 공식 거리 ±3% 밖이면 null 과 까닭. */
export function gpxToCourse(points, officialKm) {
  if (points.length < 2) return { course: null, why: "점이 없음" };
  const km = lineKm(points);
  if (officialKm && Math.abs(km - officialKm) / officialKm > 0.03) return { course: null, why: `길이 ${km.toFixed(2)}km 가 공식 ${officialKm}km 와 3% 넘게 다름` };
  let tolerance = 3;
  let line = simplify(points, tolerance);
  while (line.length >= 1200 && tolerance < 50) { tolerance *= 1.5; line = simplify(points, tolerance); }
  const round = (value) => Math.round(value * 1e6) / 1e6;
  const elevation = [];
  if (points.every((point) => point[2] != null)) {
    let run = 0;
    const step = Math.max(km / 120, 0.05);
    let next = 0;
    points.forEach((point, index) => {
      if (index) run += haversineKm(points[index - 1], point);
      if (run >= next) { elevation.push([Math.round(run * 100) / 100, Math.round(point[2])]); next += step; }
    });
  }
  return { course: { distanceKm: officialKm ?? Math.round(km * 100) / 100, line: line.map((point) => [round(point[0]), round(point[1])]), ...(elevation.length > 1 ? { elevation } : {}) }, km };
}

/** 대회 자료의 gpx_url 칸을 [{ label, url, km }] 로. */
export function gpxEntries(race) {
  if (!race.gpx_url || typeof race.gpx_url !== "object") return [];
  return Object.entries(race.gpx_url).map(([raw, value]) => {
    const { label, km } = siteDistance(raw);
    const url = typeof value === "string" ? value : value?.url;
    const official = typeof value === "object" && Number(value?.km) > 0 ? Number(value.km) : km;
    return /^https?:\/\//.test(url ?? "") ? { label, url, km: official } : null;
  }).filter(Boolean);
}

const lastChecked = (race) => (race.sources ?? []).map((source) => source.checked).filter(Boolean).sort().at(-1);

async function main() {
  const at = process.argv.indexOf("--today");
  const today = at > -1 ? process.argv[at + 1] : new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const offline = process.argv.includes("--offline");
  const races = JSON.parse(await readFile(join(ROOT, "races-2027.json"), "utf8"));
  const lines = existsSync(LINES_PATH) ? JSON.parse(await readFile(LINES_PATH, "utf8")) : {};
  const ids = new Set(races.map((race) => race.id));
  for (const id of Object.keys(lines)) if (!ids.has(id)) delete lines[id];
  let added = 0;
  for (const race of races) {
    const wanted = gpxEntries(race);
    const kept = (lines[race.id] ?? []).filter((course) => wanted.some((entry) => entry.label === course.distanceLabel && entry.url === course.gpxUrl));
    for (const entry of wanted) {
      if (kept.some((course) => course.distanceLabel === entry.label)) continue;
      if (offline) { console.log(`받지 않음(--offline): ${race.id} ${entry.label}`); continue; }
      try {
        const response = await fetch(entry.url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20_000) });
        if (!response.ok) { console.warn(`${race.id} ${entry.label}: HTTP ${response.status} — 넣지 않음`); continue; }
        const { course, why } = gpxToCourse(parseGpx(await response.text()), entry.km);
        if (!course) { console.warn(`${race.id} ${entry.label}: ${why} — 넣지 않음`); continue; }
        kept.push({ raceId: race.id, source: "official_gpx", edition: race.year, checked: lastChecked(race) ?? today, distanceLabel: entry.label, ...course, summary: "주최 측 GPX 코스", gpxUrl: entry.url, officialCourseUrl: race.course_url ?? race.official_url });
        added += 1;
      } catch (error) {
        console.warn(`${race.id} ${entry.label}: ${error?.name ?? error} — 넣지 않음`);
      }
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
    if (kept.length) lines[race.id] = kept; else delete lines[race.id];
  }
  const body = Object.entries(lines).map(([id, list]) => `  ${JSON.stringify(id)}: [\n${list.map((row) => `    ${JSON.stringify(row)}`).join(",\n")}\n  ]`).join(",\n");
  await mkdir(join(ROOT, "courses"), { recursive: true });
  await writeFile(LINES_PATH, `{\n${body}\n}\n`);
  console.log(`courses/gpx-lines.json: 대회 ${Object.keys(lines).length}개 · 새 선 ${added}개 → 사이트로: node site/scripts/import-race-courses.mjs --factory`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
