// 훈련 하나를 길이(분)에 맞춰 구간으로 나눈다: 워밍업 → 본 훈련 → 쿨다운.
// 결과는 구조 그림(가로 = 시간, 세로·색 = 강도 5단계), 구간 표, 예시 페이스, "× n" 괄호 자리.
// 보드 PcTrain 의 compose() 를 옮긴 것. 페이스는 피리(10K 52:10) 기준 PACE 표를 쓴다.
import { PACE, PACE_BAND, type Workout, type Zone } from "./train-library";

/** 구간 종류: w 워밍업 · e 편하게 · m 본 훈련 · r 쉬기 · c 마무리 */
export type BlockKind = "w" | "e" | "m" | "r" | "c";
/** 강도 1 걷기·쉬기 · 2 편하게 · 3 꾸준히 · 4 빠르게 · 5 아주 빠르게 */
export type Level = 1 | 2 | 3 | 4 | 5;
/** hill: 오르막 구간(그림에서 비스듬히 그린다) */
export type Segment = { kind: BlockKind; sec: number; pace: number; label: string; level: Level; hill?: boolean };
export type StepRow = { kind: BlockKind; level: Level; name: string; sub: string; sec: number; rep: string };
export type PaceRow = { kind: BlockKind; name: string; value: string; unit: string; level: Level };
export type Bracket = { start: number; length: number; label: string };
export type Composition = {
  segments: Segment[];
  total: number;
  rows: StepRow[];
  paces: PaceRow[];
  bracket: Bracket | null;
  km: number;
  summary: string;
  mainZone: Zone | "HILL";
};

export const LEVEL_NAMES: Record<Level, string> = { 1: "쉬기·걷기", 2: "편하게", 3: "꾸준히", 4: "빠르게", 5: "아주 빠르게" };

const mmss = (sec: number) => { const s = Math.round(sec); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const r5 = (value: number) => Math.round(value / 5) * 5;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const secLabel = (sec: number) => (sec < 60 ? `${sec}초` : sec % 60 ? mmss(sec) : `${sec / 60}분`);
const distLabel = (meters: number) => (meters >= 1000 ? `${meters / 1000}km` : `${meters}m`);
const zonePace = (zone: Zone) => PACE_BAND[zone] ?? mmss(PACE[zone]);
const levelOf = (pace: number, fixed?: Level): Level => fixed ?? (pace >= 450 ? 1 : pace >= 360 ? 2 : pace >= 325 ? 3 : pace >= 295 ? 4 : 5);
export const durationLabel = (sec: number) => (sec >= 60 && sec % 60 === 0 ? `${sec / 60}분` : sec >= 60 ? mmss(sec) : `${sec}초`);
export const minutesLabel = (minutes: number) => (minutes > 90 ? `${Math.floor(minutes / 60)}시간${minutes % 60 ? ` ${minutes % 60}분` : ""}` : `${minutes}분`);

export function compose(workout: Workout, minutes = workout.minutes): Composition {
  const shape = workout.shape;
  const soft = shape.kind === "easy" || shape.kind === "runwalk" || shape.kind === "stride" || shape.kind === "steps";
  let wm: number;
  let cm: number;
  if (soft) { wm = minutes >= 25 ? 5 : 0; cm = minutes >= 30 ? 5 : 0; }
  else if (minutes < 30) { wm = 5; cm = 5; }
  else { wm = clamp(r5(minutes * 0.2), 10, 15); cm = clamp(r5(minutes * 0.12), 5, 10); }
  if (shape.kind === "reps" && shape.wm && minutes >= 40) wm = shape.wm;
  const main = (minutes - wm - cm) * 60;

  const segments: Segment[] = [];
  const rows: StepRow[] = [];
  const paces: PaceRow[] = [];
  let bracketFrom = -1;
  let bracketLabel = "";
  const block = (kind: BlockKind, sec: number, pace: number, label: string, fixed?: Level) => { if (sec > 0) segments.push({ kind, sec, pace, label, level: levelOf(pace, fixed) }); };
  const row = (kind: BlockKind, name: string, sub: string, sec: number, rep = "") => rows.push({ kind, level: 2, name, sub, sec, rep });
  const pace = (kind: BlockKind, name: string, value: string, unit = "/km") => paces.push({ kind, name, value, unit, level: 2 });
  const mark = (label: string) => { bracketFrom = segments.length; bracketLabel = label; };

  const wuPace = soft ? PACE.WU : PACE.QW;
  const cdPace = soft ? PACE.CD : PACE.QC;
  const wuName = soft ? "천천히 시작" : "워밍업 조깅";
  if (wm) { block("w", wm * 60, wuPace, wuName); row("w", wuName, `${mmss(wuPace)}/km`, wm * 60); pace("w", soft ? "천천히 시작" : "워밍업", mmss(wuPace)); }

  let summary = "";
  let mainZone: Zone | "HILL" = "E";
  switch (shape.kind) {
    case "easy": {
      const p = PACE[shape.z] * (shape.zm ?? 1);
      const shown = shape.zm ? mmss(p) : zonePace(shape.z);
      mainZone = shape.z;
      block("e", main, p, workout.name);
      row("e", workout.name, `${shape.z === "RC" || shape.z === "JOG" ? "아주 편하게" : "편하게"} · ${shown}/km`, main);
      pace("e", workout.name, shown);
      summary = shown;
      break;
    }
    case "runwalk": {
      const n = Math.floor(main / 300);
      const p = PACE.E * 1.05;
      mark(`× ${n}`);
      for (let i = 0; i < n; i += 1) { block("e", 240, p, "달리기 4분"); block("r", 60, 720, "걷기 1분", 1); }
      row("e", "달리기 4분 + 걷기 1분", `${mmss(p)}/km`, n * 300, `× ${n}`);
      block("c", main - n * 300, PACE.CD, "천천히 마무리");
      pace("e", "달리기 4분", mmss(p)); pace("r", "걷기 1분", "빠른 걸음", "");
      summary = `4+1분 × ${n}`; mainZone = "RC";
      break;
    }
    case "stride":
    case "hillspr": {
      const hill = shape.kind === "hillspr";
      const n = hill ? 8 : shape.n;
      const on = hill ? 10 : shape.on;
      const off = hill ? 80 : shape.off;
      const easy = main - n * (on + off);
      block("e", easy, PACE.E, "이지런");
      row("e", "이지런", `편하게 · ${zonePace("E")}/km`, easy);
      mark(`× ${n}`);
      for (let i = 0; i < n; i += 1) { block("m", on, PACE.R, hill ? "오르막 10초" : `빠르게 ${on}초`, hill ? 5 : 4); block("r", off, 900, "걷기", 1); }
      row("m", hill ? "오르막 전력 10초" : `가볍게 빠르게 ${on}초`, hill ? "걸어 내려오기 1:20" : `걷기 ${off}초`, n * (on + off), `× ${n}`);
      pace("e", "이지런", zonePace("E")); pace("m", hill ? "오르막 10초" : `빠르게 ${on}초`, hill ? "전력" : mmss(PACE.R), hill ? "" : "/km");
      summary = `${hill ? "10초" : `${on}초`} × ${n}`; mainZone = hill ? "M" : "E";
      break;
    }
    case "steady": {
      const t = Math.min(main, shape.cap * 60);
      const easy = main - t;
      const name = workout.name.replace(/ ?런$/, "");
      if (easy > 0) { block("e", easy, PACE.E, "편한 조깅"); row("e", "편한 조깅", `${zonePace("E")}/km`, easy); pace("e", "편한 조깅", zonePace("E")); }
      block("m", t, PACE[shape.z], name);
      row("m", name, `꾸준히 · ${zonePace(shape.z)}/km`, t);
      pace("m", name, zonePace(shape.z));
      summary = zonePace(shape.z); mainZone = shape.z;
      break;
    }
    case "reps": {
      const hill = shape.z === "HILL";
      const p = PACE[shape.z] * (shape.zm ?? 1);
      const on = shape.d ? Math.round((shape.d * p) / 1000) : shape.s ?? 60;
      const off = shape.off === "same" ? on : shape.off;
      let n = Math.max(Math.min(shape.n, Math.floor((main + off) / (on + off))), 2);
      while (n > 1 && n * on + (n - 1) * off > main) n -= 1;
      const label = shape.d ? distLabel(shape.d) : hill ? `${workout.id === "stair-climb" ? "계단" : "오르막"} ${secLabel(on)}` : `빠르게 ${secLabel(on)}`;
      mark(`× ${n}`);
      for (let i = 0; i < n; i += 1) {
        block("m", on, p, `${i + 1}번째 ${label}`, hill ? 5 : undefined);
        if (i < n - 1) block("r", off, hill ? 900 : PACE.REST, hill ? `내려오기 ${secLabel(off)}` : `회복 조깅 ${secLabel(off)}`, hill ? 1 : undefined);
      }
      const used = n * on + (n - 1) * off;
      row("m", `${label} + ${hill ? "내려오기" : "회복"} ${secLabel(off)}`, hill ? "힘 있게, 자세 바르게" : `${mmss(p)}/km${shape.d ? ` · 한 번 ${mmss(on)}` : ""}`, used, `× ${n}`);
      block("c", main - used, cdPace, "쿨다운");
      if (hill) { pace("m", label, "힘 있게", ""); pace("r", "내려오기", "걷기", ""); }
      else { pace("m", `${label} 속도`, mmss(p)); if (shape.d && shape.d !== 1000) pace("m", `${label} 한 번`, mmss(on), ""); pace("r", "회복 조깅", mmss(PACE.REST)); }
      summary = `${shape.d ? distLabel(shape.d) : secLabel(on)} × ${n}`; mainZone = shape.z;
      break;
    }
    case "seq": {
      const p = PACE[shape.z];
      const one = shape.seq.reduce((total, x) => total + x + x * shape.rest, 0);
      const n = clamp(Math.floor(main / one), 1, shape.rep);
      mark(n > 1 ? `${shape.label} × ${n}` : shape.label);
      for (let j = 0; j < n; j += 1) shape.seq.forEach((x) => { block("m", x, p, `빠르게 ${secLabel(x)}`); block("r", x * shape.rest, PACE.REST, `쉬기 ${secLabel(x * shape.rest)}`); });
      row("m", shape.label, `${shape.rest === 1 ? "쉬기는 뛴 시간만큼" : "쉬기는 뛴 시간의 반"} · ${mmss(p)}/km`, one * n, n > 1 ? `× ${n}` : "");
      block("c", main - one * n, cdPace, "쿨다운");
      pace("m", "빠르게", mmss(p)); pace("r", "쉬기 조깅", mmss(PACE.REST));
      summary = n > 1 ? `${shape.label} × ${n}` : shape.label; mainZone = shape.z;
      break;
    }
    case "tabata": {
      const one = 240;
      const n = clamp(Math.floor((main + 120) / (one + 120)), 1, 3);
      mark(n > 1 ? `8번 × ${n}세트` : "× 8");
      for (let j = 0; j < n; j += 1) {
        for (let i = 0; i < 8; i += 1) { block("m", 20, PACE.F, "20초 전력", 5); block("r", 10, 900, "10초 쉬기", 1); }
        if (j < n - 1) block("e", 120, PACE.REST, "세트 사이 조깅");
      }
      const used = n * one + (n - 1) * 120;
      row("m", "20초 전력 + 10초 쉬기 × 8", "세트 사이 2분 조깅", used, `${n}세트`);
      block("c", main - used, cdPace, "쿨다운");
      pace("m", "20초", "전력", ""); pace("r", "10초", "걷기", "");
      summary = `4분 × ${n}세트`; mainZone = "F";
      break;
    }
    case "tt": {
      const on = Math.min(main, Math.round((shape.d * PACE.CV) / 1000));
      block("m", on, PACE.CV, "5km 기록 재기");
      row("m", "5km 기록 재기", `목표 ${mmss(on)} · ${mmss(PACE.CV)}/km`, on);
      block("c", main - on, cdPace, "쿨다운");
      pace("m", "5km 속도", mmss(PACE.CV)); pace("m", "목표 기록", mmss(on), "");
      summary = `5km · 목표 ${mmss(on)}`; mainZone = "CV";
      break;
    }
    case "steps": {
      const steps = shape.tail ? ([[(main - shape.tail) / main, PACE.E, "롱런", "e"], [shape.tail / main, PACE.M, "마라톤 속도로 마무리", "m"]] as const) : shape.st ?? [];
      let usedSteps = 0;
      steps.forEach(([share, p, name, kind], index) => {
        // 마지막 구간이 남은 시간을 모두 가져가 합이 정확히 맞는다.
        const sec = index === steps.length - 1 ? main - usedSteps : Math.round((main * share) / 60) * 60;
        usedSteps += sec;
        block(kind, sec, p, name); row(kind, name, `${mmss(p)}/km`, sec); pace(kind, name, mmss(p));
      });
      summary = `${mmss(steps[0][1])} → ${mmss(steps[steps.length - 1][1])}`; mainZone = steps[steps.length - 1][1] <= PACE.TP ? "TP" : "M";
      break;
    }
    case "mix": {
      const fast = PACE[shape.fast ?? "G10"];
      const slow = PACE[shape.slow ?? "E"];
      const slowText = shape.slow ? mmss(slow) : zonePace("E");
      let left = main;
      let n = 0;
      mark("");
      while (left >= 60 && n < 80) {
        const [a0, b0] = shape.pat[n % shape.pat.length];
        const a = Math.min(a0, left); block("m", a, fast, `빠르게 ${secLabel(a)}`); left -= a;
        const b = Math.min(b0, left); block("e", b, slow, `편하게 ${secLabel(b)}`); left -= b;
        n += 1;
      }
      if (left > 0) block("e", left, slow, `편하게 ${secLabel(left)}`);
      bracketLabel = `× ${n}`;
      row("m", shape.label, `빠르게 ${mmss(fast)}/km · ${shape.slow ? "느리게" : "편하게"} ${slowText}`, main, `× ${n}`);
      pace("m", shape.slow ? "조금 빠르게" : "빠르게", mmss(fast)); pace("e", shape.slow ? "조금 느리게" : "편하게", slowText);
      summary = `빠르게 × ${n}`; mainZone = shape.fast === "CV" ? "T" : "TP";
      break;
    }
  }

  if (cm) {
    const last = segments[segments.length - 1];
    const extra = last && last.kind === "c" ? segments.pop()!.sec : 0;
    const name = soft ? "천천히 마무리" : "쿨다운 조깅";
    block("c", cm * 60 + extra, cdPace, name);
    row("c", name, `${mmss(cdPace)}/km`, cm * 60 + extra);
    pace("c", "마무리", mmss(cdPace));
  }

  // 오르막: 언덕 훈련의 본 구간(언덕 롱런·트레일 런은 편한 구간 전체)
  if (workout.purpose === "hill") segments.forEach((item) => { if (item.kind === "m" || (shape.kind === "easy" && item.kind === "e")) item.hill = true; });

  const total = segments.reduce((sum, item) => sum + item.sec, 0) || 1;
  const km = segments.reduce((sum, item) => sum + item.sec / item.pace, 0);
  // 구간 표·페이스 색: 같은 종류에서 가장 센 강도
  const top: Partial<Record<BlockKind, Level>> = {};
  segments.forEach((item) => { top[item.kind] = Math.max(top[item.kind] ?? 1, item.level) as Level; });
  rows.forEach((item) => { item.level = top[item.kind] ?? 2; });
  paces.forEach((item) => { item.level = top[item.kind] ?? 2; });

  let bracket: Bracket | null = null;
  if (bracketFrom >= 0) {
    const inBracket = segments.slice(bracketFrom).filter((item) => item.kind === "m" || item.kind === "r" || (shape.kind === "mix" && item.kind === "e") || (shape.kind === "runwalk" && item.kind === "e") || (shape.kind === "tabata" && item.kind === "e"));
    const startSec = segments.slice(0, bracketFrom).reduce((sum, item) => sum + item.sec, 0);
    // 마지막 반복 묶음이 끝나는 곳(쿨다운 앞)
    let end = bracketFrom;
    while (end < segments.length && segments[end].kind !== "c" && segments[end].kind !== "w") end += 1;
    const lengthSec = segments.slice(bracketFrom, end).reduce((sum, item) => sum + item.sec, 0);
    if (inBracket.length > 1 && lengthSec > 0) bracket = { start: startSec / total, length: lengthSec / total, label: bracketLabel };
  }

  return { segments, total, rows, paces, bracket, km: Math.round(km * 10) / 10, summary, mainZone };
}

/** 시간 고르기 칩: 최소·중간·기본·중간 */
export function quickMinutes(workout: Workout) {
  const values = [workout.min, Math.round((workout.min + workout.minutes) / 10) * 5, workout.minutes, Math.round((workout.minutes + workout.max) / 10) * 5];
  return [...new Set(values)].sort((a, b) => a - b);
}
