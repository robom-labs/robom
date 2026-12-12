// 찾기 화면의 고른 코스 칸(PlacePanel)에 쓰는 사진 · 장소 안내: 고른 곳의 시·도 몫만 받는다(v2 6+7 2차, build/place-panel-plugin.ts).
// 사진 출처 전체(place-photos.json) · 안내 전체(place-info.json)를 칸 조각에 싣지 않는다. 원본은 그대로 — 서버 쪽은 원본을 쓴다.
import loaders from "virtual:place-panel";
import type { PlaceFact, PlaceInfo, PlaceInfoMeta } from "./place-info";
import type { SlidePhoto } from "./place-slides";

/** 한 곳의 칸 자료: 사진(출처 글까지) · 안내(없으면 null) · 안내 줄(빌드 때 placeFacts 로 만든 것 — 서버 쪽과 같은 줄). */
export type PanelPlace = { photos: readonly SlidePhoto[]; info: PlaceInfo | null; facts: readonly PlaceFact[] };
export type PanelSido = { meta: PlaceInfoMeta; places: Readonly<Record<string, PanelPlace>> };

const asked = new Map<string, Promise<PanelSido>>();

/** 그 시·도 칸 자료(한 번만 받는다). 장소가 없는 시·도면 null. */
export function loadSidoPanel(sido: string): Promise<PanelSido | null> {
  const load = loaders[sido];
  if (!load) return Promise.resolve(null);
  let pending = asked.get(sido);
  if (!pending) {
    pending = load().then((module) => module.default);
    pending.catch(() => asked.delete(sido));
    asked.set(sido, pending);
  }
  return pending;
}
