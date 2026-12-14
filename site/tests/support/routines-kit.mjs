// routines.json 판 2(21-D2) → lib/kit 틀 묶음(KitRoutines). lib/kit 은 data/ 를 읽지 않아서, 시험 · 시험 값 만들기는 이 어댑터로 틀을 넘겨요.
// 값은 그대로 옮기고 메우는 것은 없어요(부위 · 초점 = 사전 이름 · 제자리 틀 only · 칸 세트 · 쉬기 모두 routines.json 에 있음 · 21-D2 판 2 고침).
// 여기서 하는 일은 꼴 바꾸기뿐: routines 를 kind 로 나누고, 자료에만 쓰는 칸(prefer · from · reps · sec)을 빼고, 프로그램을 틀로 펴요.
// 프로그램 6 도 같은 틀로 넘겨요: 마무리 프로그램 = 마무리 틀(id program-…), 근력 프로그램 날 = 근력 틀(초점 program:id:단계:날).


/** 프로그램 하루 → 근력 틀 초점 이름. */
export const programFocus = (program, phase, day) => `program:${program}:${phase}:${day}`;
/** 프로그램(마무리 꼴) → 틀 id. */
export const programTemplate = (program) => `program-${program}`;

const easySlot = ({ prefer, ...slot }) => slot;
const strengthSlot = ({ prefer, from, reps, sec, ...slot }) => slot;

/** routines.json 판 2 문서 → KitRoutines. */
export function kitRoutines(doc) {
  if (doc.version !== 2) throw new Error(`routines.json 판 ${doc.version} — lib/kit 은 판 2가 필요해요`);
  const slots = {};
  for (const kind of ["warmup", "cooldown"])
    slots[kind] = Object.fromEntries(Object.entries(doc.slots[kind]).map(([slot, spec]) => [slot, { parts: spec.parts, moves: spec.moves }]));
  const easy = [];
  const strength = [];
  for (const routine of doc.routines) {
    if (routine.kind === "warmup" || routine.kind === "cooldown") {
      const { id, kind, name, minutes, spot } = routine;
      easy.push({ id, kind, name, minutes, slots: routine.slots.map(easySlot), ...(spot ? { spot: true } : {}) });
    } else if (routine.kind === "strength") {
      const { id, name, focus, minutes, band } = routine;
      strength.push({ id, name, focus, minutes, slots: routine.slots.map(strengthSlot), ...(band ? { band: true } : {}) });
    }
  }
  for (const program of doc.programs) {
    if (program.kind === "cooldown") {
      easy.push({ id: programTemplate(program.id), kind: "cooldown", name: program.name, minutes: program.minutes, slots: program.slots.map(easySlot) });
      continue;
    }
    program.phases.forEach((phase, i) => {
      for (const day of ["A", "B"])
        strength.push({ id: `${program.id}:${i}${day}`, name: program.name, focus: programFocus(program.id, i, day), minutes: program.minutes, slots: phase[day].map(strengthSlot) });
    });
  }
  return { slots, easy, strength };
}
