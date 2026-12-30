// 동작 사전 동작 쪽(/dict/moves/<id>/, ⑱-17 · #194 를 next 에 다시 맞춤): 자료(data/moves)를 화면 글로 바꾸는 이름표 · 주소 · 기준 글.
// 거르기 · 카드 목록은 러닝 사전 › 동작(components/kit/DictMoves, /dict/#moves)이 맡고, 여기는 동작 한 개 자세히만.
// 화면 없이 시험해요(tests/move-page.test.mjs).
import { noDot } from "@/lib/no-dot";
import { doseLabel, groupName, MOVE_LIST, moveById, type MoveAlt, type MoveEntry, type MoveGear, type MoveGroup } from "@/data/moves";
import { MUSCLES } from "@/data/train-gym";
import type { MovePurpose } from "@/lib/blocks/types";

export { DICT_PATH, MOVES_LIST_HREF, MOVES_PATH, movePath } from "./path";

export const GROUP_SHORT: Record<MoveGroup, string> = { warmup: "준비", drill: "드릴", strength: "근력", stretch: "스트레칭", foam: "폼롤러" };
export const PURPOSE_NAME: Record<MovePurpose, string> = { warm: "몸풀기", knee: "무릎", calf: "종아리", ankle: "발목", hip: "엉덩이, 고관절", core: "코어, 허리", form: "자세", speed: "박자" };
export const GEAR_NAME: Record<MoveGear, string> = { none: "맨몸", band: "밴드", dumbbell: "덤벨", foam: "폼롤러" };

const MUSCLE_NAME = new Map<string, string>(MUSCLES.map((part) => [part.key, part.name]));
export const muscleName = (key: string) => noDot(MUSCLE_NAME.get(key) ?? key);

export { groupName, MOVE_LIST, moveById };
export type { MoveEntry };

/** 카드 · 쪽 기준 글: "12회 × 2 · 양쪽". */
export const doseText = (move: Pick<MoveEntry, "dose">) => noDot(doseLabel(move.dose));

/** 더 쉽게 · 더 어렵게 한 줄: 사전에 있는 동작이면 그 동작(링크), 없으면 짧은 글. 둘 다 없으면 null. */
export function altOf(alt: MoveAlt | undefined): { move: MoveEntry } | { text: string } | null {
  if (!alt) return null;
  if (alt.move) {
    const target = moveById(alt.move);
    return target ? { move: target } : null;
  }
  return alt.text ? { text: alt.text } : null;
}

/** 그림 칸(art): 자료에 그림 이름이 있을 때만 그 목록, 없으면 null — 화면은 null 이면 그 자리를 아예 그리지 않아요(회색 칸 · "준비 중" 글 없음). */
export const artOf = (move: Pick<MoveEntry, "art">): readonly string[] | null => (move.art?.length ? move.art : null);
