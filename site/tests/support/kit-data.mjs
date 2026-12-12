// lib/kit 시험 · 시험 값 만들기에 쓰는 자료 = 진짜 사전 data/moves/moves.json 판 2(21-D1) + 루틴 틀 routines.json 판 2(21-D2).
// lib/kit 은 data/ 를 직접 안 읽어요 — 동작은 꼬리표 이름 · 값이 KitMove 와 같아 그대로, 틀은 lib/kit kitRoutinesFrom(사이트 · 앱 같은 함수)으로 바꿔 넘겨요.
// (이 파일은 ts-resolve 를 등록한 뒤에 불러요.)
import { readFileSync } from "node:fs";
import { kitRoutinesFrom } from "../../lib/kit/templates.ts";

const read = (name) => JSON.parse(readFileSync(new URL(`../../data/moves/${name}`, import.meta.url), "utf8"));
const moves = read("moves.json");
if (moves.version !== 2) throw new Error(`moves.json 판 ${moves.version} — lib/kit 은 판 2(꼬리표 있음)가 필요해요`);

export const KIT_MOVES = moves.moves;
export const ROUTINES_DOC = read("routines.json");
/** 원본 틀 묶음: 옛 루틴 · 제자리 틀만(프로그램은 KIT_ROUTINES_ALL). */
export const KIT_ROUTINES_ALL = kitRoutinesFrom(ROUTINES_DOC);
export const KIT_ROUTINES = {
  ...KIT_ROUTINES_ALL,
  easy: KIT_ROUTINES_ALL.easy.filter((item) => !item.id.startsWith("program-")),
  strength: KIT_ROUTINES_ALL.strength.filter((item) => !item.focus.startsWith("program:")),
};

/**
 * 시험용: lib/kit 함수에 틀 묶음을 미리 넣은 묶음(시험 글이 짧게 · 부르는 꼴은 lib/kit 그대로).
 * EASY_TEMPLATES · SLOT_PARTS · STRENGTH_ROUTINES · FOCUS_MINUTES 는 틀 묶음에서 만든 값이에요(lib/kit 에는 표가 없음).
 */
export function bindKit(K, routines = KIT_ROUTINES) {
  const R = routines;
  return {
    ...K,
    routines: R,
    buildWarmup: (input) => K.buildWarmup({ routines: R, ...input }),
    buildCooldown: (input) => K.buildCooldown({ routines: R, ...input }),
    buildStrength: (input) => K.buildStrength({ routines: R, ...input }),
    warmupTemplateFor: (input) => K.warmupTemplateFor({ routines: R, ...input }),
    cooldownTemplateFor: (input) => K.cooldownTemplateFor({ routines: R, ...input }),
    swapCandidates: (id, ctx, limit) => K.swapCandidates(id, { routines: R, ...ctx }, limit),
    easierOf: (id, ctx, value) => K.easierOf(id, { routines: R, ...ctx }, value),
    slotCandidates: (kind, slot, level) => K.slotCandidates(R, kind, slot, level),
    allCandidates: (kind) => K.allCandidates(R, kind),
    easySlotPool: (template, index, level, moves, next) => K.easySlotPool(R, template, index, level, moves, next),
    strengthTableFor: (focus, minutes, setup) => K.strengthTableFor(R, focus, minutes, setup),
    easyTemplateById: (id) => K.easyTemplateById(R, id),
    EASY_TEMPLATES: R.easy,
    SLOT_PARTS: Object.fromEntries(["warmup", "cooldown"].flatMap((kind) => Object.entries(R.slots[kind]).map(([slot, spec]) => [slot, spec.parts]))),
    STRENGTH_ROUTINES: Object.fromEntries(R.strength.map((table) => [table.id, { focus: table.focus, minutes: table.minutes }])),
    FOCUS_MINUTES: R.strength.map((table) => ({ focus: table.focus, minutes: table.minutes })),
  };
}
