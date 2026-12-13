// 훈련 v2 › 초보 프로그램 7 + 걷기 프로그램 3(⑱-2 · ⑱-8). 겹치는 "걷기부터 4주" · "빠르게 걷기 6주"는 하나로 두고 두 목록에 같이 나와요.
// 회차는 fitToTime 입력(종류 · 분 · 수준 또는 빠르기)만 적어요 — 구간은 lib/fit 이 만들고, 주마다 10% 넘게 늘지 않게 엔진이 지켜요.
// 주 3번 = [가운데 날 포함 3회차], 주 2번 = 첫째 · 셋째 회차.
// 5K · 10K 첫 완주의 마지막 날은 거리로 정하는 완주 회차(goalKm). 그 주 다른 날은 엔진이 절반쯤으로 줄이고 10% 셈에서 완주 날은 빼요.
import type { FitLevel, RunKind, WalkKind, WalkSpeed } from "../../lib/blocks/types";
import { finishWorkout, type WalkRunRatio } from "../../lib/fit/fit";
import type { FitSpec, Program, ProgramWeek } from "../../lib/fit/program";

const run = (kind: RunKind, min: number, level: FitLevel, ratio?: WalkRunRatio): FitSpec => ({ mode: "run", kind, min, level, ...(ratio ? { ratio } : {}) });
const walk = (kind: WalkKind, min: number, speed: WalkSpeed = "easy"): FitSpec => ({ mode: "walk", kind, min, speed });
const wk = (a: FitSpec, b: FitSpec, c: FitSpec): ProgramWeek => ({ s3: [a, b, c], s2: [a, c] });
/** 완주 날: 편하게 끝까지 km. min 은 그 수준 기준의 어림 분. */
const finish = (km: number, level: FitLevel): FitSpec => ({ mode: "run", kind: "easy", min: finishWorkout({ km, level }).min, level, goalKm: km });

export const PROGRAMS: readonly Program[] = [
  {
    id: "walk-start-4",
    name: "걷기부터 4주",
    groups: ["beginner", "walk"],
    level: 0,
    length: 4,
    weeks: [
      wk(walk("easy", 20), walk("easy", 20), walk("easy", 20)),
      wk(walk("easy", 20), walk("easy", 25), walk("brisk", 20, "brisk")),
      wk(walk("brisk", 20, "brisk"), walk("easy", 25), walk("easy", 25)),
      wk(walk("brisk", 25, "brisk"), walk("loosen", 20), walk("easy", 25)),
    ],
  },
  {
    id: "first-run-8",
    name: "처음 달리기 8주",
    groups: ["beginner"],
    level: 1,
    length: 8,
    weeks: [
      wk(run("walkrun", 25, 1, "1:2"), walk("easy", 20), run("walkrun", 25, 1, "1:2")),
      wk(run("walkrun", 25, 1, "1:1"), walk("easy", 25), run("walkrun", 25, 1, "1:2")),
      wk(run("walkrun", 25, 1, "2:1"), walk("easy", 25), run("walkrun", 30, 1, "1:1")),
      wk(run("walkrun", 30, 1, "2:1"), walk("easy", 25), run("walkrun", 30, 2, "3:1")),
      wk(run("walkrun", 30, 2, "3:1"), walk("easy", 25), run("walkrun", 35, 2, "5:1")),
      wk(run("easy", 30, 2), walk("easy", 30), run("walkrun", 35, 2, "5:1")),
      wk(run("easy", 30, 2), walk("loosen", 30), run("easy", 40, 2)),
      // 끝 = 30분 이어 달리기(45분 = 준비 걷기 9 + 달리기 30 + 마무리 걷기 6).
      wk(run("easy", 30, 2), walk("easy", 25), run("easy", 45, 2)),
    ],
  },
  {
    id: "5k-first-8",
    name: "5K 첫 완주 8주",
    groups: ["beginner"],
    level: 2,
    length: 8,
    goalKm: 5,
    weeks: [
      wk(run("easy", 25, 2), run("walkrun", 30, 2, "3:1"), run("walkrunLong", 40, 2, "3:1")),
      wk(run("easy", 30, 2), run("walkrun", 30, 2, "3:1"), run("walkrunLong", 40, 2, "5:1")),
      wk(run("easy", 30, 2), run("walkrun", 30, 2, "5:1"), run("walkrunLong", 45, 2, "5:1")),
      wk(run("easy", 25, 2), walk("loosen", 30), run("walkrunLong", 40, 2, "5:1")),
      wk(run("easy", 30, 2), run("walkrun", 30, 2, "5:1"), run("easy", 40, 2)),
      wk(run("easy", 30, 3), run("tempo", 30, 3), run("lsd", 40, 3)),
      wk(run("easy", 30, 3), run("interval", 30, 3), run("lsd", 45, 3)),
      wk(run("easy", 30, 3), run("recovery", 25, 3), finish(5, 3)),
    ],
  },
  {
    id: "easy-2x",
    name: "주 2번 가볍게",
    groups: ["beginner"],
    level: 2,
    length: 1,
    repeat: true,
    weeks: [wk(run("easy", 30, 2), walk("loosen", 25), run("walkrun", 40, 2, "5:1"))],
  },
  {
    id: "restart-4",
    name: "다시 시작 4주",
    groups: ["beginner"],
    level: 3,
    length: 4,
    weeks: [
      wk(run("walkrun", 30, 3, "5:1"), walk("easy", 25, "brisk"), run("walkrun", 30, 3, "5:1")),
      wk(run("easy", 30, 3), walk("easy", 25, "brisk"), run("walkrunLong", 35, 3, "5:1")),
      wk(run("easy", 30, 3), run("recovery", 25, 3), run("lsd", 40, 3)),
      wk(run("easy", 30, 3), run("tempo", 30, 3), run("lsd", 40, 3)),
    ],
  },
  {
    id: "10k-first-10",
    name: "10K 첫 완주 10주",
    groups: ["beginner"],
    level: 3,
    length: 10,
    goalKm: 10,
    weeks: [
      wk(run("easy", 30, 3), run("recovery", 25, 3), run("lsd", 40, 3)),
      wk(run("easy", 30, 3), run("interval", 30, 3), run("lsd", 40, 3)),
      wk(run("easy", 30, 3), run("tempo", 30, 3), run("lsd", 45, 3)),
      wk(run("easy", 30, 3), run("recovery", 25, 3), run("lsd", 45, 3)),
      wk(run("easy", 30, 3), run("interval", 35, 3), run("lsd", 45, 3)),
      wk(run("easy", 30, 3), run("tempo", 35, 3), run("lsd", 50, 3)),
      wk(run("easy", 30, 3), run("interval", 35, 3), run("lsd", 55, 3)),
      wk(run("easy", 30, 4), run("recovery", 30, 4), run("lsd", 60, 4)),
      // 완주 전 주: 가장 긴 회차 ≈ 8km(목표의 80%).
      wk(run("easy", 25, 4), run("tempo", 35, 4), run("lsd", 70, 4)),
      wk(run("easy", 30, 4), run("recovery", 25, 4), finish(10, 4)),
    ],
  },
  {
    id: "brisk-walk-6",
    name: "빠르게 걷기 6주",
    groups: ["beginner", "walk"],
    level: 0,
    length: 6,
    weeks: [
      wk(walk("brisk", 20, "brisk"), walk("easy", 25), walk("brisk", 25, "brisk")),
      wk(walk("brisk", 25, "brisk"), walk("easy", 25), walk("brisk", 25, "brisk")),
      wk(walk("interval", 30, "brisk"), walk("easy", 25), walk("brisk", 25, "brisk")),
      wk(walk("interval", 30, "brisk"), walk("loosen", 25), walk("hill", 30, "brisk")),
      wk(walk("interval", 30, "brisk"), walk("easy", 25), walk("hill", 35, "brisk")),
      wk(walk("interval", 35, "fast"), walk("easy", 25), walk("brisk", 35, "brisk")),
    ],
  },
  {
    id: "walk-to-run-8",
    name: "걷기에서 달리기로 8주",
    groups: ["walk"],
    level: 0,
    length: 8,
    weeks: [
      wk(walk("brisk", 25, "brisk"), walk("easy", 25), walk("interval", 25, "brisk")),
      wk(walk("interval", 30, "brisk"), walk("easy", 25), walk("brisk", 25, "brisk")),
      wk(run("walkrun", 25, 0, "30s:2"), walk("easy", 25), walk("interval", 30, "brisk")),
      wk(run("walkrun", 30, 1, "30s:2"), walk("easy", 25), run("walkrun", 30, 1, "30s:2")),
      wk(run("walkrun", 30, 1, "1:2"), walk("loosen", 25), run("walkrun", 30, 1, "1:2")),
      wk(run("walkrun", 30, 1, "1:1"), walk("easy", 25), run("walkrun", 35, 1, "1:2")),
      wk(run("walkrun", 30, 1, "2:1"), walk("easy", 25), run("walkrun", 35, 1, "1:1")),
      wk(run("walkrun", 30, 1, "3:1"), walk("loosen", 25), run("walkrun", 35, 1, "2:1")),
    ],
  },
];

export const programById = (id: string) => PROGRAMS.find((program) => program.id === id) ?? null;
export const BEGINNER_PROGRAMS = PROGRAMS.filter((program) => program.groups.includes("beginner"));
export const WALK_PROGRAMS = PROGRAMS.filter((program) => program.groups.includes("walk"));
/** 5K · 10K 대회가 플랜에 있으면 그 거리의 첫 완주 프로그램(없으면 null). */
export const finishProgramFor = (km: number) => PROGRAMS.find((program) => program.goalKm != null && Math.abs(program.goalKm - km) < 0.01) ?? null;
