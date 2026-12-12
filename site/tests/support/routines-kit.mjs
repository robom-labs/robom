// routines.json 판 2 → lib/kit 표(시험 전용). lib/kit 은 아직 칸 · 후보 · 근력 칸을 자기 파일(templates.ts · strength.ts)에서 읽어요.
// 자료가 kit 표와 같은지(칸 순서 · 후보 앞부분)는 routines-v2 시험이 따로 보고, 여기서는 이 시험 과정 안에서만
// kit 표에 자료 값을 부어 lib/kit 의 뽑기 · 분 맞추기를 그대로 돌려요(lib/kit 계산은 그대로 · 다른 시험 파일에는 안 퍼짐).
// lib/kit 이 routines.json 을 직접 읽게 되면 이 파일은 없어져요.

/** 프로그램 하루 → 근력 칸 표 이름. */
export const programFocus = (program, phase, day) => `program:${program}:${phase}:${day}`;
/** 프로그램(마무리 꼴) → 틀 id. */
export const programTemplate = (program) => `program-${program}`;

export function pourRoutines(K, doc) {
  for (const kind of ["warmup", "cooldown"]) {
    const table = kind === "warmup" ? K.WARMUP_SLOTS : K.COOLDOWN_SLOTS;
    for (const [slot, spec] of Object.entries(doc.slots[kind])) {
      table[slot] = spec.moves;
      K.SLOT_PARTS[slot] = spec.parts;
    }
  }
  for (const program of doc.programs) {
    if (program.kind === "cooldown") {
      K.EASY_TEMPLATES.push({ id: programTemplate(program.id), kind: "cooldown", name: program.name, minutes: program.minutes, slots: program.slots.map(({ prefer, ...slot }) => slot) });
      continue;
    }
    program.phases.forEach((phase, i) => {
      for (const day of ["A", "B"])
        K.STRENGTH_TABLES[programFocus(program.id, i, day)] = [{ minutes: program.minutes, slots: phase[day].map(({ slot, part, patterns }) => ({ slot, part, patterns })) }];
    });
  }
}
