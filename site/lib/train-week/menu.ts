// 오늘 시간(분)에 맞춘 여섯 훈련. 기록으로 맞출 때(이지런 · 지속주 · 인터벌 · 롱런 · 회복런 · 대회 페이스)와
// "한 번에 N분"으로 맞출 때(걷기·달리기부터)로 나뉘어요. 구간을 모두 더하면 그 훈련에 적힌 분이 돼요.
// 적힌 분은 고른 시간까지예요. 본 훈련이 위쪽 한도에 닿으면 남는 시간을 채우지 않고 그 종류의 가장 긴 것을 보여요(LSD 만 고른 시간만큼 길게).
import type { Step } from "../plan-engine/steps";
import { runItem } from "./item";
import type { Ability } from "./settings";
import { metersText } from "./item";
import type { RunItem } from "./types";

const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));
const WU = (min: number): Step => ({ kind: "warmup", min, effort: 1 });
const CD = (min: number): Step => ({ kind: "cooldown", min, effort: 1 });
const jog = (min: number) => ({ kind: "jog" as const, min, effort: 1 as const });
const walk = (min: number) => ({ kind: "walk" as const, min, effort: 1 as const });
const whole = (value: number) => Math.round(value * 10) / 10;

/** 롱런을 시작하는 분(이지런은 여기까지) · 걷기·달리기 롱런을 시작하는 분. */
export const LONG_FROM = 60;
export const LONG_WALK_FROM = 40;

// ── 위쪽 한도 ──
/** 워밍업은 사전(10~15분) · 플랜 엔진(인터벌 앞 15분)처럼 15분까지, 쿨다운(마지막 걷기)도 전처럼 15분까지. */
const WARM_MAX = 15;
const COOL_MAX = 15;
/**
 * 수준(Ability.shelf: 10K 70분~ · 60분대 · 50분대 · 43분~ · 38분~ · 그보다 빠름)마다 본 훈련을 모두 더한 값의 한도.
 * 근거: 플랜 엔진(plan-engine/sessions.ts)이 그 수준에 주는 가장 긴 강훈련과 같은 값(인터벌은 대니얼스의 한 번 한도 10km 안).
 */
const INTERVAL_KM = [2, 3, 4, 5, 6, 8] as const;
const TEMPO_MIN = [25, 30, 35, 40, 45, 45] as const;
const RACE_KM = [6, 8, 10, 14, 16, 18] as const;
/** 대회 거리의 몇 할까지 대회 속도로 달리나(플랜 엔진: 10K 까지 6할 · 하프 4할 5푼 · 풀코스 3할 4푼). */
const raceShare = (km: number) => (km <= 10.1 ? 0.6 : km <= 21.2 ? 0.45 : 0.34);

/** 대회 페이스로 달리는 km 한도: 대회 속도가 인터벌만큼 빠르면 인터벌 한도, 지속주만 하면 지속주 한도, 풀코스만 하면 RACE_KM(사이는 고르게). */
function raceKm({ paces, shelf, record }: Ability): number {
  const pace = paces.race ?? paces.tempo;
  const marks = [[paces.interval, INTERVAL_KM[shelf]], [paces.tempo, (TEMPO_MIN[shelf] * 60) / paces.tempo], [paces.marathon, RACE_KM[shelf]]] as const;
  const at = pace <= marks[1][0] ? 0 : 1;
  const [[x0, y0], [x1, y1]] = [marks[at], marks[at + 1]];
  return Math.min(y0 + (y1 - y0) * clamp((pace - x0) / (x1 - x0), 0, 1), record ? record.km * raceShare(record.km) : Infinity);
}

/** 본 훈련 main 분 앞뒤에 워밍업 · 쿨다운(둘 다 1분 단위). 남는 분은 쿨다운 → 워밍업 차례로 한도까지만, 그래도 남으면 훈련이 짧아져요. */
function around(M: number, wu: number, main: number): { min: number; steps: (step: Step) => Step[] } {
  const cool = Math.round(M - main - wu);
  const [w, c] = cool > COOL_MAX ? [Math.min(WARM_MAX, wu + cool - COOL_MAX), COOL_MAX] : [wu, Math.max(2, cool)];
  return { min: Math.min(M, Math.round(w + main + c)), steps: (step) => [WU(w), step, CD(c)] };
}

function recordMenu(ability: Ability, M: number): RunItem[] {
  const out: RunItem[] = [];
  const wu = M >= 50 ? 15 : M >= 30 ? 10 : M >= 20 ? 5 : 3;
  const cd = M >= 30 ? 10 : M >= 20 ? 5 : 2;
  const av = M - wu - cd;
  // 기록이 없으면 페이스를 10K 75분으로 어림하니 한도도 첫 칸.
  const shelf = ability.rec ? ability.shelf : 0;
  const add = (tag: RunItem["tag"], name: string, main: number, step: Step) => {
    const { min, steps } = around(M, wu, main);
    out.push(runItem({ ability, tag, name, steps: steps(step), min }));
  };
  const easy = Math.min(M, LONG_FROM);
  out.push(runItem({ ability, tag: "jog", name: `${easy}분 이지런`, steps: [{ kind: "easy", min: easy, effort: 1 }], min: easy }));

  if (av >= 30) {
    const t = Math.min(20, Math.floor(TEMPO_MIN[shelf] / 2), Math.floor((av - 3) / 2));
    add("tp", `${t}분 지속주 × 2`, 2 * t + 3, { kind: "tempo", min: t, effort: 2, reps: 2, rest: jog(3) });
  } else {
    const t = Math.min(av, TEMPO_MIN[shelf]);
    add("tp", `${t}분 지속주`, t, { kind: "tempo", min: t, effort: 2 });
  }

  const most = INTERVAL_KM[shelf] * 1000;
  if (ability.rec) {
    // 한도 안에서 다섯 번은 되는 거리만(그러면 한 번이 5분을 안 넘어요).
    const d = Math.min(av < 8 ? 200 : av < 25 ? 400 : av < 40 ? 800 : 1000, most >= 5000 ? 1000 : most >= 4000 ? 800 : 400);
    const rep = ((d / 1000) * ability.paces.interval) / 60;
    const rest = d <= 200 ? 1 : d <= 400 ? 2 : d <= 800 ? 2.5 : 3;
    const n = clamp(Math.floor((av + rest) / (rep + rest)), 2, Math.floor(most / d));
    add("iv", `${metersText(d)} 인터벌 × ${n}`, n * rep + (n - 1) * rest, { kind: "interval", m: d, effort: 3, reps: n, rest: jog(rest) });
  } else {
    const t = av < 25 ? 1 : 2;
    const rest = t === 1 ? 1.5 : 2;
    const n = clamp(Math.floor((av + rest) / (t + rest)), 3, Math.floor(((most / 1000) * ability.paces.interval) / 60 / t));
    add("iv", `${t}분 인터벌 × ${n}`, n * t + (n - 1) * rest, { kind: "interval", min: t, effort: 3, reps: n, rest: jog(rest) });
  }

  const long = Math.max(M, LONG_FROM);
  out.push(runItem({ ability, tag: "ls", name: `${long}분 LSD`, steps: [{ kind: "long", min: long, effort: 1 }], min: long, lock: M >= LONG_FROM ? 0 : LONG_FROM }));
  const rc = Math.min(M, 40);
  out.push(runItem({ ability, tag: "rc", name: `${rc}분 회복런`, steps: [{ kind: "recovery", min: rc, effort: 1 }], min: rc }));

  const p = (ability.paces.race ?? ability.paces.tempo) / 60;
  if (!ability.rec || av < p) {
    const t = ability.rec ? av : clamp(av, 5, 15);
    add("rp", `대회 페이스 ${t}분`, t, { kind: "race", min: t, effort: 2 });
  } else {
    // 2km 씩은 지속주보다 느긋한 대회 속도일 때만(더 빠르면 한 번이 너무 길어요).
    const limit = raceKm(ability);
    const two = p * 60 >= ability.paces.tempo && limit >= 4 && av >= 4 * p + 3;
    const d = two ? 2 : 1;
    const rest = two ? 3 : 2;
    const n = clamp(Math.floor((av + rest) / (d * p + rest)), 1, Math.floor(limit / d));
    add("rp", n > 1 ? `대회 페이스 ${d}km × ${n}` : `대회 페이스 ${d}km`, n * d * p + (n - 1) * rest,
      n > 1 ? { kind: "race", m: d * 1000, effort: 2, reps: n, rest: jog(rest) } : { kind: "race", m: d * 1000, effort: 2 });
  }
  return out;
}

function minuteMenu(ability: Ability, M: number): RunItem[] {
  const R = ability.run;
  const ww = M >= 30 ? 5 : 3;
  const times = (n: number) => (n > 1 ? ` × ${n}` : "");
  type Plan = { tag: "wr" | "iv" | "ls"; run: number; rest: number; cap: number; easyFirst?: number; name: (n: number, run: number) => string };
  const make = ({ tag, run, rest, cap, easyFirst = 0, name }: Plan): RunItem => {
    const room = M - ww - 2 - easyFirst;
    const n = clamp(Math.floor((room + rest) / (run + rest)), 1, cap);
    const r = n === 1 && run > room ? Math.max(1, room) : run;
    const kind = tag === "iv" ? ("interval" as const) : tag === "ls" ? ("long" as const) : ("easy" as const);
    const effort = tag === "iv" ? (3 as const) : (1 as const);
    const main = ww + easyFirst + n * r + (n - 1) * rest;
    const end = Math.min(COOL_MAX, whole(M - main));
    const steps: Step[] = [
      { ...walk(ww) },
      ...(easyFirst ? [{ kind: "easy", min: easyFirst, effort: 1 } as Step] : []),
      n > 1 ? { kind, min: r, effort, reps: n, rest: walk(rest) } : { kind, min: r, effort },
      { ...walk(end) },
    ];
    return runItem({ ability, tag, name: name(n, r), steps, min: main + end });
  };
  const runWalk = (rest: number) => (n: number, r: number) => (n > 1 ? `${r}분 달리기 + ${rest}분 걷기${times(n)}` : `${r}분 달리기`);
  const out: RunItem[] = [];
  if (ability.cls === 1) {
    out.push(make({ tag: "wr", run: R, rest: 2, cap: 15, name: runWalk(2) }));
    out.push(make({ tag: "wr", run: R + 1, rest: 2, cap: 12, name: runWalk(2) }));
    out.push(make({ tag: "wr", run: R + 2, rest: 1, cap: 12, name: runWalk(1) }));
  } else {
    out.push(make({ tag: "wr", run: R, rest: 1, cap: 10, name: runWalk(1) }));
    out.push(make({ tag: "wr", run: Math.round(R * 1.2), rest: 2, cap: 6, name: runWalk(2) }));
    out.push(nonstop(ability, M, ww));
    out.push(make({ tag: "wr", run: Math.max(2, Math.round(R / 3)), rest: 1, cap: 15, name: runWalk(1) }));
    out.push(make({ tag: "iv", run: 1, rest: 2, cap: 10, easyFirst: 3, name: (n) => `1분 인터벌${times(n)}` }));
  }
  // 길게 하는 날은 짧게 끊어 편하게: 한 번에 달리는 분의 반쯤.
  const longRun = ability.cls === 1 ? R + 1 : Math.max(3, Math.round(R / 2));
  if (M >= LONG_WALK_FROM) out.push(make({ tag: "ls", run: longRun, rest: 1, cap: 20, name: runWalk(1) }));
  else {
    const n = Math.max(2, Math.floor(30 / (longRun + 1)));
    const end = whole(LONG_WALK_FROM - 5 - n * longRun - (n - 1));
    out.push(runItem({ ability, tag: "ls", name: `${longRun}분 달리기 + 1분 걷기 × ${n}`, steps: [walk(5), { kind: "long", min: longRun, effort: 1, reps: n, rest: walk(1) }, walk(end)], min: LONG_WALK_FROM, lock: LONG_WALK_FROM }));
  }
  const easy = Math.min(M, 30);
  out.push(runItem({ ability, tag: "wk", name: `${easy}분 회복 걷기`, steps: [walk(easy)], min: easy }));
  return distinct(out);
}

/** 지금 달리는 분보다 조금(3할) 길게 쉬지 않고, 남는 시간은 걷기와 달리기를 섞어요. */
function nonstop(ability: Ability, M: number, ww: number): RunItem {
  const room = M - ww - (M >= 30 ? 5 : 2);
  const straight = Math.min(room, Math.round(ability.run * 1.3));
  const n = Math.min(10, Math.floor((room - straight - 2 + 1) / 4));
  const after: Step[] = n > 1 ? [walk(2), { kind: "easy", min: 3, effort: 1, reps: n, rest: walk(1) }] : [];
  const main = ww + straight + (n > 1 ? 2 + n * 4 - 1 : 0);
  const end = Math.min(COOL_MAX, M - main);
  return runItem({ ability, tag: "jog", name: `${straight}분 쉬지 않고 달리기`, steps: [walk(ww), { kind: "easy", min: straight, effort: 1 }, ...after, walk(end)], min: main + end });
}

/** 구간이 똑같은 것은 하나만, 걷기 · 달리기 묶음이 넘치면 앞의 여섯 개. */
function distinct(items: readonly RunItem[]): RunItem[] {
  const seen = new Set<string>();
  // 한 번만 달리는 줄이 여럿이면 거의 같은 훈련이라 첫 줄 하나만.
  const once = (item: RunItem) => item.tag === "wr" && item.steps.every((step) => (step.reps ?? 1) === 1);
  const only = items.filter((item, index) => { if (index > 0 && once(item)) return false; const key = JSON.stringify(item.steps); if (seen.has(key)) return false; seen.add(key); return true; });
  while (only.length > 6) only.splice(only.findLastIndex((item) => item.tag === "wr"), 1);
  return only;
}

/** 오늘 M분에 맞춘 훈련(여섯 개). */
export const menuOf = (ability: Ability, minutes: number): RunItem[] =>
  (ability.cls === 3 ? recordMenu(ability, minutes) : minuteMenu(ability, minutes)).map((item) => (item.min < minutes ? { ...item, cap: item.min } : item));
