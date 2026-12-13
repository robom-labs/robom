// 인증 카드 숫자 표기 한 벌(REVISION_v24 §63-A ⑤): 페이스 5'32" · 시간 4:35 / 1:02:10 · 카드 거리 소수 둘째(5.21) · 제목 소수 첫째(5.2).
// 앱 · 사이트 · 카드 · 시안이 같은 글자를 내도록 여기 하나만 써요. 시계를 읽지 않아요.

const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"];

/** 카드 거리: 소수 둘째 자리(5.21). 숫자가 아니거나 음수면 빈 글자. */
export function kmCardText(km: number): string {
  return Number.isFinite(km) && km >= 0 ? km.toFixed(2) : "";
}

/** 제목 거리: 소수 첫째 자리(5.2). */
export function kmTitleText(km: number): string {
  return Number.isFinite(km) && km >= 0 ? km.toFixed(1) : "";
}

/** 페이스(초/km) → 5'32". 0 · 음수 · 숫자 아님 → 빈 글자. */
export function paceText(secPerKm: number): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return "";
  const total = Math.round(secPerKm);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}'${String(s).padStart(2, "0")}"`;
}

/** 시간(초) → 4:35 · 1:02:10(한 시간부터 시:분:초). */
export function timeText(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "";
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** 제목용 시간: 30분 · 1시간 · 1시간 30분(분 단위 반올림 · 최소 1분). */
export function minutesText(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "";
  const minutes = Math.max(1, Math.round(sec / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

/** "YYYY-MM-DD" → [해, 달, 날]. 달력에 없는 날이면 null. */
export function parseDay(date: string): [number, number, number] | null {
  const match = typeof date === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(date) : null;
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return [y, m, d];
}

/** 한국 요일 한 글자(달린 날 기준 · 시간대와 상관없음). 이상한 날짜면 빈 글자. */
export function weekdayKo(date: string): string {
  const day = parseDay(date);
  return day ? WEEKDAYS_KO[new Date(Date.UTC(day[0], day[1] - 1, day[2])).getUTCDay()] : "";
}

/** 제목 날짜: "2026-12-12" → "12/12 토". 이상한 날짜면 빈 글자. */
export function dayText(date: string): string {
  const day = parseDay(date);
  return day ? `${day[1]}/${day[2]} ${weekdayKo(date)}` : "";
}
