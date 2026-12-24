// 오늘 화면(24판 PcToday·Main)의 계산을 한곳에 둔다: 하늘 모양, 비 한 줄(기상청 4단계 말), 24시간 띠, 1·2·3등 시간, 옷차림 12단계.
// 모두 고른 동네의 진짜 예보(ScoredHour)로만 계산한다. 화면 부품은 여기 값을 그리기만 한다.
import { isRainy, type HourWeather, type ScoredHour, type ScoreLevel } from "./score";
import { rainAtLeast, rains, sureWind, windText } from "./weather/kma-level";
import { OUTFIT_LEVELS, levelIndex, shiftLevel, type Sense } from "./outfit";
import { INDOOR, sessionsOf, type PreviewRunner, type Session, type SessionKind } from "../data/preview-runner";

export type LevelKey = ScoreLevel["key"];

/** 점수 단계 색(보드 G 표와 같은 값). c = 막대, bg/fg = 칩 바탕·글자(대비 AA). */
export const GRADE: Record<LevelKey, { c: string; bg: string; fg: string; g0: string }> = {
  best: { c: "#ffb21a", bg: "#fff1c9", fg: "#7a5200", g0: "#ffd36b" },
  good: { c: "#1fbf75", bg: "#dcf6e7", fg: "#0a6a3c", g0: "#8fe3b8" },
  ok: { c: "#5b8dff", bg: "#e2ebff", fg: "#1d3f9e", g0: "#a9c2ff" },
  hard: { c: "#ff8648", bg: "#ffe8d8", fg: "#a03b06", g0: "#ffc29e" },
  rest: { c: "#c3cbd6", bg: "#eceff3", fg: "#4c5a6d", g0: "#dfe4ea" },
};

// ── 시간 말 ──
export const partOf = (hour: number) => { const h = hour % 24; return h === 0 ? "밤" : h < 6 ? "새벽" : h < 12 ? "오전" : h === 12 ? "낮" : h < 18 ? "오후" : h < 21 ? "저녁" : "밤"; };
export const n12 = (hour: number) => hour % 12 || 12;
/** 14 → "오후 2시" */
export const hourLabel = (hour: number) => `${partOf(hour)} ${n12(hour)}시`;
const family: Record<string, number> = { 새벽: 1, 오전: 2, 낮: 2, 오후: 3, 저녁: 3, 밤: 3 };
const familyOf = (hour: number, isEnd: boolean) => (isEnd && hour === 24 ? 3 : isEnd && hour === 12 ? 2 : family[partOf(hour)]);
/** [a, b) 시간 묶음 → "오후 4~6시" 또는 "오전 11시~오후 2시" */
export function rangeLabel(a: number, b: number) {
  const short = familyOf(a, false) === familyOf(b, true) && !(a === 0 && b > 0 && b <= 6);
  return short ? `${partOf(a)} ${n12(a)}~${n12(b)}시` : `${hourLabel(a)}~${hourLabel(b)}`;
}
/** 시·분 → "오후 2:10" */
export const clockLabel = (hour: number, minute: number) => `${partOf(hour)} ${n12(hour)}:${String(minute).padStart(2, "0")}`;

// ── 하늘 ──
export type SkyKind = "day" | "morn" | "cloud" | "rain" | "snow" | "night";
export const SKY_KINDS: readonly SkyKind[] = ["day", "morn", "cloud", "rain", "snow", "night"];

/** 지금 날씨와 시각으로 하늘 그림 6가지 중 하나를 고른다(WMO 날씨 코드 + 해 뜬 시간). */
export function skyKind(hour: Pick<HourWeather, "code" | "rain" | "pop" | "light" | "hour" | "grade">): SkyKind {
  const c = hour.code;
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
  if (rainAtLeast(hour, 0.3) || hour.pop >= 60 || (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95) return "rain";
  if (!hour.light) return "night";
  if (c === 3 || c === 45 || c === 48) return "cloud";
  return hour.hour < 10 ? "morn" : "day";
}

/** WMO 날씨 코드를 짧은 말로. */
export function skyWord(code: number) {
  if (code >= 95) return "뇌우";
  if (code === 85 || code === 86) return "눈";
  if (code >= 80) return "소나기";
  if (code >= 71) return "눈";
  if (code >= 51) return "비";
  if (code >= 45) return "안개";
  if (code === 3) return "흐림";
  if (code >= 1) return "구름 조금";
  return "맑음";
}

export const windWord = (ms: number) => (ms < 1.5 ? "잔잔" : ms < 3.5 ? "약함" : ms < 6 ? "조금 강함" : "강함");
/** 바람 낱말: 숫자를 모르면 예보 등급 낱말. */
export const windLabel = (hour: Pick<HourWeather, "wind" | "grade">) => (hour.wind == null ? windText(hour) : windWord(hour.wind));
export const pmWord = (value: number | null) => (value == null ? null : value <= 15 ? "좋음" : value <= 35 ? "보통" : value <= 75 ? "나쁨" : "매우 나쁨");

// ── 비 ──
/** 기상청 4단계 가능성 말 */
export const chanceWord = (pop: number) => (pop >= 60 ? "높음" : pop >= 40 ? "보통" : pop >= 20 ? "조금" : "거의 없음");
/** 24시간 띠 비 막대 고정 5칸 눈금: 없음 / 약함 0.1~1 / 보통 1~3 / 강함 3~15 / 아주 강함 15+ (mm/h) */
export const mmStep = (mm: number) => (mm <= 0 ? 0 : mm < 1 ? 1 : mm < 3 ? 2 : mm < 15 ? 3 : 4);
export const RAIN_STEP_WORD = ["없음", "약함", "보통", "강함", "아주 강함"] as const;

export type RainLine = {
  wet: boolean;
  /** 지금 비가 오는지 */
  now: boolean;
  /** 굵은 말: "지금 비" · "오후 3~7시 비" · "오늘·내일 비 소식 없어요" */
  head: string;
  /** 작은 말: "오후 5시쯤 그쳐요 · 가능성 높음 · 80%" · "모레 오후 1~7시 비" */
  tail: string;
  /** 2시간 안에 비가 오거나 지금 오는지(오늘 훈련을 실내로 바꾸는 기준) */
  soon: boolean;
};

/** 오늘(지금부터)·내일·모레에서 처음 오는 비를 찾아 비 한 줄을 만든다. */
export function rainLine(days: ScoredHour[][], nowHour: number): RainLine {
  const names = ["", "내일 ", "모레 "];
  for (let di = 0; di < days.length; di += 1) {
    const day = days[di];
    for (const hour of day) {
      if (di === 0 && hour.hour < nowHour) continue;
      if (!isRainy(hour, di === 0 && hour.hour === nowHour)) continue;
      const startIndex = day.indexOf(hour);
      let endIndex = startIndex + 1;
      while (endIndex < day.length && isRainy(day[endIndex])) endIndex += 1;
      const run = day.slice(startIndex, endIndex);
      const pop = Math.max(...run.map((item) => item.pop));
      const a = hour.hour;
      const b = endIndex < day.length ? day[endIndex].hour : 24;
      if (di === 0) {
        const now = a === nowHour;
        return {
          wet: true, now, soon: a - nowHour <= 2,
          head: now ? "지금 비" : `${rangeLabel(a, b)} 비`,
          // 한 문장에 숫자 하나(§48): 퍼센트·mm는 시간 막대에 마우스를 올렸을 때만.
          tail: now ? `${hourLabel(b)}쯤 그쳐요` : `가능성 ${chanceWord(pop)}`,
        };
      }
      return { wet: false, now: false, soon: false, head: di === 2 ? "오늘·내일은 비 없어요" : "오늘은 비 없어요", tail: `${names[di]}${hourLabel(a)}부터 비 소식` };
    }
  }
  return { wet: false, now: false, soon: false, head: `${["오늘", "이틀", "사흘"][Math.max(0, days.length - 1)]} 동안 비 소식 없어요`, tail: "" };
}

// ── 좋은 시간 ──
export type Run = { a: number; b: number; key: LevelKey; avg: number; hours: ScoredHour[] };

/** 같은 단계가 이어지는 시간 묶음. from~to 시 안만 본다. */
export function runsOf(day: ScoredHour[], from = 0, to = 24): Run[] {
  const pool = day.filter((hour) => hour.hour >= from && hour.hour < to);
  const out: Run[] = [];
  for (const hour of pool) {
    const last = out[out.length - 1];
    if (last && last.key === hour.level.key && last.b === hour.hour) { last.b += 1; last.hours.push(hour); }
    else out.push({ a: hour.hour, b: hour.hour + 1, key: hour.level.key, avg: 0, hours: [hour] });
  }
  for (const run of out) run.avg = Math.round(run.hours.reduce((sum, hour) => sum + hour.score, 0) / run.hours.length);
  return out;
}

const makeRun = (hours: ScoredHour[]): Run => {
  const avg = Math.round(hours.reduce((sum, hour) => sum + hour.score, 0) / hours.length);
  const key = (avg >= 85 ? "best" : avg >= 70 ? "good" : avg >= 50 ? "ok" : avg >= 30 ? "hard" : "rest") as LevelKey;
  return { a: hours[0].hour, b: hours[hours.length - 1].hour + 1, key, avg, hours };
};

/** 밤 9시부터는 오늘 남은 시간을 권하지 않는다(밤 10:48에 "밤 10~11시"를 권하던 것, 12/10 flow-runner 9). */
export const NIGHT_FROM = 21;
/** 오늘 남은 1등이 이 점수 아래이고 내일이 더 좋으면 내일을 권한다. */
export const WEAK_SCORE = 60;
/** 내일로 넘길 때 고르는 아침 끝(이 시각 전까지). */
export const MORNING_UNTIL = 11;
/** 이 점수 아래면 "바깥이 별로" — 실내를 권한다. 이 점수부터는 "좋아요". */
export const BAD_SCORE = 50;
export const GOOD_SCORE = 70;

/** 달리기 좋은 시간 1·2·3등: 2시간 묶음을 점수 순으로 겹치지 않게 고르고, 옆 시간이 거의 같으면 3시간까지 넓힌다.
 *  지금부터 밤 11시 전까지(새벽 5시부터). 밤 9시가 넘었거나, 오늘 남은 시간이 없거나, 오늘 남은 1등이 60점 아래인데 내일이 더 좋으면 내일 아침(새벽 5시~오전 11시 전).
 *  later = 내일로 넘겼을 때 오늘 남은 1등(작게 보여 줄 때만), 오늘을 권하면 null. */
export function topWindows(days: ScoredHour[][], nowHour: number) {
  const pick = (day: ScoredHour[], from: number, until = 23) => {
    const pool = day.filter((hour) => hour.hour >= from && hour.hour < until);
    if (!pool.length) return [];
    const blocks = pool.map((hour, index) => pool.slice(index, index + 2)).filter((block) => block.length === 2 ? block[1].hour === block[0].hour + 1 : pool.length === 1);
    const ranked = (blocks.length ? blocks : [pool.slice(0, 1)]).map(makeRun).sort((x, y) => y.avg - x.avg || x.a - y.a);
    const chosen: Run[] = [];
    const taken = (hour: number) => chosen.some((run) => hour >= run.a && hour < run.b);
    for (const run of ranked) {
      if (chosen.length === 3) break;
      if (run.hours.some((hour) => taken(hour.hour))) continue;
      const hours = [...run.hours];
      for (const side of [1, -1] as const) {
        if (hours.length >= 3) break;
        const next = pool.find((hour) => hour.hour === (side === 1 ? hours[hours.length - 1].hour + 1 : hours[0].hour - 1));
        if (next && !taken(next.hour) && next.score >= run.avg - 3) { if (side === 1) hours.push(next); else hours.unshift(next); }
      }
      chosen.push(makeRun(hours));
    }
    return chosen;
  };
  const today = nowHour >= NIGHT_FROM ? [] : pick(days[0] ?? [], Math.max(5, nowHour));
  // 내일은 "내일 아침"(새벽 5시~오전 11시 전)에서만 고른다(밤에 "내일 오후 2시"보다 아침이 할 수 있는 약속).
  const next = (days[1]?.length ?? 0) > 0 ? pick(days[1], 5, MORNING_UNTIL) : [];
  const weak = today.length > 0 && today[0].avg < WEAK_SCORE && next.length > 0 && next[0].avg > today[0].avg;
  const useTomorrow = next.length > 0 && (today.length === 0 || weak);
  return { tomorrow: useTomorrow, ranks: useTomorrow ? next : today, later: useTomorrow ? today[0] ?? null : null };
}

/** 좋은 시간 묶음의 이유(바람·비): "바람 약함 · 비 없음" */
export function windowWhy(run: Run) {
  const first = run.hours[0];
  const wet = run.hours.some((hour) => hour.pop >= 20 || rains(hour));
  return [sureWind(first) < 6 ? `바람 ${windLabel(first)}` : `체감 ${Math.round(first.feel)}°`, wet ? "비 오기 전" : "비 없음"].join(" · ");
}

// ── 옷차림(24판 §18: 체감 12단계 × 가볍게·알맞게·따뜻하게). 자료·그림 고르기는 lib/outfit.ts(data/outfit-v24.json) ──
export type { Sense } from "./outfit";
export const SENSES: readonly { key: Sense; label: string }[] = [{ key: "light", label: "가볍게" }, { key: "fit", label: "알맞게" }, { key: "warm", label: "따뜻하게" }];
export const OUTFIT_STEPS: readonly { id: string; range: string; items: readonly [string, string][] }[] = OUTFIT_LEVELS.map((level) => ({ id: level.id, range: level.range, items: level.wear as [string, string][] }));
export const outfitStep = levelIndex;

/** 가볍게 = 한 단계 따뜻한 쪽 옷, 따뜻하게 = 한 단계 추운 쪽 옷. 덧입기: 비·밤·바람. */
export function outfitList(hour: Pick<HourWeather, "feel" | "pop" | "rain" | "light" | "wind" | "grade">, sense: Sense) {
  const index = shiftLevel(levelIndex(hour.feel), sense);
  const extra: string[] = [];
  if (isRainy(hour)) extra.push("챙 모자 · 얇은 방수 재킷");
  if (!hour.light) extra.push("LED 팔밴드 · 클립 라이트");
  if (sureWind(hour) >= 8 && index >= 5) extra.push("바람막이");
  return { step: OUTFIT_STEPS[index], extra };
}

/** 답 문장 끝에 붙는 챙길 것 한마디. */
export function packHint(hour: Pick<HourWeather, "feel" | "pop" | "rain" | "light" | "grade">) {
  if (isRainy(hour)) return "방수 모자 챙겨요";
  if (hour.feel <= 4) return "장갑 챙겨요";
  if (hour.feel <= 8) return "얇은 장갑 챙겨요";
  if (hour.feel >= 24) return "물 챙겨요";
  if (!hour.light) return "라이트 챙겨요";
  return "가볍게 입어요";
}

// ── 머리줄 추천 한 문장(12/9 run.md "권하는 게 세 가지" → 하나) ──
export type Answer = { em: string; rest: string };
export type AnswerInput = {
  /** 날씨를 아직 받는 중(실패·동네 없음 아님) */
  loading: boolean;
  rain: Pick<RainLine, "wet" | "now" | "soon" | "head"> | null;
  best: Pick<Run, "a" | "avg"> | null;
  tomorrow: boolean;
  nowHour: number;
  /** 할 일 한 마디: "롱런 90분" · "걷뛰기 30분" · "가볍게 20분" */
  doing: string;
  /** 비 올 때 할 일: "러닝머신 이지 40분" · "실내에서 몸 풀기 20분" */
  indoor: string;
  /** 오늘이 쉬는 날(예시 플랜) */
  restDay: boolean;
};

/** 머리줄 h1 한 문장. em 은 굵게(코랄) 보일 앞마디. 내일로 넘겼으면 오늘 비·쉬는 날보다 내일 시각이 먼저다. */
export function todayAnswer(input: AnswerInput): Answer {
  const { loading, rain, best, tomorrow, nowHour, doing, indoor, restDay } = input;
  if (loading) return { em: "오늘 날씨", rest: "를 보는 중이에요" };
  if (best && tomorrow) return { em: `내일 ${hourLabel(best.a)}`, rest: `에 ${doing} 어때요` };
  if (restDay) return { em: "오늘은 쉬는 날", rest: ", 가볍게 걷기만 해요" };
  if (rain?.wet && rain.soon) return { em: rain.now ? "지금 비가 와요" : rain.head, rest: `, 오늘은 ${indoor} 어때요` };
  // 제일 나은 때도 별로면(미세먼지·더위·추위 등) 바깥을 권하지 않는다.
  if (best && best.avg < BAD_SCORE) return { em: "오늘은 바깥이 별로예요", rest: `, ${indoor} 어때요` };
  if (best && best.a <= nowHour) return { em: "지금", rest: best.avg >= GOOD_SCORE ? ` ${doing} 하기 좋아요` : ` ${doing} 해 볼 만해요` };
  if (best) return { em: hourLabel(best.a), rest: `에 ${doing} 어때요` };
  return { em: "오늘은", rest: ` ${doing} 어때요` };
}

// ── 예시 러너(손님 미리 보기)의 오늘 훈련 ──
// 화면은 useRunner() 가 손님일 때 준 example 로만 부른다(회원에게 예시가 새지 않게, 대개편 0-B). 이야기 속 오늘은 늘 일요일(롱런) 칸이다.
export type { Session as ExampleSession } from "../data/preview-runner";

/** 예시 러너의 그날 할 일. day: 0 = 이번 주 월 … 6 = 일(오늘), 7 = 다음 주 월(내일). */
export function exampleDay(example: PreviewRunner, day: number): Session[] {
  const code = day < 7 ? example.plan2.thisWeek[day] : example.plan2.nextWeek[day - 7];
  return code ? sessionsOf(code).list : [];
}
/** 비가 오면 바꿔 주는 실내 훈련(예시 러너 페이스). */
export function exampleIndoor(example: PreviewRunner): Session {
  void example; // 손님 미리 보기에서만 부르게 example 을 받는다.
  return INDOOR;
}

/** 훈련 종류 → 훈련 화면(/train/#id)의 훈련. 근력은 근력 탭. */
const WORKOUT_OF: Partial<Record<SessionKind, string>> = { long: "novice-long-75", easy: "mid-easy-45", tempo: "mid-tempo-20", interval: "mid-1k-x5", recovery: "novice-recovery-25" };
/** 오늘 훈련을 하는 법을 보는 주소. 실내(러닝머신)는 이지런, 근력은 /train/#strength. */
export function workoutHref(session: Pick<Session, "kind" | "title" | "run">) {
  if (session.title.startsWith("러닝머신")) return `/train/#${WORKOUT_OF.easy}`;
  if (!session.run) return session.kind === "gymA" || session.kind === "gymB" ? "/train/#strength" : "/train/";
  const id = WORKOUT_OF[session.kind];
  return id ? `/train/#${id}` : "/train/";
}
// ── 그린 스카이라인(사람 없음). 서울은 언덕 위 탑, 다른 동네는 탑 없는 같은 꼴(강·다리·아파트). 동네마다 씨앗이 달라 모양이 조금씩 다르다. ──
export function seedOf(text: string) {
  let hash = 7;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 233280;
  return hash;
}

export function drawLand(W: number, base: number, sc: number, seed: number, tower: boolean) {
  let s = seed;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const f = (n: number) => n.toFixed(1);
  const fb = base - 2;
  const lift = 0.8 + (seed % 7) / 14;
  const far = `M0 ${f(fb - 20 * sc)}C${f(W * 0.1)} ${f(fb - 34 * sc * lift)} ${f(W * 0.2)} ${f(fb - 26 * sc)} ${f(W * 0.3)} ${f(fb - 36 * sc)}S${f(W * 0.46)} ${f(fb - 60 * sc * lift)} ${f(W * 0.56)} ${f(fb - 50 * sc)}S${f(W * 0.78)} ${f(fb - 26 * sc)} ${f(W * 0.88)} ${f(fb - 34 * sc * lift)}S${f(W)} ${f(fb - 24 * sc)} ${f(W)} ${f(fb - 24 * sc)}V${f(base)}H0Z`;
  const tx = W * 0.5;
  const ty = fb - 54 * sc * lift;
  const towerPath = tower
    ? `M${f(tx - 1.4 * sc)} ${f(ty + 4)}V${f(ty - 22 * sc)}h${f(2.8 * sc)}V${f(ty + 4)}ZM${f(tx - 4.2 * sc)} ${f(ty - 18 * sc)}h${f(8.4 * sc)}v${f(3.6 * sc)}h${f(-8.4 * sc)}ZM${f(tx - 0.6)} ${f(ty - 22 * sc)}v${f(-9 * sc)}h1.2v${f(9 * sc)}Z`
    : "";
  const blocks = (hk: number, sd: number): [string, string] => {
    let x = -3;
    let d = "";
    let w2 = "";
    s = sd;
    while (x < W) {
      const t = rnd();
      let w: number;
      let h: number;
      let kind: "apt" | "twr" | "low";
      if (t < 0.5) { w = (14 + rnd() * 14) * sc; h = (20 + rnd() * 20) * sc; kind = "apt"; }
      else if (t < 0.78) { w = (8 + rnd() * 6) * sc; h = (32 + rnd() * 24) * sc; kind = "twr"; }
      else { w = (18 + rnd() * 16) * sc; h = (7 + rnd() * 8) * sc; kind = "low"; }
      h *= hk;
      const top = base - h;
      d += `M${f(x)} ${f(base)}V${f(top)}h${f(w)}V${f(base)}Z`;
      if (kind === "apt" && rnd() < 0.7) { const rw = Math.max(3, w * 0.22); const rx = x + w * (0.15 + rnd() * 0.5); d += `M${f(rx)} ${f(top + 0.5)}v${f(-3.4 * sc)}h${f(rw)}v${f(3.4 * sc)}Z`; }
      if (kind === "twr") {
        if (rnd() < 0.5) d += `M${f(x + w * 0.2)} ${f(top + 0.5)}v${f(-5 * sc)}h${f(w * 0.6)}v${f(5 * sc)}Z`;
        else d += `M${f(x + w * 0.5 - 0.5)} ${f(top + 0.5)}v${f(-7 * sc)}h1v${f(7 * sc)}Z`;
      }
      if (h > 16 * sc) for (let yy = top + 4 * sc; yy < base - 4; yy += 5 * sc) for (let xx = x + 2.5 * sc; xx < x + w - 2.5 * sc; xx += 4 * sc) if (rnd() < 0.28) w2 += `M${f(xx)} ${f(yy)}h${f(1.6 * sc)}v${f(1.6 * sc)}h${f(-1.6 * sc)}Z`;
      x += w + (0.6 + rnd() * 2.4) * sc;
    }
    return [d, w2];
  };
  const back = blocks(1.25, seed + 101)[0];
  const [city, win] = blocks(0.72, seed + 7);
  const rh = 15 * sc;
  const dk = base + 4 * sc;
  let bridge = `M0 ${f(dk)}H${f(W)}`;
  const span = 54 * sc;
  for (let bx = 8 * sc; bx + span <= W + span; bx += span) bridge += `M${f(bx)} ${f(dk)}Q${f(bx + span / 2)} ${f(dk - 11 * sc)} ${f(bx + span)} ${f(dk)}M${f(bx)} ${f(dk)}V${f(base + rh)}`;
  const by = base + rh;
  const bank = `M0 ${f(by)}C${f(W * 0.3)} ${f(by - 2)} ${f(W * 0.6)} ${f(by + 1)} ${f(W)} ${f(by - 1)}V${f(base + 400)}H0Z`;
  const trail = `M-4 ${f(by + 10 * sc)}C${f(W * 0.3)} ${f(by + 6 * sc)} ${f(W * 0.62)} ${f(by + 16 * sc)} ${f(W + 4)} ${f(by + 10 * sc)}`;
  let shine = "";
  for (let i = 0; i < 9; i += 1) { const sx = rnd() * W; const sw = (8 + rnd() * 22) * sc; const sy = base + (7 + rnd() * 6) * sc; shine += `M${f(sx)} ${f(sy)}h${f(sw)}`; }
  return { far: far + towerPath, back, city, win, ry: base, rh, bridge, bank, trail, shine };
}
