// "오늘의 러닝 용어" 고르기. 1번(오늘 화면)이 가져다 쓴다.
// 규칙: 한국 날짜(Asia/Seoul) 하루 동안은 누구에게나 같은 낱말 · 낱말 수만큼의 날 동안 같은 낱말이 다시 나오지 않음
//       · 바퀴가 바뀌는 날에도 어제와 같은 낱말이 나오지 않음. 서버·저장 없이 날짜만으로 정해진다.
// 이 파일은 값 import 를 하지 않는다. 쓰는 법: pickTermOfDay(TERMS, new Date())
import type { DictTerm } from "./types";

const DAY_MS = 86_400_000;
/** 한국 표준시는 서머타임이 없어 늘 UTC+9. */
const KST_OFFSET_MS = 9 * 3_600_000;
const SEED = 0x7a3d_2026;

/** 1970-01-01(한국 날짜)부터 센 날 번호. "YYYY-MM-DD" 글자는 한국 날짜로 읽는다. */
export function kstDayNumber(date: Date | string): number {
  if (typeof date === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!match) throw new Error(`날짜 꼴이 아니에요: ${date}`);
    return Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / DAY_MS);
  }
  return Math.floor((date.getTime() + KST_OFFSET_MS) / DAY_MS);
}

/** 작은 고정 난수(mulberry32). 같은 seed 면 언제 어디서나 같은 순서. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** 바퀴(cycle)마다 다른 섞기. 길이 n 의 0..n-1. */
function shuffled(n: number, cycle: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  const next = random(SEED ^ Math.imul(cycle + 1, 0x9e37_79b1));
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * 이번 바퀴의 순서. 지난 바퀴 마지막 날과 이번 바퀴 첫날이 같은 낱말이면 첫째·둘째를 바꾼다.
 * (바꾸기는 0·1번 자리만 건드리므로 n > 2 이면 지난 바퀴의 마지막 값은 섞기 결과 그대로다.)
 */
function cycleOrder(n: number, cycle: number): number[] {
  const order = shuffled(n, cycle);
  if (n > 2 && order[0] === shuffled(n, cycle - 1)[n - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

export type PickOptions<T> = {
  /** 고를 낱말을 좁힐 때(예: 초보 먼저만). 좁힌 목록 안에서 같은 규칙으로 돈다. */
  filter?: (term: T) => boolean;
};

/**
 * 그날의 낱말 하나. 목록 순서가 바뀌어도 결과가 흔들리지 않게 id 순으로 정렬한 뒤 고른다.
 * 목록이 비면 undefined.
 */
export function pickTermOfDay<T extends Pick<DictTerm, "id">>(
  terms: readonly T[],
  date: Date | string = new Date(),
  options: PickOptions<T> = {},
): T | undefined {
  const pool = (options.filter ? terms.filter(options.filter) : [...terms]).sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
  const n = pool.length;
  if (n === 0) return undefined;
  const day = kstDayNumber(date);
  const cycle = Math.floor(day / n);
  const index = ((day % n) + n) % n;
  return pool[cycleOrder(n, cycle)[index]];
}
