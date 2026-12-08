// 훈련 › 식단 탭 자료(REVISION §50 8절, 보드 PcTrain25Diet). 하루 시간표는 규칙으로 정한다:
//   · 달리기 시각: 설정 → 없으면 오늘 화면 1등 시간 → 없으면 저녁 7시(미리 보기에는 설정이 없어 저녁 7시, 칩으로 바꿔 볼 수 있다)
//   · 밥 세 번: 일어나고 30분 뒤 · 12:30 · 19:00. 달리기 3시간 안에 걸리는 밥은 1시간까지 앞당기고, 안 되면 끝난 뒤로
//   · 마지막 밥과 달리기 사이가 2시간 넘으면 1시간 전 간식, 4시간 넘으면 3시간 전 간식도. 달리기 전 밥이 없으면 작은 간식(일어나 45분 안이면 물만)
//   · 75분 넘는 달리기만 달리는 중 간식(45분에, 그 뒤 30분마다)
//   · 달린 뒤 30분 안 회복 간식. 다음 밥이 1시간 안이면 그 밥이 회복 식사. 밤 9시 뒤 밥은 가볍게(죽·두부·우유), 밤 9시 뒤 간식은 없음
//   · 15분 단위. 쉬는 날은 밥 세 번 + 오후 3시 간식 한 번
// 열량은 흔한 1인분 기준 어림값이라 "약"을 붙여 보여 준다. 회복 기준은 체중에서 계산한다(아래 출처 주석).
// 음식은 글로만 보여 준다(남의 사진을 쓰지 않는다).
import { previewRunner } from "./preview-runner";
import type { PreviewClock } from "../lib/preview-clock";
import { dowOf, isoPlus } from "../lib/preview-clock";

/** 미리 보기 러너의 체중(보드 예시 "52kg 기준"). */
export const DIET_WEIGHT_KG = 52;
const WAKE = 7 * 60;
const r15 = (minute: number) => Math.round(minute / 15) * 15;
export const clockText = (minute: number) => {
  const h = Math.floor(minute / 60) % 24;
  return { ap: h < 12 ? "오전" : "오후", hm: `${h % 12 === 0 ? 12 : h % 12}:${String(minute % 60).padStart(2, "0")}` };
};
const hoursText = (gap: number) => `${Math.floor(gap / 60)}시간${gap % 60 >= 30 ? " 반" : ""}`;

// ── 이번 주(일~토): 플랜의 하루 → 식단의 하루 ──
export type DayKind = "run" | "gym" | "rest";
export type Focus = "평소" | "탄수 많이" | "탄수 조금 더" | "단백질";
export type DietDay = { iso: string; dow: number; name: string; kind: DayKind; minutes: number; focus: Focus; today: boolean };
const KIND: Record<string, { name: string; kind: DayKind; minutes: number; focus: Focus }> = {
  long: { name: "롱런 90분", kind: "run", minutes: 90, focus: "탄수 많이" },
  "long*": { name: "롱런 100분", kind: "run", minutes: 100, focus: "탄수 많이" },
  easy: { name: "이지런 40분", kind: "run", minutes: 40, focus: "평소" },
  "easy+gymB": { name: "이지런 40분 · 헬스 B", kind: "run", minutes: 40, focus: "단백질" },
  tempo: { name: "템포런 35분", kind: "run", minutes: 35, focus: "탄수 조금 더" },
  interval: { name: "인터벌 1km × 5", kind: "run", minutes: 50, focus: "탄수 조금 더" },
  recovery: { name: "회복런 30분", kind: "run", minutes: 30, focus: "평소" },
  gymA: { name: "헬스 A 25분", kind: "gym", minutes: 25, focus: "단백질" },
  rest: { name: "쉬는 날", kind: "rest", minutes: 0, focus: "평소" },
  moved: { name: "쉬는 날 (롱런 옮김)", kind: "rest", minutes: 0, focus: "탄수 조금 더" },
};
/** 이야기 속 13일(11/30 월 ~ 12/12 토, 12/6 이 오늘). 오늘을 담은 일~토 칸은 늘 이 안에 든다. */
const STORY = [...previewRunner.plan2.thisWeek, ...previewRunner.plan2.nextWeek.slice(0, 6)];
const STORY_START = "2026-11-30";

/** 오늘을 담은 일~토 일곱 날. 회원(플랜 없음)은 모두 쉬는 날처럼 밥 세 번 + 간식. */
export function dietWeek(clock: PreviewClock, member: boolean): DietDay[] {
  const today = clock.today;
  const sunday = isoPlus(today, -((dowOf(today) + 1) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const iso = isoPlus(sunday, index);
    const storyIndex = Math.round((Date.parse(isoPlus(iso, -clock.offset)) - Date.parse(STORY_START)) / 86_400_000);
    const key = member ? "rest" : STORY[storyIndex] ?? "rest";
    const info = KIND[key] ?? KIND.rest;
    return { iso, dow: index, ...info, name: member ? "플랜 없음" : info.name, today: iso === today };
  });
}

// ── 하루 시간표 ──
export type Row =
  | { t: number; type: "meal"; name: string; menu: string; kcal: number; why: string; items: string[] }
  | { t: number; type: "snack"; name: string; menu: string; why: string; items: string[] }
  | { t: number; type: "run" | "gym"; name: string; menu: string; drops: string[] };
type Menu = { menu: string; kcal: number; items: string[] };
const MENUS = {
  breakfast: { menu: "토스트 · 달걀 프라이 · 요거트", kcal: 450, items: ["식빵", "달걀", "요거트"] },
  lunchCarb: { menu: "흰쌀밥 넉넉히 · 닭가슴살 · 미역국", kcal: 700, items: ["쌀", "닭가슴살", "미역"] },
  lunch: { menu: "잡곡밥 · 두부조림 · 나물", kcal: 600, items: ["잡곡", "두부", "나물"] },
  dinnerProtein: { menu: "잡곡밥 · 닭가슴살 · 샐러드", kcal: 620, items: ["잡곡", "닭가슴살", "샐러드 채소"] },
  dinner: { menu: "잡곡밥 · 연어구이 · 샐러드", kcal: 620, items: ["잡곡", "연어", "샐러드 채소"] },
  recovery: { menu: "흰쌀밥 · 닭백숙 · 김치", kcal: 680, items: ["쌀", "닭 한 마리"] },
  lateLight: { menu: "죽 · 두부 · 우유 (늦은 시간이라 가볍게)", kcal: 450, items: ["쌀", "두부", "우유"] },
} satisfies Record<string, Menu>;
const SNACKS = {
  pre: { menu: "바나나 1개", items: ["바나나"] },
  preEarly: { menu: "바나나 1개 · 물 한 컵", items: ["바나나"] },
  preSmall: { menu: "바나나 반 개 · 물 한 컵", items: ["바나나"] },
  water: { menu: "물 한 컵 (바로 나가면 물만)", items: [] },
  three: { menu: "김밥 반 줄", items: ["김밥 재료"] },
  recRun: { menu: "초코우유 1팩", items: ["초코우유"] },
  recGym: { menu: "그릭요거트 · 바나나", items: ["요거트", "바나나"] },
  rest: { menu: "요거트 · 견과 한 줌", items: ["요거트", "견과"] },
};

export function dayRows(day: DietDay, runAt: number): Row[] {
  const rows: Row[] = [];
  const carbDay = day.focus === "탄수 많이" || day.focus === "탄수 조금 더";
  const mealMenu: Record<string, Menu> = {
    아침: MENUS.breakfast,
    점심: carbDay ? MENUS.lunchCarb : MENUS.lunch,
    저녁: day.focus === "단백질" ? MENUS.dinnerProtein : MENUS.dinner,
  };
  const meal = (t: number, name: string, menu: Menu, why: string) => rows.push({ t: r15(t), type: "meal", name, menu: menu.menu, kcal: menu.kcal, why, items: menu.items });
  const snack = (t: number, name: string, s: { menu: string; items: string[] }, why: string) => rows.push({ t: r15(t), type: "snack", name, menu: s.menu, why, items: s.items });
  let base: { t: number; name: string; note?: string }[] = [{ t: WAKE + 30, name: "아침" }, { t: 12 * 60 + 30, name: "점심" }, { t: 19 * 60, name: "저녁" }];

  if (day.kind === "rest") {
    base.forEach((b) => meal(b.t, b.name, mealMenu[b.name], ""));
    snack(15 * 60, "오후 간식", SNACKS.rest, "쉬는 날은 간식 한 번");
    return rows.sort((a, b) => a.t - b.t);
  }

  const end = runAt + day.minutes;
  const isRun = day.kind === "run";
  const act = isRun ? "달리기" : "운동";
  // 달리기 3시간 안에 걸리는 밥: 1시간까지 앞당기기, 안 되면 끝난 뒤로
  base = base.map((b) => {
    if (b.t > runAt - 180 && b.t < end) {
      if (b.t - 60 <= runAt - 180 && b.t - 60 >= WAKE + 30) return { t: runAt - 180, name: b.name, note: `${act} 3시간 전이라 1시간 앞당김` };
      return { t: Math.max(end + 30, b.t), name: b.name, note: `${act} 3시간 안에 걸려 끝난 뒤로 미룸` };
    }
    return b;
  });
  const before = base.filter((b) => b.t <= runAt - 180);
  const lastMeal = before.length ? before[before.length - 1].t : WAKE;
  const gap = runAt - lastMeal;
  if (!before.length) snack(Math.max(WAKE, runAt - 45), `${act} 전 간식`, runAt - WAKE < 45 ? SNACKS.water : SNACKS.preSmall, "아침밥은 끝난 뒤에 먹어요");
  if (before.length && gap > 240) snack(runAt - 180, "3시간 전 간식", SNACKS.three, `밥과 ${act} 사이가 ${hoursText(gap)} 비어서`);
  if (before.length && gap > 120) snack(Math.max(WAKE, runAt - 60), "1시간 전 간식", runAt < 9 * 60 ? SNACKS.preEarly : SNACKS.pre, `${act} 1시간 전`);

  const drops: string[] = [];
  if (isRun && day.minutes > 75) for (let t = runAt + 45; t < end - 5; t += 30) drops.push(`${clockText(t).hm} 꿀물·젤`);
  rows.push({ t: runAt, type: isRun ? "run" : "gym", name: day.name, menu: `${clockText(runAt).ap} ${clockText(runAt).hm} ~ ${clockText(end).hm}`, drops });

  // 달린 뒤: 다음 밥이 1시간 안이면 그 밥이 회복 식사
  const next = base.filter((b) => b.t >= end).sort((a, b) => a.t - b.t)[0];
  const recMeal = next && next.t - end <= 60 ? next.name : null;
  if (!recMeal && r15(end + 30) < 21 * 60) snack(end + 15, "회복 간식", isRun ? SNACKS.recRun : SNACKS.recGym, "끝나고 30분 안");
  base.forEach((b) => {
    if (b.name === recMeal) {
      const at = Math.max(b.t, end + 15);
      const late = at >= 21 * 60;
      meal(at, `회복 식사 (${b.name})`, late ? MENUS.lateLight : MENUS.recovery, `${b.note ? `${b.note} · ` : ""}끝나고 30분 안이라 회복 간식과 합침`);
    } else {
      const lead = runAt - b.t;
      meal(b.t, b.name, b.t >= 21 * 60 ? MENUS.lateLight : mealMenu[b.name], b.note ?? (lead > 0 && lead <= 360 && b.t <= runAt - 180 ? `${act} ${hoursText(lead)} 전` : ""));
    }
  });
  return rows.sort((a, b) => a.t - b.t);
}

/** 달리기 시각 칩(분) */
export const RUN_TIMES: readonly [number, string][] = [[7 * 60, "오전 7:00"], [12 * 60, "낮 12:00"], [18 * 60, "저녁 6:00"], [19 * 60, "저녁 7:00"], [20 * 60, "밤 8:00"]];
/** 정한 시각이 없을 때(설정 → 오늘 화면 1등 시간 → 저녁 7시). 미리 보기에는 앞의 둘이 없다. */
export const DEFAULT_RUN_AT = 19 * 60;

/** 그날 목표(체중 1kg에 탄수 g: 쉬는 날 4 · 헬스 4.5 · 달리기 5 · 75분 넘는 달리기 7 / 단백질 1.4g / 물 35ml + 달린 1시간에 0.6L) */
export function dayGoal(day: DietDay, rows: Row[]) {
  const kg = DIET_WEIGHT_KG;
  const perKg = day.kind === "rest" ? 4 : day.kind === "gym" ? 4.5 : day.minutes > 75 ? 7 : 5;
  const kcal = rows.reduce((sum, row) => sum + (row.type === "meal" ? row.kcal : row.type === "snack" ? 180 : 0), 0);
  return {
    kcal: Math.round(kcal / 50) * 50,
    carb: Math.round(kg * perKg),
    carbShare: Math.min(100, (perKg / 8) * 100),
    protein: Math.round(kg * 1.4),
    water: Math.round((kg * 0.035 + (day.kind === "run" ? (day.minutes / 60) * 0.6 : 0)) * 10) / 10,
  };
}

/** 이번 주 장보기: 일곱 날 시간표에 나온 재료를 모아 센다(한 번 = 1인분). [몇 번에 한 묶음, 묶음 이름] · 1이면 그대로 센다. */
const UNIT: Record<string, [number, string]> = {
  쌀: [8, "1봉(2kg)"], 잡곡: [8, "1봉(1kg)"], 식빵: [6, "1봉"], 달걀: [10, "10알"], 요거트: [1, "개"], 닭가슴살: [1, "팩"], 연어: [1, "토막"], 두부: [1, "모"],
  바나나: [1, "개"], 초코우유: [1, "팩"], "김밥 재료": [1, "줄 분"], "샐러드 채소": [3, "1봉"], 미역: [7, "1봉"], 나물: [2, "1팩"], "닭 한 마리": [2, "1마리"], 우유: [4, "1L"], 견과: [7, "1봉"],
};
export function shoppingList(week: DietDay[], runAtOf: (day: DietDay) => number) {
  const counts = new Map<string, number>();
  week.forEach((day) => dayRows(day, runAtOf(day)).forEach((row) => { if (row.type === "meal" || row.type === "snack") row.items.forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1)); }));
  return [...counts].map(([name, n]) => {
    const [per, unit] = UNIT[name] ?? [1, "개"];
    const packs = Math.ceil(n / per);
    const qty = per > 1 ? (packs > 1 ? `${unit} × ${packs}` : unit) : `${n}${unit}`;
    return { name, qty, n };
  }).sort((a, b) => b.n - a.n);
}

// 회복 기준(체중 52kg). 단백질 1.2~1.6g/kg(지구력 운동 선수 권장 범위), 땀으로 1kg 빠지면 물 1~1.5L,
// 철분 14mg(한국인 영양소 섭취기준 19~49세 여성 권장량), 잠 7~9시간(성인 권장).
const kg = DIET_WEIGHT_KG;
export const RECOVERY_BASICS: readonly { name: string; when: string; value: string; unit: string }[] = [
  { name: "단백질", when: "하루, 몸무게 1kg에 1.2~1.6g", value: `${Math.round(kg * 1.2)}~${Math.round(kg * 1.6)}`, unit: "g" },
  { name: "회복 간식", when: "달린 뒤", value: "30", unit: "분 안" },
  { name: "물", when: "달리며 1kg 빠지면", value: "1~1.5", unit: "L" },
  { name: "철분", when: "여자 하루 (남자 10mg)", value: "14", unit: "mg" },
  { name: "잠", when: "롱런 날", value: "7~9", unit: "시간" },
];

/** 대회 탄수 채우기(프리미엄 · 잠김). 대회가 14일 안일 때만 보인다. 체중 1kg에 7~8g. */
export const CARB_LOAD_SHOW_DAYS = 14;
export const CARB_LOAD = [
  { label: "D-3", note: "밥 한 공기 더", grams: Math.round(kg * 7) },
  { label: "D-2", note: "국수 · 떡", grams: Math.round(kg * 8) },
  { label: "D-1", note: "익숙한 저녁 일찍", grams: Math.round(kg * 8) },
];
