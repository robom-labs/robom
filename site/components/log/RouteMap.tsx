// 달린 길 지도(그림). 네이버 지도처럼 밝은 바탕에 흰 길·물·공원·한글 지명을 그리고, 그 위에 달린 길을 얹는다.
// 집이 드러나지 않게 출발·도착 200m 는 그리지 않는다(running_page 와 같은 방식). 출발·도착 표시는 가린 뒤 첫 점에 둔다.
import type { SceneId, Split } from "@/data/log";
import { MAP_H, MAP_W, SCENES, linePath, pointAt, routeLengths, sliceRoute, type Pt } from "./scenes";

export const HIDE_KM = 0.2;
export type RouteTone = "warm" | "main" | "cool" | "run";
export type RouteBand = { from: number; to: number; tone: RouteTone };

const routeCache = new Map<SceneId, { points: readonly Pt[]; acc: number[] }>();
function routeOf(scene: SceneId) {
  if (!routeCache.has(scene)) { const points = SCENES[scene].route; routeCache.set(scene, { points, acc: routeLengths(points) }); }
  return routeCache.get(scene)!;
}

/** km 위치를 지도 위 점으로(가린 200m 안쪽은 가린 끝에 붙인다). */
export function mapPoint(scene: SceneId, km: number, total: number) {
  const { points, acc } = routeOf(scene);
  const clamped = Math.max(HIDE_KM, Math.min(total - HIDE_KM, km));
  return pointAt(points, acc, clamped / total);
}

export function RouteMap({
  scene, km, label, mini = false, bands, splits, activeSplit = null, cursorKm = null, onPickSplit,
}: {
  scene: SceneId;
  km: number;
  label: string;
  mini?: boolean;
  bands?: readonly RouteBand[];
  splits?: readonly Split[];
  activeSplit?: number | null;
  cursorKm?: number | null;
  onPickSplit?: (index: number) => void;
}) {
  const s = SCENES[scene];
  const { points, acc } = routeOf(scene);
  const a = HIDE_KM / km;
  const b = 1 - HIDE_KM / km;
  const visible = sliceRoute(points, acc, a, b);
  const parts = (bands?.length ? bands : [{ from: 0, to: km, tone: "run" as const }])
    .map((band) => ({ tone: band.tone, pts: sliceRoute(points, acc, Math.max(a, band.from / km), Math.min(b, band.to / km)) }))
    .filter((part) => part.pts.length > 1);
  const start = pointAt(points, acc, a);
  const end = pointAt(points, acc, b);
  const active = activeSplit != null && splits?.[activeSplit] ? sliceRoute(points, acc, Math.max(a, splits[activeSplit].from / km), Math.min(b, splits[activeSplit].to / km)) : [];
  const cursor = cursorKm != null ? mapPoint(scene, cursorKm, km) : null;
  // 갔다 오기 길이라 끝 가까운 km 은 출발·도착 표시와 같은 자리 → 뺀다.
  const pins = !mini && splits ? splits.filter((split) => split.to - split.from > 0.99 && Math.min(split.to, km - split.to) >= HIDE_KM + 0.35) : [];

  return (
    <svg className={`lgm${mini ? " lgm--mini" : ""}`} viewBox={`0 0 ${MAP_W} ${MAP_H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <rect width={MAP_W} height={MAP_H} className="lgm-land" />
      <g transform={`rotate(${s.grid.rotate} ${MAP_W / 2} ${MAP_H / 2})`} className="lgm-grid">
        <path d={s.grid.minor} className="lgm-minor" />
        <path d={s.grid.major} className="lgm-major" />
      </g>
      {s.shapes.filter((shape) => ["water", "park", "sand", "plaza"].includes(shape.kind)).map((shape, i) => <path key={`f${i}`} d={shape.d} className={`lgm-${shape.kind}`} />)}
      {s.shapes.filter((shape) => ["road", "major", "bridge"].includes(shape.kind)).map((shape, i) => (
        <g key={`r${i}`} className={`lgm-${shape.kind}`}><path d={shape.d} className="case" /><path d={shape.d} className="fill" /></g>
      ))}
      {!mini && (
        <g className="lgm-labels" aria-hidden="true">
          {s.labels.map((l) => <text key={l.text} x={l.x} y={l.y} data-k={l.kind} transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined}>{l.text}</text>)}
        </g>
      )}
      <path d={linePath(visible)} className="lgm-route-case" />
      {parts.map((part, i) => <path key={i} d={linePath(part.pts)} className="lgm-route" data-t={part.tone} />)}
      {active.length > 1 && <g className="lgm-active"><path d={linePath(active)} className="case" /><path d={linePath(active)} className="fill" /></g>}
      <g className="lgm-ends" aria-hidden="true">
        {!mini && <>
          <path d={`M${start.x} ${start.y} l${start.nx * 22} ${start.ny * 22}`} className="lgm-stem" data-k="start" />
          <g transform={`translate(${start.x + start.nx * 34} ${start.y + start.ny * 34})`}><rect x="-23" y="-12" width="46" height="24" rx="12" data-k="start" /><text y="4.5">출발</text></g>
          <path d={`M${end.x} ${end.y} l${end.nx * 22} ${end.ny * 22}`} className="lgm-stem" data-k="end" />
          <g transform={`translate(${end.x + end.nx * 34} ${end.y + end.ny * 34})`}><rect x="-23" y="-12" width="46" height="24" rx="12" data-k="end" /><text y="4.5">도착</text></g>
        </>}
        <circle cx={start.x} cy={start.y} r={mini ? 7 : 5} className="lgm-dot" data-k="start" />
        <circle cx={end.x} cy={end.y} r={mini ? 7 : 5} className="lgm-dot" data-k="end" />
      </g>
      {pins.map((split) => {
        const index = splits!.indexOf(split);
        const p = pointAt(points, acc, split.to / km);
        const bx = p.x + p.nx * 27;
        const by = p.y + p.ny * 27;
        return (
          <g key={split.label} className="lgm-pin" data-on={index === activeSplit || undefined} onClick={onPickSplit ? () => onPickSplit(index) : undefined} onMouseEnter={onPickSplit ? () => onPickSplit(index) : undefined} aria-hidden="true">
            <path d={`M${p.x} ${p.y} L${bx} ${by}`} className="stem" />
            <circle cx={p.x} cy={p.y} r="3.5" className="at" />
            <circle cx={bx} cy={by} r="12.5" className="badge" />
            <text x={bx} y={by + 5.5}>{split.label}</text>
          </g>
        );
      })}
      {cursor && <g className="lgm-cursor" transform={`translate(${cursor.x} ${cursor.y})`} aria-hidden="true"><circle r="13" className="halo" /><circle r="7" className="dot" /></g>}
    </svg>
  );
}
