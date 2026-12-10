// 도구 계산 결과의 공통 모양: 값 또는 오류 한 줄(⑨ 11b "틀린 입력에 오류 한 줄").
export type Fail = { ok: false; error: string };
export type Ok<T> = { ok: true } & T;
export type Result<T> = Ok<T> | Fail;
export const fail = (error: string): Fail => ({ ok: false, error });
export const ok = <T extends object>(value: T): Ok<T> => ({ ok: true, ...value });
export const num = (value: unknown, lo: number, hi: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= lo && value <= hi;

/** 도구가 같이 쓰는 범위. */
export const LIMIT = { km: [0.1, 100], pace: [120, 900], sec: [10, 24 * 3600 * 2] } as const;
export const MILE_KM = 1.609344;
