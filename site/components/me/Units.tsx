"use client";
// 내 정보 숫자에 설정 › 표시(km/마일·1km당/시속)를 입힌다(12/9 급한 것 5 · lib/prefs/display 한 창구).
// 서버에서 그린 칸(MeScreen)도 이 작은 조각만 브라우저에서 바뀐다. km 설정이면 적어 둔 글(쉼표·소수점) 그대로.
import { useUnits } from "@/lib/prefs/display";

const MILE_KM = 1.609344;

/** km 숫자 → 화면 숫자. km 이면 적어 둔 글 그대로, 마일이면 바꿔서(소수가 있던 값은 한 자리, 1,000 넘으면 쉼표). */
export function distValue(km: number, text: string | undefined, mile: boolean) {
  if (!mile) return text ?? km.toLocaleString("ko-KR");
  const v = km / MILE_KM;
  const decimals = text ? text.includes(".") : !Number.isInteger(km);
  return decimals ? v.toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : Math.round(v).toLocaleString("ko-KR");
}

export function useDist() {
  const u = useUnits();
  const mile = u.prefs.unit === "mile";
  return { mile, unit: mile ? "mi" : "km", value: (km: number, text?: string) => distValue(km, text, mile) };
}

/** 거리 숫자만 */
export function DistNum({ km, text }: { km: number; text?: string }) {
  return <>{useDist().value(km, text)}</>;
}

/** 거리 단위만(km · mi) */
export function DistUnit() {
  return <>{useDist().unit}</>;
}

/** 페이스 숫자만("5:13" → 마일이면 "8:24", 시속이면 "11.5") */
export function PaceNum({ text }: { text: string }) {
  return <>{useUnits().pace(text).value}</>;
}

/** 페이스 단위만(/km · /mi · km/h · mph) */
export function PaceUnit({ text = "5:00" }: { text?: string }) {
  return <>{useUnits().pace(text).unit}</>;
}
