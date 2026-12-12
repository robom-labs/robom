// 러닝 도구 20개 · 5묶음(MASTER_PLAN_V2 ⑥-4 표의 주소 그대로). 화면(/tools/)이 이 목록 하나로 카드 · 주소 · 다른 도구 줄을 만든다.
// inputs = 꼭 넣는 칸(3개 이하, ⑨ 11b). me = "내 값"에서 미리 채우는 칸.
import type { MeValues } from "@/lib/me-values";

export type ToolGroup = "pace" | "intensity" | "race" | "body" | "gear";
export const TOOL_GROUP_NAME: Record<ToolGroup, string> = { pace: "페이스 · 기록", intensity: "훈련 강도", race: "대회 준비", body: "날씨 · 몸", gear: "달리기 · 장비" };

export type ToolDef = {
  slug: string;
  group: ToolGroup;
  title: string;
  inputs: readonly string[];
  me: readonly (keyof MeValues)[];
  /** false = 아직 열지 않음(까닭은 note). */
  ready: boolean;
  note?: string;
};

export const TOOLS: readonly ToolDef[] = [
  { slug: "pace", group: "pace", title: "페이스 계산기", inputs: ["거리", "시간 또는 페이스"], me: ["race"], ready: true },
  { slug: "predict", group: "pace", title: "기록 예측", inputs: ["최근 기록", "목표 거리"], me: ["race"], ready: true },
  { slug: "splits", group: "pace", title: "스플릿 · 페이스 밴드", inputs: ["거리", "목표 기록", "달리는 법"], me: [], ready: true },
  { slug: "convert", group: "pace", title: "단위 · 트랙 랩", inputs: ["페이스 또는 거리"], me: [], ready: true },
  { slug: "vdot", group: "intensity", title: "훈련 페이스", inputs: ["최근 기록"], me: ["race"], ready: true },
  { slug: "heart-rate", group: "intensity", title: "심박 구간", inputs: ["나이 또는 최대심박", "안정심박"], me: ["age", "hrMax", "hrRest"], ready: true },
  { slug: "vo2max", group: "intensity", title: "VO2max 추정", inputs: ["12분 달린 거리 또는 기록"], me: ["race"], ready: true },
  { slug: "load", group: "intensity", title: "주간 거리 · 부하", inputs: ["지난 주 거리", "이번 주 거리"], me: [], ready: true },
  { slug: "fuel", group: "race", title: "보급 계획", inputs: ["거리", "예상 기록"], me: ["race"], ready: true },
  { slug: "carb-load", group: "race", title: "카보로딩", inputs: ["몸무게"], me: ["weightKg"], ready: true },
  { slug: "taper", group: "race", title: "D-day · 테이퍼", inputs: ["대회 날", "거리", "가장 많이 달린 주"], me: [], ready: true },
  { slug: "cutoff", group: "race", title: "제한시간 체크", inputs: ["거리", "내 페이스", "제한시간"], me: ["race"], ready: true },
  { slug: "heat", group: "body", title: "더위 보정 페이스", inputs: ["페이스", "기온", "습도"], me: ["race"], ready: true },
  { slug: "sweat", group: "body", title: "수분 · 땀 손실", inputs: ["달리기 전후 몸무게", "마신 물", "달린 시간"], me: ["weightKg"], ready: true },
  { slug: "calorie", group: "body", title: "칼로리", inputs: ["몸무게", "거리"], me: ["weightKg"], ready: true },
  { slug: "age-grade", group: "body", title: "나이 · 성별 보정", inputs: ["나이", "성별", "기록"], me: ["age", "race"], ready: false, note: "공개 보정표를 쓰는 조건 확인 뒤(안 되면 뺌 — ⑥-4)" },
  { slug: "cadence", group: "gear", title: "케이던스 · 메트로놈", inputs: ["케이던스"], me: [], ready: true },
  { slug: "treadmill", group: "gear", title: "트레드밀 변환", inputs: ["속도", "경사"], me: [], ready: true },
  { slug: "gap", group: "gear", title: "언덕 보정", inputs: ["페이스", "경사"], me: [], ready: true },
  { slug: "shoes", group: "gear", title: "러닝화 주행거리", inputs: ["신발 이름", "처음 km"], me: [], ready: true },
];

export const toolHref = (slug: string) => `/tools/${slug}/`;
export const toolBySlug = (slug: string) => TOOLS.find((tool) => tool.slug === slug) ?? null;
export const toolsOf = (group: ToolGroup) => TOOLS.filter((tool) => tool.group === group);
/** 옛 주소 → 새 주소(⑥-4 "/tools/race-time/ 은 기록 예측으로 넘김"). */
export const TOOL_REDIRECTS: Record<string, string> = { "/tools/race-time/": "/tools/predict/" };
