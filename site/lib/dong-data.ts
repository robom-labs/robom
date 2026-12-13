// 동 자료 읽기 층(REVISION §62-A ② · 19-F1 ← 19-D1). 동 자료 파일은 19-D1(자료 방)이 만든다:
//   public/geo/dongs-v1.json        찾기 목록(번호 동을 묶은 행정동 · 동네 열쇠 · 가운데 점 · 찾기 별칭) — 찾기 칸을 처음 누를 때만 받는다.
//   public/geo/dong/<코드>.json      시·군·구별 동 경계(lib/dong-files.ts 가 열쇠 → 코드) — 현재 위치를 찾을 때 그 구 하나만.
// 파일이 아직 없으면(받기 실패) 조용히 null: 화면은 시·군·구까지만 보여 주고 동 단계는 빠진다. 동을 지어내지 않는다.
// 주소에는 동네 코드만 든다. 좌표는 이 브라우저 안에서만 쓴다(서버 · 주소 · 저장 열쇠에 좌표 0).
import { distanceKm, findRegion } from "@/data/regions";
import { dongFileUrl } from "@/lib/dong-files";
import { decodeDongs, dongAt, type DecodedDong, type DongFile } from "@/lib/dong-shape";

export const DONG_LIST_URL = "/geo/dongs-v1.json";

/** 찾기 목록 파일 모양(19-D1 fields): sgg = [동네 열쇠, 시·군·구 이름, 코드], d = [id, 이름, sgg 번호, 위도, 경도, 별칭?, 묶인 코드?]. */
export type DongListFile = {
  v: number;
  sgg: [string, string, string][];
  d: [string, string, number, number, number, string[]?, string[]?][];
};

/** 찾기 목록의 동 한 줄. key = 사이트 동네 열쇠(시·군·구), gu = 그 동이 든 구 이름(시 안의 구까지, 예 "고양시 덕양구"). */
export type Dong = { id: string; name: string; key: string; gu: string; lat: number; lng: number; aliases: readonly string[] };
/** 기기에 남기는 동(좌표 없이 id · 이름만). 가운데 점은 필요할 때 동 자료에서 다시 찾는다. */
export type DongPick = { id: string; name: string };

/** 목록 파일 → 줄. 사이트에 없는 동네 열쇠는 뺀다. */
export function parseDongList(file: DongListFile): Dong[] {
  if (!file || !Array.isArray(file.sgg) || !Array.isArray(file.d)) return [];
  return file.d.flatMap(([id, name, sgg, lat, lng, aliases]) => {
    const row = file.sgg[sgg];
    if (!row || !findRegion(row[0]) || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    return [{ id: String(id), name: String(name), key: row[0], gu: row[1], lat, lng, aliases: Array.isArray(aliases) ? aliases.map(String) : [] }];
  });
}

// ── 받기(페이지마다 한 번 · 실패도 기억해서 다시 조르지 않음) ──
const EVENT = "robom:dong-data";
let listPromise: Promise<Dong[] | null> | null = null;
let listCache: Dong[] | null = null;
let listStatus: "idle" | "loading" | "ready" | "none" = "idle";
const shapePromises = new Map<string, Promise<DecodedDong[] | null>>();
const shapeCache = new Map<string, DecodedDong[]>();

function told() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}

/** 찾기 목록(찾기 칸을 처음 누를 때). 없으면 null. */
export function loadDongList(): Promise<Dong[] | null> {
  if (!listPromise) { listStatus = "loading"; told(); }
  listPromise ??= getJson<DongListFile>(DONG_LIST_URL).then((file) => {
    const list = file ? parseDongList(file) : [];
    listCache = list.length ? list : null;
    listStatus = listCache ? "ready" : "none";
    told();
    return listCache;
  });
  return listPromise;
}

/** 받아 둔 찾기 목록(받지 않았으면 null — 묻지 않음). */
export const peekDongList = () => listCache;
/** 찾기 목록 상태: idle(아직 안 받음) · loading · ready · none(파일 없음 → 시·군·구만). */
export const dongListStatus = () => listStatus;

/** 그 시·군·구의 동 경계(현재 위치를 찾을 때 · 기준점이 동 가운데 점을 찾을 때). 없으면 null. */
export function loadDongShapes(key: string): Promise<DecodedDong[] | null> {
  const url = dongFileUrl(key);
  if (!url) return Promise.resolve(null);
  let promise = shapePromises.get(key);
  if (!promise) {
    promise = getJson<DongFile>(url).then((file) => {
      const dongs = file && Array.isArray(file.d) ? decodeDongs(file) : [];
      if (dongs.length) shapeCache.set(key, dongs);
      told();
      return dongs.length ? dongs : null;
    });
    shapePromises.set(key, promise);
  }
  return promise;
}

/** 받아 둔 동 경계(없으면 null — 받지 않음). */
export const peekDongShapes = (key: string) => shapeCache.get(key) ?? null;

/** 시험 · 로그아웃: 받아 둔 것을 잊는다. */
export function resetDongData() {
  listPromise = null;
  listCache = null;
  listStatus = "idle";
  shapePromises.clear();
  shapeCache.clear();
}

export function subscribeDongData(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** 대비책 1 거리(§62-A): 경계 파일이 없을 때 가운데 점이 3km 안인 동만. */
export const DONG_NEAR_KM = 3;

/** 좌표가 든 동(그 시·군·구의 경계 파일로). 경계가 없으면 받아 둔 찾기 목록에서 3km 안 가장 가까운 동, 그것도 없으면 null. */
export async function dongFromPoint(key: string, lat: number, lng: number): Promise<DongPick | null> {
  const shapes = await loadDongShapes(key);
  if (shapes) {
    const hit = dongAt(shapes, lat, lng);
    return hit ? { id: hit.id, name: hit.name } : null;
  }
  const list = peekDongList();
  if (!list) return null;
  let best: Dong | null = null;
  let bestKm = DONG_NEAR_KM;
  for (const dong of list) {
    if (dong.key !== key) continue;
    const km = distanceKm({ lat, lng }, dong);
    if (km < bestKm) { bestKm = km; best = dong; }
  }
  return best ? { id: best.id, name: best.name } : null;
}

/** 같은 구의 옆 동(가까운 순, 자기 빼고). GPS 가 옆 동으로 잡혔을 때 한 번에 고치는 칩. */
export function nearDongs(shapes: readonly Pick<DecodedDong, "id" | "name" | "lat" | "lng">[], from: { lat: number; lng: number }, exceptId: string | null, count = 4): DongPick[] {
  return shapes
    .filter((dong) => dong.id !== exceptId)
    .map((dong) => ({ dong, km: distanceKm(from, dong) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count)
    .map(({ dong }) => ({ id: dong.id, name: dong.name }));
}

/** 동 가운데 점(받아 둔 경계 → 받아 둔 목록 순). 모르면 null. */
export function dongCenter(key: string, id: string): { lat: number; lng: number } | null {
  const shape = shapeCache.get(key)?.find((dong) => dong.id === id);
  if (shape) return { lat: shape.lat, lng: shape.lng };
  const row = listCache?.find((dong) => dong.id === id && dong.key === key);
  return row ? { lat: row.lat, lng: row.lng } : null;
}

/** 그 동이 든 구 이름(시 안의 구까지 — "성남시 분당구" → "분당구"). 모르면 null. */
export function guOfDong(key: string, id: string): string | null {
  const row = listCache?.find((dong) => dong.id === id && dong.key === key);
  if (!row) return null;
  const parts = row.gu.split(" ");
  return parts[parts.length - 1] || null;
}
