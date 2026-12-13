// 러닝 도구 42개(+ 러닝머신 속도가 입문 탭에도 = 탭 칸 43) · 탭 3개(입문 16 · 공통 14 · 고수 12, MASTER_PLAN_V2 ⑱-9) · 5묶음 + 처음(⑥-4).
// 이름 · 주소는 기획안 표 그대로. 화면(/tools/)이 이 목록 하나로 탭 · 칸 · 다른 도구 줄을 만든다.
// inputs = 꼭 넣는 칸(3개 이하, ⑨ 11b). me = "내 값"에서 미리 채우는 칸(몸 값은 기기에만, 주소에 안 실음).
import type { FitLevel } from "@/lib/blocks/types";
import type { MeValues } from "@/lib/me-values";

export type ToolGroup = "pace" | "intensity" | "race" | "body" | "gear" | "first";
export const TOOL_GROUP_NAME: Record<ToolGroup, string> = { pace: "페이스 · 기록", intensity: "훈련 강도", race: "대회 준비", body: "날씨 · 몸", gear: "달리기 · 장비", first: "처음 달리기" };

/** 탭(⑱-9): 입문 · 공통 · 고수. */
export type ToolTier = "intro" | "common" | "pro";
export const TOOL_TIERS: readonly ToolTier[] = ["intro", "common", "pro"];
export const TOOL_TIER_NAME: Record<ToolTier, string> = { intro: "입문", common: "공통", pro: "고수" };

export type ToolDef = {
  slug: string;
  group: ToolGroup;
  tier: ToolTier;
  /** 다른 탭에도 같은 도구를 보임(러닝머신 속도 → 입문). */
  alsoIn?: readonly ToolTier[];
  title: string;
  inputs: readonly string[];
  me: readonly (keyof MeValues)[];
  /** false = 아직 열지 않음(까닭은 note). 화면에 안 보임. */
  ready: boolean;
  note?: string;
};

export const TOOLS: readonly ToolDef[] = [
  // ── 공통 · 고수(⑥-4의 20개) ──
  { slug: "pace", group: "pace", tier: "common", title: "페이스 3방향", inputs: ["거리", "시간 또는 페이스"], me: ["race"], ready: true },
  { slug: "predict", group: "pace", tier: "common", title: "기록 예측", inputs: ["최근 기록", "목표 거리"], me: ["race"], ready: true },
  { slug: "splits", group: "pace", tier: "pro", title: "스플릿 · 페이스 밴드", inputs: ["거리", "목표 기록", "달리는 법"], me: [], ready: true },
  { slug: "convert", group: "pace", tier: "common", title: "단위 · 트랙 랩", inputs: ["페이스 또는 거리"], me: [], ready: true },
  { slug: "vdot", group: "intensity", tier: "pro", title: "훈련 페이스", inputs: ["최근 기록"], me: ["race"], ready: true },
  { slug: "heart-rate", group: "intensity", tier: "pro", title: "심박 구간", inputs: ["나이 또는 최대심박", "안정심박"], me: ["age", "hrMax", "hrRest"], ready: true },
  { slug: "vo2max", group: "intensity", tier: "pro", title: "VO2max 추정", inputs: ["12분 달린 거리 또는 기록"], me: ["race"], ready: true },
  { slug: "load", group: "intensity", tier: "pro", title: "주간 거리 · 부하", inputs: ["지난 주 거리", "이번 주 거리"], me: [], ready: true },
  { slug: "fuel", group: "race", tier: "pro", title: "보급 계획", inputs: ["거리", "예상 기록"], me: ["race"], ready: true },
  { slug: "carb-load", group: "race", tier: "pro", title: "카보로딩", inputs: ["몸무게"], me: ["weightKg"], ready: true },
  { slug: "taper", group: "race", tier: "common", title: "D-day · 테이퍼", inputs: ["대회 날", "거리", "가장 많이 달린 주"], me: [], ready: true },
  { slug: "cutoff", group: "race", tier: "common", title: "제한시간 체크", inputs: ["거리", "내 페이스", "제한시간"], me: ["race"], ready: true },
  { slug: "heat", group: "body", tier: "pro", title: "더위 보정 페이스", inputs: ["페이스", "기온", "습도"], me: ["race"], ready: true },
  { slug: "sweat", group: "body", tier: "common", title: "수분 · 땀 손실", inputs: ["달리기 전후 몸무게", "마신 물", "달린 시간"], me: ["weightKg"], ready: true },
  { slug: "calorie", group: "body", tier: "common", title: "칼로리", inputs: ["몸무게", "거리"], me: ["weightKg"], ready: true },
  { slug: "age-grade", group: "body", tier: "pro", title: "나이 · 성별 보정", inputs: ["나이", "성별", "기록"], me: ["age", "race"], ready: false, note: "공개 보정표를 쓰는 조건 확인 뒤(안 되면 뺌 — ⑥-4)" },
  { slug: "cadence", group: "gear", tier: "common", title: "케이던스 · 메트로놈", inputs: ["케이던스"], me: [], ready: true },
  { slug: "treadmill", group: "gear", tier: "common", alsoIn: ["intro"], title: "러닝머신 속도", inputs: ["속도", "경사"], me: [], ready: true },
  { slug: "gap", group: "gear", tier: "pro", title: "언덕 보정", inputs: ["페이스", "경사"], me: [], ready: true },
  { slug: "shoes", group: "gear", tier: "common", title: "러닝화 주행거리", inputs: ["지금까지 km", "한 주에 달리는 km"], me: [], ready: true },
  // ── 입문 16(⑱-9 새로) ──
  { slug: "walk-run", group: "first", tier: "intro", title: "걷뛰 타이머", inputs: ["전체 시간", "달리기 : 걷기"], me: [], ready: true },
  { slug: "easy-pace", group: "first", tier: "intro", title: "내 편한 속도 찾기", inputs: ["숨", "그때 속도"], me: [], ready: true },
  { slug: "walk-tap", group: "first", tier: "intro", title: "내 걷기 빠르기", inputs: ["두드리기"], me: [], ready: true },
  { slug: "week-days", group: "first", tier: "intro", title: "주 몇 번 · 무슨 요일", inputs: ["주 몇 번", "안 되는 요일"], me: [], ready: true },
  { slug: "first-kit", group: "first", tier: "intro", title: "처음 준비물", inputs: ["낮 · 밤"], me: [], ready: true },
  { slug: "shoe-pick", group: "first", tier: "intro", title: "러닝화 고르기", inputs: ["어디서", "주 몇 번", "발볼"], me: [], ready: true },
  { slug: "laps", group: "first", tier: "intro", title: "몇 바퀴", inputs: ["레인", "목표", "1km 시간"], me: [], ready: true },
  { slug: "to-30min", group: "first", tier: "intro", title: "30분 달리기까지", inputs: ["지금 이어 달리는 시간", "주 몇 번"], me: [], ready: true },
  { slug: "my-5k", group: "first", tier: "intro", title: "내 속도로 5K는", inputs: ["1km 시간 또는 러닝머신 속도"], me: [], ready: true },
  { slug: "first-race", group: "first", tier: "intro", title: "첫 대회 고르기", inputs: ["지금 이어 달리는 시간", "주 몇 번"], me: [], ready: true },
  { slug: "rest-signs", group: "first", tier: "intro", title: "쉬어야 할 신호", inputs: ["오늘 몸 상태"], me: [], ready: false, note: "몸 상태 → 가도 돼요/쉬어요 판정은 의료 쪽 말이라, 공개 근거 · 문구 검토 뒤에 염(⑱-9 · 5-1 \"진단 · 치료 말 없음\")" },
  { slug: "daylight", group: "first", tier: "intro", title: "해 지기 전에", inputs: ["달릴 시간", "날짜"], me: [], ready: true },
  { slug: "after-meal", group: "first", tier: "intro", title: "밥 먹고 언제 뛰지", inputs: ["먹은 시각", "양"], me: [], ready: true },
  { slug: "walk-vs-run", group: "first", tier: "intro", title: "걷기와 달리기", inputs: ["시간", "몸무게(선택)"], me: ["weightKg"], ready: true },
  { slug: "steps-km", group: "first", tier: "intro", title: "만 보는 몇 km", inputs: ["걸음 수", "키(선택)"], me: [], ready: true },
  { slug: "warmup", group: "first", tier: "intro", title: "뛰기 전 · 뒤 5분", inputs: ["전 · 뒤"], me: [], ready: true },
  // ── 공통 새로 4 · 고수 새로 2(⑱-9) ──
  { slug: "water", group: "body", tier: "common", title: "물 얼마나", inputs: ["달릴 시간", "기온"], me: [], ready: true },
  { slug: "race-day", group: "race", tier: "common", title: "대회 날 시간표", inputs: ["출발 시각"], me: [], ready: false, note: "출발 몇 분 전 도착 · 짐 보관 같은 시각은 대회마다 안내가 달라, 대회 자료에 집결 시각이 생기면 염" },
  { slug: "cheer", group: "race", tier: "common", title: "응원 시각표", inputs: ["출발 시각", "거리", "예상 기록"], me: ["race"], ready: true },
  { slug: "go-out", group: "gear", tier: "common", title: "출발해요", inputs: ["달릴 시간", "어디(선택)"], me: [], ready: true },
  { slug: "reverse-goal", group: "pace", tier: "pro", title: "목표에서 거꾸로", inputs: ["목표 거리", "목표 기록"], me: [], ready: true },
  { slug: "trail", group: "gear", tier: "pro", title: "트레일 환산 거리", inputs: ["거리", "오르막 합"], me: [], ready: true },
];

export const toolHref = (slug: string) => `/tools/${slug}/`;
export const toolBySlug = (slug: string) => TOOLS.find((tool) => tool.slug === slug) ?? null;
export const toolsOf = (group: ToolGroup) => TOOLS.filter((tool) => tool.group === group);
/** 탭에 보이는 도구(그 탭 것 + 다른 탭에서 함께 보이는 것). ready 만. */
export const toolsOfTier = (tier: ToolTier) => TOOLS.filter((tool) => tool.ready && (tool.tier === tier || tool.alsoIn?.includes(tier)));
/** 내 수준 → 처음 열리는 탭(⑱-9): 첫걸음 1 ~ 입문(0~3) 입문 · 초급 ~ 고급(4~6) 공통 · 마스터즈 · 선수급(7~8) 고수. 모르면 입문. */
export const tierOfLevel = (level: FitLevel | null | undefined): ToolTier => (level == null ? "intro" : level <= 3 ? "intro" : level <= 6 ? "common" : "pro");
export const isToolTier = (value: unknown): value is ToolTier => value === "intro" || value === "common" || value === "pro";
/** 옛 주소 → 새 주소(⑥-4 "/tools/race-time/ 은 기록 예측으로 넘김"). */
export const TOOL_REDIRECTS: Record<string, string> = { "/tools/race-time/": "/tools/predict/" };
