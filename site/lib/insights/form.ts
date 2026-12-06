// 자세 점수(R7 F8): 가민 러닝 다이내믹스 색 띠(Forerunner 570 설명서) — 보라 5 · 파랑 4 · 초록 3 · 주황 2 · 빨강 1.
// 점수 = 있는 항목 점수 평균의 반올림(1~5단계). 고칠 점 1개 = 가장 낮은 항목(같으면 수직 비율 > 접지 > 케이던스 > 균형), 모두 좋은 띠면 없음.
// 갤럭시는 러닝 다이내믹스가 없어 케이던스(휴대폰으로 잰 것)만.
import type { RunMetrics } from "./types";

export type FormKey = "vr" | "gct" | "cadence" | "balance";
const PRIORITY: FormKey[] = ["vr", "gct", "cadence", "balance"];

/** 케이던스(spm): >183 5 · 174~183 4 · 164~173 3 · 153~163 2 · <153 1 */
export function cadencePoints(spm: number) {
  if (spm > 183) return 5;
  if (spm >= 174) return 4;
  if (spm >= 164) return 3;
  if (spm >= 153) return 2;
  return 1;
}
/** 지면 접촉 시간(ms): <218 5 · 218~248 4 · 249~277 3 · 278~308 2 · >308 1 */
export function gctPoints(ms: number) {
  if (ms < 218) return 5;
  if (ms <= 248) return 4;
  if (ms <= 277) return 3;
  if (ms <= 308) return 2;
  return 1;
}
/** 수직 비율(%, 가슴 센서): <6.1 5 · 6.1~7.4 4 · 7.5~8.6 3 · 8.7~10.1 2 · >10.1 1 */
export function vrPoints(pct: number) {
  if (pct < 6.1) return 5;
  if (pct < 7.45) return 4;
  if (pct < 8.65) return 3;
  if (pct <= 10.1) return 2;
  return 1;
}
/** 좌우 균형(왼발 %): 49.3~50.7 초록 3 · 52.2 까지 주황 2 · 그 밖 빨강 1 */
export function balancePoints(leftPct: number) {
  const off = Math.abs(leftPct - 50);
  if (off <= 0.7) return 3;
  if (off <= 2.2) return 2;
  return 1;
}

/** 수직 비율(%) = 수직 진폭(cm) ÷ 보폭(cm) × 100 */
export const verticalRatio = (vertOscCm: number, strideM: number) => (vertOscCm / (strideM * 100)) * 100;

export const FORM_LABELS = ["", "많이 아쉬움", "아쉬움", "보통", "좋음", "아주 좋음"] as const;
export const FORM_FIX: Record<FormKey, string> = {
  vr: "위로 덜 뛰기 · 앞으로 밀기",
  gct: "발 닿는 시간 짧게 · 가볍게",
  cadence: "보폭 조금 줄이고 발 더 자주",
  balance: "좌우 고르게 · 한 다리 운동",
};

export type FormInput = { cadence: number | null; gctMs: number | null; vertRatio: number | null; balanceL: number | null };
export type FormScore = { level: 1 | 2 | 3 | 4 | 5; label: string; value: number; parts: { key: FormKey; points: number; value: number }[]; fix: { key: FormKey; text: string } | null; cadenceOnly: boolean };

export function formScore(input: FormInput): FormScore | null {
  const parts: FormScore["parts"] = [];
  if (input.vertRatio != null) parts.push({ key: "vr", points: vrPoints(input.vertRatio), value: input.vertRatio });
  if (input.gctMs != null) parts.push({ key: "gct", points: gctPoints(input.gctMs), value: input.gctMs });
  if (input.cadence != null) parts.push({ key: "cadence", points: cadencePoints(input.cadence), value: input.cadence });
  if (input.balanceL != null) parts.push({ key: "balance", points: balancePoints(input.balanceL), value: input.balanceL });
  if (!parts.length) return null;
  const value = parts.reduce((s, p) => s + p.points, 0) / parts.length;
  const level = Math.min(5, Math.max(1, Math.round(value))) as FormScore["level"];
  const worst = [...parts].sort((a, b) => a.points - b.points || PRIORITY.indexOf(a.key) - PRIORITY.indexOf(b.key))[0];
  // 좌우 균형은 초록(3)이 가장 좋은 띠라 3이면 고칠 것 없음
  const fine = worst.points >= (worst.key === "balance" ? 3 : 4);
  return { level, label: FORM_LABELS[level], value, parts, fix: fine ? null : { key: worst.key, text: FORM_FIX[worst.key] }, cadenceOnly: parts.length === 1 && parts[0].key === "cadence" };
}

const vrOf = (r: RunMetrics) => r.vertRatio ?? (r.vertOscCm != null && r.strideM ? verticalRatio(r.vertOscCm, r.strideM) : null);

/** 같은 사람 비교는 이지 페이스끼리(R7 F8): 편한 달리기의 값을 거리로 무게 매겨 평균. */
export function formOfRuns(runs: readonly RunMetrics[]) {
  const easy = runs.filter((r) => r.kind === "easy" || r.kind === "long" || r.kind === "recovery");
  const pool = easy.length ? easy : runs;
  const avg = (get: (r: RunMetrics) => number | null) => {
    const used = pool.filter((r) => get(r) != null);
    const km = used.reduce((s, r) => s + r.km, 0);
    return km ? used.reduce((s, r) => s + get(r)! * r.km, 0) / km : null;
  };
  return formScore({ cadence: avg((r) => r.cadence), gctMs: avg((r) => r.gctMs), vertRatio: avg(vrOf), balanceL: avg((r) => r.balanceL) });
}

export const formOfRun = (r: RunMetrics) => formScore({ cadence: r.cadence, gctMs: r.gctMs, vertRatio: vrOf(r), balanceL: r.balanceL });

// ── 케이던스·보폭 분석(R7 F9) ──
/** 1km 구간들로 케이던스 = c0 + c1·속도(m/분). 보폭 = 속도 ÷ 케이던스. */
export function cadenceBySpeed(points: readonly { v: number; cadence: number }[]) {
  const n = points.length;
  if (n < 4) return null;
  const mx = points.reduce((s, p) => s + p.v, 0) / n;
  const my = points.reduce((s, p) => s + p.cadence, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) { sxx += (p.v - mx) ** 2; sxy += (p.v - mx) * (p.cadence - my); }
  if (!sxx) return null;
  const c1 = sxy / sxx;
  const c0 = my - c1 * mx;
  const at = (paceSec: number) => { const v = 60_000 / paceSec; const cadence = c0 + c1 * v; return { cadence, strideM: v / cadence }; };
  return { c0, c1, at };
}

/** 후반 변화: 마지막 20% 구간 vs 처음 50% 구간(페이스 ±5% 안일 때만). 케이던스 −3 이상 줄면 사실 한 줄. */
export function lateCadenceDrop(splits: readonly { sec: number; cad: number }[]) {
  const n = splits.length;
  if (n < 5) return null;
  const first = splits.slice(0, Math.ceil(n * 0.5));
  const last = splits.slice(n - Math.max(1, Math.round(n * 0.2)));
  const pace = (xs: typeof splits) => xs.reduce((s, x) => s + x.sec, 0) / xs.length;
  if (Math.abs(pace(last) - pace(first)) / pace(first) > 0.05) return null;
  const cad = (xs: typeof splits) => xs.reduce((s, x) => s + x.cad, 0) / xs.length;
  return cad(last) - cad(first);
}
