// 좌표 → 동(REVISION §62-A ②, 19-D1). 시·군·구를 먼저 고른 뒤(lib/region-shape.ts) 그 시·군·구의 동 경계 파일
// 하나(public/geo/dong/<코드>.json, lib/dong-files.ts 로 찾음)만 받아 기기 안에서 판정한다. 좌표는 밖으로 나가지 않는다.
// 파일은 scripts/build-dong-shapes.mjs 가 만든다(번호만 다른 행정동은 한 동으로 묶음 · 이웃 동과 맞닿은 변을 같이 줄여 틈·겹침 없음).
// 이 파일은 다른 모듈을 부르지 않는다(브라우저와 node 시험이 같이 쓴다).

/** 동 경계 파일: d = [묶음 id(10자리 행정기관코드 중 가장 작은 것), 동 이름, 가운데 위도, 가운데 경도, 고리들] — 정수는 1/q 도 단위, 고리는 앞 점과의 차이. */
export type DongFile = { v: number; q: number; key: string; d: [string, string, number, number, number[][]][] };
type Ring = Float64Array; // [위도, 경도, 위도, 경도, …] (닫는 점 없이)
export type DecodedDong = { id: string; name: string; lat: number; lng: number; rings: Ring[]; box: [number, number, number, number] };

/** 차이로 적은 정수 좌표를 도 단위로 푼다. */
export function decodeDongs(file: DongFile): DecodedDong[] {
  return file.d.map(([id, name, cy, cx, list]) => {
    let minY = Infinity, minX = Infinity, maxY = -Infinity, maxX = -Infinity;
    const rings = list.map((flat) => {
      const ring = new Float64Array(flat.length);
      let y = 0, x = 0;
      for (let i = 0; i < flat.length; i += 2) {
        y += flat[i]; x += flat[i + 1];
        ring[i] = y / file.q; ring[i + 1] = x / file.q;
        if (ring[i] < minY) minY = ring[i];
        if (ring[i] > maxY) maxY = ring[i];
        if (ring[i + 1] < minX) minX = ring[i + 1];
        if (ring[i + 1] > maxX) maxX = ring[i + 1];
      }
      return ring;
    });
    return { id, name, lat: cy / file.q, lng: cx / file.q, rings, box: [minY, minX, maxY, maxX] as [number, number, number, number] };
  });
}

/** 고리들 안에 드는가(짝홀 규칙: 섬·구멍도 맞게 센다). */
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

/** 점에서 고리 테두리까지 가장 짧은 거리의 제곱(평면 근사, 경도는 위도 배율, 도 단위). */
function edgeDistance2(rings: Ring[], lat: number, lng: number) {
  const k = Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const ay = r[j], ax = (r[j + 1] - lng) * k, by = r[i], bx = (r[i + 1] - lng) * k;
      const dy = by - ay, dx = bx - ax;
      const len = dy * dy + dx * dx;
      const t = len ? Math.max(0, Math.min(1, ((lat - ay) * dy + -ax * dx) / len)) : 0;
      const d = (ay + t * dy - lat) ** 2 + (ax + t * dx) ** 2;
      if (d < best) best = d;
    }
  }
  return best;
}

/** 좌표가 든 동. 어느 경계에도 안 들면(바닷가) 약 3km 안의 가장 가까운 테두리, 그것도 없으면 null(동을 지어내지 않음). */
export function dongAt(dongs: DecodedDong[], lat: number, lng: number): DecodedDong | null {
  for (const s of dongs) {
    const [minY, minX, maxY, maxX] = s.box;
    if (lat < minY || lat > maxY || lng < minX || lng > maxX) continue;
    if (inside(s.rings, lat, lng)) return s;
  }
  const near = 0.03; // 약 3km
  let best: DecodedDong | null = null;
  let bestD = near * near;
  for (const s of dongs) {
    const [minY, minX, maxY, maxX] = s.box;
    if (lat < minY - near || lat > maxY + near || lng < minX - near * 1.3 || lng > maxX + near * 1.3) continue;
    const d = edgeDistance2(s.rings, lat, lng);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

/** 확인 카드의 작은 동 모양(SVG 안 계산만 — 좌표를 저장 · 전송하지 않는다). 북쪽이 위. */
export type DongOutline = { size: number; d: string; dot: [number, number]; box: [number, number, number, number] };

/** 받아 둔 경계에서 그 동의 모양을 size×size 칸에 맞춰 그린다. 화면에서 min 픽셀보다 가까운 점은 줄인다.
 *  점(at)은 지금 위치(없으면 동 가운데) — 모양 상자 밖이면 상자 끝으로 붙인다. 경계가 없거나 그 동이 없으면 null. */
export function outlineFor(dongs: readonly DecodedDong[] | null, id: string | null | undefined, at: { lat: number; lng: number } | null, size = 80, pad = 6, min = 1.5): DongOutline | null {
  const dong = dongs && id ? dongs.find((item) => item.id === id) : null;
  if (!dong || !dong.rings.length) return null;
  const [minY, minX, maxY, maxX] = dong.box;
  const k = Math.cos((((minY + maxY) / 2) * Math.PI) / 180);
  const w = (maxX - minX) * k, h = maxY - minY;
  if (!(w > 0) || !(h > 0)) return null;
  const scale = (size - 2 * pad) / Math.max(w, h);
  const ox = (size - w * scale) / 2, oy = (size - h * scale) / 2;
  const px = (lng: number) => ox + (lng - minX) * k * scale;
  const py = (lat: number) => oy + (maxY - lat) * scale;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const parts: string[] = [];
  for (const ring of dong.rings) {
    const kept: [number, number][] = [];
    for (let i = 0; i < ring.length; i += 2) {
      const x = px(ring[i + 1]), y = py(ring[i]);
      const last = kept[kept.length - 1];
      if (!last || Math.hypot(x - last[0], y - last[1]) >= min) kept.push([x, y]);
    }
    if (kept.length >= 3) parts.push(`M${kept.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}Z`);
  }
  if (!parts.length) return null;
  const box: [number, number, number, number] = [r1(ox), r1(oy), r1(ox + w * scale), r1(oy + h * scale)];
  const spot = at ?? { lat: dong.lat, lng: dong.lng };
  const dot: [number, number] = [
    r1(Math.min(box[2], Math.max(box[0], px(spot.lng)))),
    r1(Math.min(box[3], Math.max(box[1], py(spot.lat)))),
  ];
  return { size, d: parts.join(""), dot, box };
}
