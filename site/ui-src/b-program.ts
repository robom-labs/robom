// 옛 프로그램(robom:plan:v2, 옛 화면의 러닝 프로그램) → 새 화면의 할 것. 그 프로그램이 있는 사람만 받아요(훈련표가 커서 따로 둠).
import { todaySetup } from "@/lib/blocks/kit-store";
import { programBlockId } from "@/lib/plan-day/adapter";
import { clearPlan, markDone, readPlan, unmark, writePlan, type StoredPlan } from "@/lib/plan-store/store";
import { programDay, programGym, programGymBlockId } from "@/lib/train-week/program";
import { readSettings } from "@/lib/train-week/settings";
import { segsOfSteps, type PlanEnv, type UiDays, type UiItem } from "./b-plan";

export { clearPlan, markDone, readPlan, unmark, writePlan, type StoredPlan };
const tryDo = <T,>(work: () => T, or: T): T => { try { return work(); } catch { return or; } };

/** 옛 프로그램(robom:plan:v2)의 훈련 → 할 것. 이미 따로 옮기거나 고친 날, 내가 넣은 달리기가 있는 날은 빼요(옛 화면과 같아요). */
export function programItems(stored: StoredPlan, today: string, env: PlanEnv, taken: ReadonlySet<string>, own: ReadonlySet<string>, hidden: ReadonlySet<string>): UiDays {
  const out: UiDays = {};
  const settings = readSettings();
  const gymOpt = programGym(settings.programGym, todaySetup(today));
  for (const week of stored.plan.weeks) {
    const start = Date.parse(`${week.sunday}T00:00:00Z`);
    for (let i = 0; i < 7; i += 1) {
      const date = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
      if (date < stored.plan.start || date > stored.plan.end) continue;
      const day = tryDo(() => programDay(stored, date, gymOpt), { run: null, gym: null });
      const items: UiItem[] = [];
      const runId = programBlockId(stored.id, date);
      if (day.run && !taken.has(runId) && !hidden.has(runId) && !own.has(date) && settings.skip !== date) {
        const { run } = day;
        const session = week.sessions.find((item) => item.date === date);
        const known = env.knownRun(run.name);
        const id = known && run.min >= known.a && run.min <= known.b ? run.name : env.customRun(run.name, run.min, segsOfSteps(session?.steps ?? [], run.min), ({ tempo: "t", interval: "f", repeat: "f", hill: "h", race: "t", marathon: "t", long: "l" } as Record<string, string>)[String(session?.kind)] ?? "e");
        items.push({ u: runId, k: "run", id, m: run.min, n: run.name, src: "p", pg: 1, ...(session && (session.hard || session.kind === "long" || session.kind === "race") ? { must: 1 } : {}), ...(session?.kind === "long" ? { lg: 1 } : {}), ...(stored.marks[date]?.state === "done" ? { done: 1 } : {}) });
      }
      const gymId = programGymBlockId(stored.id, date);
      if (day.gym && !taken.has(gymId) && !hidden.has(gymId) && settings.skipGym !== date) {
        const m = Math.max(5, Math.round(day.gym.min));
        items.push({ u: gymId, k: "str", id: env.anyStr(m), m, n: day.gym.name, src: "p", pg: 1 });
      }
      if (items.length) out[date] = items;
    }
  }
  return out;
}

/** 옛 프로그램 머리 → 새 화면 프로그램 칸에 넣을 값. */
export function programInfo(stored: StoredPlan) {
  const { input, plan } = stored;
  const dist = input.km <= 6 ? 5 : input.km <= 15 ? 10 : input.km <= 30 ? 21 : 42;
  const at = (sec: number) => Math.round(sec * (({ 5: 5, 10: 10, 21: 21.0975, 42: 42.195 } as Record<number, number>)[dist] / input.km) ** 1.06);
  const tm = [0, 0, 0, 0, 0, 0, 0];
  let long = 0;
  let longest = 0;
  for (const week of plan.weeks) for (const session of week.sessions) {
    const day = (new Date(`${session.date}T00:00:00Z`).getUTCDay() + 6) % 7;
    tm[day] = Math.max(tm[day], Math.ceil(session.min / 5) * 5);
    if (session.kind === "long" && session.min > longest) { longest = session.min; long = (day + 1) % 7; }
  }
  return {
    old: stored.id, name: plan.name, dist, weeks: plan.weeks.length, start: plan.start, end: plan.end, tm, long,
    now: input.recent ? Math.round(input.recent.sec * (({ 5: 5, 10: 10, 21: 21.0975, 42: 42.195 } as Record<number, number>)[dist] / input.recent.km) ** 1.06) : 0,
    goal: input.goalSec ? at(input.goalSec) : 0,
    race: input.mode === "race" && input.raceDate ? input.raceDate : null, lvl: input.level ?? 1,
  };
}
