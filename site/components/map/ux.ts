// 지도 공통 움직임과 단추(MASTER_PLAN §15-19): +/− 단추 · 전국 보기 · 축척 막대 · 휠(바로/양보) · 키보드.
// 네이버 지도(WebMap·대회 상세·기록·모임 지도)와 그린 지도(KoreaMap)가 같은 것을 쓴다. 지도마다 다른 것은 MapEngine 하나로 받는다.
// 단추는 우리가 만든 HTML 이라 글자 맞춤 검사(fitcheck)가 본다(네이버 지도 상자 [data-fitcheck-skip] 밖에 둔다).
import { KOREA_BOUNDS, MAX_ZOOM, MIN_ZOOM, scaleBar, wheelZoomDelta, zoomToFit, type MapView } from "./lod";
import "./map-ux.css";

/** 지도 하나를 움직이는 방법. at 은 지도 상자 안 px(그 자리를 중심으로 확대). */
export type MapEngine = {
  getView(): MapView | null;
  zoomBy(delta: number, at?: { x: number; y: number }): void;
  panBy(dx: number, dy: number): void;
  home?: () => void;
  /** 이 지도에서 갈 수 있는 가장 먼 배율(작은 상자의 그린 지도는 6보다 작을 수 있다). */
  minZoom?: () => number;
};

export type WheelMode = "direct" | "cooperative";
export type MapInset = { top?: number; right?: number; bottom?: number; left?: number };
export type MapUXOptions = {
  /** direct: 휠 = 바로 확대(지도가 주인공인 화면). cooperative: 휠은 쪽 스크롤, ⌘/Ctrl+휠이나 지도를 한 번 누른 뒤에 확대. */
  wheel: WheelMode;
  /** 휠 확대를 지도가 스스로 하는지(네이버 지도 scrollWheel: true). 그러면 바로 모드에서 휠을 건드리지 않는다. */
  nativeWheel?: boolean;
  /** full: +/− 와 축척, zoom: +/− 만, none: 단추 없음(휠·키보드만). */
  controls?: "full" | "zoom" | "none";
  /** 축척 막대 자리. 그린 지도는 오른쪽 아래에 출처가 있어 왼쪽. */
  scaleAt?: "left" | "right";
  inset?: MapInset;
  /** 키보드로 움직일 상자(초점을 받는 곳). 없으면 host. */
  focusTarget?: HTMLElement | null;
};

const SVG = (d: string) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON_PLUS = SVG("M12 5v14M5 12h14");
const ICON_MINUS = SVG("M5 12h14");
const ICON_HOME = SVG("M4 11.5 12 5l8 6.5M6.5 10v9h11v-9");

/** 맥이면 ⌘, 아니면 Ctrl. */
export function modKeyLabel() {
  if (typeof navigator === "undefined") return "Ctrl";
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? "";
  return /mac|iphone|ipad/i.test(platform) ? "⌘" : "Ctrl";
}

const PAN_STEP = 96;

/** 키 하나를 지도 움직임으로. 처리했으면 true. */
export function handleMapKey(event: KeyboardEvent, engine: MapEngine) {
  if (event.altKey || event.ctrlKey || event.metaKey) return false;
  const target = event.target as HTMLElement | null;
  if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return false;
  switch (event.key) {
    case "+": case "=": engine.zoomBy(1); return true;
    case "-": case "_": engine.zoomBy(-1); return true;
    case "ArrowLeft": engine.panBy(-PAN_STEP, 0); return true;
    case "ArrowRight": engine.panBy(PAN_STEP, 0); return true;
    case "ArrowUp": engine.panBy(0, -PAN_STEP); return true;
    case "ArrowDown": engine.panBy(0, PAN_STEP); return true;
    default: return false;
  }
}

/**
 * 지도 상자(host)에 단추·축척·휠 안내·키보드를 붙인다. host 는 position: relative 여야 한다.
 * 돌려준 refresh() 는 지도가 움직인 뒤 부른다(축척·단추 막힘 갱신).
 */
export function attachMapUX(host: HTMLElement, engine: MapEngine, options: MapUXOptions) {
  const doc = host.ownerDocument;
  const layer = doc.createElement("div");
  layer.className = "mapux";
  layer.dataset.wheel = options.wheel;
  const controls = options.controls ?? "full";

  // +/− 단추(네이버 기본 단추 대신, 사이트 모양)
  const stack = doc.createElement("div");
  stack.className = "mapux-zoom";
  stack.setAttribute("role", "group");
  stack.setAttribute("aria-label", "지도 확대, 축소");
  const button = (cls: string, label: string, html: string, run: () => void) => {
    const node = doc.createElement("button");
    node.type = "button";
    node.className = cls;
    node.setAttribute("aria-label", label);
    node.title = label;
    node.innerHTML = html;
    node.addEventListener("click", (event) => { event.stopPropagation(); run(); });
    return node;
  };
  const zoomIn = button("mapux-btn", "확대", ICON_PLUS, () => engine.zoomBy(1));
  const zoomOut = button("mapux-btn", "축소", ICON_MINUS, () => engine.zoomBy(-1));
  stack.append(zoomIn, zoomOut);
  let home: HTMLButtonElement | null = null;
  if (engine.home) {
    home = button("mapux-home", "전국 보기", `${ICON_HOME}<span>전국 보기</span>`, () => engine.home?.());
    home.removeAttribute("title");
  }
  if (controls !== "none") layer.append(stack);
  if (home && controls !== "none") layer.append(home);

  // 축척 막대(배율 따라 200m·500m·1km…)
  const scale = doc.createElement("div");
  scale.className = `mapux-scale mapux-scale--${options.scaleAt ?? "right"}`;
  scale.setAttribute("aria-hidden", "true");
  const scaleText = doc.createElement("span");
  const scaleBarNode = doc.createElement("i");
  scale.append(scaleText, scaleBarNode);
  if (controls === "full") layer.append(scale);

  // 휠 안내(양보 모드에서 그냥 휠을 굴리면 1.5초)
  const hint = doc.createElement("div");
  hint.className = "mapux-hint";
  hint.setAttribute("aria-hidden", "true");
  const hintText = doc.createElement("span");
  hint.append(hintText);
  layer.append(hint);
  host.append(layer);

  const setInset = (inset: MapInset = {}) => {
    layer.style.setProperty("--mx-top", `${inset.top ?? 0}px`);
    layer.style.setProperty("--mx-right", `${inset.right ?? 0}px`);
    layer.style.setProperty("--mx-bottom", `${inset.bottom ?? 0}px`);
    layer.style.setProperty("--mx-left", `${inset.left ?? 0}px`);
  };
  setInset(options.inset);

  const refresh = () => {
    const view = engine.getView();
    if (!view) return;
    const min = engine.minZoom?.() ?? MIN_ZOOM;
    zoomIn.disabled = view.zoom >= MAX_ZOOM - 0.01;
    zoomOut.disabled = view.zoom <= min + 0.01;
    layer.dataset.zoom = String(Math.round(view.zoom * 10) / 10);
    if (home) home.hidden = view.zoom < 8.2;
    const bar = scaleBar(view.lat, view.zoom, 88);
    scaleText.textContent = bar.label;
    scaleBarNode.style.width = `${bar.px}px`;
  };

  // ── 휠 ──
  let engaged = false;
  let hintTimer = 0;
  const showHint = () => {
    hintText.textContent = `${modKeyLabel()} + 스크롤로 확대`;
    hint.dataset.on = "";
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => { delete hint.dataset.on; }, 1500);
  };
  const onWheel = (event: WheelEvent) => {
    const pinch = event.ctrlKey; // 트랙패드 손가락 모으기는 ctrlKey 가 붙어 온다
    const zoom = options.wheel === "direct" || event.ctrlKey || event.metaKey || engaged;
    if (!zoom) { if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) showHint(); return; }
    // 지도가 스스로 휠 확대를 하면(네이버 scrollWheel) 맡기고, 브라우저 화면 확대(Ctrl+휠)만 막는다.
    if (options.wheel === "direct" && options.nativeWheel) { if (event.ctrlKey || event.metaKey) event.preventDefault(); return; }
    event.preventDefault();
    const rect = host.getBoundingClientRect();
    engine.zoomBy(wheelZoomDelta(event.deltaY, event.deltaMode, pinch), { x: event.clientX - rect.left, y: event.clientY - rect.top });
  };
  const onDown = () => { engaged = true; delete hint.dataset.on; };
  const onLeave = () => { engaged = false; };
  host.addEventListener("wheel", onWheel, { passive: false });
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointerleave", onLeave);

  // ── 키보드: 지도에 초점이 있을 때 +/−·화살표 ──
  const focusTarget = options.focusTarget ?? host;
  const onKey = (event: KeyboardEvent) => {
    if ((event.target as HTMLElement | null)?.closest?.(".mapux-layers-panel")) return;
    if (handleMapKey(event, engine)) event.preventDefault();
  };
  focusTarget.addEventListener("keydown", onKey);

  refresh();
  return {
    refresh,
    setInset,
    showHint,
    destroy() {
      window.clearTimeout(hintTimer);
      host.removeEventListener("wheel", onWheel);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerleave", onLeave);
      focusTarget.removeEventListener("keydown", onKey);
      layer.remove();
    },
  };
}

// ── 네이버 지도에 붙이기 ──
type NLatLng = { lat(): number; lng(): number };
type NPoint = { x: number; y: number };
type NMapLike = {
  getZoom(): number;
  getCenter(): NLatLng;
  setZoom(zoom: number, effect?: boolean): void;
  zoomBy?(delta: number, origin?: unknown, effect?: boolean): void;
  panBy(offset: unknown): void;
  setOptions?(options: Record<string, unknown>): void;
  getProjection?(): { fromOffsetToCoord?(offset: unknown): unknown } | undefined;
  getElement?(): HTMLElement;
};
type NMapsLike = {
  Point: new (x: number, y: number) => NPoint;
  LatLng: new (lat: number, lng: number) => unknown;
  LatLngBounds: new (sw: unknown, ne: unknown) => unknown;
  Event: { addListener(target: unknown, type: string, listener: () => void): unknown; removeListener(listener: unknown): void };
};

/**
 * 네이버 지도 하나에 공통 움직임을 붙인다. 지도를 만든 바로 뒤에 부르고, 지울 때 destroy().
 * - 배율 6~19, 끌기·두 번 눌러 확대·손가락 모으기는 네이버 지도 그대로, 네이버 기본 +/−·축척은 끄고 우리 것으로.
 * - wheel "direct" 는 네이버 휠(scrollWheel: true), "cooperative" 는 ⌘/Ctrl+휠·누른 뒤에만 우리가 확대.
 */
export function attachNaverUX(maps: unknown, map: unknown, host: HTMLElement, options: MapUXOptions & { home?: () => void }) {
  const M = maps as NMapsLike;
  const nmap = map as NMapLike;
  const direct = options.wheel === "direct";
  // 가장 멀리 = 전국이 상자에 꽉 차는 배율(그보다 멀면 중국·일본까지 보여 한반도가 작아진다). 옮길 수 있는 범위도 우리나라 둘레로.
  const [s, w, n, e] = KOREA_BOUNDS;
  let minZoom = MIN_ZOOM;
  const fitMin = () => {
    const rect = host.getBoundingClientRect();
    minZoom = rect.width > 40 && rect.height > 40 ? Math.max(MIN_ZOOM, Math.round(zoomToFit(KOREA_BOUNDS, rect.width - 16, rect.height - 16)) - (rect.height < 360 ? 1 : 0)) : MIN_ZOOM;
    try { nmap.setOptions?.({ minZoom }); } catch { /* 그대로 */ }
    if (nmap.getZoom() < minZoom) nmap.setZoom(minZoom);
  };
  try {
    nmap.setOptions?.({ minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM, zoomControl: false, scaleControl: false, scrollWheel: direct, keyboardShortcuts: false, draggable: true, pinchZoom: true, disableDoubleClickZoom: false, maxBounds: new M.LatLngBounds(new M.LatLng(s - 1.2, w - 1.5), new M.LatLng(n + 1.2, e + 1.5)) });
  } catch { /* 옛 지도 스크립트: 기본값 그대로 */ }
  fitMin();
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fitMin);
  resize?.observe(host);
  let pending = 0;
  const engine: MapEngine = {
    getView() {
      const center = nmap.getCenter();
      return { lat: center.lat(), lng: center.lng(), zoom: nmap.getZoom() };
    },
    zoomBy(delta, at) {
      // 네이버 지도 배율은 정수 → 잘게 오는 휠(트랙패드)은 모았다가 한 단계씩.
      pending += delta;
      const step = pending >= 1 ? 1 : pending <= -1 ? -1 : 0;
      if (!step) return;
      pending = 0;
      const next = Math.min(MAX_ZOOM, Math.max(minZoom, Math.round(nmap.getZoom()) + step));
      if (next === nmap.getZoom()) return;
      const origin = at ? nmap.getProjection?.()?.fromOffsetToCoord?.(new M.Point(at.x, at.y)) : undefined;
      if (origin && nmap.zoomBy) nmap.zoomBy(next - nmap.getZoom(), origin, true);
      else nmap.setZoom(next, true);
    },
    panBy(dx, dy) { nmap.panBy(new M.Point(dx, dy)); },
    home: options.home,
    minZoom: () => minZoom,
  };
  const canvas = nmap.getElement?.() ?? null;
  if (canvas && !canvas.hasAttribute("tabindex")) canvas.tabIndex = 0;
  const ux = attachMapUX(host, engine, { ...options, nativeWheel: direct, focusTarget: options.focusTarget ?? host });
  const listeners = ["zoom_changed", "idle"].map((type) => M.Event.addListener(nmap, type, ux.refresh));
  return {
    ...ux,
    engine,
    destroy() { resize?.disconnect(); listeners.forEach((listener) => M.Event.removeListener(listener)); ux.destroy(); },
  };
}
