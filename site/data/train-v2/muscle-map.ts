// 훈련 v2 › 근육 지도(MASTER_PLAN_V2 3-6 "근육 지도(앞·뒤): 부위마다 이름 + 러닝에 좋은 점 한 줄").
// 부위 13곳 · 그림 자리 · 좋은 점 글은 기존 자료(data/train-gym.ts 의 MUSCLES · MOVES)를 그대로 읽어요(같은 글을 두 번 적지 않아요).
// 여기서 더하는 것: 앞 · 뒤 묶음, 부위 → 동작 · 루틴, 루틴 → 빛나는 부위(세기).
// 그림: BodyParts3D, © DBCLS, CC BY 4.0 · 로봄이 다시 그림(public/train/muscle/*.webp).
import { MOVES, MUSCLES, muscleImg, type Muscle } from "../train-gym";
import { GYM_ROUTINES, type GymRoutine } from "./gym-routines";

export type MapPart = {
  key: Muscle;
  name: string;
  /** 근육 이름(대둔근 …) */
  sci: string;
  view: "front" | "back";
  /** 전신 그림 위 점 자리(%) · 이름표 쪽 */
  dot: readonly [number, number];
  side: "L" | "R";
  /** 러닝에 좋은 점 한 줄 */
  good: string;
  /** 이 부위를 주로 쓰는 동작 이름 */
  moves: readonly string[];
  img: string;
};

export const MUSCLE_KEYS: readonly Muscle[] = MUSCLES.map((part) => part.key);
export const isMuscle = (value: string): value is Muscle => (MUSCLE_KEYS as readonly string[]).includes(value);

export const MUSCLE_MAP: readonly MapPart[] = MUSCLES.map((part) => ({
  key: part.key,
  name: part.name,
  sci: part.sci,
  view: part.view,
  dot: part.dot,
  side: part.side,
  good: part.role,
  moves: MOVES.filter((move) => move.muscle === part.key).map((move) => move.name),
  img: muscleImg(part.key),
}));
export const mapPart = (key: Muscle) => MUSCLE_MAP.find((part) => part.key === key)!;
export const MAP_VIEWS = [
  { view: "front" as const, name: "앞", img: muscleImg("front"), parts: MUSCLE_MAP.filter((part) => part.view === "front") },
  { view: "back" as const, name: "뒤", img: muscleImg("back"), parts: MUSCLE_MAP.filter((part) => part.view === "back") },
];
export const MAP_CREDIT = "근육 그림: BodyParts3D, © DBCLS, CC BY 4.0 · 로봄이 다시 그림";

export type Lit = {
  key: Muscle;
  /** 이 루틴에서 이 부위를 쓰는 세트 수 */
  sets: number;
  /** 가장 많이 쓰는 부위 = 1 로 본 세기(0~1): 빛의 밝기 */
  level: number;
  /** 주로 쓰는 부위(main)인지, 돕는 부위(help)인지 */
  role: "main" | "help";
};

const helpOf = new Map(MOVES.map((move) => [move.name, move.help]));

/** 루틴 → 빛나는 부위(많이 쓰는 순서). 주로 쓰는 부위는 세트 수 그대로, 돕는 부위는 절반으로 세요. */
export function routineLit(routine: GymRoutine): Lit[] {
  const main = new Map<Muscle, number>();
  const help = new Map<Muscle, number>();
  for (const move of routine.moves) {
    if (isMuscle(move.part)) main.set(move.part, (main.get(move.part) ?? 0) + move.sets);
    const helper = helpOf.get(move.name);
    if (helper) help.set(helper, (help.get(helper) ?? 0) + move.sets / 2);
  }
  const rows: Lit[] = [...main].map(([key, sets]) => ({ key, sets, level: 0, role: "main" as const }));
  for (const [key, sets] of help) if (!main.has(key)) rows.push({ key, sets, level: 0, role: "help" });
  const top = Math.max(1, ...rows.map((row) => row.sets));
  return rows.map((row) => ({ ...row, level: Math.round((row.sets / top) * 100) / 100 })).sort((a, b) => b.sets - a.sets || MUSCLE_KEYS.indexOf(a.key) - MUSCLE_KEYS.indexOf(b.key));
}

/** 그 부위를 주로 쓰는 루틴(짧은 것부터). */
export const routinesFor = (key: Muscle): GymRoutine[] => GYM_ROUTINES.filter((routine) => routine.moves.some((move) => move.part === key)).sort((a, b) => a.minutes - b.minutes);

/** 여러 루틴(이번 주 한 것)을 합쳐, 한 번도 안 쓴 부위. "이번 주 빠진 곳" 칩에 써요. */
export function untouched(routines: readonly GymRoutine[]): Muscle[] {
  const used = new Set(routines.flatMap((routine) => routineLit(routine).filter((row) => row.role === "main").map((row) => row.key)));
  return MUSCLE_KEYS.filter((key) => !used.has(key));
}
