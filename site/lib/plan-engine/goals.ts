// 목표 종류 6가지(MASTER_PLAN_V2 3-5): 완주 · 기록 · 꾸준히 · 살 빼기 · 다시 시작 · 트레일.
// 대회가 없는 플랜도 제 이름으로 남는다(4-1 P3: "평소" 6개가 전부 "10K 완주"가 되던 문제).
import { distName } from "./distances";
import { formatTime } from "./paces";

export type GoalKind = "finish" | "record" | "steady" | "weight" | "restart" | "trail";

export type GoalRule = {
  kind: GoalKind;
  name: string;
  /** 목표 기록이 꼭 있어야 하나. */
  needsTime: boolean;
  /** 강한 훈련을 넣나(false 면 이지 + 스트라이드만). */
  hard: boolean;
  /** 인터벌 대신 언덕. */
  hills: boolean;
  /** 앞쪽을 걷뛰기로(다시 시작). */
  walkStart: boolean;
  /** 주간 거리 배수. */
  volume: number;
  /** 마지막 날 이름. */
  final: (km: number, race: boolean) => string;
};

export const GOAL_RULES: Record<GoalKind, GoalRule> = {
  finish: { kind: "finish", name: "완주", needsTime: false, hard: true, hills: false, walkStart: false, volume: 0.9, final: (km, race) => (race ? `${distName(km)} 대회` : `${distName(km)} 완주`) },
  record: { kind: "record", name: "기록", needsTime: true, hard: true, hills: false, walkStart: false, volume: 1, final: (km, race) => (race ? `${distName(km)} 대회` : `${distName(km)} 기록 재기`) },
  steady: { kind: "steady", name: "꾸준히", needsTime: false, hard: false, hills: false, walkStart: false, volume: 0.8, final: (km) => `${distName(km)} 끝까지 달리기` },
  weight: { kind: "weight", name: "살 빼기", needsTime: false, hard: false, hills: false, walkStart: false, volume: 0.85, final: (km) => `${distName(km)} 끝까지 달리기` },
  restart: { kind: "restart", name: "다시 시작", needsTime: false, hard: true, hills: false, walkStart: true, volume: 0.7, final: (km) => `${distName(km)} 끝까지 달리기` },
  trail: { kind: "trail", name: "트레일", needsTime: false, hard: true, hills: true, walkStart: false, volume: 0.9, final: (km, race) => (race ? `트레일 ${distName(km)} 대회` : `트레일 ${distName(km)} 달리기`) },
};
export const GOAL_KINDS: readonly GoalKind[] = ["finish", "record", "steady", "weight", "restart", "trail"];

/** 목표 이름에 쓰는 짧은 기록: 10K 50분, 5K 24:30, 하프 1:55, 풀 4시간. */
export function goalShort(km: number, seconds: number) {
  const raw = Math.round(seconds);
  const t = raw % 60 === 59 ? raw + 1 : raw;
  if (km <= 10 + 1e-9 && t < 3600) return t % 60 ? formatTime(t) : `${t / 60}분`;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  if (s) return formatTime(t);
  if (!h) return `${m}분`;
  return m ? `${h}:${String(m).padStart(2, "0")}` : `${h}시간`;
}

/** 플랜 이름. */
export function planName(kind: GoalKind, km: number, goalSec: number | null, perWeek: number) {
  const dist = distName(km);
  switch (kind) {
    case "record":
      return goalSec ? `${dist} ${goalShort(km, goalSec)} 깨기` : `${dist} 기록 올리기`;
    case "finish":
      return `${dist} 완주`;
    case "steady":
      return `꾸준히 달리기 · 주 ${perWeek}번`;
    case "weight":
      return `살 빼며 달리기 · 주 ${perWeek}번`;
    case "restart":
      return `다시 시작 · ${dist}`;
    case "trail":
      return `트레일 ${dist}`;
  }
}
