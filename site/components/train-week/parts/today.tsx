"use client";
// 오늘(폰 · 오늘 띠 · 오늘 화면)에 함께 쓰는 작은 부품(러닝 부품 방).
import type { TrainWeekApi } from "@/lib/train-week/types";
import type { Layout } from "./run";

type Base = { api: TrainWeekApi; layout: Layout };
/** 폰 위 두 칸: 내 훈련표 · 프로그램(api.todayView.canSwitch 일 때만). */
export function SideTabs({ api, layout }: Base) { return api.todayView.canSwitch ? <div data-part="side-tabs" data-layout={layout}>{api.todayView.side}</div> : null; }
/** 준비 운동 5분 · 마무리 5분 · 켬 — 설정 한 줄(누르면 0 · 3 · 5 · 10분). api.todayView.care.show 일 때만. */
export function CareLine({ api, layout }: Base) { return api.todayView.care.show ? <div data-part="care" data-layout={layout}>{api.todayView.care.warm}</div> : null; }
/** 오늘 할 일 줄들(러닝 큰 칸 + 근력 줄 + 빼기). 끌어서 꺼낼 수 있어요. */
export function TodayList({ api, layout }: Base) { return <div data-part="today-list" data-layout={layout}>{api.todayView.mainMin}</div>; }
/** [시작 · 50분] 큰 단추(api.todayView.startHref). */
export function StartButton({ api, layout }: Base) { return <a data-part="start" data-layout={layout} href={api.todayView.startHref || undefined}>{api.todayView.totalMin}</a>; }
/** 되돌리기 한 줄(api.canUndo). */
export function UndoBar({ api }: { api: TrainWeekApi }) { return api.canUndo ? <button type="button" data-part="undo" onClick={api.undo}>되돌리기</button> : null; }
