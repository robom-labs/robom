// 출발선 장면 고르기(PLAN_543). 앱의 여는 화면(robom/ui/startScene.ts)과 같은 규칙: 계절과 아침, 저녁.
export type StartScene = "winter_am" | "winter_pm" | "spring_am" | "spring_pm" | "summer_am" | "summer_pm" | "autumn_am" | "autumn_pm";

/** 겨울 12~2월, 봄 3~5월, 여름 6~8월, 가을 9~11월. 새벽 4시부터 해 질 때까지는 아침 장면. */
export function startSceneOf(now: Date): StartScene {
  const m = now.getMonth();
  const season = m === 11 || m < 2 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn";
  const dusk = season === "summer" ? 19 : season === "winter" ? 17 : 18;
  const h = now.getHours();
  return `${season}_${h >= 4 && h < dusk ? "am" : "pm"}`;
}

/** 하늘이 밝은 장면(위쪽 로고를 어둡게). */
export const LIGHT_SKY: readonly StartScene[] = ["spring_am", "summer_am", "autumn_am"];
