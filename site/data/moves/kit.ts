// 사전(moves.json 판 2) → lib/kit 이 읽는 동작 꼴(KitMove). 값만 옮겨요 — 계산은 lib/kit 에만 있어요.
// 사전의 부위 이름(hip · foot)과 lib/kit 의 부위 이름(glute · calf)이 달라 여기서 한 번만 바꿔요(§64-A 부위 5곳은 같음).
// JSON 을 불러오지 않는 파일이라 시험(node)에서도 바로 불러요.
import type { KitMove, KitPart } from "../../lib/kit/types";

/** 사전 부위 → lib/kit 부위. 온몸(whole)은 그대로. */
export const KIT_PART: Readonly<Record<string, KitPart | "whole">> = { leg: "leg", hip: "glute", core: "core", upper: "upper", foot: "calf", whole: "whole" };

type DictMove = Omit<KitMove, "part" | "easier"> & { part: string; easier?: { move?: string; text?: string } | null };

/** 사전 동작 한 개 → KitMove(계산이 보는 칸만). */
export function toKitMove(move: DictMove): KitMove {
  const part = KIT_PART[move.part];
  if (!part) throw new Error(`모르는 부위 ${move.part} (${move.id})`);
  const easier = move.easier?.move ? { move: move.easier.move } : move.easier?.text ? { text: move.easier.text } : null;
  return {
    id: move.id,
    name: move.name,
    group: move.group,
    stance: move.stance,
    gear: move.gear,
    need: move.need ?? null,
    aid: move.aid,
    space: move.space,
    jump: move.jump,
    part,
    pattern: move.pattern ?? null,
    stars: move.stars,
    dose: move.dose,
    easier,
  };
}

export const toKitMoves = (moves: readonly DictMove[]): KitMove[] => moves.map(toKitMove);
