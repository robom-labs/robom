"use client";
import type { TrainWeekApi } from "@/lib/train-week/types";

export function MobileTrainWeek({ api }: { api: TrainWeekApi }) {
  return <div data-tw-device="mobile" data-ready={api.ready || undefined} />;
}
