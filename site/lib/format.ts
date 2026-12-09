// 숫자·단위 글자 한곳(code-map 2-3 순서 4). 거리·페이스·시간·요일을 설정(표시 › 단위·페이스·주 시작·시간)대로 적는다.
// 순수 함수만 둔다(다른 모듈을 부르지 않음 → node 시험에서 바로 읽음). 설정 값은 부르는 쪽이 useDisplayPrefs() 로 받아 넘긴다.
// 설정 창구(lib/prefs/display)는 0-B 가 옮긴다 — 여기 FormatPrefs 는 그 모양의 일부와 같다.

export type FormatPrefs = {
  unit: "km" | "mile";
  pace: "per" | "speed";
  weekStart: "mon" | "sun";
  clock: "ampm" | "24h";
};

export const DEFAULT_FORMAT: FormatPrefs = { unit: "km", pace: "per", weekStart: "mon", clock: "ampm" };

const MILE = 1609.344;

/** 초 → "1:55:30" · "52:10" · "4:05". 음수·NaN 은 "0:00". */
export function formatDuration(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
}

/** 초 → 말로: 45 → "45초", 90 → "1분 30초", 3720 → "1시간 2분". */
export function formatDurationWords(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0;
  if (s < 60) return `${s}초`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return m ? `${h}시간 ${m}분` : `${h}시간`;
  const r = s % 60;
  return r ? `${m}분 ${r}초` : `${m}분`;
}

/** 거리(미터) → { value: "10.5", unit: "km" }. 1km 아래는 "800 m"(km 설정일 때). 마일 설정이면 마일. */
export function distanceParts(meters: number, prefs: Pick<FormatPrefs, "unit"> = DEFAULT_FORMAT): { value: string; unit: string } {
  const m = Number.isFinite(meters) && meters > 0 ? meters : 0;
  if (prefs.unit === "mile") {
    const mi = m / MILE;
    return { value: trimZero(mi.toFixed(mi < 10 ? 2 : 1)), unit: "mi" };
  }
  if (m > 0 && m < 1000) return { value: String(Math.round(m)), unit: "m" };
  const km = m / 1000;
  return { value: trimZero(km.toFixed(km < 10 ? 2 : 1)), unit: "km" };
}

/** 거리(미터) → "10.5km" · "800m" · "6.52mi". */
export function formatDistance(meters: number, prefs: Pick<FormatPrefs, "unit"> = DEFAULT_FORMAT): string {
  const { value, unit } = distanceParts(meters, prefs);
  return `${value}${unit}`;
}

/** 페이스(초/km) → { value: "5:13", unit: "/km" } · 시속 설정이면 { value: "11.5", unit: "km/h" } · 마일이면 /mi, mph. */
export function paceParts(secPerKm: number, prefs: Pick<FormatPrefs, "unit" | "pace"> = DEFAULT_FORMAT): { value: string; unit: string } {
  const s = Number.isFinite(secPerKm) && secPerKm > 0 ? secPerKm : 0;
  const mile = prefs.unit === "mile";
  if (prefs.pace === "speed") {
    const perHour = s ? 3600 / s : 0; // km/h
    const v = mile ? perHour * 1000 / MILE : perHour;
    return { value: v.toFixed(1), unit: mile ? "mph" : "km/h" };
  }
  return { value: formatDuration(mile ? s * MILE / 1000 : s), unit: mile ? "/mi" : "/km" };
}

/** 페이스(초/km) → "5:13/km" · "11.5km/h". */
export function formatPace(secPerKm: number, prefs: Pick<FormatPrefs, "unit" | "pace"> = DEFAULT_FORMAT): string {
  const { value, unit } = paceParts(secPerKm, prefs);
  return `${value}${unit}`;
}

/** 시각 → "오후 2:08" · "14:08". */
export function formatClock(date: Date, prefs: Pick<FormatPrefs, "clock"> = DEFAULT_FORMAT): string {
  const h = date.getHours();
  const mm = String(date.getMinutes()).padStart(2, "0");
  if (prefs.clock === "24h") return `${String(h).padStart(2, "0")}:${mm}`;
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${mm}`;
}

/** 숫자 → "1,234". */
export const formatCount = (value: number) => (Number.isFinite(value) ? Math.round(value) : 0).toLocaleString("ko-KR");

const DOW = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 날짜 → "YYYY-MM-DD"(그 기기 시간대). */
export function ymd(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** anchor 가 든 주의 7일(설정의 주 시작 요일부터). WeekStrip 에 그대로 넘길 수 있다. */
export function weekDays(anchor: Date, prefs: Pick<FormatPrefs, "weekStart"> = DEFAULT_FORMAT): { date: string; dow: string; day: Date }[] {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  const offset = prefs.weekStart === "sun" ? start.getDay() : (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    return { date: ymd(day), dow: DOW[day.getDay()], day };
  });
}

function trimZero(text: string) {
  return text.includes(".") ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
}
