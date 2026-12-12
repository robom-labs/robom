// 횟수 동작의 1회 시간(초) — 한 곳(⑱-17 · 앱 방 12-12 요청).
// 루틴 짐작 시간(data/moves/routines) · 웹 진행 타이머(lib/sequence) · 앱으로 보내는 하루 글(lib/blocks/bridge repSec)이 모두 이 값을 써요.
// 동작 사전의 dose.tempoSec 가 있으면 그 값, 없으면 3초(헬스 루틴도 3초). 양쪽 동작은 이 시간이 한쪽마다(왼 · 오른 따로) 들어요.
export const DEFAULT_TEMPO_SEC = 3;
/** 거리 드릴(A 스킵 20m 등): 1m = 1초로 셈. */
export const SEC_PER_METER = 1;

/** 1회 시간(초): 동작 값이 없거나 이상하면 기본값. */
export function repSec(tempoSec?: number | null): number {
  return typeof tempoSec === "number" && Number.isFinite(tempoSec) && tempoSec > 0 ? tempoSec : DEFAULT_TEMPO_SEC;
}

/** 횟수 × 1회 시간(초) — 한쪽 기준. */
export const repWorkSec = (reps: number, tempoSec?: number | null) => reps * repSec(tempoSec);
