// 좌표 → 시·군·구(REVISION §57). 구청 좌표 중 "가장 가까운 곳"으로 고르면 경계 근처에서 이웃 구로 틀린다
// (예: 구로구 고척동 → 양천구). 그래서 시·군·구 경계(public/geo/region-shapes-v1.json, scripts/build-region-shapes.mjs)
// 안에 드는지로 고르고, 어느 경계에도 안 들면(바닷가·단순화 틈) 가장 가까운 테두리로 고른다.
// 이 파일은 다른 모듈을 부르지 않는다(브라우저와 node 시험이 같이 쓴다).

export type RegionShapes = { v: number; q: number; shapes: Record<string, number[][]> };
type Ring = Float64Array; // [위도, 경도, 위도, 경도, …]
export type DecodedShapes = { key: string; rings: Ring[]; box: [number, number, number, number] }[];

/** 차이로 적은 정수 좌표를 도 단위로 푼다. */
export function decodeShapes(data: RegionShapes): DecodedShapes {
  return Object.entries(data.shapes).map(([key, list]) => {
    let minY = Infinity, minX = Infinity, maxY = -Infinity, maxX = -Infinity;
    const rings = list.map((flat) => {
      const ring = new Float64Array(flat.length);
      let y = 0, x = 0;
      for (let i = 0; i < flat.length; i += 2) {
        y += flat[i]; x += flat[i + 1];
        ring[i] = y / data.q; ring[i + 1] = x / data.q;
        if (ring[i] < minY) minY = ring[i];
        if (ring[i] > maxY) maxY = ring[i];
        if (ring[i + 1] < minX) minX = ring[i + 1];
        if (ring[i + 1] > maxX) maxX = ring[i + 1];
      }
      return ring;
    });
    return { key, rings, box: [minY, minX, maxY, maxX] as [number, number, number, number] };
  });
}

/** 고리들 안에 드는가(짝홀 규칙: 같은 동네의 섬·구멍도 맞게 센다). */
function inside(rings: Ring[], lat: number, lng: number) {
  let hit = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const yi = r[i], xi = r[i + 1], yj = r[j], xj = r[j + 1];
      if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
  }
  return hit;
}

/** 점에서 고리 테두리까지 가장 짧은 거리의 제곱(평면 근사, 경도는 위도 배율). */
function edgeDistance2(rings: Ring[], lat: number, lng: number) {
  const k = Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  for (const r of rings) {
    for (let i = 2; i < r.length; i += 2) {
      const ay = r[i - 2], ax = (r[i - 1] - lng) * k, by = r[i], bx = (r[i + 1] - lng) * k;
      const py = lat, px = 0;
      const dy = by - ay, dx = bx - ax;
      const len = dy * dy + dx * dx;
      const t = len ? Math.max(0, Math.min(1, ((py - ay) * dy + (px - ax) * dx) / len)) : 0;
      const d = (ay + t * dy - py) ** 2 + (ax + t * dx - px) ** 2;
      if (d < best) best = d;
    }
  }
  return best;
}

/** 좌표가 든 시·군·구 열쇠. 어느 경계에도 안 들면 약 3km 안의 가장 가까운 테두리, 그것도 없으면 null. */
export function regionAt(shapes: DecodedShapes, lat: number, lng: number): string | null {
  for (const s of shapes) {
    const [minY, minX, maxY, maxX] = s.box;
    if (lat < minY || lat > maxY || lng < minX || lng > maxX) continue;
    if (inside(s.rings, lat, lng)) return s.key;
  }
  const near = 0.03; // 약 3km
  let best: string | null = null;
  let bestD = near * near;
  for (const s of shapes) {
    const [minY, minX, maxY, maxX] = s.box;
    if (lat < minY - near || lat > maxY + near || lng < minX - near * 1.3 || lng > maxX + near * 1.3) continue;
    const d = edgeDistance2(s.rings, lat, lng);
    if (d < bestD) { bestD = d; best = s.key; }
  }
  return best;
}
