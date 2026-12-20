// 오늘 시간(분)에 맞춘 여섯 훈련. 기록으로 맞출 때(이지런 · 지속주 · 인터벌 · 롱런 · 회복런 · 대회 페이스)와
// "한 번에 N분"으로 맞출 때(걷기·달리기부터)로 나뉘어요. 구간을 모두 더하면 늘 고른 시간이 돼요.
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
/** 쿨다운이 15분을 넘으면 남는 분을 워밍업으로. */
const around = (wu: number, cd: number): [number, number] => (cd > 15 ? [whole(wu + cd - 15), 15] : [wu, Math.max(2, whole(cd))]);

/** 롱런을 시작하는 분 · 걷기·달리기 롱런을 시작하는 분. */
export const LONG_FROM = 60;
export const LONG_WALK_FROM = 40;

function recordMenu(ability: Ability, M: number): RunItem[] {
  const out: RunItem[] = [];
  const wu = M >= 50 ? 15 : M >= 30 ? 10 : M >= 20 ? 5 : 3;
  const cd = M >= 30 ? 10 : M >= 20 ? 5 : 2;
  const av = M - wu - cd;
  out.push(runItem({ ability, tag: "jog", name: `${M}분 이지런`, steps: [{ kind: "easy", min: M, effort: 1 }], min: M }));

  if (av >= 30) {
    const t = Math.min(20, Math.floor((av - 3) / 2));
    const [w, c] = around(wu, M - wu - 2 * t - 3);
    out.push(runItem({ ability, tag: "tp", name: `${t}분 지속주 × 2`, steps: [WU(w), { kind: "tempo", min: t, effort: 2, reps: 2, rest: jog(3) }, CD(c)], min: M }));
  } else out.push(runItem({ ability, tag: "tp", name: `${av}분 지속주`, steps: [WU(wu), { kind: "tempo", min: av, effort: 2 }, CD(cd)], min: M }));

  if (ability.rec) {
    const d = av < 8 ? 200 : av < 25 ? 400 : av < 40 ? 800 : 1000;
    const rep = ((d / 1000) * ability.paces.interval) / 60;
    const rest = d <= 200 ? 1 : d <= 400 ? 2 : d <= 800 ? 2.5 : 3;
    const n = clamp(Math.floor((av + rest) / (rep + rest)), 2, d >= 1000 ? 10 : d >= 800 ? 8 : 12);
    const [w, c] = around(wu, M - wu - n * rep - (n - 1) * rest);
    out.push(runItem({ ability, tag: "iv", name: `${metersText(d)} 인터벌 × ${n}`, steps: [WU(w), { kind: "interval", m: d, effort: 3, reps: n, rest: jog(rest) }, CD(c)], min: M }));
  } else {
    const t = av < 25 ? 1 : 2;
    const rest = t === 1 ? 1.5 : 2;
    const n = clamp(Math.floor((av + rest) / (t + rest)), 3, 10);
    const [w, c] = around(wu, M - wu - n * t - (n - 1) * rest);
    out.push(runItem({ ability, tag: "iv", name: `${t}분 인터벌 × ${n}`, steps: [WU(w), { kind: "interval", min: t, effort: 3, reps: n, rest: jog(rest) }, CD(c)], min: M }));
  }

  const long = Math.max(M, LONG_FROM);
  out.push(runItem({ ability, tag: "ls", name: `${long}분 LSD`, steps: [{ kind: "long", min: long, effort: 1 }], min: long, lock: M >= LONG_FROM ? 0 : LONG_FROM }));
  const rc = Math.min(M, 40);
  out.push(runItem({ ability, tag: "rc", name: `${rc}분 회복런`, steps: [{ kind: "recovery", min: rc, effort: 1 }], min: rc }));

  const p = (ability.paces.race ?? ability.paces.tempo) / 60;
  if (!ability.rec || av < p) {
    const t = ability.rec ? av : clamp(av, 5, 15);
    const [w, c] = around(wu, M - wu - t);
    out.push(runItem({ ability, tag: "rp", name: `대회 페이스 ${t}분`, steps: [WU(w), { kind: "race", min: t, effort: 2 }, CD(c)], min: M }));
  } else {
    const two = av >= 4 * p + 3;
    const d = two ? 2 : 1;
    const rest = two ? 3 : 2;
    const n = clamp(Math.floor((av + rest) / (d * p + rest)), 1, 5);
    const [w, c] = around(wu, M - wu - n * d * p - (n - 1) * rest);
    out.push(runItem({
      ability, tag: "rp", name: n > 1 ? `대회 페이스 ${d}km × ${n}` : `대회 페이스 ${d}km`,
      steps: [WU(w), n > 1 ? { kind: "race", m: d * 1000, effort: 2, reps: n, rest: jog(rest) } : { kind: "race", m: d * 1000, effort: 2 }, CD(c)], min: M,
    }));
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
    const end = whole(M - ww - easyFirst - n * r - (n - 1) * rest);
    const steps: Step[] = [
      { ...walk(ww) },
      ...(easyFirst ? [{ kind: "easy", min: easyFirst, effort: 1 } as Step] : []),
      n > 1 ? { kind, min: r, effort, reps: n, rest: walk(rest) } : { kind, min: r, effort },
      { ...walk(end) },
    ];
    return runItem({ ability, tag, name: name(n, r), steps, min: M });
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
  const end = M - ww - straight - (n > 1 ? 2 + n * 4 - 1 : 0);
  return runItem({ ability, tag: "jog", name: `${straight}분 쉬지 않고 달리기`, steps: [walk(ww), { kind: "easy", min: straight, effort: 1 }, ...after, walk(end)], min: M });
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
export const menuOf = (ability: Ability, minutes: number): RunItem[] => (ability.cls === 3 ? recordMenu(ability, minutes) : minuteMenu(ability, minutes));
