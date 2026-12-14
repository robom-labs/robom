"use client";
// 플랜을 이 기기에 저장(lib/plan-store). 새 플랜이면 옛 플랜에서 들어온 블록을 빼고, 내 플랜 판이 이번 주부터 다시 넣게 해요.
import { readDays, writeDays } from "@/lib/blocks/store";
import type { PlanInput } from "@/lib/plan-engine/make";
import { dropProgram, parsePrefs, readPrefsRaw, writePrefs } from "@/lib/plan-day";
import { createStored, readPlan, writePlan } from "@/lib/plan-store";

export function saveDevicePlan(input: PlanInput): { ok: true; name: string } | { ok: false; error: string } {
  const made = createStored(input);
  if (!made.ok) return made;
  const old = readPlan();
  if (!writePlan(made.stored)) return { ok: false, error: "이 기기에 저장하지 못했어요" };
  if (old) writeDays(dropProgram(readDays(), old.id, Date.now()));
  writePrefs({ ...parsePrefs(readPrefsRaw()), seeded: undefined });
  return { ok: true, name: made.stored.plan.name };
}
