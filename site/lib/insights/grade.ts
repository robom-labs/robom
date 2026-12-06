// 오르막 보정(평지 환산) 페이스(R7 F14). 미네티(2002) 에너지 비용 C(i) = 155.4i⁵ − 30.4i⁴ − 43.3i³ + 46.3i² + 19.5i + 3.6 (J/kg/m), −0.45 ≤ i ≤ 0.45.
// 평지 환산 속도 v_GAP = v × C(i)/3.6. 고도 표본 없이 오르내림 합만 있으면 D_eq = D + 6·오르막 − 4·내리막.
// 갤럭시 헬스 커넥트만이면 고도가 없어 보이지 않는다.
export function minettiCost(grade: number) {
  const i = Math.max(-0.45, Math.min(0.45, grade));
  return 155.4 * i ** 5 - 30.4 * i ** 4 - 43.3 * i ** 3 + 46.3 * i ** 2 + 19.5 * i + 3.6;
}

export const gradeFactor = (grade: number) => minettiCost(grade) / 3.6;

/** 경사 grade 에서의 페이스(초/km) → 평지 환산 페이스 */
export const gradeAdjustedPace = (paceSec: number, grade: number) => paceSec / gradeFactor(grade);

/** 구간들(m·초·오르내림 m) → 평지 환산 평균 페이스(초/km) */
export function gradeAdjustedRun(segments: readonly { meters: number; sec: number; elev: number }[]) {
  let flatMeters = 0;
  let sec = 0;
  for (const s of segments) {
    if (s.meters <= 0) continue;
    flatMeters += s.meters * gradeFactor(s.elev / s.meters);
    sec += s.sec;
  }
  return flatMeters ? (sec / flatMeters) * 1000 : null;
}

/** 오르내림 합만 있을 때의 같은 노력 거리(m) */
export const equivalentDistance = (meters: number, upM: number, downM: number) => meters + 6 * upM - 4 * downM;
