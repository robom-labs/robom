// 신발 교체 신호(R7 F10, 참고 신호). 거리: 누적 ≥ 0.8 × 교체 거리(기본 600km)면 "곧 교체 시기".
// 움직임(가민·애플): 그 신발 처음 100km 로 접지 = a + b·페이스 를 맞추고, 최근 5번 잔차 중앙값이 +3%(또는 +8ms) 이상
// 그리고 같은 방식 케이던스 잔차 ≤ −2 spm 그리고 누적 ≥ 300km 이면 "교체 신호". 갤럭시는 거리 + 케이던스만.
import type { RunMetrics } from "./types";
import { linearFit, median } from "./stats";

export type ShoeSignal = "교체 신호" | "곧 교체 시기" | "괜찮음";

function lateResidual(runs: readonly RunMetrics[], get: (r: RunMetrics) => number | null, earlyKm: number) {
  const used = runs.filter((r) => get(r) != null);
  let km = 0;
  const early = used.filter((r) => { km += r.km; return km - r.km < earlyKm; });
  if (early.length < 4 || used.length < early.length + 5) return null;
  const fit = linearFit(early.map((r) => r.sec / r.km), early.map((r) => get(r)!));
  if (!fit) return null;
  const late = used.slice(-5).map((r) => get(r)! - (fit.a + fit.b * (r.sec / r.km)));
  const base = early.reduce((s, r) => s + get(r)!, 0) / early.length;
  return { residual: median(late), base };
}

/** runs: 같은 신발 기록(오래된 것 → 새것), startKm: 앱 쓰기 전 이미 달린 거리. 움직임 기준은 기록이 있는 처음 100km. */
export function shoeWear(runs: readonly RunMetrics[], startKm: number, retireKm = 600) {
  const totalKm = startKm + runs.reduce((s, r) => s + r.km, 0);
  const gct = lateResidual(runs, (r) => r.gctMs, 100);
  const cad = lateResidual(runs, (r) => r.cadence, 100);
  const gctUp = gct ? gct.residual / gct.base >= 0.03 || gct.residual >= 8 : false;
  const cadDown = cad ? cad.residual <= -2 : false;
  const moved = gct != null && gctUp && cadDown && totalKm >= 300;
  const signal: ShoeSignal = moved ? "교체 신호" : totalKm >= 0.8 * retireKm ? "곧 교체 시기" : "괜찮음";
  return { signal, totalKm, gctChangePct: gct ? (gct.residual / gct.base) * 100 : null, cadenceChange: cad ? cad.residual : null };
}
