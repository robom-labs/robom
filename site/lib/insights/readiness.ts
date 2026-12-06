// 회복 준비도(R7 F7, MASTER_PLAN §17-8). 오늘 값을 오늘 뺀 지난 28일과 견준 z점수로 합쳐 3단계. 진단이 아니라 오늘 훈련 강도 참고.
// 기본: R = 0.45·z_HRV − 0.35·z_심박 + 0.20·z_수면 (HRV 는 lnRMSSD 7일 평균, 심박은 안정 시 심박 또는 잠잘 때 심박).
// 갤럭시(HRV·안정 시 심박 없음): R = −0.6·z_잠잘 때 심박 + 0.4·z_수면, "갤럭시 기준".
// 애플 HRV(SDNN)는 다른 방식 기준선과 섞지 않는다. 수면 5시간 미만이거나 훈련량 비율 1.5 넘으면 최대 "보통".
import type { DailyHealth } from "./types";
import { mean, sd } from "./stats";

export type ReadinessLevel = "좋음" | "보통" | "쉬어 가기";
export type ReadinessPart = { key: "hrv" | "hr" | "sleep"; value: number; usual: number; z: number };

export const FLOOR = { hrv: 0.05, hr: 1.5, sleep: 30 } as const;

export function zScore(value: number, history: readonly number[], floor = 0) {
  return (value - mean(history)) / Math.max(sd(history), floor);
}

export function readinessLevel(score: number): ReadinessLevel {
  if (score >= -0.5) return "좋음";
  if (score >= -1.5) return "보통";
  return "쉬어 가기";
}

/** days: 오래된 날 → 오늘. 기준선 값이 14개 안 되면 그 지표는 뺀다. 쓸 지표가 없으면 null. */
export function readiness(days: readonly DailyHealth[], options: { loadRatio?: number | null } = {}) {
  if (days.length < 15) return null;
  const today = days[days.length - 1];
  const history = days.slice(-29, -1);
  const parts: ReadinessPart[] = [];
  // HRV: 오늘과 같은 방식의 값만 기준선으로(애플 SDNN 과 RMSSD 를 섞지 않음)
  const method = today.hrvMethod;
  const lnHrv = (d: DailyHealth) => (d.hrvMs != null && d.hrvMs > 0 && d.hrvMethod === method ? Math.log(d.hrvMs) : null);
  const last7 = days.slice(-7).map(lnHrv).filter((v): v is number => v != null);
  const pastHrv = history.map(lnHrv).filter((v): v is number => v != null);
  if (method && last7.length >= 3 && pastHrv.length >= 14) {
    const value = mean(last7);
    parts.push({ key: "hrv", value: Math.exp(value), usual: Math.exp(mean(pastHrv)), z: zScore(value, pastHrv, FLOOR.hrv) });
  }
  // 심박: 안정 시 심박이 있으면 그것, 없으면 잠잘 때 심박
  const useRest = today.restingHr != null;
  const hrOf = (d: DailyHealth) => (useRest ? d.restingHr : d.sleepHrLow);
  const pastHr = history.map(hrOf).filter((v): v is number => v != null);
  const hrNow = hrOf(today);
  if (hrNow != null && pastHr.length >= 14) parts.push({ key: "hr", value: hrNow, usual: mean(pastHr), z: zScore(hrNow, pastHr, FLOOR.hr) });
  const pastSleep = history.map((d) => d.sleepMin).filter((v): v is number => v != null);
  if (today.sleepMin != null && pastSleep.length >= 14) parts.push({ key: "sleep", value: today.sleepMin, usual: mean(pastSleep), z: zScore(today.sleepMin, pastSleep, FLOOR.sleep) });
  if (!parts.length) return null;

  const hasHrv = parts.some((p) => p.key === "hrv");
  const weights: Record<ReadinessPart["key"], number> = hasHrv ? { hrv: 0.45, hr: -0.35, sleep: 0.2 } : { hrv: 0, hr: -0.6, sleep: 0.4 };
  const total = parts.reduce((s, p) => s + Math.abs(weights[p.key]), 0);
  const score = parts.reduce((s, p) => s + weights[p.key] * p.z, 0) / total;
  let level = readinessLevel(score);
  const capped = level === "좋음" && ((today.sleepMin != null && today.sleepMin < 300) || (options.loadRatio ?? 0) > 1.5);
  if (capped) level = "보통";
  return { date: today.date, level, score, parts, basis: hasHrv ? ("HRV 포함" as const) : ("갤럭시 기준" as const), hrKind: useRest ? ("안정 시 심박" as const) : ("잠잘 때 심박" as const), capped };
}

/** 오늘 훈련에 붙는 한 줄. */
export function readinessAdvice(level: ReadinessLevel, session: { kind: string; title: string; minutes: number }) {
  const hard = session.kind === "tempo" || session.kind === "interval";
  if (session.kind === "rest" || session.minutes === 0) return level === "쉬어 가기" ? "쉬는 날 · 일찍 자기" : "쉬는 날 · 가벼운 스트레칭";
  if (level === "좋음") return `계획대로 ${session.title}`;
  if (level === "보통") {
    if (hard) return `${session.title.split(" ")[0]} 대신 이지런 추천`;
    if (session.kind === "long") return `${session.title} → ${Math.round((session.minutes * 0.8) / 5) * 5}분으로 줄이기 추천`;
    return `${session.title} 그대로 · 더 천천히`;
  }
  return "쉬거나 20~30분 아주 가볍게";
}
