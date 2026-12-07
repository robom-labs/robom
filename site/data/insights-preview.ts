// 워치·건강 자료 분석(MASTER_PLAN §17)의 미리 보기 자료: 예시 러너 피리의 최근 12주(9월 14일 주 ~ 12월 6일 오늘).
// 진짜 회원 자료가 아니다. 숫자는 기록 미리 보기(data/log.ts)와 같은 이야기에서 만든다:
// 날마다 달린 거리(DAILY_KM)와 최근 기록(LOG_RUNS) 그대로, 10K 52:10(11월 20일), 첫 하프 2:08:30(10월 18일), 주 약 28km.
// 기기: 갤럭시 워치 · 삼성 헬스를 헬스 커넥트로(출시 때 범위, research-v24/R7). 그래서 워치 기록은 거리·시간·심박·VO2max만 있고
// 케이던스·고도·달린 길은 로봄 앱(휴대폰)으로 함께 달린 기록에만 있다. HRV·안정 시 심박·러닝 다이내믹스·파워는 없다.
// 하루 자료는 수면 시간과 잠잘 때 가장 낮은 심박, VO2max(워치로 달린 날), 산소포화도, 체중.
// 로그인한 사람은 s4-live 의 자료 층이 같은 모양(InsightsSource)을 채운다.
import { DAILY_KM, LOG_RUNS, SHOES, dayOf, getRunDetail, splitsOf, toSec, type RunEntry, type RunType } from "./log";
import { previewRunner } from "./preview-runner";
import { PREVIEW_ANCHOR, PREVIEW_SYNC, isoPlus } from "../lib/preview-clock";
import type { DailyHealth, DeviceKind, InsightsSource, RunKind, RunMetrics } from "@/lib/insights/types";
import { dayNumber, isoOfDay, weekdayIndex } from "@/lib/insights/stats";

/** 분석의 오늘 = 미리 보기 하나의 시계의 오늘(이야기 날짜 12/6, 화면은 insightsPreviewFor 로 민다). D-day 가 다른 화면과 같다. */
export const INSIGHTS_TODAY = PREVIEW_ANCHOR;
const RUN_FROM = "2026-09-14";
const DAY_FROM = "2026-09-07";

/** 결정된 의사 난수(늘 같은 모양) */
function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** 그날 날씨(서울, 달린 시각 무렵 기온·이슬점 °C): 9월 덥고 습함 → 12월 영하 가까이. */
function weatherOf(iso: string) {
  const d = dayNumber(iso) - dayNumber("2026-09-14");
  const rand = seeded(d * 13 + 5);
  const temp = 25 - d * 0.3 + (rand() - 0.5) * 3;
  const dew = Math.min(temp - 2, 18 - d * 0.32 + (rand() - 0.5) * 3);
  return { tempC: Math.round(temp * 10) / 10, dewC: Math.round(dew * 10) / 10 };
}

const KIND_OF: Record<RunType, RunKind> = { easy: "easy", tempo: "tempo", long: "long", recovery: "recovery", test: "test" };
const DEVICE_OF = { watch: "galaxy", robom: "robom", merged: "galaxy" } as const satisfies Record<RunEntry["src"], DeviceKind>;

/** 기록 미리 보기에 있는 기록(최근 5주)을 기기 숫자 모양으로. 워치만으로 달린 기록은 케이던스·고도가 없다(헬스 커넥트). */
function fromLog(r: RunEntry): RunMetrics {
  const phone = r.src !== "watch";
  const splits = splitsOf(r);
  return {
    id: r.id, date: r.date, kind: KIND_OF[r.type], km: r.km, sec: toSec(r.time), device: DEVICE_OF[r.src], shoe: r.shoe,
    hrAvg: r.hr, hrMax: r.hr == null ? null : (r.detail ? getRunDetail(r.detail)?.hrMax : null) ?? Math.max(...splits.map((s) => s.hr ?? 0), r.hr + 8),
    cadence: phone ? r.cad : null, cadenceSource: phone && r.cad != null ? "robom" : null, strideM: phone && r.cad != null ? +((1000 / (toSec(r.time) / r.km)) * 60 / r.cad).toFixed(2) : null,
    gctMs: null, vertOscCm: null, vertRatio: null, balanceL: null, powerW: null,
    elevGainM: phone ? r.elev : null, ...weatherOf(r.date), effect: null,
    splits: splits.map((s) => ({ sec: s.sec, elev: phone ? s.elev : 0 })),
  };
}

/** 9월 14일 ~ 11월 1일: 날마다 달린 거리에서 만든 기록. 체력이 조금씩 오르고(같은 심박에서 빨라짐), 9월은 더워 느리다. */
function generated(iso: string, km: number): RunMetrics {
  const day = dayNumber(iso) - dayNumber(RUN_FROM);
  const rand = seeded(day * 7 + 11);
  const wd = weekdayIndex(iso);
  const half = iso === "2026-10-18";
  const kind: RunKind = half ? "race" : km >= 9.5 ? "long" : km < 5 ? "recovery" : wd === 3 ? "tempo" : "easy";
  const w = weatherOf(iso);
  const heat = Math.max(0, w.tempC + w.dewC - 22) * 0.002; // 더운 날 느려짐(내 몸)
  const fit = 1 - day * 0.0004; // 12주 동안 조금씩 빨라짐
  const base = { easy: 412, long: 406, recovery: 432, tempo: 344, interval: 330, test: 318, race: 365 }[kind];
  const pace = half ? 7710 / 21.0975 : Math.round(base * fit * (1 + heat) + (rand() - 0.5) * 6);
  const sec = Math.round(pace * km);
  const hrBase = { easy: 140, long: 143, recovery: 0, tempo: 158, interval: 165, test: 168, race: 160 }[kind];
  const hr = kind === "recovery" ? null : Math.round(hrBase + heat * 60 + (rand() - 0.5) * 3);
  const phone = kind === "recovery";
  const cad = phone ? Math.round(164 + rand() * 2) : null;
  // 1km 구간: 고른 페이스 + 작은 흔들림. 10월 29일 템포런 3번째 km 는 4:41(내 정보 '1km 최고 기록'과 같은 이야기).
  const n = Math.ceil(km - 1e-9);
  const splits = Array.from({ length: n }, (_, i) => {
    const len = Math.min(1, km - i);
    let s = pace + (rand() - 0.5) * 8 + (kind === "tempo" && (i === 0 || i === n - 1) ? 18 : kind === "tempo" ? -6 : 0);
    if (iso === "2026-10-29" && i === 2) s = 281;
    return { sec: Math.round(s * len), elev: 0 };
  });
  const drift = sec - splits.reduce((s, x) => s + x.sec, 0);
  const fix = splits.findIndex((_, i) => !(iso === "2026-10-29" && i === 2));
  splits[fix] = { ...splits[fix], sec: splits[fix].sec + drift };
  return {
    id: `g-${iso}`, date: iso, kind, km, sec, device: phone ? "robom" : "galaxy", shoe: kind === "tempo" || half ? "carbon" : "daily",
    hrAvg: hr, hrMax: hr == null ? null : hr + 10 + Math.round(rand() * 4),
    cadence: cad, cadenceSource: cad ? "robom" : null, strideM: cad ? +((1000 / pace) * 60 / cad).toFixed(2) : null,
    gctMs: null, vertOscCm: null, vertRatio: null, balanceL: null, powerW: null,
    elevGainM: phone ? Math.round(2 + rand() * 3) : null, ...w, effect: null, splits,
  };
}

function buildRuns(): RunMetrics[] {
  const out: RunMetrics[] = [];
  const logged = new Map(LOG_RUNS.map((r) => [r.date, r]));
  for (let d = dayNumber(RUN_FROM); d <= dayNumber(INSIGHTS_TODAY); d += 1) {
    const iso = isoOfDay(d);
    const km = DAILY_KM[dayOf(iso)] ?? 0;
    const r = logged.get(iso);
    if (r) out.push(fromLog(r));
    else if (km > 0) out.push(generated(iso, km));
  }
  return out;
}

/** 하루 자료: 수면(분)·잠잘 때 심박·VO2max(워치로 달린 날만)·산소포화도·체중. 오늘(12월 6일)은 잠이 짧아 준비도 "보통". */
function buildDays(runs: readonly RunMetrics[]): DailyHealth[] {
  const watchDays = new Set(runs.filter((r) => r.device === "galaxy").map((r) => r.date));
  const out: DailyHealth[] = [];
  for (let d = dayNumber(DAY_FROM); d <= dayNumber(INSIGHTS_TODAY); d += 1) {
    const iso = isoOfDay(d);
    const i = d - dayNumber(DAY_FROM);
    const rand = seeded(d * 3 + 1);
    const today = iso === INSIGHTS_TODAY;
    // VO2max: 45.9(9월) → 47.6(12월). 워치로 달린 날만 새 값이 생긴다.
    const vo2 = Math.min(47.6, 45.5 + i * 0.024) + (rand() - 0.5) * 0.3;
    out.push({
      date: iso,
      restingHr: null,
      sleepHrLow: today ? 51 : Math.round(50.5 - i * 0.01 + (rand() - 0.5) * 3),
      hrvMs: null,
      hrvMethod: null,
      sleepMin: today ? 380 : Math.round(412 + (rand() - 0.5) * 70 + (weekdayIndex(iso) >= 5 ? 20 : 0)),
      vo2max: watchDays.has(iso) ? Math.round(vo2 * 10) / 10 : null,
      spo2: Math.round(96 + rand() * 2),
      respRate: null,
      weightKg: i % 7 === 0 ? Math.round((52.4 - i * 0.004 + (rand() - 0.5) * 0.4) * 10) / 10 : null,
    });
  }
  return out;
}

const RUNS = buildRuns();
const DAYS = buildDays(RUNS);
const shoeKm = (id: string) => RUNS.filter((r) => r.shoe === id).reduce((sum, r) => sum + r.km, 0);

export const insightsPreview: InsightsSource = {
  mode: "preview",
  today: INSIGHTS_TODAY,
  profile: { nickname: previewRunner.nickname, birthYear: 1994, sex: "f", hrMax: null },
  runs: RUNS,
  days: DAYS,
  results: [
    { date: "2026-09-12", label: "5K", meters: 5000, sec: 1512 },
    { date: "2026-10-18", label: "하프", meters: 21097.5, sec: 7710 },
    { date: "2026-11-20", label: "10K", meters: 10000, sec: 3130 },
  ],
  goal: { raceId: previewRunner.myRace.raceId, name: previewRunner.myRace.name, label: previewRunner.myRace.distance, meters: 21097.5, date: previewRunner.myRace.date, goalSec: toSec(previewRunner.myRace.goal) },
  devices: [
    { kind: "galaxy", state: "connected", lastSync: PREVIEW_SYNC.at, model: PREVIEW_SYNC.device },
    { kind: "garmin", state: "off", lastSync: null, model: null },
    { kind: "apple", state: "off", lastSync: null, model: null },
  ],
  // 지금 누적(데일리 588km · 카본 142km, 기록 미리 보기와 같음)에서 이 12주 기록을 뺀 값이 시작 거리
  shoes: [
    { id: "daily", name: SHOES.daily.name, startKm: SHOES.daily.now - shoeKm("daily"), retireKm: SHOES.daily.max },
    { id: "carbon", name: SHOES.carbon.name, startKm: SHOES.carbon.now - shoeKm("carbon"), retireKm: SHOES.carbon.max },
  ],
};

/** 미리 보기 시계로 민 분석 자료: 날짜(달린 날·하루 자료·잰 기록·기기 마지막 가져온 때·오늘)를 offset 날수만큼 민다.
 *  내 대회 날짜(goal.date)는 진짜 날짜라 그대로 — D-day 가 진짜 오늘에서 줄어든다. offset 0 이면 insightsPreview 그대로. */
const SHIFTED = new Map<number, InsightsSource>();
const DATE_HEAD = /^\d{4}-\d{2}-\d{2}/;
function shiftDates<T>(value: T, offset: number): T {
  if (typeof value === "string") return (DATE_HEAD.test(value) ? `${isoPlus(value.slice(0, 10), offset)}${value.slice(10)}` : value) as T;
  if (Array.isArray(value)) return value.map((item) => shiftDates(item, offset)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shiftDates(item, offset)])) as T;
  return value;
}
export function insightsPreviewFor(offset: number): InsightsSource {
  if (!offset) return insightsPreview;
  let shifted = SHIFTED.get(offset);
  if (!shifted) {
    shifted = { ...shiftDates(insightsPreview, offset), goal: insightsPreview.goal };
    SHIFTED.set(offset, shifted);
  }
  return shifted;
}
