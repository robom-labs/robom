// 찾기 화면의 고른 코스 칸(PlacePanel)이 쓰는 사진 출처·장소 안내: 고른 곳의 시·도 조각만 받는다(build/place-panel-plugin.ts).
// 원본·검수는 data/place-photos.json · data/place-info.json 그대로. 이 파일은 무거운 자료를 부르지 않는다(data/place-lines.ts 와 같은 방식).
import loaders, { meta } from "virtual:place-panel";
import type { PlacePhoto } from "./photo-credit";
import type { PlaceInfo, PlaceInfoCredits } from "./place-info";

export type PanelMeta = { asOf: string; credits: PlaceInfoCredits };
export type SidoPanel = { info: Readonly<Record<string, PlaceInfo>>; photos: Readonly<Record<string, readonly PlacePhoto[]>> };

/** 안내 출처·기준일(작은 머리 값 — 조각을 받기 전에도 쓴다). */
export const PANEL_META: PanelMeta = meta;
const EMPTY: SidoPanel = { info: {}, photos: {} };
const NO_PHOTOS: readonly PlacePhoto[] = [];
const asked = new Map<string, Promise<SidoPanel>>();

/** 그 시·도 장소들의 사진 출처·안내(한 번만 받는다 — 같은 약속을 돌려줘 화면이 기다리기에 그대로 쓴다). 조각이 없는 시·도면 빈 묶음. */
export function loadSidoPanel(sido: string): Promise<SidoPanel> {
  const load = loaders[sido];
  if (!load) return Promise.resolve(EMPTY);
  let pending = asked.get(sido);
  if (!pending) {
    pending = load().then((module) => module.default);
    pending.catch(() => asked.delete(sido));
    asked.set(sido, pending);
  }
  return pending;
}

/** 받은 조각에서 한 곳의 몫(없으면 안내 없음 · 사진 없음 — 서버 data/place-info-data.ts 의 빈 값과 같다). */
export function panelOf(panel: SidoPanel, id: string): { info: PlaceInfo; photos: readonly PlacePhoto[] } {
  return { info: panel.info[id] ?? { found: false, checked: PANEL_META.asOf }, photos: panel.photos[id] ?? NO_PHOTOS };
}
