"use client";
// 로그인 쪽의 출발선 장면(PLAN_543). 보는 사람의 계절과 시각을 알아야 하므로 붙은 뒤에 고른다. 글과 단추는 장면을 기다리지 않는다.
import { useSyncExternalStore } from "react";
import { LIGHT_SKY, startSceneOf } from "@/lib/start-scene";

const never = () => () => {};

export function StartPicture() {
  const scene = useSyncExternalStore(never, () => startSceneOf(new Date()), () => null);
  return (
    <div className="lgs" data-scene={scene ?? undefined} data-sky={scene && LIGHT_SKY.includes(scene) ? "light" : "dark"} aria-hidden="true">
      {scene && <img src={`/start/${scene}.webp`} alt="" width={768} height={1280} decoding="async" fetchPriority="high" />}
    </div>
  );
}
