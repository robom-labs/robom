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

// ── TIME_SHORT(정확한 목록 · 252곳 · scripts/kit-cases-gen.mjs 가 다시 씀) ──
// 12/12 탑 결정 4단계(그 시간 그대로)까지 간 곳: [틀, 수준, 조합, 14날 중 밖인 날 수, 가장 짧은 분, 가장 긴 분] · 끝 주석 = 목표 분.
// 새로 생기거나 없어지면 시험이 실패해요(자료 방이 ±20% 시험을 이 목록으로 조임).
export const TIME_SHORT = [
  ["strength-core-10", 0, "stand-none", 14, 7.67, 7.67], // 10분
  ["strength-core-10", 1, "stand-none", 14, 7.67, 7.67], // 10분
  ["strength-core-10", 2, "stand-none", 14, 7.67, 7.67], // 10분
  ["strength-glute-12", 0, "stand-none", 14, 7.1, 7.1], // 12분
  ["strength-glute-12", 1, "stand-none", 14, 7.1, 7.1], // 12분
  ["strength-glute-12", 2, "stand-none", 14, 7.1, 7.1], // 12분
  ["first:0A", 0, "stand-none", 14, 5.97, 12.67], // 20분
  ["first:0A", 1, "stand-none", 14, 5.97, 12.67], // 20분
  ["first:0A", 2, "stand-none", 14, 5.97, 12.67], // 20분
  ["first:0A", 3, "stand-none", 7, 11.43, 11.43], // 20분
  ["first:0A", 0, "stand-band", 14, 11.07, 11.93], // 20분
  ["first:0A", 1, "stand-band", 14, 11.07, 11.93], // 20분
  ["first:0A", 2, "stand-band", 14, 11.07, 11.93], // 20분
  ["first:0A", 0, "floor-none", 14, 9.07, 12.73], // 20분
  ["first:0A", 1, "floor-none", 14, 9.07, 12.73], // 20분
  ["first:0A", 2, "floor-none", 14, 9.07, 12.73], // 20분
  ["first:0A", 0, "floor-band", 14, 11, 11.73], // 20분
  ["first:0A", 1, "floor-band", 14, 11, 11.73], // 20분
  ["first:0A", 2, "floor-band", 14, 11, 11.73], // 20분
  ["first:0B", 0, "stand-none", 14, 11.63, 12.17], // 20분
  ["first:0B", 1, "stand-none", 14, 11.63, 12.17], // 20분
  ["first:0B", 2, "stand-none", 14, 11.63, 12.17], // 20분
  ["first:0B", 0, "stand-band", 14, 11.43, 12.17], // 20분
  ["first:0B", 1, "stand-band", 14, 11.43, 12.17], // 20분
  ["first:0B", 2, "stand-band", 14, 11.43, 12.17], // 20분
  ["first:0B", 0, "floor-none", 14, 11.3, 12.63], // 20분
  ["first:0B", 1, "floor-none", 14, 11.3, 12.63], // 20분
  ["first:0B", 2, "floor-none", 14, 11.3, 12.63], // 20분
  ["first:0B", 0, "floor-band", 14, 11.07, 12.43], // 20분
  ["first:0B", 1, "floor-band", 14, 11.07, 12.43], // 20분
  ["first:0B", 2, "floor-band", 14, 11.07, 12.43], // 20분
  ["first:1A", 0, "stand-none", 14, 5.97, 12.67], // 20분
  ["first:1A", 1, "stand-none", 14, 5.97, 12.67], // 20분
  ["first:1A", 2, "stand-none", 14, 5.97, 12.67], // 20분
  ["first:1A", 3, "stand-none", 7, 11.43, 11.43], // 20분
  ["first:1A", 0, "stand-band", 14, 11.07, 11.93], // 20분
  ["first:1A", 1, "stand-band", 14, 11.07, 11.93], // 20분
  ["first:1A", 2, "stand-band", 14, 11.07, 11.93], // 20분
  ["first:1A", 0, "floor-none", 14, 9.63, 12.73], // 20분
  ["first:1A", 1, "floor-none", 14, 9.63, 12.73], // 20분
  ["first:1A", 2, "floor-none", 14, 9.63, 12.73], // 20분
  ["first:1A", 0, "floor-band", 14, 11, 11.73], // 20분
  ["first:1A", 1, "floor-band", 14, 11, 11.73], // 20분
  ["first:1A", 2, "floor-band", 14, 11, 11.73], // 20분
  ["first:1B", 0, "stand-none", 14, 11.63, 12.17], // 20분
  ["first:1B", 1, "stand-none", 14, 11.63, 12.17], // 20분
  ["first:1B", 2, "stand-none", 14, 11.63, 12.17], // 20분
  ["first:1B", 0, "stand-band", 14, 11.43, 12.17], // 20분
  ["first:1B", 1, "stand-band", 14, 11.43, 12.17], // 20분
  ["first:1B", 2, "stand-band", 14, 11.43, 12.17], // 20분
  ["first:1B", 0, "floor-none", 14, 11.47, 12.43], // 20분
  ["first:1B", 1, "floor-none", 14, 11.47, 12.43], // 20분
  ["first:1B", 2, "floor-none", 14, 11.47, 12.43], // 20분
  ["first:1B", 0, "floor-band", 14, 11.07, 12.43], // 20분
  ["first:1B", 1, "floor-band", 14, 11.07, 12.43], // 20분
  ["first:1B", 2, "floor-band", 14, 11.07, 12.43], // 20분
  ["knee:0A", 0, "stand-none", 14, 9.27, 11.18], // 25분
  ["knee:0A", 1, "stand-none", 14, 9.27, 11.18], // 25분
  ["knee:0A", 2, "stand-none", 14, 9.27, 11.18], // 25분
  ["knee:0A", 3, "stand-none", 7, 17.87, 17.87], // 25분
  ["knee:0A", 0, "stand-band", 14, 10.23, 12.93], // 25분
  ["knee:0A", 1, "stand-band", 14, 10.23, 12.93], // 25분
  ["knee:0A", 2, "stand-band", 14, 10.23, 12.93], // 25분
  ["knee:0A", 3, "stand-band", 2, 19.63, 19.63], // 25분
  ["knee:0A", 0, "floor-none", 14, 11.03, 13.47], // 25분
  ["knee:0A", 1, "floor-none", 14, 11.03, 13.47], // 25분
  ["knee:0A", 2, "floor-none", 14, 11.03, 13.47], // 25분
  ["knee:0A", 0, "floor-band", 14, 10.47, 12.93], // 25분
  ["knee:0A", 1, "floor-band", 14, 10.47, 12.93], // 25분
  ["knee:0A", 2, "floor-band", 14, 10.47, 12.93], // 25분
  ["knee:0B", 0, "stand-none", 14, 8.87, 9.07], // 25분
  ["knee:0B", 1, "stand-none", 14, 8.87, 9.07], // 25분
  ["knee:0B", 2, "stand-none", 14, 8.87, 9.07], // 25분
  ["knee:0B", 3, "stand-none", 14, 17.07, 17.47], // 25분
  ["knee:0B", 0, "stand-band", 14, 12.2, 12.4], // 25분
  ["knee:0B", 1, "stand-band", 14, 12.2, 12.4], // 25분
  ["knee:0B", 2, "stand-band", 14, 12.2, 12.4], // 25분
  ["knee:0B", 0, "floor-none", 14, 13.9, 14.1], // 25분
  ["knee:0B", 1, "floor-none", 14, 13.9, 14.1], // 25분
  ["knee:0B", 2, "floor-none", 14, 13.9, 14.1], // 25분
  ["knee:0B", 0, "floor-band", 14, 12.5, 13.67], // 25분
  ["knee:0B", 1, "floor-band", 14, 12.5, 13.67], // 25분
  ["knee:0B", 2, "floor-band", 14, 12.5, 13.67], // 25분
  ["knee:1A", 0, "stand-none", 14, 9.27, 11.43], // 25분
  ["knee:1A", 1, "stand-none", 14, 9.27, 11.43], // 25분
  ["knee:1A", 2, "stand-none", 14, 9.27, 11.43], // 25분
  ["knee:1A", 3, "stand-none", 7, 17.87, 17.87], // 25분
  ["knee:1A", 0, "stand-band", 14, 10.23, 13.27], // 25분
  ["knee:1A", 1, "stand-band", 14, 10.23, 13.27], // 25분
  ["knee:1A", 2, "stand-band", 14, 10.23, 13.27], // 25분
  ["knee:1A", 3, "stand-band", 2, 19.63, 19.63], // 25분
  ["knee:1A", 0, "floor-none", 14, 11.03, 13.8], // 25분
  ["knee:1A", 1, "floor-none", 14, 11.03, 13.8], // 25분
  ["knee:1A", 2, "floor-none", 14, 11.03, 13.8], // 25분
  ["knee:1A", 0, "floor-band", 14, 10.17, 14.1], // 25분
  ["knee:1A", 1, "floor-band", 14, 10.17, 14.1], // 25분
  ["knee:1A", 2, "floor-band", 14, 10.17, 14.1], // 25분
  ["knee:1A", 3, "floor-band", 3, 19.5, 19.57], // 25분
  ["knee:1B", 0, "stand-none", 14, 10.63, 12.6], // 25분
  ["knee:1B", 1, "stand-none", 14, 10.63, 12.6], // 25분
  ["knee:1B", 2, "stand-none", 14, 10.63, 12.6], // 25분
  ["knee:1B", 0, "stand-band", 14, 11.2, 12.07], // 25분
  ["knee:1B", 1, "stand-band", 14, 11.2, 12.07], // 25분
  ["knee:1B", 2, "stand-band", 14, 11.2, 12.07], // 25분
  ["knee:1B", 0, "floor-none", 14, 10.83, 13.5], // 25분
  ["knee:1B", 1, "floor-none", 14, 10.83, 13.5], // 25분
  ["knee:1B", 2, "floor-none", 14, 10.83, 13.5], // 25분
  ["knee:1B", 0, "floor-band", 14, 11, 12.9], // 25분
  ["knee:1B", 1, "floor-band", 14, 11, 12.9], // 25분
  ["knee:1B", 2, "floor-band", 14, 11, 12.9], // 25분
  ["calf:0A", 0, "stand-none", 14, 8.17, 11.67], // 20분
  ["calf:0A", 1, "stand-none", 14, 8.17, 11.67], // 20분
  ["calf:0A", 2, "stand-none", 14, 8.17, 11.67], // 20분
  ["calf:0A", 3, "stand-none", 7, 15.67, 15.67], // 20분
  ["calf:0A", 0, "stand-band", 14, 8.17, 11.67], // 20분
  ["calf:0A", 1, "stand-band", 14, 8.17, 11.67], // 20분
  ["calf:0A", 2, "stand-band", 14, 8.17, 11.67], // 20분
  ["calf:0A", 3, "stand-band", 7, 15.67, 15.67], // 20분
  ["calf:0A", 0, "floor-none", 14, 8.17, 11.67], // 20분
  ["calf:0A", 1, "floor-none", 14, 8.17, 11.67], // 20분
  ["calf:0A", 2, "floor-none", 14, 8.17, 11.67], // 20분
  ["calf:0A", 3, "floor-none", 7, 15.67, 15.67], // 20분
  ["calf:0A", 0, "floor-band", 14, 8.17, 11.67], // 20분
  ["calf:0A", 1, "floor-band", 14, 8.17, 11.67], // 20분
  ["calf:0A", 2, "floor-band", 14, 8.17, 11.67], // 20분
  ["calf:0A", 3, "floor-band", 7, 15.67, 15.67], // 20분
  ["calf:0B", 0, "stand-none", 14, 6, 8.17], // 20분
  ["calf:0B", 1, "stand-none", 14, 6, 8.17], // 20분
  ["calf:0B", 2, "stand-none", 14, 6, 8.17], // 20분
  ["calf:0B", 3, "stand-none", 14, 11.5, 15.67], // 20분
  ["calf:0B", 0, "stand-band", 14, 6, 8.17], // 20분
  ["calf:0B", 1, "stand-band", 14, 6, 8.17], // 20분
  ["calf:0B", 2, "stand-band", 14, 6, 8.17], // 20분
  ["calf:0B", 3, "stand-band", 14, 11.5, 15.67], // 20분
  ["calf:0B", 0, "floor-none", 14, 6, 8.17], // 20분
  ["calf:0B", 1, "floor-none", 14, 6, 8.17], // 20분
  ["calf:0B", 2, "floor-none", 14, 6, 8.17], // 20분
  ["calf:0B", 3, "floor-none", 14, 11.5, 15.67], // 20분
  ["calf:0B", 0, "floor-band", 14, 6, 8.17], // 20분
  ["calf:0B", 1, "floor-band", 14, 6, 8.17], // 20분
  ["calf:0B", 2, "floor-band", 14, 6, 8.17], // 20분
  ["calf:0B", 3, "floor-band", 14, 11.5, 15.67], // 20분
  ["calf:1A", 0, "stand-none", 14, 8.17, 11.67], // 20분
  ["calf:1A", 1, "stand-none", 14, 8.17, 11.67], // 20분
  ["calf:1A", 2, "stand-none", 14, 8.17, 11.67], // 20분
  ["calf:1A", 3, "stand-none", 7, 15.67, 15.67], // 20분
  ["calf:1A", 0, "stand-band", 14, 8.17, 11.67], // 20분
  ["calf:1A", 1, "stand-band", 14, 8.17, 11.67], // 20분
  ["calf:1A", 2, "stand-band", 14, 8.17, 11.67], // 20분
  ["calf:1A", 3, "stand-band", 7, 15.67, 15.67], // 20분
  ["calf:1A", 0, "floor-none", 14, 8.17, 11.67], // 20분
  ["calf:1A", 1, "floor-none", 14, 8.17, 11.67], // 20분
  ["calf:1A", 2, "floor-none", 14, 8.17, 11.67], // 20분
  ["calf:1A", 3, "floor-none", 7, 15.67, 15.67], // 20분
  ["calf:1A", 0, "floor-band", 14, 8.17, 11.67], // 20분
  ["calf:1A", 1, "floor-band", 14, 8.17, 11.67], // 20분
  ["calf:1A", 2, "floor-band", 14, 8.17, 11.67], // 20분
  ["calf:1A", 3, "floor-band", 7, 15.67, 15.67], // 20분
  ["calf:1B", 0, "stand-none", 14, 6, 7.83], // 20분
  ["calf:1B", 1, "stand-none", 14, 6, 7.83], // 20분
  ["calf:1B", 2, "stand-none", 14, 6, 7.83], // 20분
  ["calf:1B", 3, "stand-none", 14, 11.5, 15], // 20분
  ["calf:1B", 0, "stand-band", 14, 6, 7.83], // 20분
  ["calf:1B", 1, "stand-band", 14, 6, 7.83], // 20분
  ["calf:1B", 2, "stand-band", 14, 6, 7.83], // 20분
  ["calf:1B", 3, "stand-band", 14, 11.5, 15], // 20분
  ["calf:1B", 0, "floor-none", 14, 6, 7.83], // 20분
  ["calf:1B", 1, "floor-none", 14, 6, 7.83], // 20분
  ["calf:1B", 2, "floor-none", 14, 6, 7.83], // 20분
  ["calf:1B", 3, "floor-none", 14, 11.5, 15], // 20분
  ["calf:1B", 0, "floor-band", 14, 6, 7.83], // 20분
  ["calf:1B", 1, "floor-band", 14, 6, 7.83], // 20분
  ["calf:1B", 2, "floor-band", 14, 6, 7.83], // 20분
  ["calf:1B", 3, "floor-band", 14, 11.5, 15], // 20분
  ["glute:0A", 0, "stand-none", 14, 10.77, 11.1], // 25분
  ["glute:0A", 1, "stand-none", 14, 10.77, 11.1], // 25분
  ["glute:0A", 2, "stand-none", 14, 10.77, 11.1], // 25분
  ["glute:0A", 0, "stand-band", 14, 11.73, 13.13], // 25분
  ["glute:0A", 1, "stand-band", 14, 11.73, 13.13], // 25분
  ["glute:0A", 2, "stand-band", 14, 11.73, 13.13], // 25분
  ["glute:0A", 0, "floor-none", 14, 12.77, 13.63], // 25분
  ["glute:0A", 1, "floor-none", 14, 12.77, 13.63], // 25분
  ["glute:0A", 2, "floor-none", 14, 12.77, 13.63], // 25분
  ["glute:0A", 0, "floor-band", 14, 11.53, 13.23], // 25분
  ["glute:0A", 1, "floor-band", 14, 11.53, 13.23], // 25분
  ["glute:0A", 2, "floor-band", 14, 11.53, 13.23], // 25분
  ["glute:0B", 0, "stand-none", 14, 6.57, 8.73], // 25분
  ["glute:0B", 1, "stand-none", 14, 6.57, 8.73], // 25분
  ["glute:0B", 2, "stand-none", 14, 6.57, 8.73], // 25분
  ["glute:0B", 3, "stand-none", 14, 12.63, 16.8], // 25분
  ["glute:0B", 0, "stand-band", 14, 11.73, 11.73], // 25분
  ["glute:0B", 1, "stand-band", 14, 11.73, 11.73], // 25분
  ["glute:0B", 2, "stand-band", 14, 11.73, 11.73], // 25분
  ["glute:0B", 0, "floor-none", 14, 13.1, 14.23], // 25분
  ["glute:0B", 1, "floor-none", 14, 13.1, 14.23], // 25분
  ["glute:0B", 2, "floor-none", 14, 13.1, 14.23], // 25분
  ["glute:0B", 0, "floor-band", 14, 11.87, 13.27], // 25분
  ["glute:0B", 1, "floor-band", 14, 11.87, 13.27], // 25분
  ["glute:0B", 2, "floor-band", 14, 11.87, 13.27], // 25분
  ["glute:1A", 0, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:1A", 1, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:1A", 2, "stand-none", 14, 8.93, 11.1], // 25분
  ["glute:1A", 3, "stand-none", 7, 17.2, 17.2], // 25분
  ["glute:1A", 0, "stand-band", 14, 9.9, 12.93], // 25분
  ["glute:1A", 1, "stand-band", 14, 9.9, 12.93], // 25분
  ["glute:1A", 2, "stand-band", 14, 9.9, 12.93], // 25분
  ["glute:1A", 3, "stand-band", 1, 18.97, 18.97], // 25분
  ["glute:1A", 0, "floor-none", 14, 12.5, 13.23], // 25분
  ["glute:1A", 1, "floor-none", 14, 12.5, 13.23], // 25분
  ["glute:1A", 2, "floor-none", 14, 12.5, 13.23], // 25분
  ["glute:1A", 0, "floor-band", 14, 11.13, 13.23], // 25분
  ["glute:1A", 1, "floor-band", 14, 11.13, 13.23], // 25분
  ["glute:1A", 2, "floor-band", 14, 11.13, 13.23], // 25분
  ["glute:1B", 0, "stand-none", 14, 10.17, 12.67], // 25분
  ["glute:1B", 1, "stand-none", 14, 10.17, 12.67], // 25분
  ["glute:1B", 2, "stand-none", 14, 10.17, 12.67], // 25분
  ["glute:1B", 3, "stand-none", 3, 19.5, 19.5], // 25분
  ["glute:1B", 0, "stand-band", 14, 10.53, 11.4], // 25분
  ["glute:1B", 1, "stand-band", 14, 10.53, 11.4], // 25분
  ["glute:1B", 2, "stand-band", 14, 10.53, 11.4], // 25분
  ["glute:1B", 0, "floor-none", 14, 10.23, 13.63], // 25분
  ["glute:1B", 1, "floor-none", 14, 10.23, 13.63], // 25분
  ["glute:1B", 2, "floor-none", 14, 10.23, 13.63], // 25분
  ["glute:1B", 3, "floor-none", 4, 19.63, 19.77], // 25분
  ["glute:1B", 0, "floor-band", 14, 10.9, 12.63], // 25분
  ["glute:1B", 1, "floor-band", 14, 10.9, 12.63], // 25분
  ["glute:1B", 2, "floor-band", 14, 10.9, 12.63], // 25분
  ["glute:2A", 0, "stand-none", 14, 7.1, 7.1], // 25분
  ["glute:2A", 1, "stand-none", 14, 7.1, 7.1], // 25분
  ["glute:2A", 2, "stand-none", 14, 7.1, 7.1], // 25분
  ["glute:2A", 3, "stand-none", 14, 13.7, 13.7], // 25분
  ["glute:2A", 0, "stand-band", 14, 12.8, 15.17], // 25분
  ["glute:2A", 1, "stand-band", 14, 12.8, 15.17], // 25분
  ["glute:2A", 2, "stand-band", 14, 12.8, 15.17], // 25분
  ["glute:2A", 0, "floor-none", 14, 13.9, 14.5], // 25분
  ["glute:2A", 1, "floor-none", 14, 13.9, 14.5], // 25분
  ["glute:2A", 2, "floor-none", 14, 13.9, 14.5], // 25분
  ["glute:2A", 0, "floor-band", 14, 17.23, 17.53], // 25분
  ["glute:2A", 1, "floor-band", 14, 17.23, 17.53], // 25분
  ["glute:2A", 2, "floor-band", 14, 17.23, 17.53], // 25분
  ["glute:2B", 0, "stand-none", 14, 12.53, 14.9], // 25분
  ["glute:2B", 1, "stand-none", 14, 12.53, 14.9], // 25분
  ["glute:2B", 2, "stand-none", 14, 12.53, 14.9], // 25분
  ["glute:2B", 0, "stand-band", 14, 12.57, 16.4], // 25분
  ["glute:2B", 1, "stand-band", 14, 12.57, 16.4], // 25분
  ["glute:2B", 2, "stand-band", 14, 12.57, 16.4], // 25분
  ["glute:2B", 0, "floor-none", 14, 16.3, 17.33], // 25분
  ["glute:2B", 1, "floor-none", 14, 16.3, 17.33], // 25분
  ["glute:2B", 2, "floor-none", 14, 16.3, 17.33], // 25분
  ["glute:2B", 0, "floor-band", 14, 14.7, 16.83], // 25분
  ["glute:2B", 1, "floor-band", 14, 14.7, 16.83], // 25분
  ["glute:2B", 2, "floor-band", 14, 14.7, 16.83], // 25분
];
