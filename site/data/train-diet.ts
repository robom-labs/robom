// 훈련 › 식단 탭 자료(보드 PcTrain 식단·Diet). 미리 보기 러너 피리의 롱런 날 하루.
// 열량은 흔한 1인분 기준 어림값이라 "약"을 붙여 보여 준다. 회복 기준은 체중에서 계산한다(아래 출처 주석).
import { previewRunner, previewWeek } from "./preview-runner";
import type { PreviewClock } from "../lib/preview-clock";

/** 미리 보기 러너의 체중(보드 예시 "52kg 기준"). */
export const DIET_WEIGHT_KG = 52;

export type Meal = { id: string; at: string; name: string; when: string; tone: "gold" | "coral" | "green" | "blue"; options: { items: string[]; kcal: number; carb: number }[] };

export const LONG_RUN_DAY = {
  title: `${previewRunner.plan.todaySession.name} ${previewRunner.plan.todaySession.minutes}분 날`,
  run: "4:10~5:40",
  meals: [
    { id: "pre", at: "1:00", name: "롱런 전 식사", when: "3시간 전", tone: "gold", options: [
      { items: ["흰쌀밥 1공기", "계란후라이", "바나나 1개"], kcal: 480, carb: 70 },
      { items: ["토스트 2장", "꿀 1숟갈", "바나나 1개"], kcal: 450, carb: 75 }] },
    { id: "mid", at: "4:10", name: "달리는 중", when: "45분 · 75분에", tone: "coral", options: [
      { items: ["꿀물 200ml"], kcal: 60, carb: 100 },
      { items: ["바나나 반 개"], kcal: 50, carb: 95 }] },
    { id: "post", at: "5:40", name: "롱런 뒤 간식", when: "30분 안", tone: "green", options: [
      { items: ["초코우유 1팩", "김밥 1줄"], kcal: 520, carb: 65 },
      { items: ["요거트·베리", "바나나 1개"], kcal: 330, carb: 70 },
      { items: ["카스텔라", "백설기"], kcal: 410, carb: 80 }] },
    { id: "dinner", at: "7:00", name: "저녁", when: "회복", tone: "blue", options: [
      { items: ["연어 구이", "잡곡밥", "미역국", "샐러드"], kcal: 680, carb: 50 },
      { items: ["닭가슴살", "잡곡밥", "두부", "샐러드"], kcal: 610, carb: 50 }] },
  ] as Meal[],
};

/** 이번 주 식단 흐름: 플랜의 훈련에 맞춰 무엇을 챙길지. 요일 이름은 미리 보기 시계로 민 날짜(previewWeek). */
export const weekFocus = (clock: PreviewClock) => previewWeek(clock).map((day) => {
  const t = day.title;
  const focus = /헬스/.test(t) ? "단백질" : /롱런/.test(t) ? "탄수 많이" : /템포|인터벌|반복/.test(t) ? "탄수 더" : /회복/.test(t) ? "회복" : /쉼/.test(t) ? "평소" : "평소";
  return { day: day.day, title: t, short: t.replace(/(이지|템포|회복)런/, "$1").replace(/(\d+)분$/, "$1"), focus, today: day.state === "today" };
});

// 회복 기준(체중 52kg). 단백질 1.2~1.6g/kg(지구력 운동 선수 권장 범위), 땀으로 1kg 빠지면 물 1~1.5L,
// 철분 14mg(한국인 영양소 섭취기준 19~49세 여성 권장량), 잠 7~9시간(성인 권장).
const kg = DIET_WEIGHT_KG;
export const RECOVERY_BASICS: readonly { name: string; when: string; value: string; unit: string }[] = [
  { name: "단백질", when: "하루", value: `${Math.round(kg * 1.2)}~${Math.round(kg * 1.6)}`, unit: "g" },
  { name: "회복 간식", when: "달린 뒤", value: "30", unit: "분 안" },
  { name: "물", when: "1kg 빠지면", value: "1~1.5", unit: "L" },
  { name: "철분", when: "하루", value: "14", unit: "mg" },
  { name: "잠", when: "롱런 날", value: "7~9", unit: "시간" },
];

/** 대회 3일 전부터 탄수 채우기(프리미엄 · 잠김). 체중 1kg에 7~8g. */
export const CARB_LOAD = [
  { label: "D-3", note: "밥 한 공기 더", grams: Math.round(kg * 7) },
  { label: "D-2", note: "국수 · 떡", grams: Math.round(kg * 8) },
  { label: "D-1", note: "익숙한 저녁 일찍", grams: Math.round(kg * 8) },
];
