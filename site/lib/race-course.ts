// 대회 코스 지도(MASTER_PLAN §15-23) 계산만 하는 곳: 자료 읽기, 종목 주소 이름(?course=), 기본 종목 고르기,
// 선 위 km → 자리, 자리 → 가장 가까운 km, 반환점, 구간 목록. 화면·지도 없이 시험한다(tests/race-course.test.mjs).
// 여기서는 "@/..." 를 쓰지 않는다(node 시험이 바로 읽게).
import type { CourseSource, RaceCourse } from "../data/race-detail-courses";

export type LatLng = readonly [number, number];
type Line = readonly LatLng[];

const SOURCES: readonly CourseSource[] = ["official_gpx", "traced_official_image", "traced_prev_edition"];
const DEG = Math.PI / 180;

/** 두 점 사이 m(하버사인). */
export function meters(a: LatLng, b: LatLng) {
  const h = Math.sin(((b[0] - a[0]) * DEG) / 2) ** 2 + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(((b[1] - a[1]) * DEG) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

const isPoint = (value: unknown): value is [number, number] =>
  Array.isArray(value) && value.length >= 2 && Number.isFinite(value[0]) && Number.isFinite(value[1]) && Math.abs(value[0] as number) <= 90 && Math.abs(value[1] as number) <= 180;
const isPair = (value: unknown): value is [number, number] => Array.isArray(value) && value.length >= 2 && Number.isFinite(value[0]) && Number.isFinite(value[1]);
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);

/**
 * 코스 자료(race-courses.json 모양: { "<대회 id>": [ { raceId, source, edition, checked, distanceLabel, distanceKm, summary, line, elevation?, water?, gpxUrl?, officialCourseUrl? } ] })
 * 를 읽어 대회마다 코스 목록으로. 모자란 항목(선 2점 미만, 모르는 출처, 거리 없음)은 버린다. 그 밖의 칸(waypoints·notes)은 읽지 않는다.
 */
export function parseRaceCourses(raw: unknown): Record<string, RaceCourse[]> {
  const out: Record<string, RaceCourse[]> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const seen = new Set<string>();
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const entry = item as Record<string, unknown>;
      const raceId = str(entry.raceId) ?? key;
      const source = entry.source as CourseSource;
      const distanceLabel = str(entry.distanceLabel);
      const distanceKm = Number(entry.distanceKm);
      const edition = Number(entry.edition);
      const checked = str(entry.checked);
      const line = Array.isArray(entry.line) ? entry.line.filter(isPoint).map((p) => [Number(p[0]), Number(p[1])] as const) : [];
      if (raceId !== key || !SOURCES.includes(source) || !distanceLabel || !(distanceKm > 0) || !Number.isInteger(edition) || !checked || !/^\d{4}-\d{2}-\d{2}$/.test(checked) || line.length < 2) continue;
      if (seen.has(distanceLabel)) continue;
      seen.add(distanceLabel);
      const elevation = Array.isArray(entry.elevation) ? entry.elevation.filter(isPair).map((p) => [Number(p[0]), Number(p[1])] as const) : [];
      const water = Array.isArray(entry.water) ? entry.water.filter(isPoint).map((p) => [Number(p[0]), Number(p[1])] as const) : [];
      const course: RaceCourse = {
        raceId, source, edition, checked, distanceLabel, distanceKm,
        summary: str(entry.summary) ?? "",
        line,
        ...(elevation.length > 1 ? { elevation } : {}),
        ...(water.length ? { water } : {}),
        ...(str(entry.gpxUrl) ? { gpxUrl: str(entry.gpxUrl) } : {}),
        ...(str(entry.officialCourseUrl) ? { officialCourseUrl: str(entry.officialCourseUrl) } : {}),
      };
      (out[key] ??= []).push(course);
    }
  }
  for (const list of Object.values(out)) list.sort((a, b) => b.distanceKm - a.distanceKm);
  return out;
}

// ── 종목 이름 → 주소 이름(?course=half) ──
const WORDS: Record<string, string> = { 하프: "half", 풀: "full", 트레일: "trail", 울트라: "ultra", 건강달리기: "fun", 커플런: "couple", 걷기: "walk", 릴레이: "relay" };

/** "하프" → "half", "10K" → "10k", "트레일 28K" → "trail-28k", "21.0975km" → "21-0975km". 모르는 낱말은 그대로(소문자). */
export function courseSlug(label: string) {
  const parts = label.trim().toLowerCase().split(/[\s·/,_]+/).filter(Boolean).map((part) => WORDS[part] ?? part.replace(/\./g, "-"));
  return parts.join("-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "course";
}

export type CourseOption = { label: string; slug: string; course: RaceCourse | null };

/** 종목 버튼: 대회 종목 순서대로(코스 없는 종목도 흐린 버튼으로). 종목 목록에 없는 코스는 뒤에 붙인다. 같은 주소 이름은 뒤에 숫자. */
export function courseOptions(distances: readonly { label: string }[], courses: readonly RaceCourse[]): CourseOption[] {
  const byLabel = new Map(courses.map((course) => [course.distanceLabel, course]));
  const labels = [...distances.map((item) => item.label), ...courses.map((course) => course.distanceLabel).filter((label) => !distances.some((item) => item.label === label))];
  const used = new Set<string>();
  const out: CourseOption[] = [];
  for (const label of labels) {
    if (out.some((item) => item.label === label)) continue;
    let slug = courseSlug(label);
    for (let n = 2; used.has(slug); n += 1) slug = `${courseSlug(label)}-${n}`;
    used.add(slug);
    out.push({ label, slug, course: byLabel.get(label) ?? null });
  }
  return out;
}

/** 처음 고를 종목: 주소 ?course= → 내 종목(내 대회로 고른 종목) → 코스가 있는 가장 긴 종목 → 첫 종목. */
export function pickCourse(options: readonly CourseOption[], prefer: { query?: string | null; mine?: string | null } = {}): CourseOption | null {
  if (!options.length) return null;
  const query = prefer.query?.trim().toLowerCase();
  if (query) { const hit = options.find((item) => item.slug === query); if (hit) return hit; }
  if (prefer.mine) { const hit = options.find((item) => item.label === prefer.mine); if (hit) return hit; }
  const withCourse = options.filter((item) => item.course);
  if (withCourse.length) return withCourse.reduce((best, item) => (item.course!.distanceKm > best.course!.distanceKm ? item : best));
  return options[0];
}

// ── 선 위 거리 ──
/** 점마다 출발에서 km(누적). */
export function cumulativeKm(line: Line): number[] {
  const out = [0];
  for (let i = 1; i < line.length; i += 1) out.push(out[i - 1] + meters(line[i - 1], line[i]) / 1000);
  return out;
}

/** 선을 따라 km 지점의 자리(선 길이를 넘으면 끝, 0 아래면 처음). */
export function pointAtKm(line: Line, km: number, cum: readonly number[] = cumulativeKm(line)): LatLng {
  if (!line.length) return [0, 0];
  if (!(km > 0)) return line[0];
  const total = cum[cum.length - 1];
  if (km >= total) return line[line.length - 1];
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= km) lo = mid; else hi = mid; }
  const span = cum[hi] - cum[lo];
  const t = span > 0 ? (km - cum[lo]) / span : 0;
  return [line[lo][0] + (line[hi][0] - line[lo][0]) * t, line[lo][1] + (line[hi][1] - line[lo][1]) * t];
}

/**
 * 한 자리에서 선 위 가장 가까운 지점(km, 떨어진 m). 왕복 코스처럼 선이 겹치면 prefer(지금 고른 km)에 가까운 쪽.
 * 평면 근사(코스 하나 크기에서는 충분).
 */
export function nearestKm(line: Line, at: LatLng, cum: readonly number[] = cumulativeKm(line), prefer?: number | null) {
  const kx = Math.cos(at[0] * DEG) * 111_320, ky = 110_574;
  const hits: { km: number; m: number }[] = [];
  for (let i = 1; i < line.length; i += 1) {
    const ax = (line[i - 1][1] - at[1]) * kx, ay = (line[i - 1][0] - at[0]) * ky;
    const bx = (line[i][1] - at[1]) * kx, by = (line[i][0] - at[0]) * ky;
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const t = len > 0 ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len)) : 0;
    hits.push({ km: cum[i - 1] + (cum[i] - cum[i - 1]) * t, m: Math.hypot(ax + dx * t, ay + dy * t) });
  }
  if (!hits.length) return { km: 0, m: line.length ? meters(line[0], at) : Infinity };
  const least = Math.min(...hits.map((hit) => hit.m));
  const near = hits.filter((hit) => hit.m <= least + 12);
  if (prefer == null) return near.reduce((a, b) => (b.m < a.m ? b : a));
  return near.reduce((a, b) => (Math.abs(b.km - prefer) < Math.abs(a.km - prefer) ? b : a));
}

/** 출발·도착이 같은 왕복 코스의 반환점(출발에서 가장 먼 곳, 전체의 35~65% 사이일 때만). 아니면 null. */
export function turnaround(line: Line, cum: readonly number[] = cumulativeKm(line)) {
  if (line.length < 3 || meters(line[0], line[line.length - 1]) > 200) return null;
  let far = 0, at = 0;
  line.forEach((point, index) => { const m = meters(line[0], point); if (m > far) { far = m; at = index; } });
  const total = cum[cum.length - 1];
  const share = cum[at] / total;
  return share >= 0.35 && share <= 0.65 ? { km: cum[at], at: line[at] } : null;
}

/** 구간 목록 km: 0 · 5 · 10 · 15 · 20 · 21.1(하프). 짧은 코스는 촘촘히(10km 2km, 5km 1km). 끝 0.5km 안의 눈금은 뺀다. */
export function segmentKms(totalKm: number) {
  const step = totalKm <= 6 ? 1 : totalKm <= 12 ? 2 : 5;
  const out: number[] = [];
  for (let km = 0; km < totalKm - 0.5; km += step) out.push(km);
  out.push(Math.round(totalKm * 10) / 10);
  return out;
}

/** km 숫자 글자: 정수는 그대로, 아니면 소수 한 자리. */
export const kmText = (km: number) => (Math.abs(km - Math.round(km)) < 0.05 ? String(Math.round(km)) : km.toFixed(1));

/** 선이 들어가는 범위 [남, 서, 북, 동]. */
export function lineBounds(line: Line): [number, number, number, number] {
  let s = 90, w = 180, n = -90, e = -180;
  for (const [lat, lng] of line) { s = Math.min(s, lat); n = Math.max(n, lat); w = Math.min(w, lng); e = Math.max(e, lng); }
  return [s, w, n, e];
}

/** 높이 그래프에서 km 의 높이(선형). */
export function elevationAt(elevation: readonly LatLng[], km: number) {
  if (!elevation.length) return 0;
  if (km <= elevation[0][0]) return elevation[0][1];
  for (let i = 1; i < elevation.length; i += 1) {
    if (km <= elevation[i][0]) { const [k0, m0] = elevation[i - 1], [k1, m1] = elevation[i]; return k1 > k0 ? m0 + ((m1 - m0) * (km - k0)) / (k1 - k0) : m1; }
  }
  return elevation[elevation.length - 1][1];
}
