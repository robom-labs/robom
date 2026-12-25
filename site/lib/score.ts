// 러닝 점수: 한 시간의 날씨로 0~100점과 깎인 이유를 계산한다. (시험판 today/score.js 를 타입과 함께 옮긴 것)
import { rainAtLeast, sureWind, type HourLevel } from "./weather/kma-level";

export type HourWeather = {
  /** 그 시각(한국 시간) "YYYY-MM-DDTHH:00" */
  time: string;
  hour: number;
  temp: number;
  feel: number;
  humidity: number;
  dew: number;
  /** 비 올 확률(%) */
  pop: number;
  /** 강수량(mm/h). 등급만 알면 null(grade.rain) */
  rain: number | null;
  /** 적설(cm/h, 기상청 SNO). 없거나 모르면 비어 있음 */
  snow?: number;
  /** 바람(m/s). 등급만 알면 null(grade.wind) */
  wind: number | null;
  /** 예보의 마지막 하루: 비 · 눈 · 바람이 숫자가 아니라 등급으로만 온다(lib/weather/kma-level). 없으면 숫자로 다 안다. */
  grade?: HourLevel;
  /** 바람이 불어오는 쪽(도, 기상청 VEC: 북 0 · 동 90). 없으면 비어 있음 */
  vec?: number;
  uv: number;
  /** WMO 날씨 코드 */
  code: number;
  /** 초미세먼지(㎍/㎥). 모르면 null */
  pm25: number | null;
  /** 해가 떠 있는 시간인지 */
  light: boolean;
};

export type ScoreLevel = { key: "best" | "good" | "ok" | "hard" | "rest"; min: number; word: string; say: string };

export const SCORE_LEVELS: readonly ScoreLevel[] = [
  { key: "best", min: 85, word: "최고", say: "뛰기 좋은 날" },
  { key: "good", min: 70, word: "좋음", say: "평소대로" },
  { key: "ok", min: 50, word: "보통", say: "옷·시간 맞추기" },
  { key: "hard", min: 30, word: "나쁨", say: "짧게, 천천히" },
  { key: "rest", min: 0, word: "실내", say: "러닝머신" },
];

export const scoreLevel = (score: number) => SCORE_LEVELS.find((level) => score >= level.min) ?? SCORE_LEVELS[SCORE_LEVELS.length - 1];

export const pmGrade = (value: number | null) => (value == null ? null : value <= 15 ? "좋음" : value <= 35 ? "보통" : value <= 75 ? "나쁨" : "매우 나쁨");

export type HourScore = { score: number; level: ScoreLevel; cuts: { points: number; why: string }[]; capWhy: string };

export function scoreHour(h: HourWeather): HourScore {
  const cuts: { points: number; why: string }[] = [];
  const cut = (points: number, why: string) => { if (points > 0.5) cuts.push({ points, why }); };
  const f = h.feel;
  if (f > 15) cut((f - 15) * 2.4, f >= 26 ? "많이 더워요" : "조금 더워요");
  if (f < 10) cut((10 - f) * 1.7 + (f < -5 ? (-5 - f) * 1.5 : 0), f < 0 ? "많이 추워요" : "쌀쌀해요");
  if (h.humidity >= 85 && h.temp > 5) cut(4, "습해요");
  if (h.pop >= 30 && h.pop < 60) cut((h.pop - 30) * 0.3, "비가 올 수도 있어요");
  if (h.temp > 15 && h.dew > 15) cut((h.dew - 15) * 2.5, "습해요");
  const wind = sureWind(h);
  if (wind > 3) cut(Math.min(25, (wind - 3) * 4), "바람이 세요");
  if (h.pm25 != null && h.pm25 > 15) cut(h.pm25 <= 35 ? (h.pm25 - 15) * 0.5 : 10 + (h.pm25 - 35) * 0.6, h.pm25 > 35 ? "초미세먼지가 나빠요" : "초미세먼지가 보통이에요");
  if (h.uv >= 8) cut(8, "햇볕이 강해요");
  if (!h.light) cut(6, "어두워요");
  let score = 100 - cuts.reduce((sum, item) => sum + item.points, 0);
  let cap = 100;
  let capWhy = "";
  const thunder = h.code >= 95;
  const heavy = rainAtLeast(h, 4);
  const wet = rainAtLeast(h, 0.3) || h.pop >= 60;
  if (wet) { cap = 49; capWhy = "비가 와요"; }
  if (thunder || heavy) { cap = 29; capWhy = thunder ? "천둥·번개가 쳐요" : "비가 많이 와요"; }
  if (h.pm25 != null && h.pm25 > 75) { cap = Math.min(cap, 29); capWhy = "초미세먼지가 매우 나빠요"; }
  if (h.feel >= 33 || h.feel <= -15) { cap = Math.min(cap, 29); capWhy = h.feel >= 33 ? "너무 더워요" : "너무 추워요"; }
  score = Math.max(0, Math.min(cap, Math.round(score)));
  cuts.sort((a, b) => b.points - a.points);
  return { score, level: scoreLevel(score), cuts, capWhy };
}

export type ScoredHour = HourWeather & HourScore;

export type TodayView = {
  now: ScoredHour;
  /** 오늘 남은 시간(5~22시) 중 가장 좋은 때. 없으면 내일. */
  best: ScoredHour;
  bestIsTomorrow: boolean;
  /** 오늘 0~23시 */
  hours: ScoredHour[];
  /** 오늘·내일·모레(받은 만큼) 하루씩 0~23시 */
  days: ScoredHour[][];
};

/** 시간별 날씨에서 지금·가장 좋은 때·오늘 흐름을 뽑는다. nowIso 는 한국 시간 "YYYY-MM-DDTHH". */
export function todayView(all: HourWeather[], nowIso: string): TodayView | null {
  if (!all.length) return null;
  const scored: ScoredHour[] = all.map((hour) => ({ ...hour, ...scoreHour(hour) }));
  const day = nowIso.slice(0, 10);
  const nowHour = Number(nowIso.slice(11, 13));
  const today = scored.filter((hour) => hour.time.slice(0, 10) === day);
  const now = today.find((hour) => hour.hour === nowHour) ?? today[0] ?? scored[0];
  const rest = today.filter((hour) => hour.hour >= nowHour && hour.hour >= 5 && hour.hour <= 22);
  const tomorrow = scored.filter((hour) => hour.time.slice(0, 10) > day && hour.hour >= 5 && hour.hour <= 22).slice(0, 18);
  const pool = rest.length ? rest : tomorrow.length ? tomorrow : [now];
  const best = pool.reduce((a, b) => (b.score > a.score ? b : a), pool[0]);
  const dayKeys = [...new Set(scored.map((hour) => hour.time.slice(0, 10)))].filter((key) => key >= day).slice(0, 3);
  const days = dayKeys.map((key) => scored.filter((hour) => hour.time.slice(0, 10) === key));
  return { now, best, bestIsTomorrow: !rest.length && tomorrow.length > 0, hours: today.length ? today : scored.slice(0, 24), days: days.length ? days : [scored.slice(0, 24)] };
}

/** 가장 좋은 때를 "오후 4~6시"처럼 묶어 말한다(점수가 best와 5점 안쪽으로 이어지는 시간). */
export function bestWindow(view: TodayView) {
  const pool = view.bestIsTomorrow ? [view.best] : view.hours.filter((hour) => hour.hour >= 5 && hour.hour <= 22);
  let start = view.best.hour;
  let end = view.best.hour;
  const byHour = new Map(pool.map((hour) => [hour.hour, hour]));
  while (byHour.has(start - 1) && view.best.score - byHour.get(start - 1)!.score <= 5 && start - 1 >= Number(view.now.hour)) start -= 1;
  while (byHour.has(end + 1) && view.best.score - byHour.get(end + 1)!.score <= 5) end += 1;
  const part = (hour: number) => (hour < 12 ? "오전" : "오후");
  const clock = (hour: number) => hour % 12 || 12;
  const until = end + 1;
  const text = part(start) === part(until) || until === 12
    ? `${part(start)} ${clock(start)}~${clock(until)}시`
    : `${part(start)} ${clock(start)}시~${part(until)} ${clock(until)}시`;
  return `${view.bestIsTomorrow ? "내일 " : ""}${text}`;
}

/** 체감 온도로 고르는 달리기 옷차림. */
export function outfitFor(feel: number, wet = false) {
  const base = feel <= -5 ? "기모 긴팔 · 바람막이 · 기모 타이츠 · 장갑 · 귀마개"
    : feel <= 3 ? "긴팔 · 바람막이 · 긴 타이츠 · 장갑"
    : feel <= 9 ? "긴팔 · 얇은 조끼 · 긴 타이츠"
    : feel <= 15 ? "긴팔 · 반바지"
    : feel <= 21 ? "반팔 · 반바지"
    : "민소매 · 반바지 · 모자";
  return wet ? `${base} · 방수 모자` : base;
}

const SHORT_WHY: Record<string, string> = {
  "많이 더워요": "더움", "조금 더워요": "조금 더움", "많이 추워요": "추움", "쌀쌀해요": "쌀쌀", "습해요": "습함",
  "비가 올 수도 있어요": "비 소식", "바람이 세요": "바람 셈", "초미세먼지가 나빠요": "초미세먼지 나쁨", "초미세먼지가 보통이에요": "초미세먼지 보통",
  "햇볕이 강해요": "햇볕 강함", "어두워요": "어두움", "비가 와요": "비", "천둥·번개가 쳐요": "천둥·번개", "비가 많이 와요": "많은 비",
  "초미세먼지가 매우 나빠요": "초미세먼지 매우 나쁨", "너무 더워요": "폭염", "너무 추워요": "한파",
};

/** 점수가 깎인 까닭을 짧은 낱말 칩으로(최대 3개). */
export function reasonChips(hour: ScoredHour) {
  const words = [hour.capWhy, ...hour.cuts.map((item) => item.why)].filter(Boolean).map((why) => SHORT_WHY[why] ?? why);
  return [...new Set(words)].slice(0, 3);
}

/** 비가 오는 시간인지(점수 규칙과 같은 기준: 비 0.3mm 이상이거나 확률 60% 이상). */
export const isWet = (hour: Pick<HourWeather, "rain" | "pop" | "grade">) => rainAtLeast(hour, 0.3) || hour.pop >= 60;

/** 비 소식으로 알리는 시간: 기상청 가능성 '보통' 이상(확률 40% 이상). 지금 시각만은 실제 비(0.3mm 이상)도 본다. 비 한 줄·윗줄 칩·비 알림이 같은 기준을 쓴다. */
export const isRainy = (hour: Pick<HourWeather, "rain" | "pop" | "grade">, isNow = false) => hour.pop >= 40 || (isNow && rainAtLeast(hour, 0.3));

/** 지금부터 오늘 안에 비가 오는 첫 때. 비 소식이 없으면 null. 윗줄의 비 칩이 쓴다. */
export function rainAhead(view: TodayView) {
  const hit = view.hours.find((hour) => hour.hour >= view.now.hour && isRainy(hour, hour.hour === view.now.hour));
  if (!hit) return null;
  const now = hit.hour === view.now.hour;
  const clock = `${hit.hour < 12 ? "오전" : "오후"} ${hit.hour % 12 || 12}시`;
  // 윗줄 칩(§15-18): "비 80% · 3시부터" / "비 80% · 지금"
  const withPop = `비 ${Math.round(hit.pop)}% · ${now ? "지금" : `${hit.hour % 12 || 12}시부터`}`;
  return { hour: hit.hour, pop: hit.pop, now, withPop, short: now ? "지금 비" : `비 ${clock}부터`, tiny: now ? "지금 비" : `${hit.hour % 12 || 12}시 비`, spoken: now ? `지금 비가 와요(확률 ${hit.pop}%)` : `${clock}부터 비 소식(확률 ${hit.pop}%)` };
}
