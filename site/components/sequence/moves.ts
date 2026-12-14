// 동작 사전(data/moves) → 진행 화면이 쓰는 이름 · 양쪽 · 근육 이름. 그림은 자료 방이 채우면 art 로 들어와요(지금은 없음 — 가짜 그림 없음).
import { moveById } from "@/data/moves";
import { muscleOf } from "@/data/train-gym";

export type MoveLook = { name: string; sides: boolean; muscles: string[]; art: string[] };

export function moveLook(id: string): MoveLook | undefined {
  const move = moveById(id);
  if (!move) return undefined;
  const muscles = [...new Set(move.muscles.map((key) => muscleOf(key)?.name).filter((name): name is string => !!name))].slice(0, 3);
  return { name: move.name, sides: move.dose.perSide, muscles, art: [] };
}

/** newSequence · toDayMessage 에 넘기는 모양. */
export const moveOf = (id: string) => {
  const look = moveLook(id);
  const tempo = moveById(id)?.dose.tempoSec;
  return look ? { name: look.name, sides: look.sides, ...(tempo != null ? { repSec: tempo } : {}) } : undefined;
};
