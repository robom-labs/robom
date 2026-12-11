// 파일 속 점들 → 기록 요약 하나. 틀린 파일에는 까닭 한 줄을 돌려줘요(가짜 숫자를 만들지 않아요).
import { fail, ok, type Result } from "../tools-engine/result";
import { FitError, parseFit } from "./fit";
import type { ImportedRun, ImportSource, ParsedTrack, TrackPoint } from "./types";
import { parseGpx, parseTcx } from "./xml";

/** 한 파일의 가장 큰 크기(바이트). 넘으면 읽지 않아요. */
export const IMPORT_MAX_BYTES = 25 * 1024 * 1024;
export const IMPORT_ACCEPT = ".gpx,.tcx,.fit";
/** 이보다 느리게 움직인 사이는 멈춘 것으로 봐요(m/s). */
const MOVING_MIN = 0.5;
/** 이보다 빠른 점 사이는 GPS 가 튄 것으로 보고 버려요(m/s, 1km 1분 20초). */
const JUMP_MAX = 12.5;
/** 높이가 이만큼(m) 넘게 바뀌어야 오르막으로 세요(GPS 높이 떨림 거르기). */
const CLIMB_STEP = 3;
const KM_MIN = 0.2;
const KM_MAX = 300;
const PACE_MIN = 120;
const PACE_MAX = 1500;
const NOT_RUN: Record<string, string> = { cycling: "자전거", biking: "자전거", bike: "자전거", ride: "자전거", swimming: "수영", swim: "수영" };

export const IMPORT_ERROR = {
  kind: "GPX · TCX · FIT 파일만 읽을 수 있어요.",
  big: "파일이 너무 커요(25MB까지).",
  broken: "파일을 읽지 못했어요. 시계 앱에서 다시 내보내 주세요.",
  empty: "달린 점이 없는 파일이에요.",
  noTime: "시간이 없는 파일이에요. 코스 파일이 아니라 달린 기록 파일을 골라 주세요.",
  short: "200m보다 짧은 기록이에요.",
  long: "300km보다 긴 기록은 넣을 수 없어요.",
  fast: "달리기보다 너무 빨라요. 자전거나 차로 움직인 기록 같아요.",
  slow: "움직인 시간이 너무 길어요. 달린 기록인지 확인해 주세요.",
} as const;

const RAD = Math.PI / 180;
/** 두 점 사이 거리(m, 하버사인). */
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const a = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return 2 * 6_371_008.8 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** UTC ms → 한국 날짜 yyyy-mm-dd. */
export const koreaDate = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);

type Timed = TrackPoint & { t: number };

/** 점들 → 요약. */
export function summarize(track: ParsedTrack): Result<{ run: ImportedRun }> {
  const sportKo = track.sport ? NOT_RUN[track.sport] : undefined;
  if (sportKo) return fail(`${sportKo} 기록이에요. 달리기 · 걷기 기록만 넣을 수 있어요.`);
  if (track.points.length < 2) return fail(IMPORT_ERROR.empty);
  const timed = track.points.filter((point): point is Timed => point.t !== null).sort((a, b) => a.t - b.t);
  if (timed.length < 2) return fail(IMPORT_ERROR.noTime);

  // 기기가 적어 둔 누적 거리가 있으면 그것을 믿고, 없으면 위치로 재요.
  const hasDist = timed.filter((point) => point.dist !== null).length >= timed.length * 0.9;
  const dist: number[] = [0]; // 누적 m
  const time: number[] = [0]; // 누적 움직인 초
  const ele: (number | null)[] = [timed[0].ele];
  let hrSum = 0;
  let hrSec = 0;
  let hrMax: number | null = null;
  let cadSum = 0;
  let cadSec = 0;
  let prev = timed[0];
  let prevDist = hasDist ? prev.dist : null;
  for (let i = 1; i < timed.length; i += 1) {
    const point = timed[i];
    const dt = (point.t - prev.t) / 1000;
    if (dt <= 0) continue;
    let d = 0;
    if (hasDist) {
      if (point.dist === null) continue;
      d = prevDist === null ? 0 : Math.max(0, point.dist - prevDist);
    } else {
      if (point.lat === null || point.lon === null) continue;
      d = prev.lat === null || prev.lon === null ? 0 : haversine(prev.lat, prev.lon, point.lat, point.lon);
    }
    const speed = d / dt;
    const jump = speed > JUMP_MAX;
    if (!jump && speed >= MOVING_MIN) {
      dist.push(dist[dist.length - 1] + d);
      time.push(time[time.length - 1] + dt);
      ele.push(point.ele);
      if (point.hr !== null && point.hr >= 30 && point.hr <= 250) {
        hrSum += point.hr * dt;
        hrSec += dt;
        hrMax = hrMax === null ? point.hr : Math.max(hrMax, point.hr);
      }
      if (point.cad !== null && point.cad >= 60 && point.cad <= 260) {
        cadSum += point.cad * dt;
        cadSec += dt;
      }
    }
    prev = point;
    if (hasDist) prevDist = point.dist;
  }

  const meters = dist[dist.length - 1];
  const sec = time[time.length - 1];
  const km = meters / 1000;
  if (km < KM_MIN) return fail(IMPORT_ERROR.short);
  if (km > KM_MAX) return fail(IMPORT_ERROR.long);
  const paceSec = sec / km;
  if (paceSec < PACE_MIN) return fail(IMPORT_ERROR.fast);
  if (paceSec > PACE_MAX || sec > 86_400) return fail(IMPORT_ERROR.slow);

  // 높이: 비어 있는 칸은 앞 값으로 채우고, 3m 넘게 오를 때만 더해요.
  const hasEle = ele.filter((value) => value !== null).length >= ele.length * 0.9;
  const filled: number[] = [];
  if (hasEle) {
    let last = ele.find((value) => value !== null) ?? 0;
    for (const value of ele) {
      if (value !== null) last = value;
      filled.push(last);
    }
  }
  let gain = 0;
  if (hasEle) {
    let base = filled[0];
    for (const value of filled) {
      if (value >= base + CLIMB_STEP) {
        gain += value - base;
        base = value;
      } else if (value < base) base = value;
    }
  }

  // 1km 마다 끊기(마지막 칸은 남은 거리). 10m 아래 꼬리는 버려요.
  const splits: { sec: number; elev: number }[] = [];
  const at = (targetM: number) => {
    let i = 1;
    while (i < dist.length - 1 && dist[i] < targetM) i += 1;
    const span = dist[i] - dist[i - 1];
    const f = span > 0 ? Math.min(1, Math.max(0, (targetM - dist[i - 1]) / span)) : 1;
    return { t: time[i - 1] + f * (time[i] - time[i - 1]), e: hasEle ? filled[i - 1] + f * (filled[i] - filled[i - 1]) : 0 };
  };
  let from = { t: 0, e: hasEle ? filled[0] : 0 };
  for (let mark = 1000; mark < meters + 1000; mark += 1000) {
    const end = Math.min(mark, meters);
    if (end - (mark - 1000) < 10) break;
    const to = at(end);
    splits.push({ sec: Math.round((to.t - from.t) * 10) / 10, elev: Math.round((to.e - from.e) * 10) / 10 });
    from = to;
  }

  const located = timed.filter((point) => point.lat !== null && point.lon !== null);
  const stride = Math.max(1, Math.ceil(located.length / 200));
  const line = located.filter((_, index) => index % stride === 0 || index === located.length - 1).map((point): [number, number] => [Math.round(point.lat! * 1e5) / 1e5, Math.round(point.lon! * 1e5) / 1e5]);

  return ok({
    run: {
      source: track.source,
      creator: track.creator,
      startIso: new Date(timed[0].t).toISOString(),
      date: koreaDate(timed[0].t),
      km: Math.round(km * 1000) / 1000,
      sec: Math.round(sec),
      elapsedSec: Math.round((timed[timed.length - 1].t - timed[0].t) / 1000),
      paceSec: Math.round(paceSec),
      splits,
      hrAvg: hrSec > 0 ? Math.round(hrSum / hrSec) : null,
      hrMax,
      cadence: cadSec > 0 ? Math.round(cadSum / cadSec) : null,
      elevGainM: hasEle ? Math.round(gain) : null,
      line,
    },
  });
}

/** 파일 이름 · 앞머리로 종류를 알아내요. */
export function sniffKind(name: string, data: string | Uint8Array): ImportSource | null {
  if (typeof data !== "string") {
    return data.length >= 12 && String.fromCharCode(data[8], data[9], data[10], data[11]) === ".FIT" ? "fit" : null;
  }
  const head = data.slice(0, 2000);
  if (/<gpx\b/i.test(head)) return "gpx";
  if (/<TrainingCenterDatabase\b/i.test(head)) return "tcx";
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();
  return ext === "gpx" || ext === "tcx" ? ext : null;
}

/** 파일 하나 읽기: 글자(GPX · TCX) 또는 바이트(FIT). */
export function importFile(name: string, data: string | Uint8Array): Result<{ run: ImportedRun }> {
  const size = data.length;
  if (size > IMPORT_MAX_BYTES) return fail(IMPORT_ERROR.big);
  const kind = sniffKind(name, data);
  if (!kind) return fail(IMPORT_ERROR.kind);
  try {
    if (kind === "fit") return summarize(parseFit(data as Uint8Array));
    return summarize(kind === "gpx" ? parseGpx(data as string) : parseTcx(data as string));
  } catch (error) {
    if (error instanceof FitError || error instanceof RangeError) return fail(IMPORT_ERROR.broken);
    throw error;
  }
}

/** 브라우저의 File → 요약. .fit 은 바이트로, 나머지는 글자로 읽어요. 파일은 어디에도 올리지 않아요. */
export async function importBlob(file: { name: string; size: number; arrayBuffer(): Promise<ArrayBuffer> }): Promise<Result<{ run: ImportedRun; hash: string }>> {
  if (file.size > IMPORT_MAX_BYTES) return fail(IMPORT_ERROR.big);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const fit = sniffKind(file.name, bytes) === "fit";
  const result = importFile(file.name, fit ? bytes : new TextDecoder("utf-8").decode(bytes));
  if (!result.ok) return result;
  return ok({ run: result.run, hash: await fileHash(bytes) });
}

/** 파일 바이트의 SHA-256(16진 64자). 같은 파일을 두 번 넣지 않게 서버가 봐요. */
export async function fileHash(bytes: Uint8Array) {
  const digest = await crypto.subtle.digest("SHA-256", bytes as unknown as BufferSource);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** 서버 함수 log_run 에 보낼 요약(원본 · 좌표는 넣지 않아요). 서버가 받는 범위 밖이면 null. */
export function logRunInput(run: ImportedRun, hash: string) {
  if (run.sec < 60 || run.sec > 86_400 || run.km > 300 || !/^[a-f0-9]{64}$/.test(hash)) return null;
  const between = (value: number | null, lo: number, hi: number) => (value !== null && value >= lo && value <= hi ? value : undefined);
  return {
    source: "FILE_IMPORT" as const,
    kind: "run" as const,
    completed_at: new Date(Date.parse(run.startIso) + run.elapsedSec * 1000).toISOString(),
    duration_sec: run.sec,
    distance_km: Number(run.km.toFixed(3)),
    avg_hr: between(run.hrAvg, 30, 240),
    max_hr: between(run.hrMax, 30, 250),
    elevation_gain_m: between(run.elevGainM, 0, 10_000),
    cadence_spm: between(run.cadence, 60, 260),
    file_kind: run.source,
    import_hash: hash,
  };
}

/** 이미 있는 기록과 같은 달리기인지(같은 날 · 거리 3% · 시간 3% 안). 기기 연동과 파일이 겹칠 때 써요. */
export function sameRun(a: { date: string; km: number; sec: number }, b: { date: string; km: number; sec: number }) {
  return a.date === b.date && Math.abs(a.km - b.km) <= Math.max(a.km, b.km) * 0.03 && Math.abs(a.sec - b.sec) <= Math.max(a.sec, b.sec) * 0.03;
}
