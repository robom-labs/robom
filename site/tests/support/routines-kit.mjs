// routines.json 판 2(21-D2) → lib/kit 틀 묶음(KitRoutines). lib/kit 은 data/ 를 읽지 않아서, 시험 · 시험 값 만들기는 이 어댑터로 틀을 넘겨요.
// 값은 그대로 옮기고, 아래 두 가지만 여기서 메워요 — 둘 다 자료 방(routines.json)이 고칠 것(보고에 적음):
//   ① 부위 · 초점 이름: 자료가 아직 옛 lib/kit 이름(glute · calf)을 써요 → 사전 이름(hip · foot)으로(12/12 탑 결정: 사전이 원본).
//   ② 근력 전 · 제자리 준비(warmup-spot-5)의 P 칸: §64-2 나 표대로 "팔 벌려 딛기 · 제자리 걷기"만(only). 자료에 only 칸이 없어요.
// 프로그램 6 도 같은 틀로 넘겨요: 마무리 프로그램 = 마무리 틀(id program-…), 근력 프로그램 날 = 근력 틀(초점 program:id:단계:날).

const PART = { glute: "hip", calf: "foot" };
const part = (name) => PART[name] ?? name;
// ② 자료 방이 routines.json 에 넣을 때까지(21-D2 고침 전까지).
const ONLY = { "warmup-spot-5": { P: ["step-jack", "brisk-walk"] } };

/** 프로그램 하루 → 근력 틀 초점 이름. */
export const programFocus = (program, phase, day) => `program:${program}:${phase}:${day}`;
/** 프로그램(마무리 꼴) → 틀 id. */
export const programTemplate = (program) => `program-${program}`;

const easySlot = (id) => ({ prefer, ...slot }) => (ONLY[id]?.[slot.slot] && slot.fill ? { ...slot, only: ONLY[id][slot.slot] } : slot);
const strengthSlot = ({ prefer, from, reps, sec, ...slot }) => ({ ...slot, part: part(slot.part) });

/** routines.json 판 2 문서 → KitRoutines. */
export function kitRoutines(doc) {
  if (doc.version !== 2) throw new Error(`routines.json 판 ${doc.version} — lib/kit 은 판 2가 필요해요`);
  const slots = {};
  for (const kind of ["warmup", "cooldown"])
    slots[kind] = Object.fromEntries(Object.entries(doc.slots[kind]).map(([slot, spec]) => [slot, { parts: spec.parts.map(part), moves: spec.moves }]));
  const easy = [];
  const strength = [];
  for (const routine of doc.routines) {
    if (routine.kind === "warmup" || routine.kind === "cooldown") {
      const { id, kind, name, minutes, spot } = routine;
      easy.push({ id, kind, name, minutes, slots: routine.slots.map(easySlot(id)), ...(spot ? { spot: true } : {}) });
    } else if (routine.kind === "strength") {
      const { id, name, focus, minutes, band } = routine;
      strength.push({ id, name, focus: part(focus), minutes, slots: routine.slots.map(strengthSlot), ...(band ? { band: true } : {}) });
    }
  }
  for (const program of doc.programs) {
    if (program.kind === "cooldown") {
      easy.push({ id: programTemplate(program.id), kind: "cooldown", name: program.name, minutes: program.minutes, slots: program.slots.map(easySlot(program.id)) });
      continue;
    }
    program.phases.forEach((phase, i) => {
      for (const day of ["A", "B"])
        strength.push({ id: `${program.id}:${i}${day}`, name: program.name, focus: programFocus(program.id, i, day), minutes: program.minutes, slots: phase[day].map(strengthSlot) });
    });
  }
  return { slots, easy, strength };
}
