// 대회 접수 알림 · 내 대회의 숨은 기술 천장(㉒). 화면에 숫자 · 막대 · "남은 n개"를 보여 주지 않는다.
// 천장은 고장 · 저장 칸 폭주를 막는 값이다: 서버 limit_for('race_alerts' · 'my_races') 가 스위치 launch.free_open 에서 주는 값과 같다.
// 서버가 숫자를 주면 그 숫자를 따르고(닿았을 때 그 숫자로 한 줄), 주지 않거나 무제한(null)이면 이 천장을 쓴다.

/** 대회 접수 알림 천장(서버 race_alerts 의 ㉒ 값). */
export const RACE_ALERT_CAP = 30;
/** 내 대회 천장(서버 my_races 의 ㉒ 값). 지금 웹은 내 대회를 하나만 기억하므로 닿지 않는다. */
export const MY_RACE_CAP = 100;

/** 서버가 준 한도(0 이상 정수)가 있으면 그것, 없으면(undefined · null = 무제한 · 이상한 값) 숨은 천장. */
export function capFrom(server: number | null | undefined, cap: number): number {
  return typeof server === "number" && Number.isInteger(server) && server >= 0 ? server : cap;
}

export const raceAlertLimit = (server?: number | null) => capFrom(server, RACE_ALERT_CAP);
export const myRaceLimit = (server?: number | null) => capFrom(server, MY_RACE_CAP);

/** 알림을 하나 더 켤 수 있는지. 닿았으면 그 한도 숫자, 아니면 null. */
export function raceAlertFull(count: number, server?: number | null): number | null {
  const limit = raceAlertLimit(server);
  return count >= limit ? limit : null;
}

/** 한도에 닿았을 때만 쓰는 한 줄(숫자는 서버 값 또는 천장). */
export const raceAlertLimitText = (limit: number) => `알림은 ${limit}개까지 켤 수 있어요`;
