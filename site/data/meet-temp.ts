// 러닝 온도(매너 온도, 24판 §15-12). 기록(원장)의 사건들로 지금 온도를 계산하는 순수 함수.
// 서버도 같은 규칙을 쓴다. 이 파일은 다른 모듈을 부르지 않는다(시험에서 node 로 바로 읽는다).

export const TEMP_START = 36.5;
export const TEMP_MIN = 0;
export const TEMP_MAX = 99;
/** 하루에 오를 수 있는 합계. */
export const DAILY_GAIN_CAP = 0.6;
/** 같은 사람에게서 받은 칭찬은 이 날수 안에 1번만 센다. */
export const PRAISE_WINDOW_DAYS = 30;
/** 이만큼 활동이 없으면 36.5° 쪽으로 돌아가기 시작한다(3개월). */
export const IDLE_DAYS = 90;
/** 돌아가는 속도: 30일마다 0.1. */
export const DRIFT_STEP = 0.1;
export const DRIFT_EVERY_DAYS = 30;

export type TempEventKind =
  | "attend" | "host_ok" | "praise" | "crew_month"
  | "noshow" | "late_cancel" | "report_light" | "report_heavy" | "report_severe" | "kicked";

export const TEMP_DELTAS: Record<TempEventKind, number> = {
  attend: 0.2, // 정모 참석 완료(출석 확인)
  host_ok: 0.3, // 정모 열고 잘 끝냄(3명 이상 참석)
  praise: 0.1, // 함께 뛴 사람 칭찬 1개
  crew_month: 0.1, // 크루방 한 달 신고 없이 활동
  noshow: -1.0, // 정모 노쇼
  late_cancel: -0.3, // 출발 2시간 안 취소
  report_light: -1.0, // 신고 확정(가벼움)
  report_heavy: -2.0, // 신고 확정(무거움: 욕설·괴롭힘·연락처 요구·돈 요구)
  report_severe: -5.0, // 신고 확정(아주 무거움: 성희롱·위협)
  kicked: -0.5, // 방장 강퇴(신고 확정 동반 시만)
};

export const TEMP_LABELS: Record<TempEventKind | "drift", string> = {
  attend: "정모 참석",
  host_ok: "정모 열고 잘 끝냄",
  praise: "칭찬",
  crew_month: "크루방 한 달 활동",
  noshow: "노쇼",
  late_cancel: "늦은 취소",
  report_light: "신고 확정 · 가벼움",
  report_heavy: "신고 확정 · 무거움",
  report_severe: "신고 확정 · 아주 무거움",
  kicked: "방장 강퇴",
  drift: "쉬는 동안 36.5° 쪽으로",
};

/** date 는 "YYYY-MM-DD". praise 는 from(칭찬한 사람)이 있어야 한다. */
export type TempEvent = { date: string; kind: TempEventKind; from?: string };
export type Period = { from: string; to: string };
export type LedgerLine = { date: string; kind: TempEventKind | "drift"; delta: number; applied: number; note?: string; after: number };

const DAY = 86_400_000;
const dayNum = (iso: string) => Math.floor(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / DAY);
const isoOf = (num: number) => new Date(num * DAY).toISOString().slice(0, 10);
const round1 = (value: number) => Math.round(value * 10) / 10;
const clamp = (value: number) => Math.min(TEMP_MAX, Math.max(TEMP_MIN, value));

/**
 * 원장으로 온도를 계산한다. 규칙:
 * 36.5°에서 시작 · 하루 오름 합계 최대 +0.6 · 같은 사람 칭찬은 30일에 1번 · 제재 기간에는 오르지 않음(내림은 적용)
 * · 0°~99° · 90일 동안 사건이 없으면 그 뒤 30일마다 0.1씩 36.5° 쪽으로(넘어가지 않음).
 */
export function computeTemp(events: readonly TempEvent[], { today, sanctions = [] }: { today: string; sanctions?: readonly Period[] }) {
  const sorted = [...events].sort((a, b) => dayNum(a.date) - dayNum(b.date));
  const blocked = sanctions.map((period) => [dayNum(period.from), dayNum(period.to)] as const);
  const lines: LedgerLine[] = [];
  const gainedOn = new Map<number, number>();
  const lastPraise = new Map<string, number>();
  let value = TEMP_START;
  let lastActive: number | null = null;

  const drift = (until: number) => {
    if (lastActive === null) return;
    const start = lastActive + IDLE_DAYS;
    for (let step = 1; start + step * DRIFT_EVERY_DAYS <= until; step += 1) {
      if (value === TEMP_START) break;
      const before = value;
      value = round1(value > TEMP_START ? Math.max(TEMP_START, value - DRIFT_STEP) : Math.min(TEMP_START, value + DRIFT_STEP));
      lines.push({ date: isoOf(start + step * DRIFT_EVERY_DAYS), kind: "drift", delta: round1(value - before), applied: round1(value - before), after: value });
    }
  };

  for (const event of sorted) {
    const day = dayNum(event.date);
    drift(day);
    const delta = TEMP_DELTAS[event.kind];
    let applied = delta;
    let note: string | undefined;
    if (delta > 0) {
      if (blocked.some(([from, to]) => day >= from && day <= to)) { applied = 0; note = "제재 중 · 안 오름"; }
      else if (event.kind === "praise") {
        const key = event.from ?? "";
        const last = lastPraise.get(key);
        if (!key || (last !== undefined && day - last < PRAISE_WINDOW_DAYS)) { applied = 0; note = "같은 사람 칭찬 · 30일에 1번"; }
        else lastPraise.set(key, day);
      }
      if (applied > 0) {
        const used = gainedOn.get(day) ?? 0;
        const room = round1(Math.max(0, DAILY_GAIN_CAP - used));
        if (applied > room) { applied = room; note = "하루 최대 +0.6"; }
        gainedOn.set(day, round1(used + applied));
      }
    }
    const before = value;
    value = round1(clamp(value + applied));
    lines.push({ date: event.date, kind: event.kind, delta, applied: round1(value - before), note: note ?? (round1(value - before) !== round1(applied) ? "0°~99°" : undefined), after: value });
    lastActive = day;
  }
  drift(dayNum(today));
  return { value, lines };
}

/** 색 구간과 한 단어(파랑 ~35.9 조심 · 초록 36.0~37.9 보통 · 주황 38.0~41.9 따뜻 · 코랄 42.0~ 뜨거움). */
export function tempBand(value: number): { band: "blue" | "green" | "orange" | "coral"; word: "조심" | "보통" | "따뜻" | "뜨거움" } {
  if (value < 36) return { band: "blue", word: "조심" };
  if (value < 38) return { band: "green", word: "보통" };
  if (value < 42) return { band: "orange", word: "따뜻" };
  return { band: "coral", word: "뜨거움" };
}

/** 미리 보기 속 피리의 원장(지어낸 예시). 계산하면 38.2°가 된다. */
export const PREVIEW_LEDGER: TempEvent[] = [
  { date: "2026-09-06", kind: "attend" },
  { date: "2026-09-06", kind: "praise", from: "연남새벽" },
  { date: "2026-09-20", kind: "attend" },
  { date: "2026-09-20", kind: "praise", from: "연남새벽" },
  { date: "2026-10-11", kind: "attend" },
  { date: "2026-10-11", kind: "praise", from: "도화동곰" },
  { date: "2026-10-25", kind: "late_cancel" },
  { date: "2026-11-08", kind: "attend" },
  { date: "2026-11-08", kind: "host_ok" },
  { date: "2026-11-08", kind: "praise", from: "성산거북" },
  { date: "2026-11-08", kind: "praise", from: "합정페이서" },
  { date: "2026-11-22", kind: "attend" },
  { date: "2026-11-22", kind: "praise", from: "연남새벽" },
  { date: "2026-11-30", kind: "crew_month" },
  { date: "2026-12-03", kind: "attend" },
];
