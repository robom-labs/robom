// 대회 코스 지도(MASTER_PLAN §15-23) 계산만 하는 곳: 자료 읽기, 종목 주소 이름(?course=), 기본 종목 고르기,
// 선 위 km → 자리, 자리 → 가장 가까운 km, 반환점, 구간 목록. 화면·지도 없이 시험한다(tests/race-course.test.mjs).
// 여기서는 "@/..." 를 쓰지 않는다(node 시험이 바로 읽게).
import type { CourseDirection, CourseSource, RaceCourse, RaceVenue, VenueBasis, VenueNote } from "../data/race-detail-courses";

export type LatLng = readonly [number, number];
type Line = readonly LatLng[];


// ── 출처 글자·출처 줄·오르막 합(화면에서 쓴다, 큰 자료 없이) ──
export const COURSE_SOURCE_LABEL: Record<CourseSource, string> = {
  official_gpx: "주최 측 GPX",
  traced_official_image: "공식 코스 그림을 따라 그린 선",
  traced_prev_edition: "지난 대회 코스를 따라 그린 선",
};

/** "공식 코스 그림을 따라 그린 선 · 2027 대회 기준 · 12/7 확인 · © OpenStreetMap 기여자"(GPX 는 OSM 줄 없이). */
export function courseCredit(course: RaceCourse) {
  const [, month, day] = course.checked.split("-").map(Number);
  const parts = [COURSE_SOURCE_LABEL[course.source], `${course.edition} 대회 기준`, `${month}/${day} 확인`];
  if (course.source !== "official_gpx") parts.push("© OpenStreetMap 기여자");
  return parts;
}

/** 오르막을 다 합친 높이(m). 2m 보다 작은 흔들림은 세지 않는다. */
export function totalClimb(elevation: readonly (readonly [number, number])[]) {
  let climb = 0;
  let base = elevation[0]?.[1] ?? 0;
  for (const [, height] of elevation) {
    if (height - base >= 2) { climb += height - base; base = height; } else if (height < base) base = height;
  }
  return Math.round(climb);
}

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
 * 코스 자료(race-courses.json 모양: { "<대회 id>": [ { raceId, source, edition, checked, distanceLabel, distanceKm, summary, line, direction, turnarounds?, laps?, elevation?, water?, gpxUrl?, officialCourseUrl? } ] })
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
      // 방향: 공식 자료로 확인한 것만 known(모르면 unknown — 화살표를 그리지 않음). 반환점은 처음·끝이 아닌 선 위 점 번호만.
      const direction: CourseDirection = entry.direction === "known" ? "known" : "unknown";
      const turnarounds = Array.isArray(entry.turnarounds)
        ? [...new Set(entry.turnarounds.filter((i): i is number => Number.isInteger(i) && i > 0 && i < line.length - 1))].sort((a, b) => a - b)
        : [];
      const laps = Number(entry.laps);
      const course: RaceCourse = {
        raceId, source, edition, checked, distanceLabel, distanceKm,
        summary: str(entry.summary) ?? "",
        line,
        direction,
        ...(turnarounds.length ? { turnarounds } : {}),
        ...(Number.isInteger(laps) && laps >= 2 ? { laps } : {}),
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

const inKorea = (lat: number, lng: number) => lat > 33 && lat < 39 && lng > 124 && lng < 132;
const VENUE_BASES: ReadonlySet<string> = new Set<VenueBasis>(["official-2027", "official-same", "last-year", "approx"]);
const https = (value: unknown) => { const url = str(value); return url && /^https?:\/\//.test(url) ? url : undefined; };

/**
 * 출발·도착 장소 자료(race-venues.json 모양: { "<대회 id>": { name, lat, lng, checked, url?, reason?, events?: { "<종목>": { reason, url?, name?, lat?, lng? } } } })
 * 를 읽는다. 확인 날이 없으면 버린다. 이름·좌표(한국 안)가 없으면 장소 없이(이유·링크만) 둔다. 종목 이유는 글이 있는 것만.
 */
export function parseRaceVenues(raw: unknown): Record<string, RaceVenue> {
  const out: Record<string, RaceVenue> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, item] of Object.entries(raw as Record<string, unknown>)) {
    if (!item || typeof item !== "object" || key.startsWith("_")) continue;
    const entry = item as Record<string, unknown>;
    const name = str(entry.name), checked = str(entry.checked);
    const lat = Number(entry.lat), lng = Number(entry.lng);
    if (!checked || !/^\d{4}-\d{2}-\d{2}$/.test(checked)) continue;
    // 장소가 아직 발표되지 않은 대회는 좌표 없이(이유·링크만) 둔다 → 화면은 시·군·구 자리 핀.
    const spot = name && inKorea(lat, lng) ? { name, lat, lng } : {};
    const events: Record<string, VenueNote> = {};
    if (entry.events && typeof entry.events === "object") {
      for (const [label, note] of Object.entries(entry.events as Record<string, unknown>)) {
        if (!note || typeof note !== "object") continue;
        const n = note as Record<string, unknown>;
        const reason = str(n.reason);
        if (!reason) continue;
        const nLat = Number(n.lat), nLng = Number(n.lng);
        const own = str(n.name) && inKorea(nLat, nLng) ? { name: str(n.name), lat: nLat, lng: nLng } : {};
        events[label] = { reason, ...(https(n.url) ? { url: https(n.url) } : {}), ...own };
      }
    }
    out[key] = {
      raceId: key, ...spot, checked, events,
      basis: (VENUE_BASES.has(str(entry.basis) ?? "") ? str(entry.basis) : "official-2027") as VenueBasis,
      ...(https(entry.url) ? { url: https(entry.url) } : {}),
      ...(str(entry.reason) ? { reason: str(entry.reason) } : {}),
    };
  }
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

/** 종목 버튼을 누른 것을 "내 종목"으로 기억할지(lib/race-prefs 의 같은 저장 robom:my-race-distance:v1).
 *  손님(로그인 안 함 · 로그인 기능 없는 빌드)이 지금 보이는 내 대회(예시 러너의 대회 포함)에서 고를 때만 — 대회 목록에서 손님이 내 대회를 고르듯(v2 5 대회).
 *  로그인한 사람·로그인 확인 중에는 기억하지 않는다(회원 동작 그대로). */
export function remembersDistancePick(session: string, mine: string, raceId: string): boolean {
  return (session === "signed-out" || session === "unconfigured") && Boolean(raceId) && mine === raceId;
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

// ── 선이 없는 종목의 지도 범위(v2 5 대회 1차): 종목 거리만큼 반지름 원 ──
/** 종목 이름 → km. "5K" 5 · "하프" 21.0975 · "풀" 42.195 · "트레일 28K" 28 · "7.5K" 7.5. 거리가 없는 이름("건강달리기"·"챌린지")은 null. */
export function labelKm(label: string): number | null {
  if (/^하프/.test(label)) return 21.0975;
  if (/^풀/.test(label)) return 42.195;
  const hit = label.match(/(\d+(?:\.\d+)?)\s*k/i);
  const km = hit ? Number(hit[1]) : NaN;
  return Number.isFinite(km) && km > 0 ? km : null;
}

/** 거리(km) → 지도 반지름(km): 5K 1.5 · 10K 2.5 · 하프 5 · 풀 10, 그 사이는 곧게 잇고, 풀보다 길면 천천히(최대 20). */
export function radiusKmFor(km: number): number {
  const table: readonly (readonly [number, number])[] = [[0, 1], [5, 1.5], [10, 2.5], [21.0975, 5], [42.195, 10]];
  if (km >= 42.195) return Math.min(20, Math.round((10 + (km - 42.195) * 0.1) * 10) / 10);
  for (let i = 1; i < table.length; i += 1) {
    const [k0, r0] = table[i - 1], [k1, r1] = table[i];
    if (km <= k1) return Math.round((r0 + ((r1 - r0) * (km - k0)) / (k1 - k0)) * 10) / 10;
  }
  return 10;
}

/** 가운데 점에서 반지름(km) 원이 들어가는 범위 [남, 서, 북, 동](여백 pad 배). */
export function circleBounds(lat: number, lng: number, radiusKm: number, pad = 1.12): [number, number, number, number] {
  const dLat = (radiusKm * pad) / 111.32;
  const dLng = dLat / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  return [lat - dLat, lng - dLng, lat + dLat, lng + dLng];
}

// ── 종목 버튼 작은 코스 그림(v2 5 대회 2차) ──
/** 종목 색 무리(styles/tokens.css --d-*): 트레일 · 풀 · 하프 · 10K · 5K · 그 밖. */
export type DistGroup = "trail" | "full" | "half" | "10k" | "5k" | "etc";

export function distGroup(label: string, km?: number | null): DistGroup {
  if (/트레일|울트라|산악/.test(label)) return "trail";
  const d = labelKm(label) ?? km ?? null;
  if (/^풀/.test(label) || (d != null && d >= 40)) return "full";
  if (/^하프/.test(label) || (d != null && d >= 20)) return "half";
  if (d != null && d >= 8 && d < 20) return "10k";
  if (d != null && d <= 6) return "5k";
  return "etc";
}

export const THUMB_W = 40, THUMB_H = 24;
const W = THUMB_W, H = THUMB_H, PAD = 2.5;

/** 코스 선을 작은 칸(40×24)에 맞춘 점들. 위도에 따라 경도를 줄여 모양을 지킨다. 지어낸 선 없음: 받은 선만 줄여 그린다. */
export function thumbPoints(line: readonly LatLng[]): (readonly [number, number])[] {
  if (line.length < 2) return [];
  const step = Math.max(1, Math.floor(line.length / 60));
  const pts = line.filter((_, i) => i % step === 0 || i === line.length - 1);
  const k = Math.cos((pts[0][0] * Math.PI) / 180);
  const xs = pts.map((p) => p[1] * k), ys = pts.map((p) => -p[0]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const w = Math.max(...xs) - minX || 1e-9, h = Math.max(...ys) - minY || 1e-9;
  const s = Math.min((W - PAD * 2) / w, (H - PAD * 2) / h);
  const ox = (W - w * s) / 2, oy = (H - h * s) / 2;
  return pts.map((_, i) => [ox + (xs[i] - minX) * s, oy + (ys[i] - minY) * s] as const);
}

