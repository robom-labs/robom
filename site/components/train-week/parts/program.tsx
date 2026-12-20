"use client";
// 프로그램 부품(근력 · 프로그램 부품 방).
import type { TrainWeekApi } from "@/lib/train-week/types";
import type { Layout } from "./run";

type Base = { api: TrainWeekApi; layout: Layout };
/** 프로그램 탭 전체: 등록 전 = 거리 · 기간 · 주별 미리 보기 · [등록] / 등록 뒤 = 트랙 한 바퀴 · 이번 주 줄 · 전체 보기 · 다른 프로그램 · 그만두기 · 근력 같이. */
export function ProgramPanel({ api, layout }: Base) { return <div data-part="program-panel" data-layout={layout}>{api.program.weeks.length}</div>; }
/** 등록한 프로그램의 트랙 한 바퀴(주마다 한 구간 · 주 번호 핀 · 지금 주 코랄). */
export function ProgramLap({ api, layout }: Base) { return <div data-part="program-lap" data-layout={layout}>{api.program.lap.length}</div>; }
