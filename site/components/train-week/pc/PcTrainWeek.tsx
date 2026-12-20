"use client";
import type { TrainWeekApi } from "@/lib/train-week/types";

export function PcTrainWeek({ api }: { api: TrainWeekApi }) {
  return <div data-tw-device="pc" data-ready={api.ready || undefined} />;
}
