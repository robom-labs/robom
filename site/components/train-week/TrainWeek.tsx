"use client";
// 훈련 화면 하나(내 플랜 · 러닝 · 근력 · 프로그램). /plan/ 은 내 플랜, /train/ 은 러닝이 먼저 열려요.
// 폭에 따라 PC(1180~) · 태블릿(768~1179) · 모바일(~767) 그림을 따로 그려요. 값 · 저장 · 계산은 useTrainWeek 하나.
import { useSyncExternalStore } from "react";
import type { Tab } from "@/lib/train-week/types";
import { TwDragProvider } from "./drag";
import { MobileTrainWeek } from "./mobile/MobileTrainWeek";
import { PcTrainWeek } from "./pc/PcTrainWeek";
import { TabletTrainWeek } from "./tablet/TabletTrainWeek";
import { useTrainWeek } from "./useTrainWeek";

type Device = "pc" | "tablet" | "mobile";
const PC = "(min-width: 1180px)";
const TABLET = "(min-width: 768px)";
const subscribe = (callback: () => void) => {
  const queries = [window.matchMedia(PC), window.matchMedia(TABLET)];
  queries.forEach((query) => query.addEventListener("change", callback));
  return () => queries.forEach((query) => query.removeEventListener("change", callback));
};
const device = (): Device => (window.matchMedia(PC).matches ? "pc" : window.matchMedia(TABLET).matches ? "tablet" : "mobile");
const useDevice = () => useSyncExternalStore<Device | null>(subscribe, device, () => null);

export function TrainWeek({ start }: { start: Tab }) {
  const api = useTrainWeek(start);
  const kind = useDevice();
  if (!kind || !api.ready) return <div className="tw-wait" role="status" aria-label="훈련 여는 중" />;
  return (
    <TwDragProvider api={api}>
      {kind === "pc" ? <PcTrainWeek api={api} /> : kind === "tablet" ? <TabletTrainWeek api={api} /> : <MobileTrainWeek api={api} />}
    </TwDragProvider>
  );
}
