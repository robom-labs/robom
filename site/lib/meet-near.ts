"use client";
// 모임·톡방의 "내 위치 기준"(REVISION §55). 기준 동네 = §47 useRegion()(현재 위치 → 이 브라우저에서 고른 동네)
// → 없으면 회원 가입 동네 / 미리 보기 예시 동네. 좌표는 브라우저 안에서만 쓴다(서버로 보내지 않음).
// 줄 세우기: 같은 시·군·구 = 내 동네 → 40km 안 = 가까운 곳(가까운 순) → 나머지 = 전국.
import { useRegion } from "@/lib/region-store";
import { useBasePoint } from "@/lib/here";
import { NATION_KEY, SIDO_NAMES, distanceKm, locate, type SidoName } from "@/data/regions";

export const NEAR_KM = 40;

export type MeetHome = { sido: SidoName; city: string; label: string; lat: number; lng: number; picked: boolean };

const asSido = (name: string): SidoName => (SIDO_NAMES as readonly string[]).includes(name) ? (name as SidoName) : "서울";

/** "서울 마포구" · "부산 전체" · "내 대회 · 3월 7일" 같은 지역 글에서 시·도와 시·군·구를 뽑는다. 모르면 null. */
export function parseArea(area: string): { sido: SidoName; city: string } | null {
  const [first, second = ""] = area.trim().split(/\s+/);
  if (!(SIDO_NAMES as readonly string[]).includes(first)) return null;
  return { sido: first as SidoName, city: second === "전체" ? "" : second };
}

export function homeOf(sido: string, city: string, label: string, picked: boolean): MeetHome {
  const at = locate(asSido(sido), city || null);
  return { sido: asSido(sido), city, label, lat: at.lat, lng: at.lng, picked };
}

/** 기준 동네. fallback = 회원 가입 동네(또는 미리 보기 예시 동네). */
export function useMeetHome(fallback: { sido: string; city: string; label: string }): MeetHome {
  const region = useRegion();
  // 기준점 4단(⑲ 62-A ③): 지금 위치로 보는 중 → 내 동의 가운데 → 시·군·구 가운데.
  const base = useBasePoint();
  const at = base && base.key === region.key ? base : region;
  if (region.key !== NATION_KEY) return { sido: region.sido, city: region.city, label: region.label, lat: at.lat, lng: at.lng, picked: true };
  return homeOf(fallback.sido, fallback.city, fallback.label, false);
}

/** 기준 동네에서 그 지역까지 km(시·군·구를 모르면 시·도 중심). 지역을 모르면 Infinity. */
export function kmFrom(home: Pick<MeetHome, "lat" | "lng">, sido: string, city?: string | null) {
  if (!(SIDO_NAMES as readonly string[]).includes(sido)) return Infinity;
  return distanceKm(home, locate(sido as SidoName, city || null));
}

export const sameTown = (home: Pick<MeetHome, "sido" | "city">, sido: string, city: string) => Boolean(home.city) && home.sido === sido && home.city === city;

/** "약 12km"(1km 안은 "1km 안"). */
export function kmWord(km: number) {
  if (!Number.isFinite(km)) return "";
  if (km < 1) return "1km 안";
  return `약 ${km < 10 ? km.toFixed(1).replace(/\.0$/, "") : Math.round(km)}km`;
}

/** 정모(시·도 · 시·군·구가 있는 것)를 내 동네 · 가까운 곳 · 전국으로 나눈다. 같은 칸 안은 원래 순서(날짜순)를 지키고,
 *  가까운 곳만 가까운 순(같은 거리면 원래 순서). */
export function splitByHome<T extends { sido: string; city: string }>(items: readonly T[], home: MeetHome) {
  const local: T[] = [];
  const near: { item: T; km: number; index: number }[] = [];
  const nation: T[] = [];
  items.forEach((item, index) => {
    if (sameTown(home, item.sido, item.city)) { local.push(item); return; }
    const km = kmFrom(home, item.sido, item.city);
    if (km <= NEAR_KM) near.push({ item, km, index });
    else nation.push(item);
  });
  near.sort((a, b) => a.km - b.km || a.index - b.index);
  return { local, near: near.map((entry) => entry.item), nation };
}

/** 지역 글("서울 마포구")이 있는 것(톡방·피드)을 기준 동네에서 가까운 순으로. 지역을 모르는 것(대회 방 등)은 뒤로, 원래 순서. */
export function byDistance<T>(items: readonly T[], home: MeetHome, areaOf: (item: T) => string) {
  return items
    .map((item, index) => {
      const area = parseArea(areaOf(item));
      return { item, index, km: area ? kmFrom(home, area.sido, area.city) : Infinity };
    })
    .sort((a, b) => a.km - b.km || a.index - b.index);
}
