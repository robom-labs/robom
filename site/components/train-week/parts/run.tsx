"use client";
// 러닝 부품: 기록 한 줄 · 탭 · 러닝 목록 · 훈련 상세 · 날 고르기(러닝 부품 방).
import type { Payload, RunItem, TrainWeekApi } from "@/lib/train-week/types";

export type Layout = "pc" | "tablet" | "mobile";
type Base = { api: TrainWeekApi; layout: Layout };

/** 맨 위 기록 한 줄 + 펼친 고치기(api.recordOpen). 네 탭에서 모두 탭 줄 위. */
export function RecordLine({ api, layout }: Base) { return <div data-part="record" data-layout={layout}>{api.record.nowText}</div>; }
/** 탭 네 칸: 내 플랜 · 러닝 · 근력 · 프로그램. */
export function TrainTabs({ api, layout }: Base) { return <div data-part="tabs" data-layout={layout}>{api.tab}</div>; }
/** 러닝 목록 전체: '오늘 − 30분 +' · 여섯 훈련 · 훈련 90(묶음 칩 · 더 보기). */
export function RunPanel({ api, layout }: Base) { return <div data-part="run-panel" data-layout={layout}>{api.menu.length}</div>; }
/** 러닝 한 줄(이름 · 분 · 세기 · 페이스 · [＋] · 달력 단추). 끌 수 있어요. 달력의 고르기 판은 target 날짜를 줘서 그날에 담아요. */
export function RunRow({ item, layout }: Base & { item: RunItem; target?: string; onPut?: () => void }) { return <div data-part="run-row" data-layout={layout}>{item.name}</div>; }
/** 훈련 상세: 큰 트랙 그림(동그란 번호) · 같은 번호의 순서 줄 · 큰 단추(오늘 담기 · 빼기) · 날 고르기. */
export function RunDetail({ item, layout }: Base & { item: RunItem; /** 달력 칸을 펼친 것이면 그날 */ date?: string | null }) { return <div data-part="run-detail" data-layout={layout}>{item.name}</div>; }
/** 날 고르기(오늘부터 다음 주 토요일까지). 고르면 담고 onDone. */
export function DayPicker({ api }: { api: TrainWeekApi; payload: Payload; onDone: () => void }) { return <div data-part="day-picker">{api.dayChoices.length}</div>; }
/** − 값 + (분 · 횟수). */
export function Stepper({ label, value }: { label: string; value: string; onDown: () => void; onUp: () => void; canDown?: boolean; canUp?: boolean; size?: "md" | "lg" }) { return <span data-part="stepper" aria-label={label}>{value}</span>; }
