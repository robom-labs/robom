// 기록(/log/)과 기록 상세(/log/<id>/) 미리 보기 자료. 예시 러너 피리의 2026년 달리기다(진짜 회원 자료가 아니다).
// 디자인 보드 PcHistory·PcRunDetail 의 이야기와 숫자를 그대로 쓴다: 올해 1,284km·186회, 12월 12.2km, 12월 3일 지속주 6.21km 35:02.
// 화면은 늘 "미리 보기" 띠와 함께 보여 준다. 새 앱이 나오면 로그인한 사람의 기록으로 바뀐다.

import LOG_ROUTE_DATA from "./log-routes.json";
import { PREVIEW_ANCHOR, PREVIEW_SYNC, dowOf, isoPlus, previewClock, type PreviewClock } from "../lib/preview-clock";
import { dayNumber } from "../lib/dates";

// 이 파일의 날짜·칸 번호는 이야기 날짜(lib/preview-clock 의 PREVIEW_ANCHOR = 12/6, 2026년 1월 1일 = 0번 칸)다.
// 화면은 logView(clock)으로 진짜 오늘에 맞춰 민 날짜 글자·이번 달/올해 합계·한 해 달력을 쓴다. 주 묶음(이번 주·지난주)은
// 이야기 주(플랜 주) 그대로라 오늘 화면·플랜·분석과 같은 주를 본다.
/** 이 자료 속 '오늘'(이야기 날짜 12월 6일 일요일 — 토요일 롱런은 오늘로 옮겨 아직 안 달림). */
export const LOG_TODAY = PREVIEW_ANCHOR;
export const LOG_YEAR = 2026;
// 월 목표는 예시 자료에 두지 않는다(§49): 회원이 내 정보 › 내 목표에 적은 값(components/me/goal-store monthKm)만 쓴다.

export type RunType = "easy" | "tempo" | "long" | "recovery" | "test";
/** 기록이 어디서 왔는지: 워치만 · 로봄(휴대폰)만 · 둘을 하나로 합침. */
export type Source = "watch" | "robom" | "merged";
export type SceneId = "mangwon" | "mangwon-yeouido" | "gyeongui" | "gapcheon" | "gwangalli";
export type ShoeId = "daily" | "carbon";

export const RUN_TYPES: Record<RunType, string> = { easy: "이지런", tempo: "지속주·빌드업", long: "LSD", recovery: "회복런", test: "기록 측정" };

export type RunEntry = {
  kind: "run";
  id: string;
  date: string;
  start: string;
  name: string;
  type: RunType;
  /** 거리(km). 화면에는 소수 1자리(목록)·2자리(상세). */
  km: number;
  time: string;
  pace: string;
  hr: number | null;
  /** 오르막(m) */
  elev: number;
  /** 케이던스(spm). 워치만 잰 기록은 기기가 주지 않아 null(§17-8). */
  cad: number | null;
  src: Source;
  place: string;
  scene: SceneId;
  /** 체감 온도 */
  feel: string;
  shoe: ShoeId;
  plan?: boolean;
  best?: boolean;
  /** 상세 쪽 주소(/log/<detail>/). 미리 보기는 최근 기록 8개만 상세가 있다. */
  detail?: string;
  /** 달린 길이 없는 기록(지방 여행 등)의 장소 좌표 — 지도에 장소만 찍는다. 달린 길은 data/log-routes.json */
  at?: readonly [number, number];
};

export type GymEntry = {
  kind: "gym";
  id: string;
  date: string;
  start: string;
  name: string;
  minutes: number;
  program: string;
  exercises: readonly (readonly [string, string])[];
};

export type LogEntry = RunEntry | GymEntry;

const EXA = [["힙 브리지", "3 × 15"], ["클램쉘", "3 × 15"], ["밴드 옆걸음", "3 × 12"], ["사이드 플랭크", "3 × 30초"]] as const;
const EXB = [["스쿼트", "3 × 12"], ["런지", "3 × 10"], ["힙 힌지", "3 × 12"], ["카프 레이즈", "3 × 15"]] as const;
const EXC = [["플랭크", "3 × 40초"], ["데드버그", "3 × 10"], ["버드독", "3 × 10"]] as const;
const EXL = [["스쿼트", "3 × 10"], ["스텝업", "3 × 10"], ["카프 레이즈", "3 × 15"]] as const;

type RunInit = Omit<RunEntry, "kind" | "shoe"> & { shoe?: ShoeId };
// 워치(갤럭시·가민·애플)만 잰 기록은 케이던스를 가져오지 않는다(§17-8) → null, 화면은 "이 기기는 안 줌".
const run = (init: RunInit): RunEntry => ({ kind: "run", shoe: "daily", ...init, cad: init.src === "watch" ? null : init.cad });
const gym = (id: string, date: string, name: string, minutes: number, program: string, exercises: GymEntry["exercises"], start: string): GymEntry => ({ kind: "gym", id, date, name, minutes, program, exercises, start });

/** 최근 5주(11월 2일 주 ~ 이번 주) 기록. 새것이 먼저. */
export const LOG_ENTRIES: readonly LogEntry[] = [
  run({ id: "r1", date: "2026-12-03", start: "오후 7:12", name: "지속주", type: "tempo", km: 6.21, time: "35:02", pace: "5:39", hr: 156, elev: 10, cad: 174, src: "merged", place: "망원한강공원", scene: "mangwon", feel: "1°", plan: true, detail: "2026-12-03-tempo" }),
  gym("g1", "2026-12-01", "헬스 B · 러너 엉덩이", 25, "러너 엉덩이 6주 · 3주차", EXB, "오전 7:40"),
  run({ id: "r2", date: "2026-12-01", start: "오전 6:40", name: "이지런", type: "easy", km: 6.0, time: "40:05", pace: "6:41", hr: 138, elev: 8, cad: 168, src: "watch", place: "망원한강공원", scene: "mangwon", feel: "−1°", plan: true, detail: "2026-12-01-easy" }),
  gym("g2", "2026-11-30", "헬스 A · 러너 엉덩이", 25, "러너 엉덩이 6주 · 3주차", EXA, "오후 8:10"),
  run({ id: "r3", date: "2026-11-29", start: "오전 9:20", name: "회복런", type: "recovery", km: 4.3, time: "30:06", pace: "7:00", hr: null, elev: 3, cad: 165, src: "robom", place: "경의선숲길", scene: "gyeongui", feel: "2°", plan: true, detail: "2026-11-29-recovery" }),
  run({ id: "r4", date: "2026-11-28", start: "오후 3:30", name: "LSD", type: "long", km: 12.9, time: "1:25:08", pace: "6:36", hr: 142, elev: 21, cad: 171, src: "watch", place: "망원 ↔ 여의도", scene: "mangwon-yeouido", feel: "7°", plan: true, detail: "2026-11-28-long" }),
  run({ id: "r5", date: "2026-11-26", start: "오후 7:20", name: "지속주", type: "tempo", km: 5.4, time: "30:14", pace: "5:36", hr: 157, elev: 9, cad: 175, src: "watch", place: "망원한강공원", scene: "mangwon", feel: "4°", plan: true, detail: "2026-11-26-tempo" }),
  gym("g3", "2026-11-24", "헬스 B · 러너 엉덩이", 25, "러너 엉덩이 6주 · 2주차", EXB, "오전 7:45"),
  run({ id: "r6", date: "2026-11-24", start: "오전 6:45", name: "이지런", type: "easy", km: 6.0, time: "40:20", pace: "6:43", hr: null, elev: 8, cad: 168, src: "robom", place: "망원한강공원", scene: "mangwon", feel: "0°", plan: true, detail: "2026-11-24-easy" }),
  gym("g4", "2026-11-23", "헬스 A · 러너 엉덩이", 25, "러너 엉덩이 6주 · 2주차", EXA, "오후 8:00"),
  run({ id: "r7", date: "2026-11-22", start: "오전 8:10", name: "LSD", type: "long", km: 11.6, time: "1:17:40", pace: "6:42", hr: 141, elev: 26, cad: 170, src: "watch", place: "대전 갑천", scene: "gapcheon", feel: "3°", at: [36.374, 127.387] }),
  run({ id: "r8", date: "2026-11-20", start: "오후 6:30", name: "10K 기록 측정", type: "test", km: 10.0, time: "52:10", pace: "5:13", hr: null, elev: 12, cad: 180, src: "robom", place: "망원한강공원", scene: "mangwon", feel: "6°", best: true, shoe: "carbon", detail: "2026-11-20-10k" }),
  gym("g5", "2026-11-17", "헬스 B · 러너 엉덩이", 25, "러너 엉덩이 6주 · 1주차", EXB, "오후 8:20"),
  run({ id: "r9", date: "2026-11-17", start: "오전 6:50", name: "이지런", type: "easy", km: 6.0, time: "40:12", pace: "6:42", hr: null, elev: 8, cad: 169, src: "robom", place: "망원한강공원", scene: "mangwon", feel: "5°", plan: true }),
  gym("g6", "2026-11-16", "헬스 A · 러너 엉덩이", 25, "러너 엉덩이 6주 · 1주차", EXA, "오후 8:05"),
  run({ id: "r10", date: "2026-11-15", start: "오전 9:10", name: "회복런", type: "recovery", km: 4.0, time: "28:08", pace: "7:02", hr: null, elev: 3, cad: 164, src: "robom", place: "경의선숲길", scene: "gyeongui", feel: "8°", plan: true }),
  run({ id: "r11", date: "2026-11-14", start: "오후 4:00", name: "LSD", type: "long", km: 11.0, time: "1:13:42", pace: "6:42", hr: 139, elev: 18, cad: 170, src: "watch", place: "망원 ↔ 여의도", scene: "mangwon-yeouido", feel: "10°", plan: true, detail: "2026-11-14-long" }),
  run({ id: "r12", date: "2026-11-12", start: "오후 7:15", name: "지속주", type: "tempo", km: 5.0, time: "28:20", pace: "5:40", hr: 155, elev: 8, cad: 174, src: "watch", place: "망원한강공원", scene: "mangwon", feel: "9°", plan: true }),
  gym("g7", "2026-11-11", "헬스 · 코어 기본", 20, "기본 프로그램", EXC, "오후 8:30"),
  run({ id: "r13", date: "2026-11-10", start: "오전 6:40", name: "이지런", type: "easy", km: 6.0, time: "40:30", pace: "6:45", hr: 136, elev: 8, cad: 168, src: "watch", place: "망원한강공원", scene: "mangwon", feel: "6°", plan: true }),
  gym("g8", "2026-11-09", "헬스 · 하체 기본", 20, "기본 프로그램", EXL, "오후 8:10"),
  run({ id: "r14", date: "2026-11-08", start: "오전 9:30", name: "회복런", type: "recovery", km: 4.0, time: "28:32", pace: "7:08", hr: null, elev: 3, cad: 163, src: "robom", place: "경의선숲길", scene: "gyeongui", feel: "9°" }),
  run({ id: "r15", date: "2026-11-07", start: "오전 7:30", name: "LSD", type: "long", km: 10.2, time: "1:06:38", pace: "6:32", hr: 143, elev: 14, cad: 171, src: "watch", place: "부산 광안리", scene: "gwangalli", feel: "11°", at: [35.1532, 129.1186] }),
  run({ id: "r16", date: "2026-11-05", start: "오후 7:30", name: "빌드업", type: "tempo", km: 5.0, time: "27:30", pace: "5:30", hr: 158, elev: 8, cad: 176, src: "watch", place: "망원한강공원", scene: "mangwon", feel: "10°" }),
  gym("g9", "2026-11-04", "헬스 · 코어 기본", 20, "기본 프로그램", EXC, "오후 8:20"),
  run({ id: "r17", date: "2026-11-03", start: "오전 6:45", name: "이지런", type: "easy", km: 6.0, time: "40:00", pace: "6:40", hr: 137, elev: 8, cad: 168, src: "watch", place: "망원한강공원", scene: "mangwon", feel: "8°" }),
  gym("g10", "2026-11-02", "헬스 · 하체 기본", 20, "기본 프로그램", EXL, "오후 8:00"),
];

export const LOG_RUNS = LOG_ENTRIES.filter((entry): entry is RunEntry => entry.kind === "run");

/** 달린 길(위도, 경도). 이미 받아 둔 OpenStreetMap 길 위로 만든 예시 길이다(갔다 오기, 기록 거리와 같은 길이). 지방 여행 기록은 길이 없고 장소만 찍는다. */
export const LOG_ROUTE_SOURCE: string = LOG_ROUTE_DATA.source;
const ROUTES = LOG_ROUTE_DATA.routes as unknown as Record<string, [number, number][]>;
export const routeOf = (id: string): [number, number][] | null => ROUTES[id] ?? null;

// ── 날짜 ──
const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;
/** 2026년의 몇 번째 날(1월 1일 = 0). */
export const dayOf = (iso: string) => CUM[+iso.slice(5, 7) - 1] + +iso.slice(8, 10) - 1;
/** 요일 번호(월 = 0). 2026년 1월 1일은 목요일. */
export const weekdayOf = (day: number) => (day + 3) % 7;
export const monthDayOf = (day: number): [number, number] => {
  let month = 11;
  while (CUM[month] > day) month -= 1;
  return [month + 1, day - CUM[month] + 1];
};
export const TODAY_DAY = dayOf(LOG_TODAY);
export const dateLabel = (day: number) => { const [m, d] = monthDayOf(day); return `${m}월 ${d}일 ${WEEKDAYS[weekdayOf(day)]}`; };
export const shortDate = (iso: string) => `${+iso.slice(5, 7)}.${+iso.slice(8, 10)}`;
export const fullDate = (iso: string) => `${iso.slice(0, 4)}년 ${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일 ${WEEKDAYS[dowOf(iso)]}요일`;

// ── 시간·페이스 ──
export const toSec = (text: string) => text.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
export const clock = (seconds: number) => {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
};
export const kmText = (km: number, digits = 1) => km.toFixed(digits);

export { DAILY_GYM, DAILY_KM } from "./log-daily";
import { DAILY_GYM, DAILY_KM } from "./log-daily";

// ── 지난 기록(1월~11월 초) ──
// 위 LOG_ENTRIES 는 최근 5주만 자세히 적었다. 그 앞 달도 달을 고르면 목록이 보이도록(§49 "고른 달로 페이지 전체"),
// 날마다 거리(DAILY_KM)·헬스(DAILY_GYM)에 맞춰 간단한 기록을 만든다. 막대·달력·목록·요약은 모두 이 한 벌(LOG_ALL)에서 계산한다.
const FEEL_BY_MONTH = [-2, 1, 7, 13, 18, 22, 26, 27, 23, 16, 9, 2];
const PACE_BASE: Record<RunType, number> = { easy: 402, tempo: 338, long: 398, recovery: 425, test: 315 };
const HR_BASE: Record<RunType, number> = { easy: 138, tempo: 157, long: 142, recovery: 132, test: 165 };
const degree = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(n)}°`;
function olderEntries(): LogEntry[] {
  const runDays = new Set(LOG_RUNS.map((r) => dayOf(r.date)));
  const gymDays = new Set(LOG_ENTRIES.filter((e) => e.kind === "gym").map((e) => dayOf(e.date)));
  const out: LogEntry[] = [];
  for (let day = DAILY_KM.length - 1; day >= 0; day -= 1) {
    const iso = isoPlus("2026-01-01", day);
    const km = DAILY_KM[day];
    if (km > 0 && !runDays.has(day)) {
      const type: RunType = km >= 10 ? "long" : km < 4.6 ? "recovery" : weekdayOf(day) === 3 && km < 7 ? "tempo" : "easy";
      const paceSec = PACE_BASE[type] + ((day * 7) % 11) - 5;
      out.push(run({
        id: `a${day}`, date: iso, start: day % 2 ? "오전 6:40" : "오후 7:20", name: type === "tempo" ? "지속주" : RUN_TYPES[type], type, km,
        time: clock(Math.round(km * paceSec)), pace: clock(paceSec), hr: day % 3 ? HR_BASE[type] + (day % 5) - 2 : null, elev: Math.round(km * 1.4), cad: null,
        src: "watch", place: "망원한강공원", scene: "mangwon", feel: degree(FEEL_BY_MONTH[+iso.slice(5, 7) - 1] - 2),
      }));
    }
    if (DAILY_GYM[day] === "1" && !gymDays.has(day)) out.push(day % 2 ? gym(`h${day}`, iso, "헬스 · 하체 기본", 20, "기본 프로그램", EXL, "오후 8:00") : gym(`h${day}`, iso, "헬스 · 코어 기본", 20, "기본 프로그램", EXC, "오후 8:00"));
  }
  return out;
}
/** 올해 모든 기록(이야기 날짜, 새것이 먼저). */
export const LOG_ALL: readonly LogEntry[] = [...LOG_ENTRIES, ...olderEntries()].sort((a, b) => dayOf(b.date) - dayOf(a.date));

/** 평균 페이스는 한 가지 방법: 모든 달리기 시간 ÷ 거리(위 띠·막대 말풍선·리포트가 같은 값). */
export const paceOf = (runs: readonly RunEntry[]) => { const km = runs.reduce((s, r) => s + r.km, 0); return km ? clock(runs.reduce((s, r) => s + toSec(r.time), 0) / km) : "—"; };
export type MonthStats = { key: string; m: number; km: number; runs: number; gyms: number; sec: number; time: string; pace: string; types: Record<RunType, number> };

/** 연결된 기기(미리 보기). 갤럭시 워치·삼성 헬스 / 가민 / 애플워치 세 줄만(24판 §6). */
export const LOG_SYNC = { device: PREVIEW_SYNC.device };

// ── 1km 구간 ──
export type Split = { label: string; from: number; to: number; sec: number; pace: number; hr: number | null; cad: number | null; elev: number };

type DetailInit = {
  title: string;
  /** km 마다 걸린 초(마지막 칸은 남은 거리). 합은 기록 시간과 같다. */
  splits: readonly number[];
  hr?: readonly number[];
  cad: readonly number[];
  elev: readonly number[];
  target?: { label: string; low: number; high: number; warm: number; main: number };
  chip: { text: string; tone: "green" | "gold" | "line" | "coral" };
  weather: { temp: number; wind: string; humidity: number; sky: string; score: number; pm: string };
  coach: string;
  next: { date: string; name: string; today?: boolean };
  /** 합친 기록에서 로봄(휴대폰) 쪽 숫자 */
  robom?: { km: number; time: string; pace: string };
  zones?: readonly number[];
  kcal?: number;
};

const DETAILS: Record<string, DetailInit> = {
  r1: {
    title: "지속주 35분",
    splits: [350, 345, 333, 330, 330, 340, 74],
    hr: [138, 149, 158, 161, 163, 160, 151],
    cad: [168, 172, 176, 178, 178, 174, 170],
    elev: [3, 2, -1, 5, -4, -3, -2],
    target: { label: "지속주 20분", low: 325, high: 335, warm: 2.0, main: 3.63 },
    chip: { text: "계획대로", tone: "green" },
    weather: { temp: 3, wind: "북서 3m/s", humidity: 52, sky: "맑음", score: 68, pm: "좋음" },
    coach: "지속주 20분, 목표 안에서 고르게. 마지막 1km까지 그대로.",
    next: { date: PREVIEW_ANCHOR, name: "LSD 90분", today: true },
    robom: { km: 6.18, time: "35:06", pace: "5:41" },
    zones: [40, 190, 582, 1218, 72],
    kcal: 372,
  },
  r2: {
    title: "이지런 40분",
    splits: [408, 402, 399, 398, 400, 398],
    hr: [128, 135, 138, 140, 141, 142],
    cad: [165, 168, 168, 169, 169, 170],
    elev: [3, 1, -2, 4, -2, -3],
    target: { label: "이지런 30분", low: 380, high: 410, warm: 0.8, main: 4.7 },
    chip: { text: "계획대로", tone: "green" },
    weather: { temp: 1, wind: "북 2m/s", humidity: 60, sky: "맑음", score: 71, pm: "보통" },
    coach: "편한 속도를 끝까지 지켰어요. 이틀 뒤 지속주을 위한 좋은 준비예요.",
    next: { date: "2026-12-03", name: "지속주 35분" },
  },
  r3: {
    title: "회복런 30분",
    splits: [425, 421, 419, 418, 123],
    cad: [163, 165, 165, 166, 166],
    elev: [1, -1, 2, 0, 0],
    target: { label: "회복 30분", low: 410, high: 440, warm: 0, main: 4.3 },
    chip: { text: "계획대로", tone: "green" },
    weather: { temp: 4, wind: "서 2m/s", humidity: 55, sky: "구름 조금", score: 76, pm: "좋음" },
    coach: "어제 LSD 뒤라 천천히 잘 풀었어요. 느려도 괜찮은 날이에요.",
    next: { date: "2026-11-30", name: "헬스 A 25분" },
  },
  r4: {
    title: "LSD 85분",
    splits: [408, 405, 402, 400, 399, 397, 396, 394, 392, 390, 388, 386, 351],
    hr: [130, 136, 138, 139, 140, 141, 142, 143, 144, 145, 147, 149, 150],
    cad: [168, 169, 170, 170, 171, 171, 171, 172, 172, 172, 173, 173, 173],
    elev: [2, 3, -1, 4, -2, 1, -3, 5, -1, 2, -4, 4, -2],
    target: { label: "LSD 80분", low: 380, high: 410, warm: 0.8, main: 11.6 },
    chip: { text: "계획대로", tone: "green" },
    weather: { temp: 9, wind: "남서 2m/s", humidity: 45, sky: "맑음", score: 85, pm: "좋음" },
    coach: "뒤로 갈수록 조금씩 빨라졌어요. LSD는 이렇게 끝내는 게 가장 좋아요.",
    next: { date: "2026-11-29", name: "회복런 30분" },
  },
  r5: {
    title: "지속주 30분",
    splits: [348, 341, 322, 320, 330, 153],
    hr: [140, 150, 160, 163, 162, 152],
    cad: [170, 172, 178, 179, 177, 171],
    elev: [2, 3, -1, 4, -2, -1],
    target: { label: "지속주 15분", low: 325, high: 335, warm: 2.0, main: 2.8 },
    chip: { text: "계획보다 빠름", tone: "gold" },
    weather: { temp: 6, wind: "북서 2m/s", humidity: 58, sky: "맑음", score: 79, pm: "보통" },
    coach: "지속주 구간이 목표보다 조금 빨랐어요. 다음엔 5:30 근처로 맞춰 봐요.",
    next: { date: "2026-11-28", name: "LSD 80분" },
  },
  r6: {
    title: "이지런 40분",
    splits: [410, 405, 402, 401, 401, 401],
    cad: [165, 167, 168, 169, 169, 170],
    elev: [2, 2, -1, 4, -3, -2],
    target: { label: "이지런 30분", low: 380, high: 410, warm: 0.8, main: 4.7 },
    chip: { text: "계획대로", tone: "green" },
    weather: { temp: 2, wind: "북 2m/s", humidity: 63, sky: "흐림", score: 70, pm: "보통" },
    coach: "아침 공기가 찼는데도 편한 속도를 잘 지켰어요.",
    next: { date: "2026-11-26", name: "지속주 30분" },
  },
  r11: {
    title: "LSD 74분",
    splits: [412, 408, 405, 404, 403, 402, 401, 400, 399, 397, 391],
    hr: [128, 133, 136, 138, 139, 140, 141, 141, 142, 143, 145],
    cad: [167, 168, 169, 170, 170, 170, 171, 171, 171, 172, 172],
    elev: [2, 3, -2, 4, -1, 2, -3, 3, -2, 4, -4],
    target: { label: "LSD 70분", low: 380, high: 410, warm: 0.8, main: 9.7 },
    chip: { text: "계획대로", tone: "green" },
    weather: { temp: 12, wind: "남서 2m/s", humidity: 48, sky: "맑음", score: 86, pm: "좋음" },
    coach: "11km를 처음부터 끝까지 고르게 달렸어요. 마지막 1km를 가장 빠르게 마무리했어요.",
    next: { date: "2026-11-15", name: "회복런 30분" },
  },
  r8: {
    title: "10K 기록 측정",
    splits: [318, 316, 315, 314, 314, 313, 312, 311, 310, 307],
    cad: [178, 179, 179, 180, 180, 180, 181, 181, 182, 182],
    elev: [1, -1, 3, -2, 1, 2, -3, 2, 1, 2],
    chip: { text: "최고 기록", tone: "gold" },
    weather: { temp: 8, wind: "서 1m/s", humidity: 50, sky: "맑음", score: 88, pm: "좋음" },
    coach: "10K 52:10, 지금까지 가장 빠른 기록이에요. 뒤 5km가 앞 5km보다 24초 빨랐어요.",
    next: { date: "2026-11-22", name: "LSD 80분" },
  },
};

/** 결정된 의사 난수(같은 기록은 늘 같은 모양). */
function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** 상세가 없는 기록의 1km 막대(목록 오른쪽 칸용): 종류에 맞는 모양, 합은 기록 시간과 같다. */
function genericSplitSecs(r: RunEntry) {
  const full = Math.floor(r.km + 1e-9);
  const rest = +(r.km - full).toFixed(2);
  const n = full + (rest > 0.04 ? 1 : 0);
  const total = toSec(r.time);
  const base = total / r.km;
  const seed = dayOf(r.date) * 0.7;
  const dev: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const t = n > 1 ? i / (n - 1) : 0;
    let d = 4 * Math.sin(i * 1.9 + seed) + (i === 0 ? 5 : 0);
    if (r.type === "tempo") d = i === 0 ? 16 : i === n - 1 ? 12 : -8 - 2 * Math.sin(i * 1.7 + seed);
    else if (r.type === "long") d = 9 - 18 * t + 3 * Math.sin(i * 2.1 + seed);
    else if (r.type === "test") d = 5 - 11 * t + 2 * Math.sin(i * 1.9 + seed);
    dev.push(d);
  }
  const lens = Array.from({ length: n }, (_, i) => (i < full ? 1 : rest));
  const mean = dev.reduce((s, d, i) => s + d * lens[i], 0) / r.km;
  const secs = dev.map((d, i) => Math.round((base + d - mean) * lens[i]));
  secs[full > 0 ? full - 1 : 0] += total - secs.reduce((s, v) => s + v, 0);
  return secs;
}

function buildSplits(r: RunEntry, init?: DetailInit): Split[] {
  const secs = init?.splits ?? genericSplitSecs(r);
  let from = 0;
  return secs.map((sec, i) => {
    const to = Math.min(r.km, +(from + 1).toFixed(2));
    const len = +(to - from).toFixed(2);
    const split: Split = {
      label: len >= 0.999 ? String(i + 1) : len.toFixed(2),
      from, to, sec, pace: sec / len,
      hr: init?.hr?.[i] ?? null,
      cad: r.cad == null ? null : init?.cad[i] ?? r.cad,
      elev: init?.elev[i] ?? 0,
    };
    from = to;
    return split;
  });
}

export function splitsOf(r: RunEntry) { return buildSplits(r, DETAILS[r.id]); }

// ── 상세 ──
export const SHOES: Record<ShoeId, { name: string; since: string; max: number; now: number }> = {
  daily: { name: "데일리 쿠션화", since: "2025년 9월부터", max: 600, now: 588 },
  carbon: { name: "대회용 카본화", since: "2026년 10월부터", max: 400, now: 142 },
};

/** 심박 구간: 최대 심박의 60·70·80·90%. 최대는 사이트 한 식 타나카 208 − 0.7 × 나이 = 186(설정과 같음). */
export const HR_ZONES = [
  { name: "1구간", range: "112 아래", lo: 0, hi: 112 },
  { name: "2구간", range: "112~130", lo: 112, hi: 130 },
  { name: "3구간", range: "130~149", lo: 130, hi: 149 },
  { name: "4구간", range: "149~167", lo: 149, hi: 167 },
  { name: "5구간", range: "167 위", lo: 167, hi: 999 },
] as const;

export type Phase = { label: string; tone: "warm" | "main" | "cool"; km: number; sec: number };
export type RunDetail = {
  slug: string;
  run: RunEntry;
  path: [number, number][] | null;
  title: string;
  planName: string | null;
  chip: DetailInit["chip"];
  splits: Split[];
  /** 50m 마다의 값(지도 점·그래프가 같이 쓴다) */
  series: { km: number[]; pace: number[]; hr: number[] | null; elev: number[] };
  /** 워치만 잰 기록은 null(이 기기는 안 줌) */
  cadence: { avg: number; max: number; stride: number; perMinute: number[] } | null;
  hrMax: number | null;
  zones: number[] | null;
  target: { label: string; range: string; low: number; high: number; actual: number; phases: Phase[] } | null;
  kcal: number;
  xp: number;
  weather: DetailInit["weather"] & { feel: string };
  shoe: { name: string; since: string; max: number; after: number; runs: number; add: number };
  coach: { text: string; fastest: { label: string; pace: number }; mainHr: number | null; mainLabel: string; next: DetailInit["next"] };
  robom: DetailInit["robom"] | null;
  prev: { slug: string; label: string } | null;
  older: { slug: string; label: string } | null;
};

const PLAN_WEEK = (iso: string) => Math.floor((dayOf(iso) - dayOf("2026-11-09")) / 7) + 1;

function timeBetween(splits: Split[], a: number, b: number) {
  let sum = 0;
  for (const s of splits) {
    const lo = Math.max(a, s.from);
    const hi = Math.min(b, s.to);
    if (hi > lo) sum += s.pace * (hi - lo);
  }
  return sum;
}

function buildSeries(r: RunEntry, splits: Split[]) {
  const rand = seeded(dayOf(r.date) * 97 + 13);
  const steps = Math.round(r.km / 0.05);
  const km = Array.from({ length: steps + 1 }, (_, i) => Math.min(r.km, +(i * 0.05).toFixed(2)));
  const at = (x: number) => splits.find((s) => x <= s.to + 1e-9) ?? splits[splits.length - 1];
  const raw = km.map((x) => at(x).pace + (rand() - 0.5) * 6 + (x < 0.25 ? (0.25 - x) * 80 : 0));
  const smooth = (values: number[], w: number) => values.map((_, i) => { let s = 0; let n = 0; for (let j = Math.max(0, i - w); j <= Math.min(values.length - 1, i + w); j += 1) { s += values[j]; n += 1; } return s / n; });
  const pace = smooth(raw, 3).map((v) => Math.round(v));
  let hr: number[] | null = null;
  if (splits[0].hr != null) {
    const target = km.map((x) => at(x).hr as number);
    const start = (target[0] ?? 130) - 24;
    hr = smooth(target.map((v, i) => { const x = km[i]; const ramp = x < 0.8 ? start + (v - start) * (x / 0.8) : v; return ramp + (rand() - 0.5) * 3; }), 2).map((v) => Math.round(v));
  }
  const base = r.scene === "gyeongui" ? 24 : 9;
  const elev: number[] = [];
  let cum = base;
  for (const x of km) {
    const s = at(x);
    const frac = s.to > s.from ? (x - s.from) / (s.to - s.from) : 1;
    const before = splits.filter((q) => q.to <= s.from + 1e-9).reduce((sum, q) => sum + q.elev, base);
    cum = before + s.elev * Math.max(0, Math.min(1, frac));
    elev.push(+(cum + Math.sin(x * 9.1 + base) * 0.3).toFixed(1));
  }
  return { km, pace, hr, elev };
}

function buildDetail(r: RunEntry): RunDetail {
  const init = DETAILS[r.id];
  const splits = buildSplits(r, init);
  const total = toSec(r.time);
  const series = buildSeries(r, splits);
  // 정해 둔 심박 구간(지속주)은 5구간(169 위) 시간이 그래프에도 보이게, 템포 끝 무렵 약 0.2km 를 170 위로 올린다.
  if (init?.zones && series.hr && init.zones[4] > 0) {
    const peakTo = (init.target?.warm ?? 0) + (init.target?.main ?? 0);
    series.hr = series.hr.map((h, i) => (series.km[i] > peakTo - 0.2 && series.km[i] <= peakTo ? 170 + Math.round(2 * Math.sin((series.km[i] - peakTo) * 30) ** 2) : h));
  }
  const minutes = Math.ceil(total / 60);
  const rand = seeded(dayOf(r.date) * 31 + 7);
  const cad = r.cad;
  const perMinute = cad == null ? [] : Array.from({ length: minutes }, (_, i) => {
    const x = Math.min(r.km, ((i + 0.5) * 60) / (total / r.km));
    const s = splits.find((q) => x <= q.to + 1e-9) ?? splits[splits.length - 1];
    return Math.round((s.cad ?? cad) + (rand() - 0.5) * 4 - (i < 2 ? 6 - i * 3 : 0));
  });
  const cadence = cad == null ? null : { avg: cad, max: Math.max(...perMinute), stride: +((1000 / (total / r.km)) * 60 / cad).toFixed(2), perMinute };

  let zones: number[] | null = null;
  if (series.hr) {
    if (init?.zones) zones = [...init.zones];
    else {
      const raw = [0, 0, 0, 0, 0];
      series.hr.forEach((h, i) => { if (i === 0) return; const z = HR_ZONES.findIndex((zone) => h < zone.hi); raw[z] += series.pace[i] * 0.05; });
      const sum = raw.reduce((s, v) => s + v, 0);
      zones = raw.map((v) => Math.round((v / sum) * total));
      zones[zones.indexOf(Math.max(...zones))] += total - zones.reduce((s, v) => s + v, 0);
    }
  }

  let target: RunDetail["target"] = null;
  if (init?.target) {
    const t = init.target;
    const warmEnd = t.warm;
    const mainEnd = Math.min(r.km, +(t.warm + t.main).toFixed(2));
    const phases: Phase[] = [];
    if (warmEnd > 0) phases.push({ label: "워밍업", tone: "warm", km: warmEnd, sec: timeBetween(splits, 0, warmEnd) });
    phases.push({ label: t.label.replace(/ \d+분$/, ""), tone: "main", km: +(mainEnd - warmEnd).toFixed(2), sec: timeBetween(splits, warmEnd, mainEnd) });
    if (mainEnd < r.km - 0.01) phases.push({ label: "쿨다운", tone: "cool", km: +(r.km - mainEnd).toFixed(2), sec: timeBetween(splits, mainEnd, r.km) });
    const main = phases.find((p) => p.tone === "main")!;
    target = { label: t.label, range: `${clock(t.low)}~${clock(t.high)}`, low: t.low, high: t.high, actual: Math.round(main.sec / main.km), phases };
  }

  const fullSplits = splits.filter((s) => s.to - s.from > 0.99);
  const fastest = fullSplits.reduce((best, s) => (s.pace < best.pace ? s : best), fullSplits[0]);
  const mainPhase = target?.phases.find((p) => p.tone === "main");
  const mainHr = series.hr && mainPhase ? (() => {
    const from = target!.phases[0].tone === "warm" ? target!.phases[0].km : 0;
    const to = from + mainPhase.km;
    const values = series.hr!.filter((_, i) => series.km[i] >= from && series.km[i] <= to);
    return Math.round(values.reduce((s, v) => s + v, 0) / values.length);
  })() : null;

  const shoe = SHOES[r.shoe];
  const sameShoe = LOG_RUNS.filter((q) => q.shoe === r.shoe);
  const later = sameShoe.filter((q) => dayOf(q.date) > dayOf(r.date)).reduce((s, q) => s + q.km, 0);
  const index = DETAIL_RUNS.indexOf(r);
  const neighbour = (q?: RunEntry) => (q?.detail ? { slug: q.detail, label: `${shortDate(q.date)} ${q.name}` } : null);

  return {
    slug: r.detail!,
    run: r,
    path: routeOf(r.id),
    title: init?.title ?? r.name,
    planName: r.plan ? `10K 50분 깨기 · ${PLAN_WEEK(r.date)}주차` : null,
    chip: init?.chip ?? { text: "자유 달리기", tone: "line" },
    splits,
    series,
    cadence,
    hrMax: series.hr ? Math.max(...series.hr) : null,
    zones,
    target,
    kcal: init?.kcal ?? Math.round(r.km * 60),
    xp: Math.round(r.km * 10),
    weather: { ...(init?.weather ?? { temp: 5, wind: "바람 약함", humidity: 55, sky: "맑음", score: 75, pm: "보통" }), feel: r.feel },
    shoe: { name: shoe.name, since: shoe.since, max: shoe.max, after: Math.round(shoe.now - later), runs: (r.shoe === "daily" ? 94 : 6) - sameShoe.filter((q) => dayOf(q.date) > dayOf(r.date)).length, add: r.km },
    coach: { text: init?.coach ?? "", fastest: { label: `${fastest.label}km`, pace: fastest.pace }, mainHr, mainLabel: mainPhase ? `${mainPhase.label} 구간 심박` : "평균 심박", next: init?.next ?? { date: r.date, name: "" } },
    robom: r.src === "merged" ? init?.robom ?? null : null,
    prev: neighbour(DETAIL_RUNS[index - 1]),
    older: neighbour(DETAIL_RUNS[index + 1]),
  };
}

/** 상세가 있는 기록(최근 8개). 새것이 먼저. */
export const DETAIL_RUNS = LOG_RUNS.filter((r) => r.detail);
const DETAIL_CACHE = new Map<string, RunDetail>();
export function getRunDetail(slug: string): RunDetail | null {
  const r = DETAIL_RUNS.find((q) => q.detail === slug);
  if (!r) return null;
  if (!DETAIL_CACHE.has(slug)) DETAIL_CACHE.set(slug, buildDetail(r));
  return DETAIL_CACHE.get(slug)!;
}
export const DETAIL_SLUGS = DETAIL_RUNS.map((r) => r.detail!);

// ── 미리 보기 시계로 민 기록 보기 ──
/** 한 해(year)의 칸 번호 도구: 1월 1일 = 0. 지난해 날은 음수 칸이 된다. */
export function yearFrame(year: number) {
  const base = dayNumber(`${year}-01-01`);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const cum = lengths.reduce<number[]>((list, length) => [...list, list[list.length - 1] + length], [0]);
  const isoOfDay = (day: number) => isoPlus(`${year}-01-01`, day);
  return {
    year,
    /** 달마다 첫 칸(13개, 마지막은 해 길이). */
    cum,
    dayOf: (iso: string) => dayNumber(iso) - base,
    isoOfDay,
    monthDayOf: (day: number): [number, number] => { const iso = isoOfDay(day); return [+iso.slice(5, 7), +iso.slice(8, 10)]; },
    /** 요일 번호(월 = 0) */
    weekdayOf: (day: number) => dowOf(isoOfDay(day)),
  };
}
export type YearFrame = ReturnType<typeof yearFrame>;

/** 그날의 기록 보기. 날짜는 미리 보기 시계로 민 날짜이고, 막대·달력·요약·목록이 모두 LOG_ALL 한 벌에서 나온다. */
function buildLogView(pc: PreviewClock) {
  const frame = yearFrame(+pc.today.slice(0, 4));
  const todayDay = frame.dayOf(pc.today);
  const entries: LogEntry[] = LOG_ALL.map((entry) => ({ ...entry, date: pc.at(entry.date) }));
  const runs = entries.filter((entry): entry is RunEntry => entry.kind === "run");
  const daily = Array.from({ length: todayDay + 1 }, () => 0);
  const gymFlags = Array.from({ length: todayDay + 1 }, () => "0");
  for (const entry of entries) {
    const day = frame.dayOf(entry.date);
    if (day < 0 || day > todayDay) continue;
    if (entry.kind === "run") daily[day] = +(daily[day] + entry.km).toFixed(1);
    else gymFlags[day] = "1";
  }
  const dailyGym = gymFlags.join("");
  const statsCache = new Map<string, MonthStats>();
  /** 그달("2026-09") 합계. 이번 달이면 오늘까지. */
  const monthStats = (key: string): MonthStats => {
    const hit = statsCache.get(key);
    if (hit) return hit;
    const inMonth = runs.filter((r) => r.date.startsWith(key));
    const sec = inMonth.reduce((s, r) => s + toSec(r.time), 0);
    const types = { easy: 0, tempo: 0, long: 0, recovery: 0, test: 0 } as Record<RunType, number>;
    for (const r of inMonth) types[r.type] += 1;
    const stats: MonthStats = {
      key, m: +key.slice(5, 7), km: inMonth.reduce((s, r) => s + r.km, 0), runs: inMonth.length,
      gyms: entries.filter((e) => e.kind === "gym" && e.date.startsWith(key)).length, sec, time: clock(sec), pace: paceOf(inMonth), types,
    };
    statsCache.set(key, stats);
    return stats;
  };
  const monthKey = pc.today.slice(0, 7);
  const prevFirst = isoPlus(`${monthKey}-01`, -1).slice(0, 7);
  const yearRuns = runs.filter((r) => r.date.startsWith(String(frame.year)));
  const yearSec = yearRuns.reduce((s, r) => s + toSec(r.time), 0);
  const month = monthStats(monthKey);
  const prev = monthStats(prevFirst);
  const summary = {
    month: { m: month.m, km: month.km, runs: month.runs, gyms: month.gyms, time: month.time, pace: month.pace },
    prev: { m: prev.m, km: prev.km, runs: prev.runs, pace: prev.pace },
    year: { year: frame.year, km: yearRuns.reduce((s, r) => s + r.km, 0), runs: yearRuns.length, hours: Math.round(yearSec / 3600) },
  };
  /** 이야기 칸 번호 → 화면 날짜 글자 */
  const shownIso = (storyDay: number) => pc.at(isoPlus("2026-01-01", storyDay));
  return {
    clock: pc,
    /** 진짜 오늘의 해 칸 도구와 그 해 날마다 기록(오늘까지). */
    frame,
    todayDay,
    daily,
    dailyGym,
    /** 날짜를 민 기록(새것이 먼저). 정렬·주 묶음은 LOG_ENTRIES(이야기 날짜)로 한다 — 같은 id. */
    entries,
    runs,
    summary,
    monthStats,
    /** 이번 달·지난달("2026-12") */
    monthKey,
    prevMonthKey: prevFirst,
    /** 이야기 날짜 → 민 날짜 "12.4" */
    shortDate: (storyIso: string) => shortDate(pc.at(storyIso)),
    /** 이야기 날짜 → 민 날짜 "2026년 12월 4일 금요일" */
    fullDate: (storyIso: string) => { const iso = pc.at(storyIso); return `${iso.slice(0, 4)}년 ${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일 ${WEEKDAYS[dowOf(iso)]}요일`; },
    /** 이야기 칸 번호 → 민 [월, 일] */
    monthDayOf: (storyDay: number): [number, number] => { const iso = shownIso(storyDay); return [+iso.slice(5, 7), +iso.slice(8, 10)]; },
    /** 이야기 칸 번호 → 민 날짜의 요일 이름 */
    weekdayName: (storyDay: number) => WEEKDAYS[dowOf(shownIso(storyDay))],
    /** 이야기 칸 번호 → "12월 4일 금" */
    dateLabel: (storyDay: number) => { const iso = shownIso(storyDay); return `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일 ${WEEKDAYS[dowOf(iso)]}`; },
    /** 이야기 날짜의 민 달("2026-12") */
    monthKeyOf: (storyIso: string) => pc.at(storyIso).slice(0, 7),
    /** 기록 상세(날짜만 민 것). */
    detail: (slug: string) => { const detail = getRunDetail(slug); return detail ? shiftDetail(detail, pc) : null; },
  };
}

/** 기록 상세의 날짜(달린 날·다음 훈련·앞뒤 기록 이름)를 민다. 모양(구간·심박)은 이야기 날짜로 정해 그대로다. */
export function shiftDetail(detail: RunDetail, pc: PreviewClock): RunDetail {
  if (!pc.offset) return detail;
  const relabel = (link: RunDetail["prev"]) => { if (!link) return null; const run = DETAIL_RUNS.find((q) => q.detail === link.slug); return run ? { slug: link.slug, label: `${shortDate(pc.at(run.date))} ${run.name}` } : link; };
  return { ...detail, run: { ...detail.run, date: pc.at(detail.run.date) }, coach: { ...detail.coach, next: { ...detail.coach.next, date: pc.at(detail.coach.next.date) } }, prev: relabel(detail.prev), older: relabel(detail.older) };
}

const VIEW_CACHE = new Map<number, ReturnType<typeof buildLogView>>();
export function logView(pc: PreviewClock) {
  let view = VIEW_CACHE.get(pc.offset);
  if (!view) { view = buildLogView(pc); VIEW_CACHE.set(pc.offset, view); }
  return view;
}
export type LogView = ReturnType<typeof logView>;

/** 이야기 날(12/6) 그대로의 요약(시험·보드 숫자 확인용). */
export const LOG_SUMMARY = logView(previewClock()).summary;
