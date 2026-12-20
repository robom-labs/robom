"use client";
// 근력 부품(근력 · 프로그램 부품 방).
import type { GymItem, TrainWeekApi } from "@/lib/train-week/types";
import type { Layout } from "./run";

type Base = { api: TrainWeekApi; layout: Layout };
/** 근력 목록 전체: '한 번에 − 10분 +' · 달리기 전 / 달린 뒤 / 쉬는 날 / 보강 · 맨 아래 헬스 기록 한 줄. */
export function GymPanel({ api, layout }: Base) { return <div data-part="gym-panel" data-layout={layout}>{api.gymGroups.length}</div>; }
/** 근력 한 줄(이름 · 분 · 어디에 좋은지 · [＋] · 달력 단추). target 을 주면 그날에 담아요. */
export function GymRow({ item, layout }: Base & { item: GymItem; target?: string; onPut?: () => void }) { return <div data-part="gym-row" data-layout={layout}>{item.name}</div>; }
/** 근력 상세: 시간 · 동작 · 세트 숫자 셋 + 동작 칸. 사람 그림 없음. */
export function GymDetail({ item, layout }: Base & { item: GymItem }) { return <div data-part="gym-detail" data-layout={layout}>{item.name}</div>; }
