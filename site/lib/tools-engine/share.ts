// 도구 값 ↔ 주소(?a=1&b=2). 주소 공유로 같은 결과가 나오게(⑨ 11b). 숫자 · 짧은 글만, 사람 정보는 넣지 않는다.
export type ToolState = Record<string, number | string>;

const KEY = /^[a-z][a-z0-9]{0,11}$/;

/** 값 → 주소 뒤 글자("km=10&t=3000"). 빈 값 · 이상한 열쇠는 뺀다. 열쇠 순서는 가나다(같은 값 = 같은 주소). */
export function encodeState(state: ToolState): string {
  return Object.keys(state)
    .filter((key) => KEY.test(key) && state[key] !== "" && state[key] != null && (typeof state[key] !== "number" || Number.isFinite(state[key])))
    .sort()
    .map((key) => `${key}=${encodeURIComponent(String(typeof state[key] === "number" ? Math.round((state[key] as number) * 1000) / 1000 : state[key]))}`)
    .join("&");
}

/** 주소 뒤 글자 → 값. shape 에 있는 열쇠만 받는다("n" = 숫자 · "s" = 글 40자까지). */
export function decodeState<K extends string>(query: string, shape: Record<K, "n" | "s">): Partial<Record<K, number | string>> {
  const out: Partial<Record<K, number | string>> = {};
  const params = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
  for (const key of Object.keys(shape) as K[]) {
    const raw = params.get(key);
    if (raw == null || raw === "") continue;
    if (shape[key] === "n") {
      const value = Number(raw);
      if (Number.isFinite(value)) out[key] = value;
    } else if (raw.length <= 40) out[key] = raw;
  }
  return out;
}

/** 기본값 모양 → 받는 칸 모양(숫자 칸은 "n", 글 칸은 "s"). */
export const shapeOf = <K extends string>(defaults: Record<K, number | string>) =>
  Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, typeof value === "number" ? "n" : "s"])) as Record<K, "n" | "s">;

/** 기기에 기억한 글(JSON) → 아는 칸만(숫자는 숫자, 글은 40자까지). 깨진 글이면 {}. */
export function readStoredState<K extends string>(raw: string | null | undefined, shape: Record<K, "n" | "s">): Partial<Record<K, number | string>> {
  if (!raw) return {};
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return {}; }
  if (!data || typeof data !== "object") return {};
  const out: Partial<Record<K, number | string>> = {};
  for (const key of Object.keys(shape) as K[]) {
    const value = (data as Record<string, unknown>)[key];
    if (shape[key] === "n" ? typeof value === "number" && Number.isFinite(value) : typeof value === "string" && value.length <= 40) out[key] = value as number | string;
  }
  return out;
}

/** 열 때 값: 기본 < 기기에 기억한 값 < 주소(받은 링크) 차례. 주소는 share 칸만 읽는다(몸 값은 주소로 안 받음). */
export function startState<T extends ToolState>(defaults: T, stored: Partial<T>, query: string, share: readonly (keyof T & string)[]): T {
  const shape = shapeOf(defaults);
  const fromUrl = decodeState(query, Object.fromEntries(share.map((key) => [key, shape[key]])) as Record<string, "n" | "s">);
  return { ...defaults, ...stored, ...fromUrl } as T;
}

/** 공유 주소 뒤 글(share 칸만). */
export const shareQuery = <T extends ToolState>(values: T, share: readonly (keyof T & string)[]) => encodeState(Object.fromEntries(share.map((key) => [key, values[key]])));
