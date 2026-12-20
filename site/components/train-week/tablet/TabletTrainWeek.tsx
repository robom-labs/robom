"use client";
import type { TrainWeekApi } from "@/lib/train-week/types";

export function TabletTrainWeek({ api }: { api: TrainWeekApi }) {
  return <div data-tw-device="tablet" data-ready={api.ready || undefined} />;
}
