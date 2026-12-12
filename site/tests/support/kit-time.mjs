// 분 맞추기 셈(시험 둘이 같이 씀): 틀 전부(준비 · 마무리 · 근력 · 프로그램) × 수준 9 × 조합 4 × 14날 이어 뽑기에서
// 목표 분 ±20%(가장 짧아도 3분) 밖인 곳을 [틀, 수준, 조합, 밖인 날 수, 가장 짧은 분, 가장 긴 분]으로 모아요.
// 준비 · 마무리는 조합과 상관없이 서서 · 맨몸이라 조합 = "any".
export const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const day = (n) => new Date(Date.UTC(2026, 11, 12 + n)).toISOString().slice(0, 10);
const round = (seconds) => Math.round((seconds / 60) * 100) / 100;

export const inTime = (seconds, minutes) => Math.abs(seconds / 60 - minutes) <= minutes * 0.2 + 1e-9 && seconds >= 180 - 1e-9;

function fortnight(K, build) {
  let recent = [];
  const out = [];
  for (let n = 0; n < 14; n += 1) {
    const routine = build({ date: day(n), recent });
    out.push(routine.seconds);
    recent = [K.picksOf(routine.items), ...recent].slice(0, 2);
  }
  return out;
}

/** 밖인 곳 목록(정해진 순서: 준비 · 마무리 틀 → 근력 틀, 각 틀 안에서 조합 → 수준). */
export function timeMisses(K, routines, moves) {
  const rows = [];
  const add = (id, level, combo, seconds, minutes) => {
    const off = seconds.filter((value) => !inTime(value, minutes));
    if (off.length) rows.push([id, level, combo, off.length, round(Math.min(...off)), round(Math.max(...off))]);
  };
  for (const template of routines.easy)
    for (const level of LEVELS) {
      const build = template.kind === "warmup" ? K.buildWarmup : K.buildCooldown;
      add(template.id, level, "any", fortnight(K, (input) => build({ moves, routines, template: template.id, minutes: template.minutes, level, ...input })), template.minutes);
    }
  for (const template of routines.strength)
    for (const setup of K.KIT_SETUPS) {
      if (template.band && !setup.band) continue;
      for (const level of LEVELS)
        add(template.id, level, K.setupKey(setup), fortnight(K, (input) => K.buildStrength({ moves, routines, template: template.id, focus: template.focus, minutes: template.minutes, setup, level, ...input })), template.minutes);
    }
  return rows;
}

// ── TIME_SHORT(정확한 목록 · 207곳 · scripts/kit-cases-gen.mjs 가 다시 씀) ──
// 12/12 탑 결정 4단계(그 시간 그대로)까지 간 곳: [틀, 수준, 조합, 14날 중 밖인 날 수, 가장 짧은 분, 가장 긴 분] · 끝 주석 = 목표 분.
// 새로 생기거나 없어지면 시험이 실패해요(자료 방이 ±20% 시험을 이 목록으로 조임).
export const TIME_SHORT = [
  ["strength-glute-12", 0, "stand-none", 14, 7.18, 7.18], // 12분
  ["strength-glute-12", 1, "stand-none", 14, 7.18, 7.18], // 12분
  ["strength-glute-12", 2, "stand-none", 14, 7.18, 7.18], // 12분
  ["strength-upper-10", 0, "stand-none", 14, 6.62, 6.62], // 10분
  ["strength-upper-10", 1, "stand-none", 14, 6.62, 6.62], // 10분
  ["strength-upper-10", 2, "stand-none", 14, 6.62, 6.62], // 10분
  ["first:0A", 0, "stand-none", 9, 9.8, 15.97], // 20분
  ["first:0A", 1, "stand-none", 9, 9.8, 15.97], // 20분
  ["first:0A", 2, "stand-none", 9, 9.8, 15.97], // 20분
  ["first:0A", 0, "stand-band", 10, 15.5, 15.83], // 20분
  ["first:0A", 1, "stand-band", 10, 15.5, 15.83], // 20분
  ["first:0A", 2, "stand-band", 10, 15.5, 15.83], // 20분
  ["first:0A", 0, "floor-none", 11, 12.9, 15.97], // 20분
  ["first:0A", 1, "floor-none", 11, 12.9, 15.97], // 20분
  ["first:0A", 2, "floor-none", 11, 12.9, 15.97], // 20분
  ["first:0A", 0, "floor-band", 10, 14.83, 15.6], // 20분
  ["first:0A", 1, "floor-band", 10, 14.83, 15.6], // 20분
  ["first:0A", 2, "floor-band", 10, 14.83, 15.6], // 20분
  ["first:0B", 0, "stand-band", 12, 14.9, 15.9], // 20분
  ["first:0B", 1, "stand-band", 12, 14.9, 15.9], // 20분
  ["first:0B", 2, "stand-band", 12, 14.9, 15.9], // 20분
  ["first:0B", 0, "floor-band", 4, 15.13, 15.77], // 20분
  ["first:0B", 1, "floor-band", 4, 15.13, 15.77], // 20분
  ["first:0B", 2, "floor-band", 4, 15.13, 15.77], // 20분
  ["first:1A", 0, "stand-none", 10, 9.8, 15.97], // 20분
  ["first:1A", 1, "stand-none", 10, 9.8, 15.97], // 20분
  ["first:1A", 2, "stand-none", 10, 9.8, 15.97], // 20분
  ["first:1A", 0, "stand-band", 10, 15.5, 15.83], // 20분
  ["first:1A", 1, "stand-band", 10, 15.5, 15.83], // 20분
  ["first:1A", 2, "stand-band", 10, 15.5, 15.83], // 20분
  ["first:1A", 0, "floor-none", 9, 13.47, 15.63], // 20분
  ["first:1A", 1, "floor-none", 9, 13.47, 15.63], // 20분
  ["first:1A", 2, "floor-none", 9, 13.47, 15.63], // 20분
  ["first:1A", 0, "floor-band", 11, 14.83, 15.6], // 20분
  ["first:1A", 1, "floor-band", 11, 14.83, 15.6], // 20분
  ["first:1A", 2, "floor-band", 11, 14.83, 15.6], // 20분
  ["first:1B", 0, "stand-band", 12, 14.9, 15.9], // 20분
  ["first:1B", 1, "stand-band", 12, 14.9, 15.9], // 20분
  ["first:1B", 2, "stand-band", 12, 14.9, 15.9], // 20분
  ["first:1B", 0, "floor-band", 5, 15.57, 15.77], // 20분
  ["first:1B", 1, "floor-band", 5, 15.57, 15.77], // 20분
  ["first:1B", 2, "floor-band", 5, 15.57, 15.77], // 20분
  ["knee:0A", 0, "stand-none", 14, 11.03, 15.12], // 25분
  ["knee:0A", 1, "stand-none", 14, 11.03, 15.12], // 25분
  ["knee:0A", 2, "stand-none", 14, 11.03, 15.12], // 25분
  ["knee:0A", 0, "stand-band", 14, 13.77, 16.27], // 25분
  ["knee:0A", 1, "stand-band", 14, 13.77, 16.27], // 25분
  ["knee:0A", 2, "stand-band", 14, 13.77, 16.27], // 25분
  ["knee:0A", 0, "floor-none", 14, 12.8, 17.4], // 25분
  ["knee:0A", 1, "floor-none", 14, 12.8, 17.4], // 25분
  ["knee:0A", 2, "floor-none", 14, 12.8, 17.4], // 25분
  ["knee:0A", 0, "floor-band", 14, 14, 16.7], // 25분
  ["knee:0A", 1, "floor-band", 14, 14, 16.7], // 25분
  ["knee:0A", 2, "floor-band", 14, 14, 16.7], // 25분
  ["knee:0B", 0, "stand-none", 14, 11.03, 13.2], // 25분
  ["knee:0B", 1, "stand-none", 14, 11.03, 13.2], // 25분
  ["knee:0B", 2, "stand-none", 14, 11.03, 13.2], // 25분
  ["knee:0B", 0, "stand-band", 14, 14.37, 16.53], // 25분
  ["knee:0B", 1, "stand-band", 14, 14.37, 16.53], // 25분
  ["knee:0B", 2, "stand-band", 14, 14.37, 16.53], // 25분
  ["knee:0B", 0, "floor-none", 14, 16.07, 18.23], // 25분
  ["knee:0B", 1, "floor-none", 14, 16.07, 18.23], // 25분
  ["knee:0B", 2, "floor-none", 14, 16.07, 18.23], // 25분
  ["knee:0B", 0, "floor-band", 14, 14.67, 16.83], // 25분
  ["knee:0B", 1, "floor-band", 14, 14.67, 16.83], // 25분
  ["knee:0B", 2, "floor-band", 14, 14.67, 16.83], // 25분
  ["knee:1A", 0, "stand-none", 14, 11.03, 15.37], // 25분
  ["knee:1A", 1, "stand-none", 14, 11.03, 15.37], // 25분
  ["knee:1A", 2, "stand-none", 14, 11.03, 15.37], // 25분
  ["knee:1A", 0, "stand-band", 14, 13.77, 16.6], // 25분
  ["knee:1A", 1, "stand-band", 14, 13.77, 16.6], // 25분
  ["knee:1A", 2, "stand-band", 14, 13.77, 16.6], // 25분
  ["knee:1A", 0, "floor-none", 14, 12.8, 17.73], // 25분
  ["knee:1A", 1, "floor-none", 14, 12.8, 17.73], // 25분
  ["knee:1A", 2, "floor-none", 14, 12.8, 17.73], // 25분
  ["knee:1A", 0, "floor-band", 14, 13.7, 17.03], // 25분
  ["knee:1A", 1, "floor-band", 14, 13.7, 17.03], // 25분
  ["knee:1A", 2, "floor-band", 14, 13.7, 17.03], // 25분
  ["knee:1B", 0, "stand-none", 14, 12.8, 16.93], // 25분
  ["knee:1B", 1, "stand-none", 14, 12.8, 16.93], // 25분
  ["knee:1B", 2, "stand-none", 14, 12.8, 16.93], // 25분
  ["knee:1B", 0, "stand-band", 14, 11, 16.35], // 25분
  ["knee:1B", 1, "stand-band", 14, 11, 16.35], // 25분
  ["knee:1B", 2, "stand-band", 14, 11, 16.35], // 25분
  ["knee:1B", 0, "floor-none", 14, 13, 17.58], // 25분
  ["knee:1B", 1, "floor-none", 14, 13, 17.58], // 25분
  ["knee:1B", 2, "floor-none", 14, 13, 17.58], // 25분
  ["knee:1B", 0, "floor-band", 14, 12.03, 17.23], // 25분
  ["knee:1B", 1, "floor-band", 14, 12.03, 17.23], // 25분
  ["knee:1B", 2, "floor-band", 14, 12.03, 17.23], // 25분
  ["calf:0A", 0, "stand-none", 14, 11.17, 13], // 20분
  ["calf:0A", 1, "stand-none", 14, 11.17, 13], // 20분
  ["calf:0A", 2, "stand-none", 14, 11.17, 13], // 20분
  ["calf:0A", 0, "stand-band", 14, 11.17, 13], // 20분
  ["calf:0A", 1, "stand-band", 14, 11.17, 13], // 20분
  ["calf:0A", 2, "stand-band", 14, 11.17, 13], // 20분
  ["calf:0A", 0, "floor-none", 14, 11.17, 13], // 20분
  ["calf:0A", 1, "floor-none", 14, 11.17, 13], // 20분
  ["calf:0A", 2, "floor-none", 14, 11.17, 13], // 20분
  ["calf:0A", 0, "floor-band", 14, 11.17, 13], // 20분
  ["calf:0A", 1, "floor-band", 14, 11.17, 13], // 20분
  ["calf:0A", 2, "floor-band", 14, 11.17, 13], // 20분
  ["calf:0B", 0, "stand-none", 14, 9, 11.33], // 20분
  ["calf:0B", 1, "stand-none", 14, 9, 11.33], // 20분
  ["calf:0B", 2, "stand-none", 14, 9, 11.33], // 20분
  ["calf:0B", 0, "stand-band", 14, 9, 11.33], // 20분
  ["calf:0B", 1, "stand-band", 14, 9, 11.33], // 20분
  ["calf:0B", 2, "stand-band", 14, 9, 11.33], // 20분
  ["calf:0B", 0, "floor-none", 14, 9, 11.33], // 20분
  ["calf:0B", 1, "floor-none", 14, 9, 11.33], // 20분
  ["calf:0B", 2, "floor-none", 14, 9, 11.33], // 20분
  ["calf:0B", 0, "floor-band", 14, 9, 11.33], // 20분
  ["calf:0B", 1, "floor-band", 14, 9, 11.33], // 20분
  ["calf:0B", 2, "floor-band", 14, 9, 11.33], // 20분
  ["calf:1A", 0, "stand-none", 14, 11.17, 13], // 20분
  ["calf:1A", 1, "stand-none", 14, 11.17, 13], // 20분
  ["calf:1A", 2, "stand-none", 14, 11.17, 13], // 20분
  ["calf:1A", 0, "stand-band", 14, 11.17, 13], // 20분
  ["calf:1A", 1, "stand-band", 14, 11.17, 13], // 20분
  ["calf:1A", 2, "stand-band", 14, 11.17, 13], // 20분
  ["calf:1A", 0, "floor-none", 14, 11.17, 13], // 20분
  ["calf:1A", 1, "floor-none", 14, 11.17, 13], // 20분
  ["calf:1A", 2, "floor-none", 14, 11.17, 13], // 20분
  ["calf:1A", 0, "floor-band", 14, 11.17, 13], // 20분
  ["calf:1A", 1, "floor-band", 14, 11.17, 13], // 20분
  ["calf:1A", 2, "floor-band", 14, 11.17, 13], // 20분
  ["calf:1B", 0, "stand-none", 14, 9, 11.67], // 20분
  ["calf:1B", 1, "stand-none", 14, 9, 11.67], // 20분
  ["calf:1B", 2, "stand-none", 14, 9, 11.67], // 20분
  ["calf:1B", 0, "stand-band", 14, 9, 11.67], // 20분
  ["calf:1B", 1, "stand-band", 14, 9, 11.67], // 20분
  ["calf:1B", 2, "stand-band", 14, 9, 11.67], // 20분
  ["calf:1B", 0, "floor-none", 14, 9, 11.67], // 20분
  ["calf:1B", 1, "floor-none", 14, 9, 11.67], // 20분
  ["calf:1B", 2, "floor-none", 14, 9, 11.67], // 20분
  ["calf:1B", 0, "floor-band", 14, 9, 11.67], // 20분
  ["calf:1B", 1, "floor-band", 14, 9, 11.67], // 20분
  ["calf:1B", 2, "floor-band", 14, 9, 11.67], // 20분
  ["glute:0A", 0, "stand-none", 14, 10.77, 11.1], // 25분
  ["glute:0A", 1, "stand-none", 14, 10.77, 11.1], // 25분
  ["glute:0A", 2, "stand-none", 14, 10.77, 11.1], // 25분
  ["glute:0A", 0, "stand-band", 14, 13.9, 16.6], // 25분
  ["glute:0A", 1, "stand-band", 14, 13.9, 16.6], // 25분
  ["glute:0A", 2, "stand-band", 14, 13.9, 16.6], // 25분
  ["glute:0A", 0, "floor-none", 14, 17.23, 18.37], // 25분
  ["glute:0A", 1, "floor-none", 14, 17.23, 18.37], // 25분
  ["glute:0A", 2, "floor-none", 14, 17.23, 18.37], // 25분
  ["glute:0A", 0, "floor-band", 14, 15.1, 17.77], // 25분
  ["glute:0A", 1, "floor-band", 14, 15.1, 17.77], // 25분
  ["glute:0A", 2, "floor-band", 14, 15.1, 17.77], // 25분
  ["glute:0B", 0, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:0B", 1, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:0B", 2, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:0B", 3, "stand-none", 7, 17.2, 17.2], // 25분
  ["glute:0B", 0, "stand-band", 14, 16.27, 16.47], // 25분
  ["glute:0B", 1, "stand-band", 14, 16.27, 16.47], // 25분
  ["glute:0B", 2, "stand-band", 14, 16.27, 16.47], // 25분
  ["glute:0B", 0, "floor-none", 14, 14.87, 18.97], // 25분
  ["glute:0B", 1, "floor-none", 14, 14.87, 18.97], // 25분
  ["glute:0B", 2, "floor-none", 14, 14.87, 18.97], // 25분
  ["glute:0B", 0, "floor-band", 14, 15.23, 17.17], // 25분
  ["glute:0B", 1, "floor-band", 14, 15.23, 17.17], // 25분
  ["glute:0B", 2, "floor-band", 14, 15.23, 17.17], // 25분
  ["glute:1A", 0, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:1A", 1, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:1A", 2, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:1A", 3, "stand-none", 7, 17.2, 17.2], // 25분
  ["glute:1A", 0, "stand-band", 14, 14.43, 16.6], // 25분
  ["glute:1A", 1, "stand-band", 14, 14.43, 16.6], // 25분
  ["glute:1A", 2, "stand-band", 14, 14.43, 16.6], // 25분
  ["glute:1A", 0, "floor-none", 14, 17.23, 17.97], // 25분
  ["glute:1A", 1, "floor-none", 14, 17.23, 17.97], // 25분
  ["glute:1A", 2, "floor-none", 14, 17.23, 17.97], // 25분
  ["glute:1A", 0, "floor-band", 14, 15.23, 17.77], // 25분
  ["glute:1A", 1, "floor-band", 14, 15.23, 17.77], // 25분
  ["glute:1A", 2, "floor-band", 14, 15.23, 17.77], // 25분
  ["glute:1B", 0, "stand-none", 14, 12.53, 15.03], // 25분
  ["glute:1B", 1, "stand-none", 14, 12.53, 15.03], // 25분
  ["glute:1B", 2, "stand-none", 14, 12.53, 15.03], // 25분
  ["glute:1B", 0, "stand-band", 14, 15.07, 16.27], // 25분
  ["glute:1B", 1, "stand-band", 14, 15.07, 16.27], // 25분
  ["glute:1B", 2, "stand-band", 14, 15.07, 16.27], // 25분
  ["glute:1B", 0, "floor-none", 14, 14.67, 17.47], // 25분
  ["glute:1B", 1, "floor-none", 14, 14.67, 17.47], // 25분
  ["glute:1B", 2, "floor-none", 14, 14.67, 17.47], // 25분
  ["glute:1B", 0, "floor-band", 14, 14.5, 17.17], // 25분
  ["glute:1B", 1, "floor-band", 14, 14.5, 17.17], // 25분
  ["glute:1B", 2, "floor-band", 14, 14.5, 17.17], // 25분
  ["glute:2A", 0, "stand-none", 14, 7.1, 7.1], // 25분
  ["glute:2A", 1, "stand-none", 14, 7.1, 7.1], // 25분
  ["glute:2A", 2, "stand-none", 14, 7.1, 7.1], // 25분
  ["glute:2A", 3, "stand-none", 14, 13.7, 13.7], // 25분
  ["glute:2A", 0, "stand-band", 14, 17.33, 17.33], // 25분
  ["glute:2A", 1, "stand-band", 14, 17.33, 17.33], // 25분
  ["glute:2A", 2, "stand-band", 14, 17.33, 17.33], // 25분
  ["glute:2A", 0, "floor-none", 14, 16.27, 16.27], // 25분
  ["glute:2A", 1, "floor-none", 14, 16.27, 16.27], // 25분
  ["glute:2A", 2, "floor-none", 14, 16.27, 16.27], // 25분
  ["glute:2B", 0, "stand-none", 14, 14.9, 17.27], // 25분
  ["glute:2B", 1, "stand-none", 14, 14.9, 17.27], // 25분
  ["glute:2B", 2, "stand-none", 14, 14.9, 17.27], // 25분
  ["glute:2B", 0, "stand-band", 13, 17.5, 19.87], // 25분
  ["glute:2B", 1, "stand-band", 13, 17.5, 19.87], // 25분
  ["glute:2B", 2, "stand-band", 13, 17.5, 19.87], // 25분
  ["glute:2B", 0, "floor-band", 5, 18.77, 19.9], // 25분
  ["glute:2B", 1, "floor-band", 5, 18.77, 19.9], // 25분
  ["glute:2B", 2, "floor-band", 5, 18.77, 19.9], // 25분
];
