// 날씨 · 몸 묶음(⑥-4): 더위 보정 페이스 · 수분 · 땀 손실 · 칼로리. (나이 · 성별 보정은 보정표를 쓰는 조건을 확인한 뒤 — registry.ts 참고)
import { dewPoint, heatAdjustedPace, heatSlowdownPct } from "@/lib/insights/heat";
import { LIMIT, fail, num, ok, type Result } from "./result";

/** 더위 보정 페이스: 기온 + 이슬점(또는 습도) 표. tooHot = 표 밖(기록 욕심 내지 않기). */
export function heatPace(pace: number, tempC: number, wet: { dewC?: number | null; humidity?: number | null }): Result<{ pace: number; slowPct: number; dewC: number; tooHot: boolean }> {
  if (!num(pace, ...LIMIT.pace)) return fail("페이스는 2:00~15:00");
  if (!num(tempC, -30, 50)) return fail("기온은 −30~50℃");
  if (wet.dewC == null && wet.humidity == null) return fail("습도나 이슬점을 넣어 주세요");
  if (wet.dewC != null && !num(wet.dewC, -40, tempC)) return fail("이슬점은 기온보다 높을 수 없어요");
  if (wet.dewC == null && !num(wet.humidity, 1, 100)) return fail("습도는 1~100%");
  const dewC = wet.dewC ?? dewPoint(tempC, wet.humidity!);
  const table = heatSlowdownPct(tempC, dewC);
  return ok({ pace: heatAdjustedPace(pace, tempC, dewC), slowPct: table ?? 10, dewC, tooHot: table == null });
}

/** 수분 · 땀 손실: (달리기 전 몸무게 − 뒤 몸무게 + 마신 물) ÷ 시간. drinkPerHour = 다음에 시간당 마실 양(땀의 60~80%). */
export function sweatRate(beforeKg: number, afterKg: number, drankL: number, minutes: number): Result<{ lossL: number; perHourL: number; lossPct: number; drinkPerHourL: [number, number] }> {
  if (!num(beforeKg, 30, 200) || !num(afterKg, 30, 200)) return fail("몸무게는 30~200kg");
  if (!num(drankL, 0, 10)) return fail("마신 물은 0~10L");
  if (!num(minutes, 10, 1440)) return fail("달린 시간은 10분 이상");
  const lossL = beforeKg - afterKg + drankL;
  if (lossL < 0) return fail("달린 뒤 몸무게가 더 늘었어요. 다시 확인해 주세요");
  const perHourL = lossL / (minutes / 60);
  if (perHourL > 4) return fail("땀이 시간당 4L를 넘어요. 다시 확인해 주세요");
  return ok({ lossL, perHourL, lossPct: ((beforeKg - afterKg) / beforeKg) * 100, drinkPerHourL: [perHourL * 0.6, perHourL * 0.8] as [number, number] });
}

/** 칼로리: 약 1kcal/kg/km. */
export function calories(weightKg: number, km: number): Result<{ kcal: number }> {
  if (!num(weightKg, 30, 200)) return fail("몸무게는 30~200kg");
  if (!num(km, 0.1, 200)) return fail("거리는 0.1~200km");
  return ok({ kcal: Math.round(weightKg * km) });
}
