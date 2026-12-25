// 비·눈 한 줄(MASTER_PLAN §15-18): 날씨를 보여 주는 곳마다 "비 올 확률 + 양"을 같은 말로 쓴다. 계산만 하는 순수 함수(화면·앱 공용).
// 양은 기상청 단기예보의 1시간 강수량(PCP, mm)·적설(SNO, cm) 그대로. 1 미만은 "1mm 미만"(기상청 표기), 1 이상은 반올림한 정수.
import { rains, snows, type HourLevel } from "./kma-level";

/** 시간 하나의 비·눈 값(HourWeather 의 일부). */
export type RainHour = { hour: number; pop: number; rain: number | null; snow?: number; grade?: HourLevel };

/** 비가 온다고 보는 확률(%) — 오늘 화면의 비 알림과 같은 기준(40% 이상) 또는 실제 양이 있을 때. */
export const RAIN_POP_LINE = 40;

const amount = (value: number, unit: "mm" | "cm") => (value < 1 ? `1${unit} 미만` : `${Math.round(value)}${unit}`);

/** "비 60% · 3mm" · "비 30% · 1mm 미만" · "비 10%"(양 없음) · 눈이면 "눈 70% · 2cm". 양을 모르면(등급만 앎) 확률만. */
export function rainShort(pop: number, mm: number | null, snowCm?: number | null, grade?: HourLevel): string {
  const chance = Math.round(pop);
  if (grade?.snow) return `눈 ${chance}%`;
  if (snowCm && snowCm > 0) return `눈 ${chance}% · ${amount(snowCm, "cm")}`;
  if (mm != null && mm > 0) return `비 ${chance}% · ${amount(mm, "mm")}`;
  return `비 ${chance}%`;
}

const period = (hour: number) => (hour < 12 ? "오전" : "오후");
const h12 = (hour: number) => (hour % 12 === 0 ? 12 : hour % 12);
/** 끝 시각 이름: 12시는 "낮 12시", 24시는 "밤 12시". */
const endName = (hour: number) => (hour === 12 ? "낮 12시" : hour === 24 ? "밤 12시" : `${period(hour)} ${h12(hour)}시`);

/** "오후 3~6시"(같은 때) · "오전 11시~오후 2시"(때가 바뀜). 끝은 마지막 비 오는 시간 + 1. */
export function hourRange(start: number, endExclusive: number): string {
  const end = endExclusive;
  if (end < 24 && end !== 12 && period(start) === period(end)) return `${period(start)} ${h12(start)}~${h12(end)}시`;
  return `${period(start)} ${h12(start)}시~${endName(end)}`;
}

const rainy = (hour: RainHour) => hour.pop >= RAIN_POP_LINE || rains(hour) || snows(hour);

/**
 * 처음 이어지는 비(눈) 시간대 한 줄: "비 70% · 오후 3~6시 · 최대 5mm".
 * 확률은 그 시간대의 가장 높은 값, 양은 한 시간 최대 양. 눈이 섞이면 "눈 … · 최대 2cm". 비 올 시간이 없으면 null.
 */
export function rainWindow(hours: readonly RainHour[]): string | null {
  const first = hours.findIndex(rainy);
  if (first < 0) return null;
  let last = first;
  while (last + 1 < hours.length && rainy(hours[last + 1]) && hours[last + 1].hour === (hours[last].hour + 1) % 24) last += 1;
  const run = hours.slice(first, last + 1);
  const pop = Math.round(Math.max(...run.map((hour) => hour.pop)));
  // 양을 모르는 시간이 섞이면 가장 많은 양을 말할 수 없다 → 확률과 시각만.
  const unknown = run.some((hour) => hour.grade?.rain || hour.grade?.snow);
  const maxMm = Math.max(...run.map((hour) => hour.rain ?? 0));
  const maxCm = Math.max(...run.map((hour) => hour.snow ?? 0));
  const start = run[0].hour;
  const end = run.at(-1)!.hour + 1;
  const when = hourRange(start, end);
  if (unknown) return `${run.some(snows) ? "눈" : "비"} ${pop}% · ${when}`;
  if (maxCm > 0) return `눈 ${pop}% · ${when} · 최대 ${amount(maxCm, "cm")}`;
  return `비 ${pop}% · ${when}${maxMm > 0 ? ` · 최대 ${amount(maxMm, "mm")}` : ""}`;
}

export type RainIntensity = "약한 비" | "보통 비" | "강한 비" | "매우 강한 비";

/** 기상청 강수 강도 4단계(1시간 mm): 약한 비 3 미만 · 보통 비 3~15 · 강한 비 15~30 · 매우 강한 비 30 이상. 비가 없으면 null. */
export function rainIntensity(mm: number): RainIntensity | null {
  if (!(mm > 0)) return null;
  if (mm < 3) return "약한 비";
  if (mm < 15) return "보통 비";
  if (mm < 30) return "강한 비";
  return "매우 강한 비";
}

/** 단기예보(3일 안)만 양이 있다. 4~10일 뒤(중기예보)는 확률만 보이고 작은 안내를 단다. */
export const MID_TERM_FROM_DAYS = 4;
export const MID_TERM_NOTE = "양은 3일 전부터";

/**
 * 며칠 뒤 날씨 한 줄(대회 상세·대회 목록·정모): 3일 안이면 rainShort("비 60% · 2mm"),
 * 예보의 마지막 하루처럼 등급(grade)만 알면 양 없이 "비 60%",
 * 4~10일 뒤(기상청 중기예보, mm 없음)면 확률만 "비 60%" + note "양은 3일 전부터".
 */
export function rainForDay(pop: number, mm: number | null, daysAhead: number, snowCm?: number | null, grade?: HourLevel): { text: string; note: string | null } {
  if (daysAhead >= MID_TERM_FROM_DAYS || (mm == null && !grade)) return { text: `${grade?.snow || (snowCm && snowCm > 0) ? "눈" : "비"} ${Math.round(pop)}%`, note: MID_TERM_NOTE };
  return { text: rainShort(pop, mm, snowCm, grade), note: null };
}
